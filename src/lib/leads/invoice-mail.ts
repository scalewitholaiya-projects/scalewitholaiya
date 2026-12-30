// The emails that go with an invoice, a receipt and a cancelled invoice, in the brand's own look.
// Bank details are never in an email, because emails get copied and changed. They are on the invoice page only.
import { SITE } from './config.ts';
import { dateText, money } from './deal.ts';
import { escape, firstName, type Made } from './email.ts';
import { COMPANY } from './invoice.ts';
import { lagosDay } from './score.ts';
import type { Payment } from './types.ts';

export const invoiceLink = (card: string, key: string) => `${SITE}/invoice/${card}/${key}`;
export const receiptLink = (card: string, key: string) => `${invoiceLink(card, key)}/receipt`;

const FONT = 'Inter,Arial,Helvetica,sans-serif', SERIF = "'Cormorant Garamond',Georgia,'Times New Roman',serif";
export interface Parts { subject: string; name: string; title: string; first: string; figure?: [string, string]; rows: [string, string][]; button: [string, string]; also?: [string, string]; after: string[] }

export function lay(p: Parts): Made {
  const hello = firstName(p.name) ? `Hi ${firstName(p.name)},` : 'Hi,';
  const para = (t: string, extra = '') => `<p style="margin:0 0 16px;font:400 16px/1.6 ${FONT};color:#0F1B2D;${extra}">${escape(t)}</p>`;
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(p.subject)}</title></head>
<body style="margin:0;padding:0;background:#F6F2E8"><div style="display:none;max-height:0;overflow:hidden">${escape(p.first)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F2E8"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border-radius:14px;overflow:hidden">
<tr><td style="background:#0F1B2D;padding:28px 32px;border-bottom:3px solid #C9A227"><img src="${SITE}/email/scale-with-olaiya.png" width="190" alt="Scale with Olaiya" style="display:block;border:0;width:190px;height:auto;color:#FAF8F3;font:600 22px ${SERIF}"></td></tr>
<tr><td style="padding:34px 32px 8px"><h1 style="margin:0 0 18px;font:600 32px/1.15 ${SERIF};color:#0F1B2D">${escape(p.title)}</h1>${para(hello)}${para(p.first)}</td></tr>
<tr><td style="padding:0 32px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF8F3;border:1px solid #E4DFD2;border-radius:12px">
${p.figure ? `<tr><td colspan="2" style="padding:20px 22px 6px"><div style="font:500 13px ${FONT};color:#5B6B7C">${escape(p.figure[0])}</div><div style="font:600 36px/1.2 ${SERIF};font-variant-numeric:lining-nums;color:#0E7C66">${escape(p.figure[1])}</div></td></tr>` : ''}
${p.rows.map(([k, v]) => `<tr><td valign="top" style="padding:9px 12px 9px 22px;border-top:1px solid #E4DFD2;font:400 14px/1.5 ${FONT};color:#5B6B7C;white-space:nowrap">${escape(k)}</td><td align="right" style="padding:9px 22px 9px 12px;border-top:1px solid #E4DFD2;font:500 14px/1.5 ${FONT};color:#0F1B2D">${escape(v)}</td></tr>`).join('')}
</table></td></tr>
<tr><td style="padding:26px 32px 10px"><a href="${p.button[1]}" style="display:inline-block;background:#0E7C66;color:#FAF8F3;text-decoration:none;border-radius:999px;padding:14px 28px;font:600 16px ${FONT}">${escape(p.button[0])}</a>${p.also ? `<a href="${p.also[1]}" style="display:inline-block;padding:14px 20px;font:500 15px ${FONT};color:#0E7C66">${escape(p.also[0])}</a>` : ''}</td></tr>
<tr><td style="padding:14px 32px 26px">${p.after.map((t) => para(t, 'font-size:14px;')).join('')}<p style="margin:0;font:400 16px/1.6 ${FONT};color:#0F1B2D">Ismail<br><span style="font:italic 500 18px ${SERIF};color:#0E7C66">Scale with Olaiya</span></p></td></tr>
<tr><td style="padding:18px 32px 24px;border-top:1px solid #E4DFD2;font:400 12px/1.6 ${FONT};color:#5B6B7C">${COMPANY.name}, ${COMPANY.rc}, Lagos, Nigeria<br>WhatsApp ${COMPANY.phone} · ${COMPANY.email} · <a href="${SITE}/privacy-policy" style="color:#5B6B7C">Privacy Policy</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = `${hello}\n\n${p.first}\n\n${[...(p.figure ? [p.figure] : []), ...p.rows].map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${p.button[0]}: ${p.button[1]}${p.also ? `\n${p.also[0]}: ${p.also[1]}` : ''}\n\n${p.after.join('\n\n')}\n\nIsmail\nScale with Olaiya\n\n----------\n${COMPANY.name}, ${COMPANY.rc}, Lagos, Nigeria\nWhatsApp ${COMPANY.phone}, ${COMPANY.email}\n`;
  return { subject: p.subject, html, text };
}

const SAFE = `We never change our bank details by email or message. If someone tells you they’ve changed, call or WhatsApp ${COMPANY.phone} before you pay.`;
const forWhat = (what: string) => what.replace(/^(First|Second|Last) (half|part) of /, (m) => `the ${m.toLowerCase()}`);

/** Monthly Care carries on by itself, so every invoice names the next two months and shows the way out. */
export const careWords = (p: Payment): string[] => [
  `This pays for the month that begins on ${dateText(p.from!)}. ${p.next ? `The month after it begins on ${dateText(p.next.from)}, at ${money(p.next.amount, p.currency)}.` : p.lastMonth ? 'It’s the last month of your care, so no invoice comes after it.' : ''}`.trim(),
  ...(!p.lastMonth ? ['Monthly Care carries on month by month until you stop it. You can stop on any day before a new month begins, with no fee. Press “Stop Monthly Care”, or reply to this email.'] : []),
];
/** They pressed stop. The same day, in writing, what that means. */
export function careEndMail(card: string, p: Payment, o: { last: string; begun: boolean; cancelled: string[]; back?: string }): Made {
  return lay({
    subject: 'Your Monthly Care is stopped', name: p.bill!.to.name, title: 'That’s done', first: !o.begun ? 'We’ve stopped your Monthly Care before it began. You owe nothing.' : o.last < lagosDay(Date.now()) ? 'We’ve stopped your Monthly Care. You owe nothing more.' : `We’ve stopped your Monthly Care. It carries on until ${dateText(o.last)}, the last day you’ve paid for, and no invoice comes after that.`,
    rows: [...(o.begun ? [['Last day', dateText(o.last)] as [string, string]] : []), ['Still to pay', 'Nothing'], ...(o.back ? [['We send back', o.back] as [string, string]] : []), ...o.cancelled.map((no): [string, string] => ['Cancelled invoice', no])],
    button: ['See it on your page', `${invoiceLink(card, p.key)}#care`],
    after: [...(o.cancelled.length ? ['Please don’t pay a cancelled invoice.'] : []), ...(o.begun ? ['Your system keeps running, and it stays yours. Ismail will finish any open fix, update your guide and check that you hold the main sign-in for every account.'] : []), 'If you pressed it by mistake, reply to this email and we’ll put it back.'],
  });
}
export function invoiceMail(card: string, p: Payment, again = false): Made {
  const b = p.bill!, total = money(p.amount, p.currency), due = dateText(p.due!);
  return lay({
    subject: `${again ? 'Your invoice again: ' : 'Invoice '}${b.no} from Scale with Olaiya, ${total}`, name: b.to.name, title: 'Your invoice',
    first: b.replaces ? `Here’s a corrected invoice. It replaces ${b.replaces}, so please don’t pay the old one.` : `Here’s your invoice for ${forWhat(p.what)}. You pay by bank transfer, and the bank details are on the invoice.`,
    figure: ['To pay', total], rows: [['Pay by', due], ['Invoice', b.no], ['For', p.what]], button: ['Open your invoice', invoiceLink(card, p.key)], ...(p.from && !p.lastMonth && { also: ['Stop Monthly Care', `${invoiceLink(card, p.key)}#care`] as [string, string] }),
    after: [...(p.from ? careWords(p) : []), `Please use ${b.no} as the payment reference. You can save the invoice as a PDF from its page.`, SAFE],
  });
}
export function receiptMail(card: string, p: Payment): Made {
  const b = p.bill!, r = b.receipt!;
  return lay({
    subject: `Receipt ${r.no} from Scale with Olaiya`, name: b.to.name, title: 'Thank you. Your payment has arrived', first: `We’ve received your payment for ${forWhat(p.what)}. Your receipt is ready.`,
    figure: ['Received', money(p.paid!.amount, p.currency)], rows: [['Receipt', r.no], ['Invoice', b.no], ...(r.left === undefined ? [] : [['Still to pay', r.left ? `${money(r.left, p.currency)}${r.next ? `, ${r.next}` : ''}` : 'Nothing. It’s paid in full'] as [string, string]])],
    button: ['Open your receipt', receiptLink(card, p.key)], after: ['You can save it as a PDF from its page.'],
  });
}
export function cancelMail(card: string, p: Payment): Made {
  const b = p.bill!;
  return lay({
    subject: `Invoice ${b.no} is cancelled`, name: b.to.name, title: 'This invoice is cancelled', first: `We’ve cancelled invoice ${b.no}, so please don’t pay it. If you’ve already sent the money, reply to this email and we’ll sort it out.`,
    rows: [['Invoice', b.no], ['Amount', money(p.amount, p.currency)], ['For', p.what]], button: ['See the invoice', invoiceLink(card, p.key)], after: [],
  });
}
