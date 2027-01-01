import { createHash } from 'node:crypto';
import type { Pathway } from '../content/pathways.ts';
import { TOOLS_PAGE } from '../content/tool-state.ts';
import { FREE_TITLE } from '../../tools/free-tools/src/lost-patient-check/report.ts';

// The email people get when they finish a free tool. It is off until RESEND_API_KEY is set in Vercel.

const FROM = 'Scale with Olaiya <results@scalewitholaiya.com>';
const REPLY_TO = 'info@scalewitholaiya.com';
const SITE = 'https://www.scalewitholaiya.com';
export const MAX_TEXT = 60_000;
/** Copies of one tool's result that one address can get in a day. */
export const MAX_COPIES = 3;

/** When a result offers the three free messages, the email gets a button for them. The address is ours and never comes from the result. */
const FREE: Record<string, string> = { 'lost-patient-check': '/win-back/dental', 'lost-customer-check': '/win-back' };

export const TOOLS: Record<string, { subject: string; intro: string }> = {
  'lost-patient-check': { subject: 'Your Lost Patient Check, and the five messages', intro: 'Here’s what last month cost you, and five messages you can send today.' },
  'lost-customer-check': { subject: 'Your Lost Customer Check, and the five messages', intro: 'Here’s what last month cost you, and five messages you can send today.' },
  offer: { subject: 'Your offer and the words to send', intro: 'Here’s the offer you built, with your words ready to send.' },
  assessment: { subject: 'Your Business Check result', intro: 'Here’s your Business Check result and what to fix first.' },
  // On hold since Jan 1, 2027.
  calculator: { subject: 'Your Follow-Up Calculator result', intro: 'Here’s what better follow-up could be worth to you.' },
  checklist: { subject: 'Your Time Back plan', intro: 'Here’s the job to hand over first, and your plan for it.' },
  prompts: { subject: 'Your Ready-Made Prompts', intro: 'Here are the prompts you put together.' },
  'website-check': { subject: 'Your Website Check result', intro: 'Here’s what we found on your website, and what to fix first.' },
  diagnostic: { subject: 'Your 30-Day Growth Plan', intro: 'Here’s your growth plan for the next 30 days.' },
};

export const resultsEmailOn = () => Boolean(process.env.RESEND_API_KEY);

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Anyone could type anything into a tool, with someone else's email address. So nothing in the
 * result may become a link: web addresses still read the same, but can't be clicked.
 */
export const withoutLinks = (text: string) => text
  .replace(/[\u0000-\u0008\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u2069]/g, '')
  .replace(/\b[a-z][a-z0-9+.-]*:\/\//gi, '')
  .replace(/([\p{L}\p{N}])([.@])(?=\p{L})/gu, '$1\u2060$2\u2060');

/** Only a normal-looking name is used in the greeting. */
const firstName = (name: string) => {
  const first = name.trim().split(/\s+/)[0] ?? '';
  return /^[\p{L}\p{M}’'-]{1,30}$/u.test(first) ? first : '';
};

/** The side of someone who used one of the two checks. The other tools say it themselves. */
const SIDE: Record<string, Pathway> = { 'lost-patient-check': 'dental', 'lost-customer-check': 'general' };

export function buildEmail(tool: string, name: string, result: string, side?: Pathway) {
  const more = `${SITE}${TOOLS_PAGE[SIDE[tool] ?? side ?? 'general']}`;
  const { subject, intro } = TOOLS[tool];
  const hello = firstName(name) ? `Hello ${firstName(name)},` : 'Hello,';
  const words = withoutLinks(result.replace(/\r\n?/g, '\n')).trim();
  const why = 'You got this because someone typed this email address into a free tool on scalewitholaiya.com. If that wasn’t you, you can ignore it.';

  const free = FREE[tool] && words.includes(FREE_TITLE) ? `${SITE}${FREE[tool]}` : '';
  const body = words.split(/\n{2,}/).map((block) => block.split('\n').map((line) => {
    if (/^[-=_]{5,}$/.test(line.trim())) return '<hr style="border:0;border-top:1px solid #E4DFD2;margin:28px 0">';
    // The tools write their headings in capitals.
    const isHeading = line.length < 90 && /\p{Lu}{2}/u.test(line) && line === line.toUpperCase();
    return isHeading
      ? `<h2 style="margin:28px 0 8px;font-family:Georgia,serif;font-size:19px;line-height:1.3;color:#0E7C66">${escape(line)}</h2>`
      : `<div style="margin:0 0 4px">${escape(line)}</div>`;
  }).join('')).join('<div style="height:14px;line-height:14px">&nbsp;</div>');

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(subject)}</title></head>
<body style="margin:0;padding:0;background:#F3EFE6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3EFE6"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#FFFFFF;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#0F1B2D">
<tr><td style="background:#0F1B2D;padding:28px 32px"><div style="font-size:11px;letter-spacing:4px;color:#C9A227">SCALE WITH</div><div style="font-family:Georgia,serif;font-size:32px;letter-spacing:4px;line-height:1.2;color:#FAF8F3">OLAIYA</div></td></tr>
<tr><td style="padding:32px 32px 8px"><p style="margin:0 0 12px">${escape(hello)}</p><p style="margin:0;font-family:Georgia,serif;font-size:24px;line-height:1.35">${escape(intro)}</p></td></tr>
<tr><td style="padding:8px 32px 24px;word-break:break-word">${body}${free && `<p style="margin:20px 0 0"><a href="${free}" style="display:inline-block;background:#0F1B2D;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">Open the three messages</a></p>`}</td></tr>
<tr><td style="padding:0 32px 32px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#E9F4F0;border-radius:12px"><tr><td style="padding:22px 24px">
<p style="margin:0 0 6px;font-weight:bold">Want a hand with this?</p><p style="margin:0 0 16px">Reply to this email or message me on WhatsApp. I’m happy to help.<br>Ismail Olaiya</p>
<a href="https://wa.me/2348100985574" style="display:inline-block;background:#0E7C66;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">Message me on WhatsApp</a>
<p style="margin:16px 0 0"><a href="${more}" style="color:#0E7C66;font-weight:bold">See the other free tools</a></p></td></tr></table></td></tr>
<tr><td style="border-top:1px solid #E4DFD2;padding:20px 32px 28px;font-size:13px;line-height:1.5;color:#55606E">${escape(why)}<br>Scale with Olaiya Limited, Lagos, Nigeria. <a href="${SITE}/privacy-policy" style="color:#55606E">Privacy Policy</a></td></tr>
</table></td></tr></table></body></html>`;

  const text = `${hello}\n\n${intro}\n\n${words}${free && `\n\nOpen the three messages: ${free}`}\n\n----------\n\nWant a hand with this? Reply to this email or message me on WhatsApp: https://wa.me/2348100985574\nIsmail Olaiya\n\nMore free tools: ${more}\n\n${why}\nScale with Olaiya Limited, Lagos, Nigeria. ${SITE}/privacy-policy\n`;
  return { subject, html, text };
}

/** True only when the email service has accepted the email. */
export async function sendResult(o: { tool: string; name: string; email: string; result: string; copy: number; side?: Pathway }): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  // The service sends one email for each key in 24 hours. That caps how many any one address can be sent.
  const key = createHash('sha256').update(`${o.tool}|${o.email.toLowerCase()}|${day}|${o.copy}`).digest('hex');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `result-${key}` },
    body: JSON.stringify({ from: FROM, to: [o.email], reply_to: REPLY_TO, ...buildEmail(o.tool, o.name, o.result, o.side), tags: [{ name: 'tool', value: o.tool }] }),
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) console.error(`Results email: not accepted (${response.status})`);
  return response.ok;
}
