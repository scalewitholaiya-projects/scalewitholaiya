// Proposals, quotations and agreements: what they say, when each one goes, and what happens on a yes or a signature.
// No secrets and no internet here, so the practice page runs exactly the same steps as the real one.
import { agreement, agreementTitle, choices, freeAudit, type Choice } from '../../content/agreements.ts';
import { rowsFor } from '../../content/paper-words.ts';
import { CARE, careFits, careFor, careRange, OUR_AGREE, PEN_YES, SIGNER, SIGN_LINE, SMALL, paperKind, proposal, smallOf, quotation, yesNote, type Block, type Build, type Facts, type QuoteFacts } from '../../content/papers.ts';
import { careName, mid } from '../../content/names.ts';
import { KIT_DAYS, bringsBranding, isKit } from '../../content/brand-kits.ts';
import { canThree, checkedFirst, isBuild, isFree, nameFor } from '../../content/sales.ts';
import { iso, log, move } from './card.ts';
import { Refused, dateText, dealOf, dealStep, isDay, live, nairaText, offOf, priceOf, saleName, split, stageValues, toNaira, valueCheck } from './deal.ts';
import { DAY, lagosDay } from './score.ts';
import type { Deal, Lead, Money, OneSale, Paper, PaperClient, PaperKind, PaperPlan, PaperRef, Signature } from './types.ts';

type Body = Record<string, any>;
const text = (v: unknown, most = 200) => (typeof v === 'string' ? v.replace(/\s+\n/g, '\n').trim().slice(0, most) : '');
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
/** On paper, dollars always show their cents. */
export const exact = (n: number, c: Money) => (c === 'USD' ? `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : nairaText(n));
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/;

/** Days a client has to read and sign, from the day the agreement goes. */
export const SIGN_DAYS = 14;
export const NAMES: Record<PaperKind, string> = { proposal: 'Proposal', quotation: 'Quotation', agreement: 'Service agreement' };
const SHORT: Record<PaperKind, string> = { proposal: 'P', quotation: 'Q', agreement: 'A' };
export const paperNo = (kind: PaperKind, year: string, n: number) => `SWO-${SHORT[kind]}-${year}-${String(n).padStart(3, '0')}`;

// ---------- the details, with what the card already knows ----------

export type Client = Required<Omit<PaperClient, 'rc'>> & { rc?: string };
export function clientOf(lead: Lead): Client {
  const c = lead.deal?.client ?? {}, b = lead.deal?.billTo ?? {};
  return { legal: c.legal ?? b.business ?? lead.business.name ?? '', ...(c.rc && { rc: c.rc }), address: c.address ?? b.address ?? '', signer: c.signer ?? b.name ?? lead.name, role: c.role ?? lead.role ?? '', email: c.email ?? b.email ?? lead.email };
}
const WEEKS: Record<string, number> = { starter: 21, smaller: 21, accelerator: 42, 'site-crm': 56 };
/** His own words first, then the call sheet, then the usual words from the approved papers. */
export function planOf(lead: Lead): PaperPlan {
  const d = dealOf(structuredClone(lead)), p = d.plan ?? {}, small = smallOf(d.service, d.path);
  return {
    told: d.sheet.words, fit: d.sheet.fit, access: 'website, WhatsApp Business and calendar', holders: d.service === 'smaller' ? 'Google (lead list and calendar) and WhatsApp Business' : 'Google (lead list and calendar), WhatsApp Business, and the AI service that writes replies',
    ...(d.service === 'site-crm' && { access: 'web address, email and calendar', holders: 'Google (database and calendar), and the email service that sends your messages', tools: 'the hosting and the email service' }),
    ...(d.startOn && WEEKS[d.service ?? ''] && { handover: plus(d.startOn, WEEKS[d.service!]) }), ...(d.startOn && isKit(d.service) && { ready: plus(d.startOn, KIT_DAYS[d.service]) }), ...(small && { ...(small.work && { work: small.work }), ...(small.not && { not: small.not }) }), ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined)),
  };
}
/** Fourteen days, as in the approved proposal, unless he chose a day that hasn't passed. */
export const holdsOf = (d: Pick<Deal, 'holdsUntil'>, now = Date.now()) => (d.holdsUntil && d.holdsUntil > lagosDay(now) ? d.holdsUntil : plus(lagosDay(now), 14));

const smallCare = (path: Deal['path']) => `a bigger care plan, because ${mid(careName('light', path))} is only for ${mid(nameFor('starter', path)!)} and ${mid(nameFor('smaller', path)!)}`;
export interface Draft { missing: string[]; kind: PaperKind; /** The parts of a build's agreement, and which ones he took out. */ parts?: Choice[]; made: { free?: boolean;  kind: PaperKind; no: string; title: string; date: string; to: Paper['to']; blocks: Block[]; note?: string[] }[] }
const months = (n: number) => (n < 1 ? 'less than a month' : `about ${Math.round(n)} ${Math.round(n) === 1 ? 'month' : 'months'}`);
const num = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
const share = (rate: number) => (rate >= 0.95 ? 'nearly everyone' : rate > 0.55 ? `about ${Math.round(rate * 10)} in 10` : `about 1 in ${Math.round(1 / rate)}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What a quotation comes to, with the travel and anything else we charge for that day. */
export const smallTotal = (d: Pick<OneSale, 'service'>, price: number, p?: PaperPlan) => (SMALL[d.service ?? '']?.travel ? Math.round((price + (p?.travelFor && p.travelCost || 0) + (p?.extraFor && p.extraCost || 0)) * 100) / 100 : price);
/** Fills the approved papers in from the card. "missing" names what he still has to add before they can go. */
export function draw(lead: Lead, no: (kind: PaperKind) => string = (k) => paperNo(k, lagosDay(Date.now()).slice(0, 4), 0).replace('000', '···'), now = Date.now()): Draft {
  const d = dealOf(structuredClone(lead)), c = clientOf(lead), p = planOf(lead), s = d.sheet;
  const service = d.service ?? '', free = isFree(service), dental = d.path === 'dental', kind = paperKind(service), today = lagosDay(now), build = isBuild(service), big = service === 'transformation';
  const price = priceOf(d), cur: Money = d.currency ?? 'USD', naira = cur === 'NGN', m = (n: number) => exact(n, cur);
  const missing: string[] = [];
  const want = (ok: unknown, what: string) => { if (!ok) missing.push(what); };
  want(d.path, 'which pathway they’re on: a dental practice, or another business'); want(service, 'the service'); want(d.currency, 'where the client is'); want(price !== undefined && (price || free), naira && d.price ? 'the naira price' : 'the price');
  want(!naira || !d.naira || d.naira.on >= plus(today, -7), 'a fresh naira price, because the one here is more than a week old');
  want(c.signer, 'the name of the person who signs'); want(EMAIL.test(c.email), 'a correct email address');
  const client = { ...c, legal: c.legal || c.signer }, to = { legal: client.legal, name: c.signer, role: c.role, email: c.email };
  const holds = dateText(holdsOf(d, now)), date = dateText(today);
  const made: Draft['made'] = [];
  const cheaper = offOf(d), offer = cheaper && { list: m(cheaper.list), saved: m(cheaper.saved), why: cheaper.why };
  const add = (k: PaperKind, n: string, blocks: Block[], note?: string[]) => made.push({ kind: k, no: n, title: free ? FREE_TITLE : k === 'agreement' ? agreementTitle(d.path) : NAMES[k], date: today, to, ...(free && { free }), blocks, ...(note && { note }) });

  if (free) {
    const n = no('agreement'), what = smallOf(service, d.path)!;
    want(dental, 'a dental practice. The free audits are only for those'); want(c.legal, 'the practice’s full legal name'); want(c.address, 'their address and country'); want(c.role, 'the role of the person who signs');
    want(p.ready, 'the day the report is due'); want(p.not, 'what isn’t included');
    add('agreement', n, freeAudit({ no: n, date, client, holds, ready: isDay(p.ready) ? dateText(p.ready) : p.ready ?? '…', what: what.what!, not: (p.not ?? '').replace(/\.$/, '') }));
    return { missing, kind, made };
  }

  if (!build) {
    const under = d.past.find((x) => isBuild(x.service) && x.signedAt), monthly = service === 'care', care = careFor(p.care, d.path);
    if (monthly) { want(under, 'a signed agreement for a build. Monthly Care joins that one'); want(care, 'the Monthly Care plan'); want(d.startOn, 'the day the first month starts');
      want(!care || !under || careFits(p.care, under.service), smallCare(d.path));
      want(!care || d.price === undefined || inRange(p.care!, d.price), `the right price: ${care?.name} is ${care && careRange(p.care!)} a month`); }
    else if (service) {
      if (SMALL[service]?.job) want(p.job, 'a short name for the job');
      want(p.work, 'the work, in a sentence or two'); want(p.ready, SMALL[service]?.ready ?? 'when it’s ready'); want(p.not, 'what isn’t included');
      if (SMALL[service]?.job) want(p.done, 'how you’ll both know it’s finished');
      if (SMALL[service]?.site) want(p.siteBy, 'the day the free website is ready');
      if (SMALL[service]?.site || SMALL[service]?.own) { want(p.hosting, 'what a web address and hosting cost a year'); }
      if (SMALL[service]?.travel) { want(!p.travelCost === !p.travelFor, 'both the travel and what it costs'); want(!p.extraCost === !p.extraFor, 'both the other cost and its amount'); }
    }
    const travel = p.travelFor && p.travelCost ? { what: p.travelFor, amount: m(p.travelCost) } : undefined;
    const extra = SMALL[service]?.travel && p.extraFor && p.extraCost ? { what: p.extraFor, amount: m(p.extraCost) } : undefined;
    const n = no('quotation');
    const f: QuoteFacts = {
      no: n, date, service, ...(d.path && { path: d.path }), serviceName: saleName({ service, plan: p, path: d.path }), naira, client, price: m(price ?? 0), ...(travel && { travel }), ...(extra && { extra }), total: m(smallTotal(d, price ?? 0, p)), holds, ...(p.buy && { tools: p.buy.replace(/\.$/, '') }), hosting: p.hosting ? m(p.hosting) : '…', ...(bringsBranding(service, d.price, p.job) && { brand: true }),
      ...(SMALL[service]?.job && { done: (p.done ?? '…').replace(/\.$/, ''), ...(under?.signedAt && { after: dateText(lagosDay(under.signedAt)) }) }),
      work: p.work ?? '', ...(offer && { offer }), ...((SMALL[service]?.own || SMALL[service]?.kit) && d.leftOut && { out: d.leftOut.replace(/\.$/, '') }), ...(checkedFirst(service) && price !== undefined && { parts: split(d).map((x, i): [string, string, string] => [['First half', 'Second half'][i], ['Before the work starts', `When you’ve checked your ${checkedFirst(service)}, before we hand it over`][i], m(x.amount)]) }),
      ready: isDay(p.ready) ? dateText(p.ready) : p.ready ?? '', not: (p.not ?? '').replace(/\.$/, ''), ...(p.siteBy && isDay(p.siteBy) && { siteBy: dateText(p.siteBy) }),
      ...(monthly && care && { care: { name: care.name, price: m(price ?? 0), rows: care.rows, ...(under?.path === 'general' && under.plan?.cut?.includes('care') && !under.plan.care && { bare: true }), under: under?.signedAt ? dateText(lagosDay(under.signedAt)) : '', start: d.startOn ? dateText(d.startOn) : '' } }),
    };
    if (service && (!monthly || care)) add('quotation', n, quotation(f), yesNote(f));
    return { missing, kind: 'quotation', made };
  }

  want(c.legal, 'the client’s full legal name'); want(c.address, 'their address and country'); want(c.role, 'the role of the person who signs');
  want(p.told, 'what they told you, in two or three sentences'); want(s.software, 'the software cost a month'); want(p.tools, 'the software they’ll need, and what each one costs');
  want(p.access, 'what you need access to'); want(p.keeper, 'who will look after the system'); want(p.holders, `the services that hold their ${dental ? 'patients' : 'customers'}’ details`);
  want(d.startOn, 'the day the work can start'); want(!d.startOn || (p.handover && p.handover > d.startOn), 'a handover date after the start');
  if (big) { want(p.departments, 'the departments'); want(p.assistants, 'what each assistant does'); want(p.systems, 'the systems you’ll connect'); want(p.app, 'what the simple app does'); want([0, 1, 2, 3].every((i) => p.when?.[i]), 'when each of the four stages happens'); }
  if (p.care) want(careFits(p.care, service), smallCare(d.path));
  if (p.care) want(CARE[p.care] && p.carePrice, 'the price of the Monthly Care plan');

  const v = valueCheck(s, price), off = d.auditOff ? Math.min(d.auditOff, price ?? 0) : 0;
  const three = Boolean(d.three && canThree(service));
  const names = big || three ? ['First part, 40%', 'Second part, 30%', 'Third part, 30%'] : ['First half', 'Second half'];
  const when = big ? ['Before the work starts', 'When the first department passes your tests', 'When everything passes your tests, before final handover'] : three ? ['Before the work starts', 'When stage 2 is finished and we’ve told you in writing', 'When it passes your tests, before final handover'] : ['Before the work starts', 'When it passes your tests, before final handover'];
  const care = careFor(p.care, d.path), carePrice = p.carePrice && (naira ? (d.naira ? toNaira(p.carePrice, d.naira.rate) : 0) : p.carePrice);
  const first = no('proposal');
  const f: Facts = {
    no: first, date, service, ...(d.path && { path: d.path }), ...(!dental && p.cut?.length && { cut: p.cut }), ...(!dental && p.extra && { extra: p.extra }), serviceName: saleName({ service, path: d.path }), naira, client, total: m(price ?? 0), ...(off && { off: m(off), left: m(Math.round(((price ?? 0) - off) * 100) / 100) }), ...(d.leftOut && { out: d.leftOut.replace(/\.$/, '') }), ...(offer && { offer }),
    ...(three && { three }), ...(bringsBranding(service, d.price) && { brand: true }), parts: split(d).map((x, i) => [`${names[i]}${i === 0 && off ? ', less the audit' : ''}`, when[i], m(x.amount)]), stages: stageValues(d).map(m),
    priced: d.naira ? dateText(d.naira.on) : date, holds, start: d.startOn ? dateText(d.startOn) : '…', handover: p.handover ? dateText(p.handover) : '…', told: p.told ?? '…', ...(p.fit && { fit: p.fit }),
    numbers: v ? rowsFor(d.path, [['Enquiries in a month', `About ${num(s.enquiries!)}`], ['People who never hear from you a second time', `About ${num(s.missed!)}`], ['How many buy when you do follow up', cap(share(v.rate))], ['What an average customer is worth', m(s.worth!)],
      ['What slips away in a month', `About ${m(Math.round(v.month))}: ${num(s.missed!)} people, ${share(v.rate)} ${dental ? 'books' : 'buys'}, so about ${num(v.jobs)} ${dental ? (v.jobs === 1 ? 'patient' : 'patients') : v.jobs === 1 ? 'sale' : 'sales'} at ${m(s.worth!)}`]]) : [],
    guess: s.guess, ...(v?.months && v.carefulMonths && { back: `If it won back everything that slips away, it would earn back its price in ${months(v.months)}. If it won back only half, ${months(v.carefulMonths)}.` }),
    software: s.software !== undefined ? m(s.software) : '…', tools: p.tools ?? '…', access: p.access ?? '…', keeper: p.keeper ?? '…', holders: p.holders ?? '…',
    departments: p.departments ?? '…', assistants: p.assistants ?? '…', systems: p.systems ?? '…', app: p.app ?? '…', ...(big && p.when && { when: p.when }),
    ...(care && carePrice && { care: { name: care.name, price: m(carePrice), rows: care.rows } }),
  };
  add('proposal', first, proposal(f));
  add('agreement', no('agreement'), agreement(f, { no: first, date, blocks: proposal(f, true) }));
  return { missing, kind, made, parts: choices(f) };
}
/** What a paper on a card is called in the lists. */
export const nameOf = (lead: Pick<Lead, 'deal'>, r: PaperRef) => (r.kind === 'agreement' && isFree((lead.deal ? [lead.deal, ...lead.deal.past] : []).find((s) => refsOf(s).includes(r))?.service) ? FREE_TITLE : NAMES[r.kind]);
/** How many free audits are signed, or wait for a signature. A sale he took back or lost doesn't count. */
export const freeGiven = (leads: Lead[]) => leads.flatMap((l) => (l.deal ? [l.deal, ...l.deal.past] : [])).filter((s) => isFree(s.service) && !s.lost && (s.signedAt || refsOf(s).some((r) => !r.stopped))).length;
export const FREE_TITLE = 'Free audit agreement';
export const freeFull = (given: number, most: number) => `You’ve given ${given} free ${given === 1 ? 'audit' : 'audits'}, and ${most} is the number you set. Change it under Proposals, Settings, or offer the paid audit.`;

// ---------- saving the details ----------

const inRange = (plan: string, usd: number) => usd >= CARE[plan].low && !(CARE[plan].high && usd > CARE[plan].high);
export function savePlan(lead: Lead, b: Body): void {
  const d = dealOf(lead);
  if (live(d)) throw new Refused('These papers have gone out, so their details can’t change. Take them back first.');
  const c: Body = b.client ?? {}, p: Body = b.plan ?? {};
  const put = (o: Body, k: string, v: unknown) => { if (v === '' || v === undefined || (Array.isArray(v) && !v.some(Boolean))) delete o[k]; else o[k] = v; };
  d.client ??= {}; d.plan ??= {};
  for (const [k, most] of [['legal', 160], ['rc', 80], ['address', 300], ['signer', 80], ['role', 80], ['email', 254]] as const) if (k in c) put(d.client, k, text(c[k], most));
  if (d.client.email && !EMAIL.test(d.client.email)) throw new Refused('Please check the email address.');
  for (const [k, most] of [['told', 1500], ['fit', 1000], ['tools', 500], ['access', 300], ['keeper', 120], ['holders', 500], ['departments', 300], ['assistants', 400], ['systems', 300], ['app', 300], ['work', 1000], ['ready', 200], ['not', 500], ['travelFor', 300], ['extraFor', 200], ['buy', 400], ['job', 90], ['done', 400], ['extra', 2000]] as const) if (k in p) put(d.plan, k, text(p[k], most));
  for (const k of ['handover', 'siteBy'] as const) if (k in p) { if (p[k] && !isDay(p[k])) throw new Refused('Please choose a date.'); put(d.plan, k, p[k]); }
  if ('care' in p) { if (p.care && !Object.hasOwn(CARE, p.care)) throw new Refused('Please choose a plan from the list.'); put(d.plan, 'care', p.care); if (!p.care) delete d.plan.carePrice; }
  for (const k of ['carePrice', 'travelCost', 'extraCost', 'hosting', 'hours'] as const) if (k in p) { const n = p[k] === '' ? undefined : Number(p[k]); if (n !== undefined && !(n >= 0 && n < 1e9)) throw new Refused('Please check that number.'); put(d.plan, k, n || undefined); }
  if (d.plan.care && d.plan.carePrice) {
    if (!inRange(d.plan.care, d.plan.carePrice)) throw new Refused(`${careName(d.plan.care as 'light', d.path)} is ${careRange(d.plan.care)} a month.`);
  }
  if ('cut' in p) put(d.plan, 'cut', (Array.isArray(p.cut) ? p.cut : []).filter((k: unknown) => typeof k === 'string' && /^\w{2,20}$/.test(k)).slice(0, 20));
  if ('when' in p) put(d.plan, 'when', (Array.isArray(p.when) ? p.when : []).slice(0, 4).map((x: unknown) => text(x, 40)));
}

// ---------- the steps ----------

export type Hash = (text: string) => string;
export type PaperTake = (kind: PaperKind, year: string) => number;
export const refsOf = (d?: OneSale) => d?.papers ?? [];
/** Finds a paper on any sale of this card. */
export function findRef(lead: Lead, is: (r: PaperRef) => boolean): { ref: PaperRef; sale: number; now: boolean } | undefined {
  const d = lead.deal;
  if (!d) return undefined;
  for (const s of [d, ...d.past]) { const ref = refsOf(s).find(is); if (ref) return { ref, sale: s.sale, now: s === d }; }
  return undefined;
}
export type PaperState = 'waits' | 'open' | 'late' | 'agreed' | 'signed' | 'stopped' | 'replaced';
export function paperState(lead: Pick<Lead, 'stage'>, r: PaperRef, now = Date.now()): PaperState {
  if (r.signed) return 'signed';
  if (r.replacedBy) return 'replaced';
  if (r.stopped) return 'stopped';
  if (r.yes) return 'agreed';
  if (['stop', 'lost', 'notfit'].includes(lead.stage)) return 'stopped';
  if (r.waits) return 'waits';
  return r.until && r.until < lagosDay(now) ? 'late' : 'open';
}

/** Makes the papers for this sale, exactly as they will stay. For a build, Ismail signs the agreement here, himself. */
export function sendPapers(lead: Lead, b: Body, how: Pick<Signature, 'how' | 'email' | 'ip' | 'agent'>, take: PaperTake, hash: Hash, now = Date.now()): Paper[] {
  const d = dealOf(lead), year = lagosDay(now).slice(0, 4);
  if (lead.stage === 'stop') throw new Refused('They asked you to stop. Move the card out of Do not contact first, if they contacted you.');
  if (refsOf(d).some((r) => r.signed) || (refsOf(d).some((r) => r.yes && !r.stopped && r.kind === 'quotation'))) throw new Refused('They already agreed to these. Start another sale for something new.');
  if (['won', 'lost', 'notfit'].includes(lead.stage)) throw new Refused('This sale is finished. Start another sale first.');
  if (d.payments.some((p) => p.sale === d.sale && p.status !== 'cancelled')) throw new Refused('An invoice for this sale has gone out already. Cancel it first.');
  const old = refsOf(d).filter((r) => !r.stopped);
  if (old.length && !b.again) throw new Refused('These papers have gone out already. Take them back first, or correct them and send new ones.');
  const check = draw(lead, undefined, now);
  if (check.missing.length) throw new Refused(`Still needed: ${check.missing.join(', ')}.`);
  if (check.kind !== 'quotation' && (!b.agree || text(b.name).toLowerCase() !== SIGNER.name.toLowerCase())) throw new Refused(`Type your full name, ${SIGNER.name}, and tick the box to sign the agreement.`);

  if (old.length) takeBack(lead, now);
  const holds = holdsOf(d, now);
  dealStep(lead, 'proposalSent', { holdsUntil: holds }, now);
  const made = draw(lead, (k) => paperNo(k, year, take(k, year)), now).made;
  d.papers ??= [];
  const papers = made.map(({ blocks, note, ...m }): Paper => {
    const id = crypto.randomUUID(), words = JSON.stringify({ ...m, blocks, ...(note && { note }) }), print = hash(words);
    const ours: Signature | undefined = m.kind === 'agreement' ? { name: SIGNER.name, role: SIGNER.role, ...how, at: iso(now), words: OUR_AGREE, hash: print } : undefined;
    d.papers!.push({ id, key: crypto.randomUUID().replace(/-/g, ''), kind: m.kind, no: m.no, date: m.date, to: { name: m.to.name, email: m.to.email }, ...(m.kind === 'agreement' && check.kind === 'proposal' ? { waits: true } : { until: holds }), tries: 1 });
    return { id, card: lead.id, sale: d.sale, ...m, text: words, hash: print, madeAt: iso(now), ...(ours && { ours }) };
  });
  for (const r of old) r.replacedBy = d.papers.find((x) => x.kind === (r.kind === 'agreement' ? 'agreement' : check.kind))?.no;
  // Invoices use the same details, unless he chose someone else for them.
  const c = clientOf(lead);
  d.billTo = { name: c.signer, ...(c.legal && c.legal !== c.signer && { business: c.legal }), ...(c.address && { address: c.address }), email: c.email, ...d.billTo };
  const p = planOf(lead);
  const more = check.kind === 'quotation' && SMALL[d.service!]?.travel ? ([[p.travelFor, p.travelCost], [p.extraFor, p.extraCost]] as const).flatMap(([what, each]) => (what && each ? [{ what, each, many: 1 }] : [])) : [];
  if (more.length) d.edits = { ...d.edits, 0: { ...d.edits?.[0], lines: [{ what: saleName(d), each: priceOf(d)!, many: 1 }, ...more] } };
  if (check.kind === 'agreement') { d.paperAt = iso(now); log(lead, 'change', `You signed agreement ${made[0].no}. It went to ${made[0].to.name}`, iso(now)); }
  if (check.kind === 'proposal') log(lead, 'change', `You signed agreement ${made[1].no}. It goes to ${made[1].to.name} when they say yes`, iso(now));
  return papers;
}

const last = (lead: Lead, kind: PaperKind) => refsOf(lead.deal).filter((r) => r.kind === kind && !r.stopped && !r.replacedBy).at(-1);
/** The agreement goes out now. Its days to sign start today. */
function letGo(lead: Lead, now: number): void {
  const a = last(lead, 'agreement');
  if (!a?.waits) return;
  delete a.waits; a.until = plus(lagosDay(now), SIGN_DAYS);
  dealStep(lead, 'paperSent', {}, now);
}
const answerable = (lead: Lead, ref: PaperRef, now: number) => {
  const s = paperState(lead, ref, now);
  if (s !== 'open') throw new Refused(s === 'late' ? 'The date on this page has passed. Message Ismail, and he’ll send you a new one.' : 'This page can’t be answered any more. Message Ismail if that’s a surprise.');
};
/** They pressed “Yes, go ahead”. */
export function sayYes(lead: Lead, ref: PaperRef, paper: Paper, by: Signature, now = Date.now()): void {
  if (ref.kind === 'agreement') throw new Refused('An agreement needs a signature.');
  answerable(lead, ref, now);
  paper.yes = by; ref.yes = { name: by.name, at: by.at }; delete ref.pen;
  log(lead, 'reply', `${by.name} said yes to ${ref.kind} ${ref.no} online`, iso(now));
  agreed(lead, ref, now);
}
function agreed(lead: Lead, ref: PaperRef, now: number): void {
  dealStep(lead, 'agreed', {}, now);
  if (ref.kind === 'proposal') letGo(lead, now);
  // Monthly Care joins an agreement they already signed, so their yes is all it needs.
  else if (lead.deal!.service === 'care') { lead.deal!.paperAt = iso(now); dealStep(lead, 'signed', {}, now); }
  lead.lastActivityAt = iso(now);
}
export function signPaper(lead: Lead, ref: PaperRef, paper: Paper, by: Signature, now = Date.now()): void {
  if (ref.kind !== 'agreement' || !paper.ours) throw new Refused('This isn’t an agreement.');
  answerable(lead, ref, now);
  if (by.hash !== paper.hash || paper.ours.hash !== paper.hash) throw new Refused('This page has changed since you opened it. Load it again before you sign.');
  paper.theirs = by; delete paper.code;
  ref.signed = { name: by.name, at: by.at, ticks: by.ticks ?? {} }; delete ref.pen;
  log(lead, 'reply', `${by.name} signed agreement ${ref.no} online`, iso(now));
  signedBy(lead, by, now);
}
function signedBy(lead: Lead, by: Signature, now: number): void {
  if (by.ticks?.care) log(lead, 'note', 'They ticked Monthly Care. After handover, start another sale for it', iso(now));
  // A free audit has no proposal before it, so the signature is the yes too.
  if (isFree(lead.deal?.service)) dealStep(lead, 'agreed', {}, now);
  dealStep(lead, 'signed', {}, now);
  lead.lastActivityAt = iso(now);
}

// ---------- signing on paper ----------

/** Names count as the same without accents, dots and capital letters. */
export const plainName = (v: string) => v.normalize('NFD').replace(/[\p{M}.’'-]/gu, '').replace(/\s+/g, ' ').toLowerCase().trim();
/** They would rather sign by hand. The paper copy goes to them, and signing online stays possible. */
export function wantPaper(lead: Lead, ref: PaperRef, by: 'them' | 'you', now = Date.now()): void | false {
  if (ref.kind === 'proposal') throw new Refused('A proposal needs no signature. The agreement after it can be signed on paper.');
  if (ref.waits) throw new Refused('The agreement goes once they say yes to the proposal. Then they can choose paper.');
  answerable(lead, ref, now);
  if (ref.pen) return false;
  ref.pen = { at: iso(now), by };
  log(lead, by === 'them' ? 'reply' : 'change', `${by === 'them' ? `${ref.to.name} chose to sign ${ref.no} on paper` : `You chose paper for ${ref.no}, because they asked for it`}`, iso(now));
  if (by === 'them') lead.lastActivityAt = iso(now);
}
/** A scan or photos of the signed copy came. Nothing counts yet: Ismail looks at it first. */
export function scanCame(lead: Lead, ref: PaperRef, by: 'them' | 'you', now = Date.now()): void {
  ref.pen = { at: iso(now), by, tried: iso(now), ...ref.pen, sent: iso(now) };
  log(lead, by === 'them' ? 'reply' : 'change', by === 'them' ? `${ref.to.name} sent a signed copy of ${ref.no}. Check it` : `Added the signed copy of ${ref.no}`, iso(now));
  if (by === 'them') lead.lastActivityAt = iso(now);
}
export const CAME: Record<string, string> = { scan: 'as a scan or photos', paper: 'as the paper itself' };
/** Ismail has the paper with their handwriting on it, has checked it, and records it. Everything then follows as it does online. */
export function recordPen(lead: Lead, ref: PaperRef, paper: Paper, b: Body, who: { email: string }, now = Date.now()): void {
  const state = paperState(lead, ref, now), quote = ref.kind === 'quotation', today = lagosDay(now);
  if (ref.kind === 'proposal' || !['open', 'late'].includes(state)) throw new Refused('Only an agreement or a quotation that waits for a signature can be recorded.');
  if (plainName(text(b.name, 80)) !== plainName(paper.to.name)) throw new Refused(`This one is for ${paper.to.name} to sign. If someone else signed, take it back and send a new one in their name.`);
  const right = (v: unknown, what: string) => { if (!isDay(v) || v > today || v < ref.date) throw new Refused(`Check the day ${what} signed. It can’t be before ${dateText(ref.date)} or after today.`); return v; };
  const on = right(b.on, 'they');
  if (!Object.hasOwn(CAME, b.came)) throw new Refused('Choose how the signed copy reached you.');
  if (b.came === 'scan' && !paper.scan) throw new Refused('Add the scan or photos first, so they’re kept with the record.');
  if (b.checked !== true) throw new Refused('Please check the signed copy first, then tick the box.');
  const mine = b.mine && !quote ? right(b.mine, 'you') : undefined, files = paper.scan?.files;
  const items = blocksOf(paper).flatMap((x) => (x.t === 'ticks' ? x.items : [])), ticks = Object.fromEntries(items.map(({ key }) => [key, b.ticks?.[key] === true]));
  const by: Signature = {
    name: paper.to.name, role: paper.to.role, email: paper.to.email, at: iso(now), hash: paper.hash, pen: { on, ...(files && { files }) }, ...(!quote && { ticks }),
    how: `Signed a printed copy by hand and dated it ${dateText(on)}. It came back ${CAME[b.came]}. ${SIGNER.name} checked it and recorded it, signed in to the company’s own admin as ${who.email}`,
    words: quote ? [PEN_YES, ...noteOf(paper)].join(' ') : signLine(paper),
  };
  ref.pen ??= { at: iso(now), by: 'you' };
  log(lead, 'reply', `${by.name} signed ${ref.kind} ${ref.no} on paper, dated ${dateText(on)}`, iso(now));
  if (quote) { paper.yes = by; ref.yes = { name: by.name, at: by.at, by: 'paper' }; agreed(lead, ref, now); return; }
  if (mine && paper.ours) paper.ours.pen = { on: mine };
  paper.theirs = by; delete paper.code;
  ref.signed = { name: by.name, at: by.at, ticks, pen: on };
  signedBy(lead, by, now);
}
/** The words above the signatures, as they stand on this paper. */
export const signLine = (paper: Paper) => { const b = blocksOf(paper), at = b.findIndex((x) => x.t === 'sign'), x = b[at - 1]; return x?.t === 'p' ? x.text : SIGN_LINE; };
/** Closes everything that isn't signed. The client's link says so. */
export function takeBack(lead: Lead, now = Date.now()): void {
  const d = dealOf(lead), open = refsOf(d).filter((r) => !r.stopped && !r.signed);
  if (refsOf(d).some((r) => r.signed && !r.stopped)) throw new Refused('This agreement is signed, so it can’t be taken back here. The part of it about stopping says how either of you can stop.');
  if (!open.length) throw new Refused('There’s nothing to take back.');
  if (d.payments.some((p) => p.sale === d.sale && p.status !== 'cancelled')) throw new Refused('An invoice for this sale has gone out already. Cancel it first.');
  for (const r of open) r.stopped = iso(now);
  delete d.agreedAt; delete d.paperAt; if (d.service === 'care') delete d.signedAt;
  log(lead, 'change', `Took back ${open.map((r) => r.no).join(' and ')}`, iso(now));
  if (['proposal', 'agreed'].includes(lead.stage)) { move(lead, 'deciding', iso(now)); delete lead.next; }
}
/** More days to answer, for a date that is close or has passed. */
export function moreDays(lead: Lead, ref: PaperRef, b: Body, now = Date.now()): void {
  if (!isDay(b.until) || b.until <= lagosDay(now)) throw new Refused('Choose a day after today.');
  if (!['open', 'late'].includes(paperState(lead, ref, now))) throw new Refused('Only a paper that waits for an answer can get more days.');
  ref.until = b.until;
  log(lead, 'change', `${NAMES[ref.kind]} ${ref.no} can be answered until ${dateText(b.until)}`, iso(now));
}
/** What a button for papers sent by hand does to the online ones. */
export function byHand(lead: Lead, action: string, now = Date.now()): void {
  const p = last(lead, 'proposal') ?? last(lead, 'quotation');
  if (action === 'agreed' && p && !p.yes) { p.yes = { name: p.to.name, at: iso(now), by: 'you' }; letGo(lead, now); }
  if (action === 'signed') for (const r of refsOf(lead.deal)) if (r.kind === 'agreement' && !r.signed && !r.stopped) { r.stopped = iso(now); log(lead, 'change', `Closed the online agreement ${r.no}, because they signed another way`, iso(now)); }
}

// ---------- the emails that are due ----------

/** Papers that should go now and haven't been handed to the email service. Marks them, so nobody else sends them too. */
export function claimMail(lead: Lead, now = Date.now()): { ref: PaperRef; what: 'paper' | 'copies' | 'print' } | undefined {
  for (const s of lead.deal ? [lead.deal, ...lead.deal.past] : []) for (const r of refsOf(s)) {
    if (!r.tried && !r.waits && ['open', 'agreed'].includes(paperState(lead, r, now)) && !r.yes) { r.tried = iso(now); return { ref: r, what: 'paper' }; }
    if (r.pen && !r.pen.tried && !r.signed && !r.yes && paperState(lead, r, now) === 'open') { r.pen.tried = iso(now); return { ref: r, what: 'print' }; }
    if (r.signed && !r.signed.copies) { r.signed.copies = { tried: iso(now) }; return { ref: r, what: 'copies' }; }
  }
  return undefined;
}

// ---------- what a client sees ----------

/** The page shows who signed, when and how. The internet address and browser stay in the record. */
const shown = ({ ip: _ip, agent: _agent, pen, ...rest }: Signature): Signature => ({ ...rest, ...(pen && { pen: { on: pen.on } }) });
export type PaperView = { state: 'gone' | 'error' } | {
  state: PaperState | 'draft'; kind: PaperKind; no: string; title: string; date: string; to: Paper['to']; blocks: Block[]; hash: string; until?: string;
  /** What a yes means, for a quotation. */
  note?: string[]; free?: boolean; pen?: { at: string; sent?: string };
  ours?: Signature; yes?: { name: string; at: string }; theirs?: Signature; ticks?: Record<string, boolean>;
  /** Where to go next: the agreement after a yes, the invoice after that, or the paper that took this one's place. */
  next?: { agreement?: string; invoice?: string; replaced?: string };
};
export const blocksOf = (paper: Paper): Block[] => JSON.parse(paper.text).blocks;
export const noteOf = (paper: Paper): string[] => JSON.parse(paper.text).note ?? [];
export function paperView(lead: Lead, ref: PaperRef, paper: Paper, now = Date.now()): PaperView {
  const d = lead.deal!, sale = [d, ...d.past].find((s) => refsOf(s).includes(ref))!;
  const state = paperState(lead, ref, now), at = (r?: PaperRef) => (r && !r.waits ? `/papers/${lead.id}/${r.key}` : undefined);
  const agree = refsOf(sale).filter((r) => r.kind === 'agreement' && !r.stopped).at(-1), bill = d.payments.find((p) => p.sale === sale.sale && p.bill && p.status !== 'cancelled');
  return {
    state, kind: ref.kind, no: ref.no, title: paper.title, ...(paper.free && { free: true }), date: paper.date, to: paper.to, blocks: blocksOf(paper), hash: paper.hash, ...(ref.until && { until: ref.until }), ...(noteOf(paper).length && { note: noteOf(paper) }), ...(ref.pen && { pen: { at: ref.pen.at, ...(ref.pen.sent && { sent: ref.pen.sent }) } }),
    ...(paper.ours && { ours: shown(paper.ours) }), ...(ref.yes && { yes: ref.yes }), ...(paper.theirs && { theirs: shown(paper.theirs), ticks: paper.theirs.ticks }),
    next: { ...(ref.kind === 'proposal' && ref.yes && at(agree) && { agreement: at(agree) }), ...((ref.signed || (ref.kind === 'quotation' && ref.yes)) && bill && { invoice: `/invoice/${lead.id}/${bill.key}` }),
      ...(ref.replacedBy && { replaced: at(refsOf(sale).find((r) => r.no === ref.replacedBy)) }) },
  };
}
/** A look before anything goes. */
export function previewPaper(lead: Lead, kind: PaperKind, now = Date.now()): { view: PaperView; missing: string[] } {
  const d = draw(lead, undefined, now), m = d.made.find((x) => x.kind === kind) ?? d.made[0];
  if (!m) throw new Refused(`Still needed: ${d.missing.join(', ')}.`);
  return { missing: d.missing, view: { state: 'draft', kind: m.kind, no: m.no, title: m.title, ...(m.free && { free: true }), date: m.date, to: m.to, blocks: m.blocks, ...(m.note && { note: m.note }), hash: '', ...((m.kind !== 'agreement' || m.free) && { until: holdsOf(dealOf(lead), now) }) } };
}

/** Everything on all cards, newest first, for the papers page. */
export interface PaperRow { lead: Lead; ref: PaperRef; sale: OneSale & { sale: number }; state: PaperState }
export const paperRows = (leads: Lead[], now = Date.now()): PaperRow[] => leads.flatMap((lead) => (lead.deal ? [lead.deal, ...lead.deal.past] : []).flatMap((sale) => refsOf(sale).map((ref) => ({ lead, ref, sale, state: paperState(lead, ref, now) })))).sort((a, b) => b.ref.date.localeCompare(a.ref.date) || b.ref.no.localeCompare(a.ref.no));

export type { Build };
