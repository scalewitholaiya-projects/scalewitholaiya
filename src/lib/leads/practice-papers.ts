// Proposals and agreements on the practice page. Made-up clients, and the same steps as the real ones.
import { AGREE, SIGNER, YES_WORDS } from '../../content/papers.ts';
import { iso } from './card.ts';
import { Refused, dealStep } from './deal.ts';
import type { Take } from './invoice.ts';
import { claimMail, findRef, moreDays, paperView, previewPaper, recordPen, savePlan, sayYes, scanCame, sendPapers, signPaper, takeBack, wantPaper } from './papers.ts';
import { practiceBuilds } from './practice-care.ts';
import { practiceDue } from './practice-invoices.ts';
import { DAY, lagosDay } from './score.ts';
import type { Billing, Lead, Paper, Signature } from './types.ts';

type Body = Record<string, any>;
/** The papers themselves, for as long as this page is open. */
const made = new Map<string, Paper>();
/** Not a real fingerprint. The real one is made on the website's own computer. */
const mark = (text: string) => { let a = 7, b = 11; for (const c of text) { a = (a * 31 + c.charCodeAt(0)) >>> 0; b = (b * 37 + c.charCodeAt(0)) >>> 0; } return `${a.toString(16)}${b.toString(16)}`.padStart(16, '0').repeat(4).slice(0, 64); };
const how = { how: 'A practice page, so nobody signed anything', email: 'info@scalewitholaiya.com' };

/** What would go by email right now. */
export function practiceClientsAnswer(lead: Lead, now = Date.now()): string[] {
  const said: string[] = [];
  for (let due = claimMail(lead, now); due; due = claimMail(lead, now)) {
    if (due.what === 'copies') due.ref.signed!.copies!.mailed = iso(now); else if (due.what === 'print') due.ref.pen!.mailed = iso(now); else due.ref.mailed = iso(now);
    said.push(`${due.what === 'copies' ? `The signed copy of ${due.ref.no}` : due.what === 'print' ? `The paper copy of ${due.ref.no}` : due.ref.no} would now go to ${due.ref.to.email}.`);
  }
  return said;
}
function send(lead: Lead, b: Body, take: Take, now = Date.now()): Paper[] {
  const papers = sendPapers(lead, b, how, take, mark, now);
  for (const p of papers) made.set(p.id, p);
  return papers;
}
const mine = (lead: Lead, b: Body) => { const got = findRef(lead, (r) => r.id === b.paper); if (!got) throw new Refused('That paper is not on this card.'); return got.ref; };
export const PRACTICE_PAPER_STEPS: Record<string, (lead: Lead, b: Body, billing: Billing, take: Take) => string> = {
  paperPlan(lead, b) { savePlan(lead, b); return ''; },
  paperSend(lead, b, _billing, take) { send(lead, b, take); return practiceClientsAnswer(lead).join(' '); },
  paperBack(lead) { takeBack(lead); return ''; },
  paperDays(lead, b) { moreDays(lead, mine(lead, b), b); return ''; },
  penWant(lead, b) { wantPaper(lead, mine(lead, b), 'you'); return practiceClientsAnswer(lead).join(' '); },
  penDone(lead, b) { const ref = mine(lead, b); scan(made.get(ref.id)!, 'you'); scanCame(lead, ref, 'you'); return 'The signed copy is on the card. Check it, then record the signature.'; },
  penRecord(lead, b, billing, take) { const ref = mine(lead, b); recordPen(lead, ref, made.get(ref.id)!, b, how); return [...practiceClientsAnswer(lead), ...practiceDue(lead, billing, take)].join(' '); },
  paperAgain(lead, b) { return `${mine(lead, b).no} would now go to ${mine(lead, b).to.email} again.`; },
};
/** Stands in for a scan. A real one is kept in the private database. */
const SCAN = 'JVBERi0xLjQKMSAwIG9iajw8L1R5cGUvQ2F0YWxvZy9QYWdlcyAyIDAgUj4+ZW5kb2JqIDIgMCBvYmo8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PmVuZG9iaiAzIDAgb2JqPDwvVHlwZS9QYWdlL1BhcmVudCAyIDAgUi9NZWRpYUJveFswIDAgNTk1IDg0Ml0+PmVuZG9iagp0cmFpbGVyPDwvUm9vdCAxIDAgUj4+CiUlRU9G';
const scan = (p: Paper, by: 'them' | 'you', now = Date.now()) => { p.scan = { id: 'practice', at: iso(now), by, files: [{ name: 'signed.pdf', type: 'application/pdf', size: atob(SCAN).length, hash: mark(p.id) }] }; };
export function practiceScan(lead: Lead, action: string, b: Body) {
  const p = made.get(mine(lead, b).id)!;
  return action !== 'penSee' ? { set: 'practice' } : b.file === undefined ? { files: p.scan?.files ?? [], items: JSON.parse(p.text).blocks.flatMap((x: any) => (x.t === 'ticks' ? x.items : [])) } : { data: SCAN };
}
export function practicePaperSee(lead: Lead, b: Body) {
  if (!b.paper) return previewPaper(lead, b.kind);
  const ref = mine(lead, b);
  return { view: paperView(lead, ref, made.get(ref.id)!) };
}

const by = (p: Paper, now: number, ticks?: Record<string, boolean>): Signature => ({ name: p.to.name, role: p.to.role, email: p.to.email, at: iso(now), how: 'Made up', words: p.kind === 'agreement' ? AGREE : YES_WORDS[p.kind], hash: p.hash, ...(ticks && { ticks }) });
/** Made-up clients at different points: filling in, waiting for a yes, waiting for a signature, signed on paper and not checked yet, and signed. */
export function practicePaperClients(make: (name: string, business: string, days: number) => Lead, billing: Billing, take: Take, now = Date.now()): Lead[] {
  const on = (days: number) => lagosDay(now + days * DAY);
  const fill = (lead: Lead, service: string, currency: string, ago: number, start: number, more: Body = {}) => {
    const naira = currency === 'NGN', step = (a: string, b: Body) => dealStep(lead, a, b, now - ago * DAY);
    step('deal', { service, currency, startOn: on(start) }); if (naira) step('naira', { rate: 1400, date: on(-ago) });
    step('sheet', { sheet: { enquiries: 40, bought: 7, missed: 12, worth: naira ? 280_000 : 200, software: naira ? 70_000 : 50, words: more.told, fit: 'A customer can ask for a person at any point, and your team gets an alert.' } });
    savePlan(lead, { client: { legal: `${lead.business.name} Ltd (made up)`, rc: 'RC 0000000', address: more.address, role: 'Founder' }, plan: { tools: 'WhatsApp Business, and the AI service that writes replies', keeper: more.keeper, care: more.care ?? '', carePrice: more.care ? 350 : '' } });
    return lead;
  };
  const sent = (lead: Lead, ago: number) => { const papers = send(lead, { name: SIGNER.name, agree: true }, take, now - ago * DAY); practiceClientsAnswer(lead, now - ago * DAY); return papers; };
  const yes = (lead: Lead, p: Paper, ago: number) => { sayYes(lead, lead.deal!.papers![0], p, by(p, now - ago * DAY), now - ago * DAY); practiceClientsAnswer(lead, now - ago * DAY); };
  const told = 'You run a cleaning company with 12 staff. People ask for prices by WhatsApp, Instagram and phone. Replies depend on who is free, and nobody has a list of who still needs an answer.';

  const amina = fill(make('Amina Bello', 'Bright Rooms Cleaning', 3), 'starter', 'NGN', 0, 21, { told, address: 'Yaba, Lagos, Nigeria', keeper: 'Bisi, your office manager', care: 'essential' });
  const grace = fill(make('Grace Mensah', 'Mensah Interiors', 7), 'accelerator', 'USD', 3, 18, { told: 'You design kitchens for new homes. Most people find you on Instagram, ask one question and never hear back.', address: '8 Ring Road, Accra, Ghana', keeper: 'Kojo, who runs your office' });
  sent(grace, 2); grace.deal!.papers![0].opened = iso(now - 1.6 * DAY);
  const kunle = fill(make('Kunle Ajayi', 'Ajayi Fitness', 9), 'starter', 'NGN', 5, 14, { told: 'You run two gyms. New people ask about classes at night, when nobody is at the desk.', address: '3 Allen Avenue, Ikeja, Lagos, Nigeria', keeper: 'Tolu, at your front desk' });
  yes(kunle, sent(kunle, 4)[0], 0.4);
  const ngozi = fill(make('Ngozi Eze', 'Eze Catering', 11), 'starter', 'NGN', 6, 12, { told: 'You cater for weddings. Couples ask for menus at night, and the first caterer to answer often gets the job.', address: '12 Okpara Avenue, Enugu, Nigeria', keeper: 'Chidi, who runs your kitchen' });
  const ask = sent(ngozi, 5); yes(ngozi, ask[0], 4); const hers2 = ngozi.deal!.papers![1];
  hers2.opened = iso(now - 3.6 * DAY); wantPaper(ngozi, hers2, 'them', now - 3.5 * DAY); practiceClientsAnswer(ngozi, now - 3.5 * DAY); scan(ask[1], 'them', now - 0.2 * DAY); scanCame(ngozi, hers2, 'them', now - 0.2 * DAY);
  const helen = fill(make('Helen Price', 'Price and Daughters', 14), 'starter', 'USD', 8, 6, { told: 'You sell garden rooms. Enquiries come by phone and email, and the second message often never goes.', address: '19 Mill Lane, Leeds, United Kingdom', keeper: 'Anna, your sales manager', care: 'essential' });
  const hers = sent(helen, 7); yes(helen, hers[0], 5);
  signPaper(helen, helen.deal!.papers![1], hers[1], by(hers[1], now - 4 * DAY, { name: true, pictures: true, care: true }), now - 4 * DAY); practiceClientsAnswer(helen, now - 4 * DAY); practiceDue(helen, billing, take, now - 4 * DAY);
  // A dental practice with both papers ready to read, and a free audit that waits for its signature.
  const sara = fill(make('Sara Haddad', 'Palm Smile Dental', 2), 'starter', 'USD', 0, 15, { told: 'You see about 40 enquiries a month for braces, aligners and implants. Most arrive in the evening, when your front desk has gone home.', address: 'Jumeirah Beach Road, Dubai, United Arab Emirates', keeper: 'Rana, who runs your front desk' });
  sara.deal!.sheet.fit = 'A patient can ask for a person at any point, and your front desk gets an alert.'; sara.deal!.sheet.worth = 1500; savePlan(sara, { plan: { fit: 'A patient can ask for a person at any point, and your front desk gets an alert.' }, client: { role: 'Owner and dentist' } });
  const omar = make('Omar Nasser', 'Riyadh Aligner Clinic', 6); dealStep(omar, 'deal', { service: 'audit-free', startOn: on(5) }, now - 2 * DAY);
  savePlan(omar, { client: { legal: 'Riyadh Aligner Clinic (made up)', address: 'King Fahd Road, Riyadh, Saudi Arabia', role: 'Owner and dentist' }, plan: { ready: on(19) } }); sent(omar, 1);
  // One small extra after a finished first package, ready to send.
  const sola = practiceBuilds(billing, take, now).built(make('Sola Bright', 'Bright Dental', 120), 'starter', 'USD', on(-40), { address: '5 Marina Road, Accra, Ghana', keeper: 'Efua, at your front desk', missed: 11 });
  dealStep(sola, 'newSale', {}, now - DAY); dealStep(sola, 'deal', { service: 'small', currency: 'USD', price: 480 }, now - DAY);
  savePlan(sola, { plan: { hours: 8, job: 'Instagram as a second way to enquire', work: 'Messages to your Instagram page reach the same lead list as your website form, with the same alert to your phone.', ready: on(16), done: 'A test message from Instagram is on your lead list, and the alert reached your phone', not: 'Answers written by AI, adverts, and posts on your page' } });
  return [sara, amina, omar, sola, grace, kunle, ngozi, helen];
}
