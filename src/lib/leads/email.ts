// Turns the words into an email and hands it to Resend. Everything the lead system sends leaves through
// deliver(), so the one switch in the admin (off, test, on) holds for all of it.
import { SITE, env } from './config.ts';
import type { Mail } from '../../content/lead-emails.ts';
import type { Lead, Settings } from './types.ts';

const FROM = 'Ismail Olaiya <info@scalewitholaiya.com>';
const API = () => process.env.LEADS_RESEND_URL ?? 'https://api.resend.com';

export const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Only a normal-looking name goes in a greeting. Anyone can type anything into a form. */
export const firstName = (name: string) => {
  const first = name.trim().split(/\s+/)[0] ?? '';
  return /^[\p{L}\p{M}’'-]{1,30}$/u.test(first) ? first : '';
};

export const stopLink = (lead: Pick<Lead, 'id' | 'stopKey'>) => `${SITE}/api/leads/stop?c=${lead.id}&k=${lead.stopKey}`;

const inline = (text: string) => escape(text)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" style="color:#0E7C66;font-weight:bold">$1</a>');
const plain = (text: string) => text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '$1: $2');

/** A plain letter, not a poster: these come from a person and people can reply to them. */
export function render(mail: Mail, lead: Pick<Lead, 'id' | 'stopKey' | 'name'>, marketing: boolean) {
  const hello = firstName(lead.name) ? `Hi ${firstName(lead.name)},` : 'Hi,';
  const why = marketing
    ? 'You get these emails because you ticked the box for practical AI tips on scalewitholaiya.com.'
    : 'You got this because you used a free tool, answered our questions or booked a call on scalewitholaiya.com.';
  const stop = stopLink(lead);
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(mail.subject)}</title></head>
<body style="margin:0;padding:0;background:#FFFFFF"><div style="max-width:600px;margin:0 auto;padding:28px 20px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#0F1B2D">
<p style="margin:0 0 16px">${escape(hello)}</p>
${mail.body.split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px">${inline(p).replace(/\n/g, '<br>')}</p>`).join('\n')}
<p style="margin:0 0 4px">Ismail</p>
<p style="margin:0 0 28px;color:#0E7C66;font-family:Georgia,serif;font-style:italic">Scale with Olaiya</p>
<p style="margin:0;border-top:1px solid #E4DFD2;padding-top:16px;font-size:13px;line-height:1.5;color:#55606E">${why} <a href="${stop}" style="color:#55606E">Stop these emails</a><br>Scale with Olaiya Limited, Lagos, Nigeria. <a href="${SITE}/privacy-policy" style="color:#55606E">Privacy Policy</a></p>
</div></body></html>`;
  const text = `${hello}\n\n${plain(mail.body)}\n\nIsmail\nScale with Olaiya\n\n----------\n${why}\nStop these emails: ${stop}\nScale with Olaiya Limited, Lagos, Nigeria. ${SITE}/privacy-policy\n`;
  return { subject: mail.subject, html, text, headers: { 'List-Unsubscribe': `<${stop}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
}

async function send(path: string, body: unknown, key: string, headers: Record<string, string> = {}): Promise<Response> {
  const payload = body === null ? undefined : JSON.stringify(body), wait = payload && payload.length > 1_000_000 ? 40_000 : 9000; // A signed scan is a big email, so it gets longer.
  const once = () => fetch(`${API()}${path}`, {
    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(wait),
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...headers },
    ...(payload && { body: payload }),
  });
  const response = await once();
  if (response.status !== 429) return response;
  await new Promise((r) => setTimeout(r, 1100)); // Too many in one second. The key below keeps this from sending twice.
  return once();
}

/** Returns the email service's number for it, or null when nothing was sent. */
export async function deliver(settings: Settings, o: { lead: Lead; mail: Mail; key: string; marketing: boolean; at?: Date }): Promise<string | null> {
  return handOver(settings, { ...o, id: o.lead.id, to: o.lead.email, who: o.lead.name, made: render(o.mail, o.lead, o.marketing) });
}

export interface Made { subject: string; html: string; text: string; headers?: Record<string, string>; attachments?: { filename: string; content: string }[] }
/** Hands over an email that is already laid out. Invoices and receipts come here directly. */
export async function handOver(settings: Settings, o: { id: string; to: string; who: string; made: Made; key: string; at?: Date }): Promise<string | null> {
  if (settings.sending === 'off' || !env.resend() || !o.to) return null;
  const test = settings.sending === 'test', { made } = o;
  const response = await send('/emails', {
    from: FROM, reply_to: settings.alertTo, to: [test ? settings.alertTo : o.to], ...made,
    subject: test ? `[Test, for ${o.who}] ${made.subject}` : made.subject,
    ...(o.at && { scheduled_at: o.at.toISOString() }),
    tags: [{ name: 'kind', value: o.key.replace(/[^A-Za-z0-9_-]/g, '-') }],
  }, env.resend(), { 'Idempotency-Key': `lead-${o.id}-${o.key}-${test ? 'test' : 'on'}${o.at ? `-${o.at.getTime()}-${Date.now()}` : ''}`.slice(0, 256) });
  if (!response.ok) { console.error(`Leads: email not accepted (${response.status})`); return null; }
  return (await response.json()).id ?? 'sent';
}

/** Takes back an email that is waiting for its time. True when it will not go out. */
export async function takeBack(id: string): Promise<boolean> {
  const response = await send(`/emails/${id}/cancel`, null, env.resendFull()).catch(() => null);
  if (!response?.ok) console.error(`Leads: a waiting email could not be stopped (${response?.status ?? 'no answer'})`);
  return Boolean(response?.ok);
}

/** Notes to Ismail himself: a hot lead, and the morning list. Off means off for these too. */
export async function tellIsmail(settings: Settings, subject: string, lines: string[], key: string, to: [string, string] = ['Open your leads', '/admin-olaiya/leads'], attachments?: Made['attachments']): Promise<boolean> {
  if (settings.sending === 'off' || !env.resend()) return false;
  const text = `${lines.join('\n')}\n\n${to[0]}: ${SITE}${to[1]}\n`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#0F1B2D;max-width:600px">${lines.map((l) => (l ? `<div>${inline(l)}</div>` : '<div style="height:14px">&nbsp;</div>')).join('')}<p><a href="${SITE}${to[1]}" style="color:#0E7C66;font-weight:bold">${to[0]}</a></p></div>`;
  const response = await send('/emails', { from: 'Your website <info@scalewitholaiya.com>', to: [settings.alertTo], subject, text: plain(text), html, ...(attachments && { attachments }) }, env.resend(), { 'Idempotency-Key': key.slice(0, 256) });
  if (!response.ok) console.error(`Leads: your note was not accepted (${response.status})`);
  return response.ok;
}

/** Someone who stops everything also leaves the newsletter list kept in Resend. */
export async function leaveNewsletter(email: string): Promise<void> {
  if (!process.env.RESEND_CONTACTS_KEY) return;
  const response = await fetch(`${API()}/contacts/${encodeURIComponent(email)}`, {
    method: 'PATCH', cache: 'no-store', signal: AbortSignal.timeout(6000),
    headers: { Authorization: `Bearer ${env.resendFull()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ unsubscribed: true }),
  }).catch(() => null);
  if (response && !response.ok && response.status !== 404) console.error(`Leads: could not update the newsletter list (${response.status})`);
}
