// The project tracker's steps, Module 6. A project follows a signed agreement, and lives on the sale it belongs to.
// The same steps run on the practice page. Nothing here sends anything: the invoice goes through the sales step that was there already.
import { ANSWERS, ROUNDS, accountsFor, questionsFor, stepsFor, type StepKey } from '../../content/project.ts';
import { testsFor, type Build } from '../../content/papers.ts';
import type { Pathway } from '../../content/pathways.ts';
import { isBuild } from '../../content/sales.ts';
import { iso, log, refresh } from './card.ts';
import { Refused, dateText, dealOf, isDay, money, saleName } from './deal.ts';
import { clientOf, planOf } from './papers.ts';
import { lagosDay } from './score.ts';
import type { Deal, Lead, OneSale, Work, WorkTest } from './types.ts';
import { departmentsOf, planOfWork, testState, usualHolidays } from './work-plan.ts';

type Body = Record<string, any>;
const text = (v: unknown, most = 200) => (typeof v === 'string' ? v.replace(/\r/g, '').trim().slice(0, most) : '');
const day = (v: unknown, what: string) => { if (!isDay(v)) throw new Refused(`Please choose a date for ${what}.`); return v; };
const id = () => crypto.randomUUID().slice(0, 8);
const lastName = (s: string) => s.split(',')[0].trim();
const tests = (service: Build, dept: number, path?: Pathway): WorkTest[] => testsFor(service, path).map((t) => ({ id: id(), dept, text: t }));

/** What a new project knows already, from the signed papers and the call sheet. */
export function newWork(lead: Lead, sale: OneSale, now = Date.now()): Work {
  const service = sale.service as Build, plan = sale === lead.deal ? planOf(lead) : sale.plan ?? {}, s = lead.deal!.sheet, today = lagosDay(now);
  const start = sale.startOn && sale.startOn > lagosDay(sale.signedAt!) ? sale.startOn : today > lagosDay(sale.signedAt!) ? today : lagosDay(sale.signedAt!);
  const departments = service === 'transformation' ? departmentsOf(plan.departments) : [];
  const keeper = plan.keeper && lastName(plan.keeper);
  return {
    madeAt: iso(now), start, waited: 0, ...(sale.path && { path: sale.path }), decides: (sale.papers ?? []).find((p) => p.signed)?.signed!.name ?? clientOf(lead).signer, ...(keeper && { keeper, alerts: keeper }), holidays: usualHolidays(start, service === 'transformation' ? 300 : 120),
    departments: service === 'transformation' ? (departments.length ? departments : ['First department']) : [], live: [], dates: {},
    access: accountsFor(service).map(([account, role]) => ({ id: id(), account, owner: clientOf(lead).legal || lead.name, role })),
    answers: (ANSWERS[service] ? questionsFor(sale.path) : []).map(([topic, ask]) => ({ id: id(), topic, ask, state: 'waiting' })), changes: [], fixes: [],
    tests: service === 'transformation' ? (departments.length ? departments : ['']).flatMap((_, i) => tests(service, i, sale.path)) : tests(service, 0, sale.path),
    number: { what: sale.path === 'dental' ? 'Patients a month who ask about treatment and never hear from them a second time' : 'People a month who never hear from them a second time', ...(s.missed !== undefined && { before: s.missed, beforeOn: lagosDay(lead.call?.start ?? sale.signedAt!) }) },
  };
}

type List = 'access' | 'answers' | 'changes' | 'tests' | 'fixes';
const NAMES: Record<List, string> = { access: 'account', answers: 'answer', changes: 'change', tests: 'test', fixes: 'fix' };
const MOST = { access: 20, changes: 60, fixes: 60, tests: 120 };
/** What each box may hold. A date box holds a day or nothing, and a list box one of its own words. */
const FIELDS: Record<List, Record<string, number | 'day' | 'amount' | 'dept' | 'yes' | readonly string[]>> = {
  access: { account: 80, owner: 120, role: 160, two: ['yes', 'no'], given: 'day', removed: 'day' },
  answers: { topic: 30, ask: 200, answer: 900, state: ['waiting', 'approved', 'change'], by: 60, on: 'day' },
  changes: { on: 'day', what: 400, round: Object.keys(ROUNDS), price: 'amount', yes: 'day', done: 'day' },
  tests: { text: 240, ours: 'day', result: ['pass', 'fail'], on: 'day', note: 400, again: ['pass', 'fail'], againOn: 'day', skip: 'yes' },
  fixes: { on: 'day', what: 400, part: ['yes', 'no'], dept: 'dept', began: 'day', fixed: 'day' },
};
function fill(row: Body, list: List, set: Body, work: Work): void {
  for (const [key, rule] of Object.entries(FIELDS[list])) {
    if (!(key in set)) continue;
    const v = set[key];
    if (v === '' || v === null || v === undefined || v === false) { delete row[key]; continue; }
    if (rule === 'day') row[key] = day(v, 'that');
    else if (rule === 'yes') row[key] = true;
    else if (rule === 'amount') { const n = Number(v); if (!Number.isFinite(n) || n < 0 || n > 1e10) throw new Refused('Please check that price.'); row[key] = Math.round(n * 100) / 100; }
    else if (rule === 'dept') { const n = Number(v); if (!Number.isInteger(n) || !work.departments[n]) throw new Refused('Choose one of the departments.'); row[key] = n; }
    else if (typeof rule === 'number') { const t = text(v, rule); if (t) row[key] = t; else delete row[key]; }
    else { if (!rule.includes(v)) throw new Refused('Please choose one from the list.'); row[key] = v; }
  }
}
/** A password must never be kept here, and people do paste them in a hurry. */
const SECRET = /\b(pass ?word|passcode|pin|api ?key|secret|recovery (code|phrase))\b\s*(is|:|=)/i;

const saleOf = (deal: Deal, n?: number): OneSale & { sale: number } => { const s = n === undefined || n === deal.sale ? deal : deal.past.find((p) => p.sale === n); if (!s) throw new Refused('That sale is not on this card.'); return s; };
const workOf = (deal: Deal, b: Body) => { const sale = saleOf(deal, b.sale); if (!sale.work) throw new Refused('That project hasn’t started yet.'); return { sale, work: sale.work, service: sale.service as Build }; };

export const WORK_ACTIONS: Record<string, (lead: Lead, deal: Deal, b: Body, now: number) => void> = {
  /** Only a signed build has a project. Everything the papers already say is filled in. */
  workStart(lead, deal, b, now) {
    const sale = saleOf(deal, b.sale);
    if (!isBuild(sale.service)) throw new Refused('Only a build has a project. A session, a workshop or an audit needs none.');
    if (!sale.signedAt) throw new Refused('A project starts from a signed agreement, and this one isn’t signed yet.');
    if (sale.work) throw new Refused('Their project has started already.');
    sale.work = newWork(lead, sale, now);
    // Opening the project is the handover from sales, so the card no longer asks for it.
    if (sale === deal && lead.stage === 'won') { deal.handedOver ??= iso(now); if (!lead.next?.own) delete lead.next; }
    log(lead, 'change', `Started the project for ${saleName(sale)}`, iso(now));
  },
  workSet(_lead, deal, b) {
    const { work, service } = workOf(deal, b), c: Body = b.set ?? {};
    if ('start' in c) work.start = day(c.start, 'the start');
    if ('waited' in c) { const n = Number(c.waited || 0); if (!Number.isInteger(n) || n < 0 || n > 250) throw new Refused('Write the working days as a whole number.'); work.waited = n; }
    for (const key of ['decides', 'keeper', 'alerts'] as const) if (key in c) { const v = text(c[key], 80); if (v) work[key] = v; else delete work[key]; }
    if ('holidayAdd' in c) { const d = day(c.holidayAdd, 'the holiday'); if (!work.holidays.includes(d)) work.holidays = [...work.holidays, d].sort().slice(0, 40); }
    if ('holidayDrop' in c) work.holidays = work.holidays.filter((d) => d !== c.holidayDrop);
    if ('department' in c && service === 'transformation') {
      const { at, name } = c.department ?? {}, given = text(name, 60);
      if (!Number.isInteger(at) || at < 0 || at > 2 || at > work.departments.length || !given) throw new Refused(`${saleName(workOf(deal, b).sale)} has up to three departments, each with a name.`);
      if (at === work.departments.length) work.tests.push(...tests(service, at, work.path));
      work.departments[at] = given;
    }
    if ('live' in c && service === 'transformation') { const { at, on } = c.live ?? {}; if (!work.departments[at]) throw new Refused('Choose one of the departments.'); for (let i = 0; i < at; i++) work.live[i] ??= ''; work.live[at] = on ? day(on, 'when it went live') : ''; }
    if (c.number) {
      const n = c.number;
      if ('what' in n) work.number.what = text(n.what, 160) || work.number.what;
      for (const key of ['before', 'now'] as const) if (key in n) { if (n[key] === '' || n[key] === null) delete work.number[key]; else { const v = Number(n[key]); if (!Number.isFinite(v) || Math.abs(v) > 1e9) throw new Refused('Please check that number.'); work.number[key] = v; } }
      for (const key of ['beforeOn', 'nowOn'] as const) if (key in n) { if (n[key]) work.number[key] = day(n[key], 'the count'); else delete work.number[key]; }
    }
  },
  /** A date typed over the plan, the day a step was finished, or the day they were told in writing. */
  workDate(lead, deal, b, now) {
    const { work, service, sale } = workOf(deal, b), step = stepsFor(service, work.path).find((s) => s.key === b.step), today = lagosDay(now);
    if (!step) throw new Refused('That step is not in this project.');
    const had = work.dates[step.key as StepKey] ?? {}, d = { ...had };
    for (const key of ['plan', 'done', 'told'] as const) if (key in b) {
      if (!b[key]) { delete d[key]; if (key === 'done') delete d.told; continue; }
      const v = day(b[key], 'that');
      if (key !== 'plan' && v > today) throw new Refused('That day has not come yet.');
      if (key === 'told' && !d.done) throw new Refused('Write the day it was finished first.');
      d[key] = v;
    }
    if (d.told && d.done && d.told < d.done) throw new Refused('They can’t have been told before it was finished.');
    if (step.key === 'two' && had.told && !d.told && sale.three && sale.reached?.[1]) throw new Refused('Their second payment followed from this. Take that back on the card first.');
    work.dates = { ...work.dates, [step.key]: d };
    if (d.done && !had.done) log(lead, 'change', `Finished: ${step.name}`, iso(now));
    if (d.told && !had.told) log(lead, 'message', `Told them in writing: ${step.name} is finished`, iso(now));
  },
  /** Adds a row, or changes the boxes that were sent. */
  workRow(lead, deal, b, now) {
    const { work, service, sale } = workOf(deal, b), list = b.list as List;
    if (!Object.hasOwn(FIELDS, list ?? '')) throw new Refused('That list is not in this project.');
    const set: Body = b.set ?? {}, rows = work[list] as Body[], today = lagosDay(now);
    if (Object.values(set).some((v) => typeof v === 'string' && SECRET.test(v))) throw new Refused('That looks like a password or a key. Please never write one here. Ask them to add you to the account instead.');
    let row = rows.find((r) => r.id === b.row);
    if (b.row && !row) throw new Refused(`That ${NAMES[list]} is no longer there.`);
    const fresh = !row;
    if (!row) {
      if (list === 'answers' && rows.length >= ANSWERS[service]) throw new Refused(`Their package includes up to ${ANSWERS[service]} answers. More than that needs a quotation.`);
      if (list !== 'answers' && rows.length >= MOST[list]) throw new Refused('This list is full.');
      if (list === 'tests' && service !== 'transformation') throw new Refused('Their tests are the ones in the signed agreement, so none can be added.');
      row = { id: id(), ...(list === 'answers' && { state: 'waiting', topic: work.path === 'dental' ? 'Treatments' : 'Services' }), ...(['changes', 'fixes'].includes(list) && { on: today }), ...(list === 'changes' && { round: 'one' }) };
      if (list === 'tests') { const n = Number(b.dept); if (!work.departments[n]) throw new Refused('Choose one of the departments.'); row.dept = n; }
      rows.push(row);
    }
    if (list === 'tests' && ('text' in set || 'skip' in set) && service !== 'transformation') throw new Refused('Their tests are the ones in the signed agreement, so their words stay the same.');
    const before = { ...row };
    fill(row, list, set, work);
    const lost = ({ access: 'account', answers: 'ask', changes: 'what', tests: 'text', fixes: 'what' } as const)[list];
    if (!row[lost]) throw new Refused(`Please write the ${NAMES[list]} first.`);
    // The day fills itself in where he only pressed the result.
    if (list === 'answers' && row.state !== before.state) { if (row.state === 'approved') { if (!row.answer) throw new Refused('Write the answer before it’s approved.'); if (/\[[^\]]+\]/.test(`${row.ask} ${row.answer}`)) throw new Refused('Fill in the [brackets] before it’s approved.'); row.by ??= work.decides; row.on = set.on || today; } else { delete row.by; delete row.on; } }
    // New words need a new yes: an approved answer that changes goes back to the client.
    if (list === 'answers' && !('state' in set) && before.state === 'approved' && ('answer' in set || 'ask' in set)) { row.state = 'waiting'; delete row.by; delete row.on; }
    if (list === 'tests') {
      for (const [r, o] of [['result', 'on'], ['again', 'againOn']]) if (r in set) { if (row[r]) row[o] ??= today; else delete row[o]; }
      if (!row.result || row.result === 'pass') { delete row.again; delete row.againOn; }
      if (Object.keys(sale.reached ?? {}).some((k) => !(sale.three && k === '1')) && testState(row as WorkTest) !== 'passed' && testState(before as WorkTest) === 'passed') throw new Refused('Their tests are recorded as passed, and the invoice followed. Take that back on the card first.');
    }
    if (list === 'changes') { if (row.round !== 'extra') { delete row.price; delete row.yes; } else if (row.done && !row.yes) throw new Refused('Work outside the proposal starts only with their written yes. Write the day they said it first.'); if (row.yes && !before.yes) log(lead, 'reply', `They said yes in writing to an extra: ${row.what}${row.price ? `, ${money(row.price, deal.currency ?? 'USD')}` : ''}`, iso(now)); }
    if (list === 'fixes') { if (row.began && row.began < row.on) throw new Refused('You can’t have started before they told you.'); if (row.fixed && !row.began) row.began = row.fixed; if (row.fixed && row.fixed < row.began) throw new Refused('It can’t be fixed before you started.'); if (fresh) log(lead, 'reply', `They told you something needs fixing: ${row.what}`, iso(now)); }
    if (list === 'access' && row.removed && row.given && row.removed < row.given) throw new Refused('Access can’t end before it was given.');
  },
  workDrop(_lead, deal, b) {
    const { work, service } = workOf(deal, b), list = b.list as List;
    if (!Object.hasOwn(FIELDS, list ?? '')) throw new Refused('That list is not in this project.');
    if (list === 'tests' && service !== 'transformation') throw new Refused('Their tests are the ones in the signed agreement, so all of them stay.');
    if (list === 'access' && work.access.some((a) => a.id === b.row && a.given && !a.removed)) throw new Refused('You can still open that account. Write the day your access was removed first.');
    (work[list] as Body[]) = (work[list] as Body[]).filter((r) => r.id !== b.row);
  },
  /** One signed test sheet came back with every line passed, or we ran every test ourselves on one day. */
  workTests(lead, deal, b, now) {
    const { work } = workOf(deal, b), on = day(b.on, 'the tests'), dept = Number(b.dept ?? 0);
    if (on > lagosDay(now)) throw new Refused('That day has not come yet.');
    for (const t of work.tests) if (t.dept === dept && !t.skip) {
      if (b.who === 'us') t.ours ??= on;
      else if (testState(t) === 'waiting') { t.result = 'pass'; t.on = on; }
    }
    log(lead, 'change', b.who === 'us' ? `You ran every test yourself on ${dateText(on)}` : `They passed the tests on ${dateText(on)}`, iso(now));
  },
};

export function workStep(lead: Lead, action: string, b: Body, now = Date.now()): void {
  WORK_ACTIONS[action](lead, dealOf(lead), b, now);
  refresh(lead, now);
}
export { planOfWork };
