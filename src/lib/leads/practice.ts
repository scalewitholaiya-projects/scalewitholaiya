// Made-up people for the practice page. None of them exist. Dates are counted from today, so the page always looks current.
import type { Pathway } from '../../content/pathways.ts';
import { putBrand } from '../brand/card.ts';
import { iso, log, refresh } from './card.ts';
import { dealStep, markPaid, wroteTo } from './deal.ts';
import { DAY } from './score.ts';
import { TRADE_NAMES } from '../../../tools/free-tools/src/lost-customer-check/data.v1.ts';
import { check, isTrade, pathwayOf, type Answers as CheckAnswers, type Headline } from '../../../tools/free-tools/src/lost-patient-check/model.ts';
import { checkSummary, wordsFor } from './check.ts';
import { TOOL_NAMES, type Lead, type Tool } from './types.ts';

/** Which pathway a made-up business is on. Real cards never guess it: see pathway.ts. */
export const madeUpPath = (business: string): Pathway => (/dental|ortho|smile|clinic/i.test(business) ? 'dental' : 'general');
/** Made up. The real rate comes from the Central Bank of Nigeria. */
export const PRACTICE_RATE = (now = Date.now()) => ({ rate: 1400, date: iso(now).slice(0, 10) });

/** Made-up sales, run through the same steps Ismail presses, so the practice page can't show something the real one doesn't do. */
function practiceSales(now: number, make: (name: string, days: number, tools: Tool[], more: Partial<Lead>) => Omit<Lead, 'stopKey'>) {
  const day = (days: number) => iso(now + days * DAY).slice(0, 10);
  const sale = (name: string, business: string, days: number, answers: Lead['answers'], steps: [string, Record<string, unknown>, number][]) => {
    const held = { event: 'made-up', start: iso(now - days * DAY), end: iso(now - days * DAY + 1_200_000), status: 'held' as const };
    const lead = make(name, days + 2, ['assessment'], { business: { name: business }, pathway: madeUpPath(business), contact: 'talk', answeredAt: iso(now - (days + 2) * DAY), stage: 'held', call: held, answers }) as Lead;
    log(lead, 'call', 'The Growth Call took place', iso(now - days * DAY));
    for (const [action, body, ago] of steps) (action === 'wrote' ? wroteTo : (l: Lead, b: object, t: number) => dealStep(l, action, b, t))(lead, body, now - ago * DAY);
    return lead;
  };
  const numbers = { enquiries: 40, bought: 7, worth: 280_000, missed: 12, words: 'We forget to write a second time, so people go quiet.', fix: 'Write a date beside every open enquiry', fit: 'You already get enquiries, and the second message is what’s missing.', limit: 'It won’t bring new enquiries', software: 70_000 };
  const build = { team: '11-50', problem: 'followup', often: 'weekly', timing: '30days', decides: 'together', help: 'build' } as Lead['answers'];
  const won = sale('Zara', 'Zara Dental', 12, { ...build, what: 'Dental clinic' }, [
    ['sheet', { sheet: numbers }, 12], ['deal', { service: 'starter', currency: 'NGN', startOn: day(4) }, 12], ['naira', PRACTICE_RATE(now - 12 * DAY), 12], ['scoping', {}, 12], ['proposalSent', { holdsUntil: day(3) }, 11],
    ['doubt', { key: 'before' }, 9], ['agreed', {}, 6], ['payNew', { what: 'First half of the Never-Closed Front Desk', amount: 2_249_800, part: 0, number: 'SWO-2027-000', due: day(-5) }, 6], ['signed', {}, 5],
  ]);
  markPaid(won, won.deal!.payments[0].id, { at: iso(now - 0.3 * DAY), ref: 'made-up-reference', amount: 2_249_800, how: 'paystack' }, iso(now - 0.3 * DAY));
  refresh(won, now);
  return [
    sale('Ade', 'Ade Logistics', 4, { ...build, what: 'Deliveries in Lagos' }, [['sheet', { sheet: numbers }, 4], ['deal', { service: 'starter', currency: 'NGN', startOn: day(12) }, 4], ['naira', PRACTICE_RATE(now - 4 * DAY), 4], ['scoping', {}, 4], ['proposalSent', { holdsUntil: day(11) }, 3], ['wrote', { by: 'email', text: 'Did the proposal open properly?', followUp: true }, 2]]),
    sale('Fatima', 'Fatima Fabrics', 7, { ...build, what: 'Fabric shop' }, [['deal', { service: 'accelerator', currency: 'USD' }, 7], ['scoping', {}, 7], ['proposalSent', { holdsUntil: day(8) }, 5], ['doubt', { key: 'price' }, 0.5], ['doubt', { key: 'partner' }, 0.5]]),
    won,
    sale('Peter', 'Peter Print Shop', 10, { ...build, what: 'Printing' }, [['deal', { service: 'starter', currency: 'USD' }, 10], ['scoping', {}, 10], ['proposalSent', { holdsUntil: day(6) }, 9], ['doubt', { key: 'someone' }, 6], ['lost', { reason: 'other', words: 'My nephew will do it.' }, 5]]),
    sale('Halima', 'Halima Events', 6, { ...build, what: 'Event planning' }, [['doubt', { key: 'budget' }, 6], ['later', { on: day(45), why: 'After the wedding season' }, 6]]),
  ];
}

export function practiceLeads(now = Date.now()): Omit<Lead, 'stopKey'>[] {
  const ago = (days: number) => iso(now - days * DAY);
  const make = (name: string, days: number, tools: Tool[], more: Partial<Lead>, notes: [Lead['history'][number]['kind'], string, number][] = []): Omit<Lead, 'stopKey'> => {
    const first = TOOL_NAMES[tools[0]] ?? more.source?.first ?? 'WhatsApp';
    const lead = {
      id: name.toLowerCase(), name, email: `${name.toLowerCase()}@example.com`, business: {}, answers: {},
      tools: Object.fromEntries(tools.map((t) => [t, { startedAt: ago(days), finishedAt: ago(days) }])), source: { first, latest: first },
      may: more.contact ? { contact: { at: ago(days), wording: '“May Ismail contact you about these answers?” Yes (made up)' } } : {},
      stage: 'new', stageAt: ago(days), readiness: {}, checks: { problem: false, number: false, decider: false, realistic: false }, sent: {}, followUps: 0,
      lastActivityAt: ago(days), createdAt: ago(days), updatedAt: ago(days), history: tools.map((t) => ({ at: ago(days), kind: 'tool', text: `Finished ${TOOL_NAMES[t]}` })), ...more,
    } as unknown as Lead;
    for (const [kind, text, d] of notes) log(lead, kind, text, ago(d));
    refresh(lead, now);
    return lead;
  };
  const call = (days: number, status: 'booked' | 'held' = 'booked') => ({ event: 'made-up', start: iso(now + days * DAY), end: iso(now + days * DAY + 1_200_000), status });
  const tips = (days: number) => ({ tips: { at: ago(days), wording: '“Also email me practical AI tips. I can stop at any time.” (made up)' } });
  // Two made-up brands: one sent, one still being answered.
  const brand = (name: string, days: number, done: boolean, answers: Record<string, string | string[]>) => {
    const lead = make(name, days, [], { source: { first: 'Build My Brand', latest: 'Build My Brand' } }) as Lead;
    putBrand(lead, { name, email: lead.email, whatsapp: false, answers, done }, true, { id: `made-up-${name}`, key: '' }, ago(days));
    return lead;
  };
  // Two made-up businesses that did the Lost Customer Check, and three made-up practices that did the Lost Patient Check: one that fits a Growth Call, one too small for it, and one that loses almost nothing.
  const checked = (name: string, days: number, business: string, headline: Headline, answers: CheckAnswers, more: Partial<Lead> = {}) => make(name, days, [wordsFor(pathwayOf(answers)).TOOL], {
    business: { name: business, sector: isTrade(answers.sells) ? TRADE_NAMES[answers.sells] : 'Dental practice' }, phone: '+971000000000', pathway: pathwayOf(answers), check: { at: ago(days), pathway: pathwayOf(answers), headline, answers },
    may: { contact: { at: ago(days), wording: 'They asked for the five messages (made up)' }, whatsapp: { at: ago(days), wording: '“Ismail may also message me on WhatsApp about this.” (made up)' } },
    history: [{ at: ago(days), kind: 'answers', text: `Finished ${TOOL_NAMES[wordsFor(pathwayOf(answers)).TOOL]}\n${checkSummary(answers, check(answers))}` }], ...more });
  return [
    checked('Layla', 0.05, 'Palm Smile Dental', 'b', { sells: 'all', decides: 'me', asked: 64, booked: 11, worth: 6000, currency: 'AED', speed: 'hour', second: 18 }),
    checked('Omar', 1.4, 'Corniche Family Dental', 'a', { sells: 'braces', decides: 'me', asked: 9, booked: 3, worth: 900, currency: 'AED', speed: 'sameday', second: 2 }),
    checked('Huda', 2.2, 'Najd Orthodontics', 'b', { sells: 'aligners', decides: 'together', asked: 30, booked: 12, worth: 4500, currency: 'SAR', speed: 'minutes', second: 17 }),
    checked('Nadia', 0.4, 'Cedar Table Catering', 'a', { sells: 'food', decides: 'me', asked: 70, booked: 14, worth: 900, currency: 'USD', speed: 'depends', second: 20 }),
    checked('Yusuf', 1.7, 'Second Page Books', 'b', { sells: 'shop', decides: 'me', asked: 45, booked: 15, worth: 25, currency: 'GBP', speed: 'nextday', second: 6 }),
    brand('Zainab', 0.2, true, {
      brand: 'Sunbird Bakes', does: 'We bake celebration cakes for families in Ibadan.', stage: 'trading', offers: 'Celebration cakes\nCupcakes for school parties\nBaking classes on Saturdays',
      customer: 'A mother planning a birthday, two weeks ahead', where: 'Ibadan, and pickup in Lagos', why: 'The cakes look like the picture, and they arrive on time', say: 'Kind, careful, delicious', feel: ['Warm', 'Playful', 'Handmade'],
      meaning: 'A sunbird visits our garden every morning', never: 'Pink cupcakes with a cherry on top', have: ['Photos of my products or work'], love: ['orange', 'yellow', 'cream'], avoid: ['black'], symbols: 'The bird, if it can stay simple',
      places: ['WhatsApp', 'Instagram', 'Packaging'], items: ['Logo', 'Brand guide', 'Social media designs', 'Packaging and labels', 'Menu or price list'], tagline: 'write', timing: '30days', date: 'Our stall opens on 6 March', handles: '@sunbirdbakes on Instagram', registered: 'started', decides: 'me',
    }),
    brand('Bola', 1.1, false, { brand: 'Clearwell', does: 'Borehole drilling for homes and estates.', stage: 'rebrand', offers: 'Drilling, pumps and water treatment', customer: 'Landlords building a new house' }),
    make('Amina', 0.1, ['assessment'], { business: { name: 'Bright Rooms Cleaning', sector: 'Cleaning' }, contact: 'talk', answeredAt: ago(0.1), pointsNotice: { at: ago(0.1), version: 'v1, 29 December 2026' }, stage: 'qualifying', phone: '+2340000000001', may: { contact: { at: ago(0.1), wording: '“May Ismail contact you about these answers?” Yes, and I’d like to talk to him (made up)' }, whatsapp: { at: ago(0.1), wording: '“Ismail may also message me on WhatsApp about this.” (made up)' } }, answers: { what: 'Office cleaning in Lekki', team: '11-50', problem: 'followup', often: 'weekly', timing: '30days', decides: 'together', help: 'build' } }),
    make('Tunde', 3, ['offer', 'calculator'], { business: { name: 'Tunde Interiors', sector: 'Furniture' }, contact: 'talk', answeredAt: ago(3), stage: 'booked', call: call(0.15), answers: { what: 'Custom furniture', team: '3-10', problem: 'closing', often: 'daily', timing: '30days', decides: 'me', help: 'build' } }, [['call', 'Booked a Growth Call', 1]]),
    make('Daniel', 6, ['calculator', 'checklist'], { business: { name: 'Oak and Pine', sector: 'Furniture' }, contact: 'email', answeredAt: ago(6), stage: 'nurturing', may: tips(6), sent: { invite: ago(5), 'series-3': ago(3) }, answers: { what: 'Furniture online', team: '3-10', problem: 'followup', often: 'sometimes', timing: 'quarter', decides: 'me', help: 'teach' } }, [['email', 'Sent: Personal invitation. “Thank you for your answers”', 5], ['email', 'Sent: 14-day series, day 3. “What a simple list can change”', 3]]),
    make('Grace', 2, ['prompts'], {}),
    make('Kemi', 9, ['assessment'], { business: { name: 'Kemi’s Kitchen', sector: 'Food' }, contact: 'talk', answeredAt: ago(9), stage: 'held', call: call(-0.8, 'held'), readiness: { enquiries: true }, checks: { problem: true, number: true, decider: true, realistic: false }, answers: { what: 'Catering for events', team: '3-10', problem: 'replies', often: 'daily', timing: '30days', decides: 'me', help: 'build' } }, [['call', 'The Growth Call took place', 0.8], ['note', 'About 40 enquiries a month. Most arrive after 8 PM.', 0.7]]),
    make('Musa', 5, ['checklist'], { business: { sector: 'Property' }, contact: 'email', answeredAt: ago(5), stage: 'qualifying', repliedAt: ago(0.4), answers: { what: 'Property management', problem: 'time', help: 'unsure' } }, [['email', 'Sent: One question. “One question about your business”', 4], ['reply', 'They wrote back: “Probably in March, after the new units open.”', 0.4]]),
    make('Ruth', 40, ['diagnostic'], { business: { sector: 'Education' }, stage: 'nurturing', may: tips(40), answers: { problem: 'enquiries', often: 'unsure', timing: 'exploring', decides: 'other', help: 'self' } }),
    make('Sam', 20, ['offer'], { stage: 'stop', may: { tips: { ...tips(20).tips, stoppedAt: ago(12) } } }, [['stop', 'Stopped all emails with the link in an email', 12]]),
    ...practiceSales(now, make),
  ];
}
