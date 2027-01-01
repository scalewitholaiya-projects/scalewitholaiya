// The business pages on the practice page: a small, made-up business. Every person, amount and hour here is invented,
// and each sale went through the same steps as a real one.
import type { Place } from '../../content/business.ts';
import { businessStep, mondayOf, type Docs } from './business.ts';
import { iso, log, refresh } from './card.ts';
import { dealStep } from './deal.ts';
import type { Take } from './invoice.ts';
import { practiceBuilds } from './practice-care.ts';
import { practiceDue } from './practice-invoices.ts';
import { DAY, lagosDay } from './score.ts';
import type { Billing, Lead, Tool } from './types.ts';
import { workStep } from './work.ts';

type Body = Record<string, any>;
type Make = (name: string, business: string, days: number) => Lead;

/** Made-up clients and leads for the last few months. */
export function practiceBusiness(make: Make, billing: Billing, take: Take, now = Date.now()): { leads: Lead[]; docs: Docs } {
  const on = (days: number) => lagosDay(now + days * DAY), from = (lead: Lead, place?: Place, first = 'Free tools') => { lead.source = { first, latest: first, ...(place && { place }) }; return lead; };
  const call = (lead: Lead, ago: number) => { log(lead, 'call', 'The Growth Call took place', iso(now - ago * DAY)); return lead; };
  const run = (lead: Lead, steps: [string, Body, number][]) => { for (const [action, body, ago] of steps) { dealStep(lead, action, body, now - ago * DAY); practiceDue(lead, billing, take, now - ago * DAY); } return lead; };
  const paid = (lead: Lead, ago: number) => { const p = lead.deal!.payments.filter((x) => x.status === 'open').at(-1); if (p) run(lead, [['payByHand', { pay: p.id, amount: p.amount, on: on(-ago), ref: 'Made-up transfer' }, ago]]); return lead; };
  const { cared } = practiceBuilds(billing, take, now);

  const laura = from(cared(make('Laura Hughes', 'Hughes Garden Rooms', 190), 'starter', 'USD', 'light', 100, 3, 9, { address: '19 Mill Lane, Leeds, United Kingdom', keeper: 'Beth, your sales manager', missed: 9 }), 'youtube');
  const ngozi = from(cared(make('Ngozi Eze', 'Eze Catering', 170), 'starter', 'NGN', 'light', 100, 2, 11, { address: '12 Okpara Avenue, Enugu, Nigeria', keeper: 'Chidi, who runs your kitchen', missed: 12 }), 'whatsapp');
  // Short work: said yes to, paid, and done or waiting.
  const small = (name: string, business: string, service: string, currency: string, days: number, place: Place, pays = true) => {
    const lead = call(from(make(name, business, days), place), days - 2);
    run(lead, [['deal', { service, currency, startOn: on(3 - days + 9) }, days - 3], ...(currency === 'NGN' ? [['naira', { rate: 1400, date: on(3 - days) }, days - 3] as [string, Body, number]] : []), ['billTo', { address: 'A made-up address' }, days - 3], ['proposalSent', { holdsUntil: on(10 - days) }, days - 3], ['agreed', {}, days - 4]]);
    return pays ? paid(lead, Math.max(0, days - 6)) : lead;
  };
  const femi = small('Femi Ade', 'Ade Schools', 'workshop-online', 'USD', 50, 'event'), sarah = small('Sarah Cole', 'Cole and Co', 'audit', 'USD', 40, 'instagram'), musa = small('Musa Bello', 'Bello Motors', 'audit', 'NGN', 30, 'tiktok');
  const grace = small('Grace Obi', 'Obi Dental', 'workshop-online', 'USD', 12, 'direct'), tolu = small('Tolu Ajayi', 'Ajayi Law', 'session-online', 'USD', 9, 'tiktok'), ben = small('Ben Carter', 'Carter Homes', 'audit', 'USD', 16, 'instagram', false);
  // A first package that is being built.
  const zara = call(from(make('Zara Musa', 'Zara Dental', 34), 'advert'), 30);
  run(zara, [['deal', { service: 'starter', currency: 'NGN', startOn: on(-12) }, 28], ['naira', { rate: 1400, date: on(-28) }, 28], ['billTo', { address: 'A made-up address' }, 28], ['proposalSent', { holdsUntil: on(-14) }, 27], ['agreed', {}, 24], ['paperSent', {}, 24], ['signed', {}, 23]]);
  paid(zara, 18); workStep(zara, 'workStart', {}, now - 12 * DAY); workStep(zara, 'workDate', { step: 'one', done: on(-8), told: on(-8) }, now - 8 * DAY);

  const people: [string, string, number, Place | undefined, number?][] = [['Halima Yusuf', 'Halima Events', 1, 'tiktok'], ['Peter Udo', 'Udo Prints', 2, 'tiktok', 1], ['Ruth Ojo', 'Ojo Tutors', 3, 'instagram'], ['Sam Lawal', 'Lawal Foods', 4, 'tiktok', 2], ['Ada Nwosu', 'Nwosu Fabrics', 5, 'whatsapp'], ['Layla Haddad', 'Haddad Orthodontics', 6, 'advert', 4], ['Mary Etim', 'Etim Dental Clinic', 7, 'direct'], ['Yusuf Garba', 'Garba Farms', 8, 'youtube', 5], ['Joy Eke', 'Eke Beauty', 10, 'known'], ['Dan Price', 'Price Plumbing', 11, 'youtube', 8], ['Amaka Ike', 'Ike Interiors', 13, 'tiktok'], ['Bola Sule', 'Sule Travel', 15, undefined], ['Chris Hall', 'Hall Studios', 18, 'print'], ['Efe Oghene', 'Oghene Gas', 21, 'tiktok', 19], ['Ife Balogun', 'Balogun Homes', 24, 'newsletter'], ['Nneka Obi', 'Obi Skincare', 28, 'instagram', 25], ['Omar Saleh', 'Pearl Lane Dental', 1, 'advert'], ['Noura Aziz', 'Aziz Smile Studio', 12, 'direct', 9]];
  const others = people.map(([name, business, days, place, talked]) => { const lead = from(make(name, business, days), place); lead.stage = talked ? 'held' : 'qualifying'; if (talked !== undefined) call(lead, talked); lead.contact = 'talk'; lead.answers = days % 3 ? { often: 'weekly', timing: 'quarter', decides: 'me', help: 'teach' } as Lead['answers'] : { often: 'daily', timing: '30days', decides: 'me', help: 'build' } as Lead['answers']; refresh(lead, now); return lead; });

  const docs: Docs = {}, press = (action: string, body: Body, ago = 0) => { const { doc, change } = businessStep(action, body, now - ago * DAY); docs[doc] ??= {}; change(docs[doc]); };
  const work = (lead: Lead, list: [number, number][]) => { for (const [ago, hours] of list) press('hourAdd', { card: lead.id, sale: 1, min: hours * 60, on: on(-ago) }, ago); };
  work(laura, [[128, 9], [124, 12], [120, 14], [116, 11], [112, 8]]); work(ngozi, [[96, 10], [92, 13], [88, 15], [84, 14], [80, 9]]);
  work(femi, [[42, 5], [41, 4], [39, 3.5]]); work(sarah, [[33, 5], [31, 4]]); work(musa, [[22, 6], [20, 5]]); work(tolu, [[2, 2.5]]); work(zara, [[11, 5], [10, 4], [8, 3], [5, 4], [3, 3.5], [1, 3]]);
  for (const [lead, ago] of [[femi, 38], [sarah, 30], [musa, 19], [tolu, 2]] as const) press('jobSet', { card: lead.id, sale: 1, done: on(-ago) }, ago);
  for (const [ago, w, h] of [[0, 'content', 1], [1, 'winning', 1.5], [2, 'winning', 2], [3, 'running', 2], [4, 'content', 2.5], [6, 'winning', 2], [9, 'content', 3]] as const) press('hourAdd', { work: w, min: h * 60, on: on(-ago) }, ago);
  press('costAdd', { what: 'Video editing app', amount: 12.99, cur: 'USD', kind: 'tools', every: 'month', from: on(-87) }); press('costAdd', { what: 'Phone data', amount: 15000, cur: 'NGN', kind: 'office', every: 'month', from: on(-70) });
  press('costAdd', { what: 'Website assistant', amount: 6.4, cur: 'USD', kind: 'ai', every: 'once', from: on(-1), limit: 10 }); press('costAdd', { what: 'Advert for dentists', amount: 60, cur: 'USD', kind: 'winning', every: 'once', from: on(-6), place: 'advert', side: 'dental' });
  press('costAdd', { what: 'Company yearly return', amount: 10000, cur: 'NGN', kind: 'fees', every: 'year', from: on(-200) });
  const weeks: [number, number, number, number][] = [[0, 8200, 3100, 900], [7, 11400, 2800, 1200], [14, 6900, 3600, 700], [21, 9800, 2200, 1500], [28, 5200, 1900, 600]];
  for (const [ago, tiktok, instagram, youtube] of weeks) { const week = mondayOf(on(-ago)); press('weekViews', { week, views: { tiktok, instagram, youtube } }); docs[`taps-${week}`] = { tiktok: Math.round(tiktok / 95), instagram: Math.round(instagram / 80), youtube: Math.round(youtube / 40), whatsapp: 9 - ago / 7, newsletter: 6, print: ago === 21 ? 4 : 1 }; }
  press('copyMade', { records: 214 }, 9);
  // How they work: a few made-up reviews, decisions and checks.
  const friday = (ago: number, learned: string, jobs: string[]) => { const week = mondayOf(on(-ago)); press('review', { week, ticks: ['numbers', 'money', 'paid', 'clients', 'copy', 'jobs'], jobs, learned, done: true }, Math.min(ago, 3)); };
  friday(28, 'Two people asked the same question, so it goes on the website.', ['Write the answer']); friday(21, 'Audits take ten hours, and not eight.', ['Change the guess for audits']); friday(7, 'Reply before noon on Mondays, because weekend enquiries wait longest.', ['Finish stage 2 for Zara Dental', 'Film two videos']);
  press('decide', { chose: 'Two builds open at once, and never three', why: 'A third one makes all three late', on: on(-40), again: on(50) }, 40); press('decide', { chose: 'Show dollar prices to everyone', why: 'One price list is easier to keep right', on: on(-95), again: on(-3) }, 95);
  press('pageUsed', { key: 'numbers', by: 'Ismail' }, 6); press('pageUsed', { key: 'payment', by: 'Ismail' }, 9);
  press('checkSave', { what: 'Proposal for Zara Dental', piece: 'paper', ready: true, yes: ['same', 'sums', 'promise', 'facts', 'clear', 'works', 'private'], found: 1 }, 27); press('checkSave', { what: 'Audit report for Cole and Co', piece: 'report', ready: false, yes: ['same'], found: 3, fix: 'A sum doesn’t add up.' }, 31);
  // The content list: people who were filmed, and a post that is ready. The weeks themselves are the real plan.
  const film = (name: string, business: string, ago: number, shows: string[]) => { press('filmedAdd', { name, business, on: on(-ago), shows, signed: true }, ago); return docs.filmed.list.at(-1).id as string; };
  press('filmedSeen', { id: film('Bisi Ola', 'Ola Hair Studio', 9, ['face', 'name', 'business']) }, 7); film('Emeka Nduka', 'Nduka Phones', 2, ['face']);
  const down = film('Rita James', 'James Bakery', 30, ['face', 'name']); press('filmedSeen', { id: down }, 28); press('filmedAsk', { id: down }, 3);
  press('postStage', { id: '2027-01-04_1', stage: 'made' });
  // The two headlines of the Lost Patient Check, over the last weeks.
  for (const [ago, a, b] of [[0, 41, 44], [7, 58, 55], [14, 47, 52], [21, 33, 30]] as const) docs[`check-${mondayOf(on(-ago))}`] = Object.fromEntries((['a', 'b'] as const).flatMap((h) => { const n = h === 'a' ? a : b, keep = h === 'a' ? 0.4 : 0.52; return [[`${h}_seen`, n], [`${h}_started`, Math.round(n * keep)], [`${h}_number`, Math.round(n * keep * 0.8)]]; }));
  // The free tools they came through.
  const used: Tool[] = ['assessment', 'lost-patient-check', 'offer', 'lost-patient-check', 'website-check', 'lost-patient-check', 'lost-patient-check', 'prompts'];
  const fits = (lead: Lead, tool: Tool): Tool => (tool !== 'lost-patient-check' || lead.pathway === 'dental' ? (lead.pathway === 'dental' && tool === 'offer' ? 'lost-patient-check' : tool) : 'lost-customer-check');
  [...others, sarah, musa, grace, tolu, ben, zara].forEach((lead, i) => { const at = lead.createdAt, tool = fits(lead, used[i % used.length]), dental = lead.pathway === 'dental'; lead.tools = { [tool]: { startedAt: at, ...(i % 3 !== 1 && { finishedAt: at }) } }; if (['lost-patient-check', 'lost-customer-check'].includes(tool)) lead.check = { at, pathway: lead.pathway!, headline: i % 3 ? 'b' : 'a', answers: { sells: dental ? 'all' : 'beauty', decides: i % 4 ? 'me' : 'other', asked: 24 + i * 3, booked: 5 + (i % 4), worth: dental ? 6500 : 400, currency: dental ? 'AED' : 'USD', speed: 'nextday', second: 6 } }; else if (i % 2) lead.answeredAt = at; if (i % 4 === 3) lead.call = { event: `made-up-${i}`, start: at, end: at, status: 'held', bookedAt: at }; });
  // Businesses he has found, at every step.
  const many = (path: 'dental' | 'general', lines: string[], ago = 9) => press('prospectAdd', { path, many: lines.join('\n') }, ago);
  many('general', ['Bright Steps School | School | Bristol | brightsteps.example | Admissions are open, and parents are told to call', 'Glow House | Beauty | Leeds | glowhouse.example | Prices are only given by message', 'Oak Tree Academy | School | Bristol | oaktree.example | The enquiry form has no reply time', 'Harbour Homes | Property | Cardiff | Seen on their sign by the harbour | Six flats to let, one phone line', 'Green Gate School | School | Leeds | greengate.example | Open day on Saturday', 'Quiet Corner Books | Shop | Bath | quietcorner.example |']);
  many('dental', ['Pearl Lane Dental | Aligners | Jumeirah, Dubai | pearllane.example | Their aligner post has 14 price questions, and 9 have no answer', 'Cedar Smile Clinic | Implants | Al Olaya, Riyadh | cedarsmile.example | The form says we’ll call you, and gives no day', 'Marina Orthodontics | Braces | Dubai Marina | marinaortho.example | New braces offer, and comments are open', 'Blue Door Dental | Cosmetic work | Abu Dhabi | bluedoor.example | Replies to reviews, but not to questions']);
  press('prospectAdd', { name: 'Sunny Side Studio', trade: '', area: 'Dubai', page: 'sunnyside.example', saw: '' }, 20);
  const found = (name: string) => docs.prospects.list.find((p: { name: string }) => p.name === name).id;
  press('prospectChoose', { id: found('Oak Tree Academy'), reach: 'visit', next: on(0) }, 2); press('prospectChoose', { id: found('Harbour Homes'), reach: 'intro', by: 'Femi Ade', next: on(3) }, 1);
  press('prospectChoose', { id: found('Green Gate School'), reach: 'event', by: 'their open day', next: on(-8) }, 8); press('prospectMet', { id: found('Green Gate School'), how: 'event', on: on(-8) }, 8);
  press('prospectStop', { id: found('Quiet Corner Books') }, 4);
  press('prospectChoose', { id: found('Cedar Smile Clinic'), reach: 'email', next: on(0) }, 2); press('prospectChoose', { id: found('Marina Orthodontics'), reach: 'message', next: on(0) }, 1);
  press('prospectChoose', { id: found('Blue Door Dental'), reach: 'email', next: on(-4) }, 5); press('prospectMet', { id: found('Blue Door Dental'), how: 'email', on: on(-4) }, 4);
  docs.prospects.days = { [on(-20)]: { met: 2, general_met: 2 }, [on(-15)]: { met: 3, answered: 1, dental_met: 2, dental_answered: 1, general_met: 1 }, ...docs.prospects.days };
  // Two cards from before there were two sides. They wait under To sort.
  for (const lead of others) if (['Bola Sule', 'Chris Hall'].includes(lead.name)) { delete lead.pathway; delete lead.tools['lost-customer-check']; }
  return { leads: [laura, ngozi, femi, sarah, musa, grace, tolu, ben, zara, ...others], docs };
}
