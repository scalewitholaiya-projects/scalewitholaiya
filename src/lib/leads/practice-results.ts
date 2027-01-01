// After the work, on the practice page. Every business is made up, and each one went through the same steps as a real one.
import { PACKAGE_NAMES } from '../../content/names.ts';
import { FREE_AUDIT } from '../../content/sales.ts';
import { iso } from './card.ts';
import { dealStep } from './deal.ts';
import { careStep } from './care.ts';
import type { Take } from './invoice.ts';
import { practiceBuilds } from './practice-care.ts';
import { resultStep } from './results.ts';
import { DAY, lagosDay } from './score.ts';
import type { Billing, Lead } from './types.ts';
import { workStep } from './work.ts';

type Body = Record<string, any>;
/** A year that is up, with care and without, a review with a yes, one still waiting, one to take down, a story and three referrals. */
export function practiceResults(make: (name: string, business: string, days: number) => Lead, billing: Billing, take: Take, now = Date.now()): Lead[] {
  const { built, cared } = practiceBuilds(billing, take, now), on = (days: number) => lagosDay(now + days * DAY);
  const step = (lead: Lead, action: string, body: Body = {}, ago = 0) => resultStep(lead, action, body, now - ago * DAY);
  const proof = (lead: Lead, kind: 'review' | 'story', set: Body, ago = 0) => { step(lead, 'proofNew', { kind }, ago); const id = lead.proofs!.at(-1)!.id; step(lead, 'proofSet', { proof: id, set }, ago); return id; };
  const number = (lead: Lead, value: number, day: string) => workStep(lead, 'workSet', { sale: lead.deal!.work ? lead.deal!.sale : lead.deal!.past.find((s) => s.work)!.sale, set: { number: { now: value, nowOn: day } } });

  const esi = cared(make('Esi Boateng', 'Boateng Kitchens', 460), 'accelerator', 'USD', 'growth', 900, 12, 22, { address: '8 Ring Road, Accra, Ghana', keeper: 'Yaw, who runs your office', missed: 21 });
  for (const [ago, what] of [[260, 'The assistant asks for the room size before the budget'], [170, 'The second message goes a day earlier'], [40, 'Showroom visits can be booked on Saturdays']] as const) careStep(esi, 'careLog', { kind: 'improve', what, on: on(-ago) }, now - ago * DAY);
  careStep(esi, 'careMonth', { k: 10, set: { came: 74, booked: 17, waiting: 1, number: 4 } }, now);
  step(esi, 'year', { sale: 1, k: 1, set: { didnt: 'Instagram brought questions and almost no bookings, so we stopped paying for posts there' } });
  proof(esi, 'review', { words: 'I used to lose people because I answered on Monday. Now they have an answer the same evening, and I still speak to the ones who want a kitchen.', bought: PACKAGE_NAMES.accelerator.name, where: ['site', 'papers'] }, 6); step(esi, 'proofAsked', { proof: esi.proofs![0].id, on: on(-5) }, 5);

  const laura = cared(make('Laura Hughes', 'Hughes Garden Rooms', 440), 'starter', 'USD', 'light', 100, 12, 6, { address: '19 Mill Lane, Leeds, United Kingdom', keeper: 'Beth, your sales manager', missed: 9 });
  number(laura, 2, on(-300));
  const words = proof(laura, 'review', { words: 'It took three weeks, like he said. My daughter runs it now, and nobody waits for a price any more.', bought: PACKAGE_NAMES.starter.name, where: ['site', 'social'], got: 'a second training session, free' }, 90);
  step(laura, 'proofYes', { proof: words, on: on(-88), words: 'Yes, you may show this.', kept: 'Her email of that day' }, 88);
  proof(laura, 'story', { words: 'It took three weeks, like he said. Nobody waits for a price any more.', bought: PACKAGE_NAMES.starter.name, where: ['site', 'papers'], story: { who: 'A family company in Leeds that builds garden rooms', problem: 'We answer when we’re off the roof, and by then they’ve called someone else', before: '9 of 27 enquiries a month never got a second message', beforeHow: 'Counted by hand from three months of email', built: 'One lead list for the whole family\nAn assistant with 30 approved answers\nFive follow-up messages that stop when someone replies', after: '2 of 31 enquiries a month', afterHow: 'Counted from the lead list, 30 days after handover' } }, 3);

  // Without Monthly Care, a year ends with one message.
  const ngozi = built(make('Ngozi Eze', 'Eze Catering', 450), 'starter', 'NGN', on(-352), { address: '12 Okpara Avenue, Enugu, Nigeria', keeper: 'Chidi, who runs your kitchen', missed: 12 });
  number(ngozi, 3, on(-330));
  const old = proof(ngozi, 'review', { words: 'I sleep better. The questions I got at 11 PM are answered, and I read them in the morning.', bought: PACKAGE_NAMES.starter.name, where: ['site'] }, 200);
  step(ngozi, 'proofYes', { proof: old, on: on(-199), words: 'Yes, you may show this', kept: 'WhatsApp, the same day' }, 199); step(ngozi, 'proofShown', { proof: old, review: 'made-up-review' }, 198); step(ngozi, 'proofDown', { proof: old, on: on(-2) }, 2);

  const come = (name: string, business: string, days: number, by?: Body) => { const lead = make(name, business, days); lead.stage = 'qualifying'; if (by) step(lead, 'sentBy', by, days); return lead; };
  const tunde = come('Tunde Alabi', 'Alabi Joinery', 4, { name: 'Esi Boateng', card: esi.id, kind: 'client', named: true });
  const kemi = come('Kemi Oni', 'Kemi’s Kitchen', 20, { name: 'Bola Sanni, their accountant', kind: 'partner' }); step(kemi, 'sentThanks', { on: on(-18) }, 18);
  const halima = come('Halima Yusuf', 'Halima Events', 1);
  for (const [lead, first] of [[esi, 'Instagram'], [laura, 'Google'], [ngozi, 'WhatsApp']] as const) lead.source = { first, latest: first };
  // One free audit, given for an honest review that hasn't been asked for yet.
  const omar = make('Omar Nasser', 'Riyadh Aligner Clinic', 20), at = iso(now - 12 * DAY); omar.stage = 'won'; omar.pathway = 'dental'; omar.source = { first: 'Event', latest: 'Event' };
  dealStep(omar, 'deal', { service: 'audit-free' }, now - 15 * DAY); Object.assign(omar.deal!, { path: 'dental', agreedAt: at, signedAt: at, wonAt: at, called: FREE_AUDIT, plan: { ...omar.deal!.plan, ready: on(-3) } });
  return [esi, laura, ngozi, tunde, kemi, halima, omar];
}
