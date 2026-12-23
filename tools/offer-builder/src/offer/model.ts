// The offer builder's rules. No screen code, and the clock is always passed in.
// The customer's page is built only from `open` answers. Everything else stays private.
import { parseDate } from '../dates.ts';
import { availability, capacity, clarity, economics, expectedCost, labour, LEVERS, market, nextFix, overheadVolume, plainNumber, rankSegments, remainder, remedyExposure, showMoney, suggestTestPrice, timing, toBp, toMinor, urgencyAllowed } from './core.ts';
import type { Economics, Flag, Span } from './core.ts';
import { CHECKS, DATES, LIMITS, SAFETY, DUTY_WORDS, EXCLUDE_WORDS, EXPRESS, FINAL_FIELDS, IDEAS, LEVER_NAMES, MODULES, MOMENTS, MUST_KEEP, NEXT_WORDS, PAY_WORDS, PLAYS, SCREENS, SCREEN_CHECKS, START_WORDS, TIME_UNITS, findModule, has } from './data.v1.ts';
import type { Field, Lever, Module, Row, V } from './data.v1.ts';
import { OWN, beliefLines, blocksFor, bonusLine, bonusesOf, easeLines, painsOf, promise, stackOf, strongNames, whoLine } from './engine.ts';
import { lintLine, numbersIn } from './lint.ts';
import type { Issue } from './lint.ts';
import { NICHES, TRADES } from './trades.v1.ts';

export type YesNo = 'yes' | 'no';
export interface Entry {
  /** The pasted words, kept as they were for comparing. */
  original: string;
  a: Row;
  lists: Record<string, Row[]>;
  /** The visitor's own yes or no for the 16 checks. */
  own: Record<string, YesNo>;
  before: Record<string, YesNo>;
  done: string[];
  skipped: string[];
  /** Hand-changed lines. An edit is dropped once the line it changed is different. */
  edits: Record<string, { from: string; text: string }>;
  /** The exact customer words the visitor said yes to. Any change ends the yes. */
  approved: string;
  approvedB: string;
  copies: string[];
}
export const emptyEntry = (): Entry => ({ original: '', a: {}, lists: {}, own: {}, before: {}, done: [], skipped: [], edits: {}, approved: '', approvedB: '', copies: [] });

// ---------- small word helpers ----------
export const val = (a: Row, id: string): string => (typeof a[id] === 'string' ? (a[id] as string).trim() : '');
export const vals = (a: Row, id: string): string[] => (Array.isArray(a[id]) ? (a[id] as string[]) : []);
const flat = (t: string) => t.replace(/\s+/g, ' ').trim();
/** Small first letter, unless the word is a name, "I" or capitals. */
export const lc = (t: string) => (/^(?:[A-Z][A-Z0-9]|I\b)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
export const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const bare = (t: string) => flat(t).replace(/[\s.;,]+$/, '');
export const sentence = (t: string) => { const v = cap(flat(t)); return !v || /[.!?…”"]$/.test(v) ? v : `${v}.`; };
export const listOf = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
export const titleCase = (t: string) => bare(t).split(' ').map((w, i) => (i && /^(a|an|and|the|for|of|to|in|on|with|or)$/i.test(w) ? w.toLowerCase() : cap(w))).join(' ');
export const wholeNumber = (v: string): number | null => (/^\d{1,9}$/.test(v.replace(/,/g, '').trim()) ? Number(v.replace(/,/g, '')) : null);

const HOURS: Record<string, number> = { hours: 1, 'working days': 24, 'calendar days': 24, weeks: 168 };
export function spanOf(a: Row, key: string, start = 'same'): Span | null {
  const n = wholeNumber(val(a, `${key}N`)), unit = val(a, `${key}U`);
  return n && TIME_UNITS.some((u) => u.value === unit) ? { n, unit, start } : null;
}
export const spanWords = (s: Span) => {
  const unit = s.unit === 'calendar days' ? 'days' : s.unit;
  return `${s.n} ${s.n === 1 ? unit.replace(/s$/, '') : unit}${s.unit === 'calendar days' ? ' (weekends included)' : ''}`;
};
const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const dateWords = (iso: string) => { const t = parseDate(iso); return t === null ? '' : longDate.format(t); };

/** What the customer can do afterwards, as a full sentence said to them. */
export function benefitSentence(q06: string): string {
  const t = flat(q06).replace(/^(now[, ]+)?(they|you|customers|people|clients)([’']ll| can| will| could)( now| be able to)* /i, '').replace(/^(now[, ]+)?(can|to) /i, '');
  // Already a sentence about something, such as "Every quote shows its owner".
  if (/^(every|each|the|their|your|no|nobody|everyone|all|it|there|nothing|things)\b/i.test(t)) return sentence(t.replace(/\btheir\b/g, 'your').replace(/^Their\b/, 'Your'));
  return t ? sentence(`You can ${lc(t).replace(/\btheir\b/g, 'your')}`) : '';
}

// ---------- checking answers ----------
const OPTIONAL = new Set(['q01', 'q04x', 'q08x', 'steps', 'contact', 'validUntil', 'item2', 'item3', 'seller', 'belief', 'faster', 'easier', 'myPain', 'evenIf', 'niche', 'worth', 'bonus', 'ideas', 'mix', 'moreGifts', 'safety', 'unseen', 'honest', 'leaveOut', 'yesRate']);
const COUNTS = /^(minTerm|.*N|m0[67][ab]|t03[abc]|e01steps|minutes|free|f07cap|f08n|items|days|rounds|help|scTotal|scBooked|f[uo]\d|offers|wins)$/;
const PERCENT = /^(f05|f06|f04use|claimUse|use)$/;
const TOO_WIDE = /^(everyone|everybody|anyone|anybody|all|all people|people|any ?one who.*|everything|we do everything|anything)\.?$/i;
const NOT_A_WIN = /\b(welcome|invoice|receipt|bill|log ?in|password|thank[- ]you|confirmation)\b/i;

/** What is wrong with one answer, in plain words, or nothing. */
export function fieldError(f: Field, a: Row, required: boolean): string {
  const v = a[f.id];
  if (['story', 'facts', 'mix', 'ladder'].includes(f.kind)) return '';
  if (f.kind === 'crowd') return required && ['cr1', 'cr2', 'cr3', 'cr4'].some((k) => !val(a, k)) ? 'Please answer all four. “I’m not sure” is fine.' : '';
  if (f.kind === 'worth') return ['worthCost', 'worthPaid'].some((k) => val(a, k) && plainNumber(val(a, k)) === null) ? 'Use a plain number, such as 1,200.' : '';
  if (f.kind === 'problems') return required && !blocksFor(a).some((b) => vals(a, 'problems').includes(b.id)) && !val(a, 'myPain') ? 'Tick at least one, or type your own below.' : '';
  if (f.kind === 'ideas' || f.kind === 'bonus') return '';
  if (f.kind === 'names') return required && !val(a, 'title') ? 'Tap a name, or type your own.' : '';
  if (f.kind === 'personal') return !val(a, 'personalUse') ? 'Please choose one.' : val(a, 'personalUse') === 'keep' && !val(a, 'personal') ? 'Type the moment, or choose to leave it out.' : '';
  if (f.kind === 'idea') return IDEAS[val(a, 'q10') || 'unsure'].line && required && !val(a, 'ideaUse') ? 'Please choose one.' : '';
  if (f.kind === 'duties') return dutiesOf(a).some((d) => !d.text || !d.who || (d.who !== 'keep' && !d.fits)) ? 'Please finish each one: what you need, and who does it.' : '';
  if (f.kind === 'group') {
    for (const p of f.parts!.filter((x) => x.show?.(a) ?? true)) {
      const t = val(a, p.id);
      if (!t) { if (required && !OPTIONAL.has(f.id) && !OPTIONAL.has(p.id)) return 'Please fill this in.'; continue; }
      if (p.type === 'num') {
        if (COUNTS.test(p.id) ? wholeNumber(t) === null : plainNumber(t) === null) return COUNTS.test(p.id) ? 'Use whole numbers only, such as 5.' : 'Use a plain number, such as 1,200 or 45.50.';
        if (PERCENT.test(p.id) && Number(plainNumber(t)) > 100) return 'This can’t be more than 100.';
        if (/^(q\d+|window|reply|deliv|try)N$/.test(p.id) && Number(t) < 1) return 'Use 1 or more.';
      }
      if (p.type === 'date' && parseDate(t) === null) return 'Please enter a date from 2000 to 2100.';
    }
    if (f.id === 'money') {
      if (val(a, 'currency') && !/^[A-Z]{3}$/i.test(val(a, 'currency'))) return 'Use the three letters for your money, such as NGN, GBP or USD.';
      if (val(a, 'price') && toMinor(val(a, 'price'), val(a, 'currency')) === null) return 'That amount doesn’t work with this money. Check the numbers after the dot.';
      if (val(a, 'price') && !Number(plainNumber(val(a, 'price')))) return 'Your price must be more than 0.';
      if (a.q16 === 'range' && val(a, 'price') && val(a, 'priceTo') && toMinor(val(a, 'priceTo'), 'USD')! <= toMinor(val(a, 'price'), 'USD')!) return 'The second price must be higher than the first.';
      if (a.q16 === 'recurring' && val(a, 'unit') && !['week', 'month', 'year'].includes(val(a, 'unit'))) return 'You said they pay again and again. Choose week, month or year.';
    }
    if (f.id === 'quick') {
      if (NOT_A_WIN.test(val(a, 'q19x'))) return 'That’s kind, but it isn’t useful to them yet. What is the first useful thing they get?';
      const s = spanOf(a, 'q19');
      if (s && s.n * HOURS[s.unit] > 72) return 'That’s longer than 72 hours. Pick something sooner, or change your answer above to “Nothing that early”.';
    }
    if (f.id === 'first' && NOT_A_WIN.test(val(a, 'q11'))) return 'That’s kind, but it isn’t useful to them yet. What is the first useful thing they get?';
    if (f.id === 'done') return timingProblem(a);
    if (['scn', 'scn2'].includes(f.id) && wholeNumber(val(a, 'scBooked')) !== null && wholeNumber(val(a, 'scTotal')) !== null && wholeNumber(val(a, 'scBooked'))! > wholeNumber(val(a, 'scTotal'))!) return 'More are taken than you have. Check the two numbers.';
    return '';
  }
  if (Array.isArray(v) ? !v.length : !val(a, f.id)) return required && !OPTIONAL.has(f.id) ? (f.kind === 'text' || f.kind === 'long' ? 'Please fill this in.' : f.kind === 'many' ? 'Please choose at least one.' : 'Please choose one.') : '';
  if (f.id === 'q03' && TOO_WIDE.test(val(a, 'q03'))) return 'Pick one kind of person to start with. You can still say yes to others.';
  if (f.id === 'label' && TOO_WIDE.test(val(a, 'label'))) return 'Pick one thing you sell. You can make another offer later.';
  return '';
}
export const shownFields = (fields: Field[], a: Row) => fields.filter((f) => f.show?.(a) ?? true);
export const screenErrors = (id: string, a: Row): Record<string, string> =>
  Object.fromEntries(shownFields(SCREENS.find((s) => s.id === id)!.fields, a).map((f) => [f.id, fieldError(f, a, true)]).filter(([, e]) => e));
export const moduleErrors = (m: Module, a: Row): Record<string, string> =>
  Object.fromEntries(shownFields(m.fields, a).map((f) => [f.id, fieldError(f, a, false)]).filter(([, e]) => e));
export const expressDone = (e: Entry) => SCREENS.slice(0, EXPRESS).every((s) => !Object.keys(screenErrors(s.id, e.a)).length);

function timingProblem(a: Row): string {
  const first = firstWin(a), done = a.q12 === 'time' ? spanOf(a, 'q12') : null;
  if (!first || !done) return '';
  const t = timing(first.span, done);
  return t.ok ? '' : /units/.test(t.why!) ? 'Use the same kind of time for the first thing and the finish, such as working days for both.' : 'The first useful thing comes after the finish. Check the two times.';
}
/** The first useful thing and its time. `sure` is false while it's only an idea. */
export function firstWin(a: Row): { what: string; span: Span; sure: boolean } | null {
  const early = !['', 'nothing', 'unsure'].includes(val(a, 'q19'));
  const quick = early && val(a, 'q19x') && !NOT_A_WIN.test(val(a, 'q19x')) ? spanOf(a, 'q19') : null;
  if (quick && a.q19have === 'yes') return { what: val(a, 'q19x'), span: quick, sure: true };
  const first = val(a, 'q11') && (!early || a.q19have === 'could') ? spanOf(a, 'q11') : null;
  if (first) return { what: val(a, 'q11'), span: first, sure: true };
  return quick ? { what: val(a, 'q19x'), span: quick, sure: false } : null;
}
export interface Duty { id: string; text: string; who: string; fits: string; locked: boolean }
export const dutiesOf = (a: Row): Duty[] => vals(a, 'q13').filter((d) => d in DUTY_WORDS).map((id) => {
  const locked = MUST_KEEP.includes(id);
  return { id, text: val(a, `dutyText-${id}`), who: locked ? 'keep' : val(a, `duty-${id}`), fits: val(a, `dutyIn-${id}`), locked };
});

// ---------- money ----------
export interface Costing {
  currency: string; labour: number | null; cost: number | null; missing: string[]; econ: Economics | null; price: number | null;
  capacity: number | null; sales: number | null; left: number | null; forecast: number | null;
  paid: { count: number; low: number; high: number; median: number | null; ignored: number };
  suggested: ReturnType<typeof suggestTestPrice> | null; trial: { price: number; econ: Economics } | null;
  exposure: ReturnType<typeof remedyExposure>; mismatch: boolean; extras: { row: Row; fits: boolean; why: string }[];
  levels: { row: Row; price: number | null; econ: Economics | null; total: number | null; more: number | null }[];
}
/** Rows with something in them. An opened but empty row is not an answer. */
const rows = (e: Entry, id: string) => (e.lists[id] ?? []).filter((r) => Object.values(r).some((v) => v.length));
export function costing(e: Entry): Costing {
  const a = e.a, currency = val(a, 'currency').toUpperCase() || 'USD';
  const money = (r: Row, id: string) => toMinor(val(r, id), currency);
  const missing: string[] = [];
  const work = rows(e, 'work').filter((r) => val(r, 'minutes') || val(r, 'hourly'));
  const pay = labour(work.map((r) => ({ minutes: wholeNumber(val(r, 'minutes')), hourlyMinor: money(r, 'hourly') })));
  if (!work.length || pay === null) missing.push('who does the work, how long it takes and what an hour costs');
  const direct = money(a, 'f03');
  if (direct === null) missing.push('your other costs for one sale (0 if none)');
  const fee = toBp(val(a, 'f05')), margin = toBp(val(a, 'f06'));
  if (fee === null) missing.push('card fees or commission (0 if none)');
  if (margin === null) missing.push('how much you want left from each 100');
  const sometimes: { useBp: number | null; costMinor: number | null }[] = [];
  if (val(a, 'f04cost') || val(a, 'f04use')) sometimes.push({ useBp: toBp(val(a, 'f04use')), costMinor: money(a, 'f04cost') });
  const kind = val(a, 'kind');
  if (kind && kind !== 'none' && val(a, 'claim')) sometimes.push({ useBp: toBp(val(a, 'claimUse')), costMinor: money(a, 'claim') });
  const odd = expectedCost(sometimes);
  if (odd === null) missing.push('how often your extras or promises get used');
  const price = ['fixed', 'from', 'range', 'recurring'].includes(val(a, 'q16')) ? money(a, 'price') : null;
  let cost = pay === null || direct === null || odd === null || !work.length ? null : pay + direct + odd;
  const run = (costMinor: number | null, priceMinor: number | null) => economics({ costMinor, feeBp: fee, marginBp: margin, priceMinor, zeroCostConfirmed: val(a, 'zero') === 'yes' });

  // Each extra must fit after the ones before it.
  const extras = rows(e, 'extras').map((row) => {
    const each = money(row, 'cost'), use = toBp(val(row, 'use')), extra = each === 0 ? 0 : expectedCost([{ useBp: use, costMinor: each }]);
    const no = !val(row, 'name') || !val(row, 'benefit') ? 'Say what it is and how it helps.' : row.core === 'yes' ? 'Your main offer fails without this, so it belongs in the main offer, not as an extra.'
      : row.exists !== 'yes' ? 'It isn’t ready yet.' : row.core !== 'no' ? 'Tell us if the main offer works without it.' : !row.supplier || row.supplier === 'maybe' ? 'Check who supplies it, and that they’ve agreed.'
        : extra === null ? 'Add what it costs you first.' : extra > 0 && (cost === null || price === null || run(cost + extra, price)?.status !== 'meets target') ? 'We can’t yet show that you can afford it.' : '';
    if (!no && cost !== null) cost += extra!;
    return { row, fits: !no, why: no };
  });

  const econ = run(cost, price);
  if (econ?.needsReview) missing.push('a yes that one sale really costs you nothing');
  const minutes = new Map<string, [number | null, number]>();
  for (const r of work) {
    const need = wholeNumber(val(r, 'minutes')) ?? 0;
    if (!need) continue;
    const name = val(r, 'f02').toLowerCase() || `row ${minutes.size}`, old = minutes.get(name);
    minutes.set(name, [old?.[0] ?? wholeNumber(val(r, 'free')), (old?.[1] ?? 0) + need]);
  }
  const cap = val(a, 'f07cap') ? wholeNumber(val(a, 'f07cap')) : undefined;
  const capa = capacity([...minutes.values(), ...(cap === undefined ? [] : [[cap, 1] as [number | null, number]])]);
  const bills = money(a, 'f08'), forecast = wholeNumber(val(a, 'f08n')), gain = econ?.contribution ?? null;
  const all = rows(e, 'paid').filter((r) => money(r, 'f09') !== null), same = all.filter((r) => r.same === 'yes').map((r) => money(r, 'f09')!);
  const accepted = ['several', 'once'].includes(val(a, 'q05')) && a.q16 === 'fixed' ? price : null;
  const suggested = econ?.floor !== undefined && econ.floor !== null ? suggestTestPrice(econ.floor, same, accepted) : null;
  const trialPrice = money(a, 'f12'), trialEcon = trialPrice ? run(cost, trialPrice) : null;
  const claim = money(a, 'claim'), use = toBp(val(a, 'claimUse')), each = claim === null ? null : kind === 'full' ? Math.max(claim, price ?? claim) : kind === 'double' ? Math.max(claim, 2 * (price ?? claim)) : claim;
  const gained = money(a, 'f11'), spent = money(a, 'f11cost');
  return {
    currency, labour: work.length ? pay : null, cost, missing, econ, price, capacity: capa, sales: overheadVolume(bills, gain), left: remainder(forecast, capa, gain, bills), forecast,
    paid: { count: same.length, low: Math.min(...same), high: Math.max(...same), median: suggested?.median ?? null, ignored: all.length - same.length },
    suggested, trial: trialEcon?.contribution !== undefined ? { price: trialPrice!, econ: trialEcon } : null,
    exposure: each === null || use === null ? null : remedyExposure(capa, each, Math.ceil(((capa ?? 0) * each * use) / 10000), money(a, 'f13')),
    mismatch: gained !== null && spent !== null && gained < spent, extras,
    levels: rows(e, 'levels').map((row) => {
      const p = money(row, 'price'), c = money(row, 'cost'), adds = row.level === 'big' && row.how === 'add';
      const ec = fee === null ? null : economics({ costMinor: c, feeBp: fee, marginBp: 0, priceMinor: p, zeroCostConfirmed: true });
      return { row, price: p, econ: ec, total: adds && p !== null && price !== null ? p + price : null, more: row.level === 'big' && !adds && ec?.contribution !== undefined && gain !== null ? ec.contribution - gain : null };
    }),
  };
}

// ---------- proof, limits and promises ----------
const RUNG: Record<string, number> = { result: 1, testimonial: 2, sample: 3, demo: 4, process: 5, checks: 5, qualification: 6, paidstep: 7, firstterms: 8 };
/** Why a piece of proof has to stay private, or nothing when it can be shown. */
export function proofProblem(r: Row): string {
  if (!val(r, 'p02') || !val(r, 'words')) return 'Say what it is, and write the words customers will see.';
  if (r.revoked === 'yes') return 'The customer changed their mind, so it’s off your offer.';
  if (!['own', 'yes', 'anon'].includes(val(r, 'p04')) || (['result', 'testimonial'].includes(val(r, 'p02')) && r.p04 === 'own')) return 'You need the customer’s permission first.';
  if (r.p05 !== 'yes') return 'It isn’t ready to show yet.';
  if (r.p02 === 'result' && !['before', 'did', 'after', 'period'].every((k) => val(r, k))) return 'Add how things were before, what you did, what changed and over how long.';
  if (['paidstep', 'firstterms'].includes(val(r, 'p02')) && r.priced !== 'yes') return 'Agree the price first, and check that you can afford it.';
  return '';
}
export const goodProof = (e: Entry): Row[] => rows(e, 'proof').filter((r) => !proofProblem(r))
  .sort((x, y) => Number(y.p01 === e.a.q10) - Number(x.p01 === e.a.q10) || RUNG[val(x, 'p02')] - RUNG[val(y, 'p02')]).slice(0, 2);

const OURS = new Set(NICHES.flatMap((n) => [...n.offers.flatMap(([, line, moment]) => [line, moment]), ...n.problems.flatMap((p) => [p[3], p[4], p[5]])]));
const VAGUE = /\b(not happy|unhappy|disappoint\w*|satisf\w*|don[’']t like|dislike|not sure)\b/i;
/** The promise in full, or the reason it can't be shown yet. */
export function remedy(e: Entry, c: Costing): { text: string; why: string } {
  const a = e.a, kind = val(a, 'kind'), w = spanOf(a, 'window'), r = spanOf(a, 'reply');
  const no = (why: string) => ({ text: '', why });
  if (!kind || kind === 'none') return no('');
  if (!val(a, 'trigger')) return no('Say what has to happen before you put it right.');
  if (VAGUE.test(val(a, 'trigger'))) return no('“Not happy” is hard to check. Use something you can both see, such as “the list is missing something we agreed”.');
  if (['credit', 'timing'].includes(kind) && !val(a, 'amount')) return no('Say how much money you’d give back.');
  if (kind === 'more' && !val(a, 'moreWhat')) return no('Say what you’d give them.');
  // On the main path the owner says plainly whether they could afford it. The deeper topic checks the sums.
  const simple = a.pledgeOk === 'yes' && !c.exposure;
  if ((!val(a, 'duty') && !a.pledgeOk) || !w || !r) return no('Say what they must do, how long they have, and how fast you’ll put it right.');
  if (a.pledgeOk && a.pledgeOk !== 'yes') return no('You said you couldn’t afford it if everyone asked, or you’re not sure. Pick a smaller promise first.');
  if (!simple && !c.exposure && a.pledgeOk) return no('Say if you could afford it.');
  if (!a.pledgeOk && a.order !== 'one') return no(a.order === 'more' ? 'You make more than one promise. Ask someone who knows the law in your country to check how they work together first.' : 'Tell us if this is your only promise like this.');
  if (!c.exposure && !simple) return no('We can’t tell if you could afford it. Add what it costs each time, and finish “Who does the work?” and “Is your price high enough?”');
  if (c.exposure && !c.exposure.withinBudget) return no(`If everyone asked, it would cost ${showMoney(c.exposure.worst, c.currency)}. That’s more than you said you could afford.`);
  const does: Record<string, string> = { swap: 'swap it for another one at no extra charge', more: `give you ${lc(bare(val(a, 'moreWhat')))} at no extra charge`, double: 'give you back twice what you paid', fix: 'put it right at no extra charge', repeat: 'do it again at no extra charge', credit: `give you back ${lc(bare(val(a, 'amount')))}`, timing: `give you back ${lc(bare(val(a, 'amount')))}`, assist: 'give you extra help to set it up at no extra charge', full: 'give you all your money back' };
  return { why: '', text: `If ${lc(bare(val(a, 'trigger')))}, ${lc(bare(val(a, 'duty')) || 'tell us')} within ${spanWords(w)} of ${a.kindOf === 'product' ? 'getting it' : 'us finishing'}. We’ll ${does[kind]} within ${spanWords(r)} of hearing from you. This doesn’t take away any of your legal rights.` };
}

const RIGHTS = 'This doesn’t take away any of your legal rights.';
/** Promises that hold from the first day, or the reason they can't be shown yet. */
export function safety(a: Row): { text: string; why: string } {
  const on = SAFETY.filter((x) => vals(a, 'safety').includes(x.value) && (x.only?.(a) ?? true)).map((x) => x.value), t = spanOf(a, 'try');
  if (!on.length) return { text: '', why: '' };
  if (a.pledgeOk !== 'yes') return { text: '', why: 'Say if you could afford it if every customer asked.' };
  if (on.includes('try') && ['before', 'half'].includes(val(a, 'pay'))) return { text: '', why: 'You said they pay before you start, but also that they try it first. Change one of the two.' };
  if (on.includes('try') && !t) return { text: '', why: 'Say how long they can try it.' };
  const say: Record<string, string> = { try: t ? `Try it first for ${spanWords(t)}. You pay only if you want to carry on.` : '', lock: 'Your price stays the same for as long as you stay with us.', life: `If it ever breaks in normal use, we’ll repair or replace it at no extra charge. ${RIGHTS}` };
  return { text: on.map((x) => say[x]).join(' '), why: '' };
}

/** A time on the wall in one place, turned into one exact moment. Refuses times that happen twice or never. */
export function zonedInstant(local: string, zone: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(local);
  if (!m || parseDate(m[1]) === null) return null;
  let f: Intl.DateTimeFormat;
  try { f = new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch { return null; }
  const wall = (t: number) => { const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, x.value])); return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`); };
  const want = Date.parse(`${m[1]}T${m[2]}:00Z`);
  const found = new Set([-86_400_000, 0, 86_400_000].map((d) => want - (wall(want + d) - (want + d))).filter((t) => wall(t) === want));
  return found.size === 1 ? new Date([...found][0]).toISOString() : null;
}
export function limits(e: Entry, c: Costing, now: string): { lines: string[]; notes: string[]; scarcity: boolean; urgency: boolean } {
  const a = e.a, lines: string[] = [], notes: string[] = [];
  let scarcity = false, urgency = false;
  if (LIMITS.some((x) => x.value === val(a, 'sc'))) {
    const total = wholeNumber(val(a, 'scTotal')), free = availability(total, wholeNumber(val(a, 'scBooked')), val(a, 'sc') === 'starts' ? c.capacity : null);
    const checked = parseDate(val(a, 'scDate')), today = parseDate(now.slice(0, 10))!;
    if (free === null || (a.sc !== 'total' && !val(a, 'scPeriod')) || !val(a, 'scBy') || checked === null) notes.push('Your limit stays private until you’ve filled in the numbers, the period, who checked and when.');
    else if (checked > today || today - checked > 7 * 86_400_000) notes.push('You checked your limit more than a week ago, or the date is in the future. Check it again before you show it.');
    else if (free === 0) notes.push('Nothing is left, so your offer doesn’t mention the limit.');
    else {
      scarcity = true;
      const what = { starts: `We take on up to ${total} new ${total === 1 ? 'customer' : 'customers'}`, extra: `There are ${total} of the limited extra`, stock: `We have ${total} in stock`, class: `The group has ${total} ${total === 1 ? 'place' : 'places'}`, total: `We look after up to ${total} ${total === 1 ? 'customer' : 'customers'} at once, so nobody gets rushed` }[val(a, 'sc')];
      lines.push(`${what}${a.sc === 'total' ? '' : ` in ${bare(val(a, 'scPeriod'))}`}. Ask us what’s free.`);
      notes.push(`${free} left when you last checked. We don’t print that number, because a saved page can’t update itself.`);
    }
  }
  if (DATES.some((x) => x.value === val(a, 'ur'))) {
    const at = zonedInstant(val(a, 'urAt'), val(a, 'urZone'));
    const u = urgencyAllowed({ cutoff: at ?? '', now, reason: val(a, 'ur'), consequence: val(a, 'urWhat'), verifiedBy: val(a, 'urBy') });
    if (u.ok) { urgency = true; lines.push(`Closing date: ${dateWords(val(a, 'urAt').slice(0, 10))}, ${val(a, 'urAt').slice(11, 16)} (${val(a, 'urZone')} time). After that, ${lc(bare(val(a, 'urWhat')))}.`); }
    else notes.push(u.why === 'expired' ? 'Your closing date has passed, so it’s off your offer.' : 'Your closing date stays private until it has a real date and time, a time zone such as Africa/Lagos, what changes, and who can confirm it.');
  }
  return { lines, notes, scarcity, urgency };
}

// ---------- ideas and fixes ----------
export interface Verdict { row: Row; keep: 'core' | 'yes' | 'simplify' | 'check' | 'no'; why: string; score: number }
export function sortFixes(list: Row[]): Verdict[] {
  const taken = new Set<string>();
  const num = (r: Row, id: string) => Number(plainNumber(val(r, id)) ?? Infinity);
  return list.filter((r) => val(r, 'idea')).map((row) => ({ row, score: 2 * Number(val(row, 'relevance') || 0) + Number(val(row, 'often') || 0) }))
    .sort((x, y) => Number(y.row.needed === 'yes') - Number(x.row.needed === 'yes') || y.score - x.score || num(x.row, 'cost') - num(y.row, 'cost') || num(x.row, 'minutes') - num(y.row, 'minutes'))
    .map(({ row, score }): Verdict => {
      const v = (keep: Verdict['keep'], why: string) => ({ row, score, keep, why });
      const useful = Number(val(row, 'relevance') || -1), problem = bare(val(row, 'phrase')).toLowerCase();
      if (row.needed === 'yes') return row.can === 'no' || row.fits === 'no' ? v('no', 'The main result needs this, but you can’t do it at this price. Promise less, or change your price.') : v('core', 'The main result needs it, so it stays in your main offer.');
      if (useful < 0 || !val(row, 'can') || !val(row, 'fits') || !val(row, 'cost')) return v('check', 'Answer the cost, “Can you really do it?” and “How much does it help?” first.');
      if (row.can !== 'yes') return v('no', 'You can’t do it yet.');
      if (useful >= 2 && problem && taken.has(problem)) return v('no', 'You already have a better fix for the same problem.');
      if (useful >= 2 && row.fits === 'yes') { taken.add(problem); return v('yes', 'It fixes a real problem, and you can afford it.'); }
      if (useful >= 2) return row.fits === 'unsure' ? v('check', 'Check that you’d still make enough.') : v('simplify', 'It helps, but it costs too much. Make a simpler version you can use again.');
      return v('no', row.fits === 'yes' ? 'It’s cheap, but it doesn’t fix a real problem.' : 'It costs you a lot and helps very little.');
    });
}
export function groups(e: Entry) {
  const list = rows(e, 'buyers').map((r, i) => {
    const n = (id: string) => (val(r, id) === '' ? null : Number(val(r, id)));
    const [older, newer, wins] = ['m06a', 'm06b', 'm07b'].map((k) => wholeNumber(val(r, k)));
    const clash = (older !== null && newer !== null && ((Number(val(r, 'm06') || 1) > 1 && newer <= older) || (val(r, 'm06') === '0' && newer >= older))) || (val(r, 'm04') === '3' && wins !== null && wins < 2);
    const seg = { id: String(i), ratings: [n('m03'), n('m04'), n('m05'), n('m06')], repeat: val(r, 'm08') === 'yes', contradictions: clash, wins };
    return { row: r, seg, clash, result: market(seg.ratings, seg.repeat, clash) };
  });
  return { list, ...rankSegments(list.map((x) => x.seg)) };
}
/** How long it takes, ready to go in a name, such as "10-Working-Day". Only when they told us. */
export const longName = (a: Row): string => { const s = a.q12 === 'time' && a.kindOf !== 'product' ? spanOf(a, 'q12') : null; return s ? `${s.n}-${titleCase(s.unit.replace('calendar ', '').replace(/s$/, '')).replace(' ', '-')}` : ''; };
export function nameIdeas(a: Row): string[] {
  const plain = titleCase(val(a, 'n1') || val(a, 'label')), goal = titleCase(val(a, 'n2')), why = titleCase(val(a, 'n3')), shape = val(a, 'n4');
  const buyer = titleCase(bare(val(a, 'q03')).replace(/^for /i, '').split(/ (?:who|that|sending|with|in|looking|needing) /i)[0]);
  const long = longName(a);
  const last = shape && !plain.toLowerCase().endsWith(shape.toLowerCase()) ? ` ${shape}` : '';
  const all = [plain && `${plain}${last}`, goal && shape && `${goal} ${shape}`, plain && buyer && `${plain} for ${buyer}`, long && plain && `${long} ${plain}${last}`, why && plain && `${why} ${plain}`, goal && buyer && `${goal} for ${buyer}`, plain];
  const strong = strongNames(a, long);
  return [...new Set([...strong, ...all.filter((n): n is string => !!n && n.split(' ').length <= 8)])].slice(0, strong.length ? 9 : 5);
}

// ---------- the customer's page ----------
export interface PublicOffer {
  sellerDisplayName?: string; title: string; buyerLine: string; headline?: string; benefit: string; madeFor?: string; included: string[]; howItWorks: string[]; ease?: string[]; /** One true thing they do that customers don't notice. */ unseen?: string; /** Who shouldn't buy it. */ honest?: string;
  firstMilestone?: string; completion?: string; acceptanceTest?: string; buyerDuties?: string; excluded?: string; approvedProof: string[];
  priceOrQuote?: string; payment?: string; approvedExtras: string[]; approvedRemedy?: string; levels: string[]; approvedConstraint: string[]; nextStep?: string; validity?: string;
}
export interface Line { slot: string; made: string; text: string; edited: boolean }
export interface Gap { text: string; go: string }
export interface Draft { pub: PublicOffer; lines: Line[]; issues: (Issue & { slot: string })[]; missing: Gap[]; notes: Gap[]; signature: string; clean: boolean; costs: Costing; allowed: { approvedNumbers: string[]; approvedPercents: string[] } }
const LISTS = ['included', 'ease', 'howItWorks', 'approvedProof', 'approvedExtras', 'levels', 'approvedConstraint'];
export const MUST_HAVE = ['title', 'buyerLine', 'benefit', 'priceOrQuote', 'nextStep'];

const PER: Record<string, string> = { project: 'for one project', job: 'for one job', event: 'for one event', item: 'for one item', session: 'for one session', hour: 'for one hour', person: 'for each person', setup: 'for one setup', week: 'a week', month: 'a month', year: 'a year' };
export function priceLine(a: Row): string {
  const kind = val(a, 'q16'), cur = val(a, 'currency').toUpperCase(), price = toMinor(val(a, 'price'), cur), unit = val(a, 'unit');
  if (['quote', 'undecided'].includes(kind)) return a.quoteOk === 'yes' ? 'We look at what you need, then send you a written price before any work starts.' : '';
  if (!price || !(unit in PER) || !/^[A-Z]{3}$/.test(cur)) return '';
  const setup = a.setup === 'yes' ? toMinor(val(a, 'setupPrice'), cur) : 0, m = (n: number) => showMoney(n, cur);
  if (setup === null) return '';
  const extra = setup ? ` plus ${m(setup)} once to get set up` : '';
  const lowest = kind === 'from' || (kind === 'recurring' && a.q16from === 'yes');
  if (lowest && !val(a, 'base')) return '';
  const covers = lowest ? ` The lowest price covers ${lc(bare(val(a, 'base')))}.` : '';
  if (kind === 'range') { const to = toMinor(val(a, 'priceTo'), cur); return to ? `${m(price)} to ${m(to)} ${PER[unit]}${extra}. We agree your exact price before any work starts.` : ''; }
  if (kind !== 'recurring') return kind ? `${lowest ? 'From ' : ''}${m(price)} ${PER[unit]}${extra}.${covers}` : '';
  const term = wholeNumber(val(a, 'minTerm'));
  if (term === null || !['week', 'month', 'year'].includes(unit) || !a.setup || a.setup === 'unsure') return '';
  const stay = term ? ` You stay for at least ${term} ${unit}${term === 1 ? '' : 's'}, so you pay ${lowest ? 'at least ' : ''}${m(price * term + setup)} in total${lowest ? '' : ' for that time'}.` : ' There’s no shortest time you must stay.';
  return `${lowest ? 'From ' : ''}${m(price)} ${PER[unit]}${extra}.${covers}${stay}`;
}

const openValues = (e: Entry): string[] => {
  const take = (fields: Field[], a: Row) => shownFields(fields, a).filter((f) => f.open).flatMap((f) => (f.parts ? f.parts.map((p) => val(a, p.id)) : f.kind === 'duties' ? dutiesOf(a).map((d) => d.text) : f.kind === 'mix' ? OWN.map((k) => val(a, k)) : f.kind === 'pick' || f.kind === 'many' ? [] : [val(a, f.id)]));
  return [...SCREENS.flatMap((s) => take(s.fields, e.a)), ...take(FINAL_FIELDS, e.a), ...MODULES.flatMap((m) => (m.list ? (e.lists[m.id] ?? []).flatMap((r) => take(m.fields, r)) : take(m.fields, e.a)))].filter(Boolean);
};
const privateValues = (e: Entry): string[] => {
  const open = openValues(e).map((t) => flat(t).toLowerCase());
  const take = (fields: Field[], a: Row) => fields.filter((f) => !f.open && ['text', 'long', 'group'].includes(f.kind) && f.id !== 'q01').flatMap((f) => (f.parts ? f.parts.filter((p) => p.type === 'text').map((p) => val(a, p.id)) : [val(a, f.id)]));
  return [...SCREENS.flatMap((s) => take(s.fields, e.a)), ...MODULES.flatMap((m) => (m.list ? (e.lists[m.id] ?? []).flatMap((r) => take(m.fields, r)) : take(m.fields, e.a)))]
    .map((t) => bare(t).toLowerCase()).filter((t) => t.length >= 20 && !open.some((x) => x.includes(t)));
};

export function draft(e: Entry, now: string): Draft {
  const a = e.a, made: [string, string][] = [], missing: Gap[] = [], notes: Gap[] = [];
  const put = (slot: string, text: string) => { if (text) made.push([slot, text]); };
  const need = (ok: unknown, text: string, go: string) => { if (!ok) missing.push({ text, go }); };
  const note = (text: string, go: string) => { if (text) notes.push({ text, go }); };
  const costs = costing(e);

  put('sellerDisplayName', bare(val(a, 'seller')));
  put('title', bare(val(a, 'title')) || titleCase(val(a, 'label')));
  const buyer = lc(bare(val(a, 'q03')).replace(/^for /i, ''));
  put('buyerLine', whoLine(a));
  const benefit = benefitSentence(val(a, 'q06')), moment = a.personalUse === 'keep' ? sentence(val(a, 'personal')) : '';
  // The promise joins the good thing to the pain it takes away.
  const big = val(a, 'head') || promise(a);
  if (big) { const [first, second] = a.v10 === 'moment' && moment ? [moment, big] : [big, moment || benefit]; put('headline', first); put('benefit', second); } else if (moment && a.v10 === 'practical') { put('headline', benefit); put('benefit', moment); } else { put('headline', moment); put('benefit', benefit); }
  put('madeFor', buyer && `We made it with one kind of person in mind: ${buyer}.`);
  ['item1', 'item2', 'item3'].map((k) => cap(bare(val(a, k)))).filter(Boolean).concat(stackOf(a).map((x) => x.text)).forEach((t, i) => put(`included.${i}`, t));
  easeLines(a).forEach((t, i) => put(`ease.${i}`, t));
  if (stackOf(a).some((x) => x.box === 'big')) note('Some of what you added costs you a lot each time. Check that your price still pays you.', 'refine/costs');
  ['step1', 'step2', 'step3'].map((k) => bare(val(a, k)).replace(/^(first|then|last|lastly|finally|next)?,? ?we /i, '')).filter(Boolean).forEach((t, i, all) => put(`howItWorks.${i}`, sentence(`${i === 0 ? 'First' : i === all.length - 1 ? 'Last' : 'Then'}, we ${lc(t)}`)));

  // Times. With no free time left this month, no start is promised.
  const from = START_WORDS[val(a, 'start')], win = firstWin(a), clash = timingProblem(a), done = a.q12 === 'time' ? spanOf(a, 'q12') : null;
  const affordable = costs.econ?.status === 'meets target' && !!costs.capacity;
  if (win && !win.sure && !affordable) note('Your quick win stays private. You don’t do it yet, so check the cost and your free time first.', 'refine/costs');
  if (costs.capacity === 0) { put('firstMilestone', 'We agree your start date with you before any work begins.'); note('You have no free time left this month, so your offer doesn’t promise a start.', 'refine/work'); } else {
    if (win && from && (win.sure || affordable)) put('firstMilestone', `You get ${lc(bare(win.what))} within ${spanWords(win.span)} of ${from}.`);
    if (done && from) put('completion', `Our part is finished within ${spanWords(done)} of ${from}.`);
    if (a.q12 === 'agreed') put('completion', 'We agree a finish date with you before any work starts.');
  }
  if (a.q12 === 'ongoing') put('completion', 'We carry on for as long as you stay with us.');
  // Things people buy arrive, instead of finishing.
  const arrives = !['product', 'both'].includes(val(a, 'kindOf')) ? '' : a.gets === 'collect' ? 'We tell you as soon as it’s ready to pick up.' : a.gets === 'download' ? 'It’s on your phone or computer as soon as you’ve paid.' : a.gets === 'door' && spanOf(a, 'deliv') ? `It’s in your hands within ${spanWords(spanOf(a, 'deliv')!)} of your order.` : '', thing = a.kindOf === 'product';
  if (thing) { for (const k of ['firstMilestone', 'completion']) { const i = made.findIndex(([slot]) => slot === k); if (i >= 0) made.splice(i, 1); } put('completion', arrives); } else put('firstMilestone', !made.some(([k]) => k === 'firstMilestone') ? arrives : '');
  put('acceptanceTest', val(a, 'q08x') && `You’ll know it’s done when you can check this: ${lc(sentence(val(a, 'q08x')))}`);

  const duties = dutiesOf(a), swapped = duties.filter((d) => d.who !== 'keep' && d.who && d.fits === 'yes'), keeps = duties.filter((d) => !swapped.includes(d));
  for (const d of duties.filter((x) => x.fits === 'no' && x.who !== 'keep')) note(`You’d like to take over “${bare(d.text)}”, but it isn’t in your price. Work out what it costs you first. Your offer still asks the customer for it.`, 'refine/costs');
  if (has(a, 'q13', 'nothing')) put('buyerDuties', 'You don’t need to prepare anything.');
  else if (duties.length && duties.every((d) => d.text)) {
    const say = (list: Duty[]) => listOf(list.map((d) => lc(bare(d.text))));
    put('buyerDuties', [keeps.length && `You give us ${say(keeps)}.`, ...(['handle', 'prefill'] as const).map((w) => { const s = say(swapped.filter((d) => d.who === w)); return s && (w === 'handle' ? `We take care of ${s} for you.` : `We fill in what we can of ${s}, and you check it.`); })].filter(Boolean).join(' '));
  }
  const out = [...vals(a, 'q15').filter((x) => x in EXCLUDE_WORDS).map((x) => EXCLUDE_WORDS[x]), ...(has(a, 'q15', 'other') ? [lc(bare(val(a, 'q15x')))] : [])].filter(Boolean);
  put('excluded', out.length ? `Not included: ${listOf(out)}.` : '');

  put('unseen', sentence(val(a, 'unseen')));
  put('honest', sentence(val(a, 'honest')));
  if (stackOf(a).length > 5) note('That’s a long list. Which one would they not miss? A shorter offer is easier to say yes to.', 'ideas');
  const proof = goodProof(e);
  proof.forEach((r, i) => put(`approvedProof.${i}`, sentence(val(r, 'words'))));
  rows(e, 'proof').forEach((r) => { const why = proofProblem(r); if (why) note(`Proof “${bare(val(r, 'words')).slice(0, 60) || 'not finished'}” stays private. ${why}`, 'refine/proof'); });
  // The owner has told us customers can look at these before they buy.
  let shown = proof.length;
  if (has(a, 'q09', 'demo') && !proof.some((r) => ['demo', 'sample'].includes(val(r, 'p02')))) put(`approvedProof.${shown++}`, 'You can see it working before you decide.');
  else if (has(a, 'q09', 'sample') && !proof.some((r) => ['demo', 'sample'].includes(val(r, 'p02')))) put(`approvedProof.${shown++}`, 'You can look at a sample before you decide.');
  beliefLines(a).slice(0, 5).forEach((t) => put(`approvedProof.${shown++}`, t));
  if (has(a, 'belief', 'story', 'years') && !proof.length) note('You can show a customer’s story or your training. Add the real words, and we’ll put them on your offer.', 'refine/proof');

  put('priceOrQuote', priceLine(a));
  const other = [a.extraPay === 'yes' && bare(val(a, 'extraPayX')), has(a, 'e01', 'buy') && bare(val(a, 'e01cash'))].filter(Boolean) as string[];
  put('payment', [PAY_WORDS[val(a, 'pay')], other.length ? `You also pay for ${listOf(other.map(lc))}.` : a.extraPay === 'no' && 'There’s nothing else to pay us.'].filter(Boolean).join(' '));
  const extras = costs.extras.filter((x) => x.fits).map((x) => `${cap(bare(val(x.row, 'name')))}, so you can ${lc(bare(val(x.row, 'benefit')).replace(/^(so )?(they|you) can /i, ''))}. Included.`);
  const idea = IDEAS[val(a, 'q10')]?.line;
  if (a.ideaUse === 'yes' && idea) extras.push(`${idea}. Included.`);
  extras.unshift(...bonusesOf(a).map(bonusLine));
  if (val(a, 'giftPal') && a.palOk !== 'yes') note('The gift from another business stays private until they say yes.', 'boost');
  extras.forEach((t, i) => put(`approvedExtras.${i}`, t));
  costs.extras.forEach((x) => { if (!x.fits) note(`The extra “${bare(val(x.row, 'name')) || 'not named'}” stays private. ${x.why}`, 'refine/extras'); });
  const r = remedy(e, costs);
  const safe = safety(a);
  // One reminder about legal rights is enough.
  put('approvedRemedy', [r.text && safe.text ? r.text.replace(` ${RIGHTS}`, '') : r.text, safe.text, r.text && safe.text && !safe.text.includes(RIGHTS) && RIGHTS].filter(Boolean).join(' '));
  note(safe.why && `Your extra promise stays private. ${safe.why}`, 'boost');
  note(r.why && `Your promise stays private. ${r.why}`, a.pledgeOk ? 'boost' : 'refine/remedy');

  let level = 0;
  for (const l of costs.levels) {
    const { row } = l, name = bare(val(row, 'name'));
    if (row.shown !== 'yes') continue;
    const why = !name || !val(row, 'gets') || !l.price ? 'Add its name, what they get and a price.' : row.level === 'small' && (!val(row, 'not') || bare(val(row, 'gets')).toLowerCase() === listOf([val(a, 'item1'), val(a, 'item2'), val(a, 'item3')].filter(Boolean)).toLowerCase()) ? 'A smaller option must leave something out. Don’t sell the same thing for less.'
      : row.level === 'big' && !row.how ? 'Say if it replaces your main offer or is added to it.' : !row.level ? 'Say if it’s smaller or bigger.' : (l.econ?.contribution ?? 0) < 0 ? 'You’d lose money on it.' : '';
    if (why) { note(`The option “${name || 'not named'}” stays private. ${why}`, 'refine/levels'); continue; }
    put(`levels.${level++}`, `${row.level === 'small' ? 'Smaller option' : row.how === 'add' ? 'Add-on, only if you want it' : 'Bigger option'}: ${name}. You get ${lc(bare(val(row, 'gets')))}.${val(row, 'not') ? ` Not included: ${lc(bare(val(row, 'not')))}.` : ''} ${showMoney(l.price!, costs.currency)}${l.total !== null ? ` on top, ${showMoney(l.total, costs.currency)} in all` : row.level === 'big' ? ', in place of the main offer' : ''}.`);
  }
  const lim = limits(e, costs, now);
  lim.lines.forEach((t, i) => put(`approvedConstraint.${i}`, t));
  lim.notes.forEach((t) => note(t, e.done.includes('boost') ? 'boost' : 'refine/deadline'));

  const next = NEXT_WORDS[val(a, 'q17')], contact = bare(val(a, 'contact'));
  put('nextStep', next && (contact ? `To ${next}, contact us: ${contact}` : `Reply to ${next}.`));
  const until = parseDate(val(a, 'until')), today = parseDate(now.slice(0, 10))!;
  put('validity', until !== null ? `This offer is good until ${dateWords(val(a, 'until'))}.` : '');

  need(val(a, 'label') || val(a, 'title'), 'Say what you sell.', 'sell');
  need(buyer, 'Say who it’s for.', 'buyer');
  need(benefit, 'Say what they can do afterwards.', 'change');
  need(val(a, 'item1'), 'List at least one thing they get.', 'price');
  need(priceLine(a), 'Finish your price, or say that you give a written price first.', 'price');
  need(vals(a, 'q13').length && !has(a, 'q13', 'unsure') && (!duties.length || duties.every((d) => d.text && d.who)), 'Say what they must do or give you.', 'speed');
  need(thing ? arrives : val(a, 'q12') && a.q12 !== 'unsure' && (a.q12 !== 'time' || (done && from)), thing ? 'Say how they get it, and when.' : 'Say when your work is finished.', thing ? 'sell' : 'speed');
  need(thing || !win || !win.sure || from, 'Say when the clock starts.', 'speed');
  need(thing || !clash, clash, 'speed');
  need(vals(a, 'q15').length && !has(a, 'q15', 'unsure') && (!has(a, 'q15', 'other') || val(a, 'q15x')), 'Say what is not included.', 'limits');
  need(a.extraPay === 'no' || (a.extraPay === 'yes' && val(a, 'extraPayX')), 'Find out if they must pay anything else, such as tax or delivery.', 'limits');
  need(!has(a, 'e01', 'buy') || val(a, 'e01cash'), 'Say what else they need to buy.', 'refine/effort');
  need(PAY_WORDS[val(a, 'pay')], 'Say when they pay.', 'limits');
  need(next, 'Say what they should do next.', 'limits');
  need(until === null || until >= today, 'Your offer’s last day has passed. Choose a new date.', 'preview');
  need(!val(a, 'chosen') || val(a, 'chosen') === val(a, 'q03'), `You chose “${val(a, 'chosen')}”, but your offer says “${val(a, 'q03')}”. Pick one.`, 'refine/buyers');
  for (const v of sortFixes(rows(e, 'fixes'))) need(!(v.row.needed === 'yes' && v.keep === 'no'), `“${bare(val(v.row, 'idea'))}”: ${v.why}`, 'refine/fixes');

  const generated = made.map(([, t]) => t).join('\n'), source = `${generated}\n${openValues(e).join('\n')}`;
  const allowed = { approvedNumbers: numbersIn(source).map((n) => n.value), approvedPercents: [...source.matchAll(/(\d+(?:\.\d+)?) ?%/g)].map((m) => String(Number(m[1]))) };
  const lines = made.map(([slot, text]): Line => { const x = e.edits[slot]; const on = !!x && x.from === text; return { slot, made: text, text: on ? flat(x.text) : text, edited: on }; });
  const secrets = privateValues(e);
  const evidence = proof.map((x) => ({ kind: val(x, 'p02'), text: sentence(val(x, 'words')) }));
  const issues: Draft['issues'] = [];
  for (const l of lines) {
    const mine = evidence.filter((x) => l.text === x.text);
    const add = (list: Issue[]) => issues.push(...list.map((i) => ({ ...i, slot: l.slot })));
    if (!l.text) { if (MUST_HAVE.includes(l.slot)) add([{ name: 'missing line', line: l.made, why: 'Customers need this line.', fix: 'Write something here, or go back to our words.' }]); continue; }
    add(lintLine(l.text, { ...allowed, hasUrgency: lim.urgency, hasScarcity: lim.scarcity, hasRemedy: l.slot === 'approvedRemedy', hasEvidence: mine.some((x) => ['testimonial', 'result'].includes(x.kind)), hasResult: mine.some((x) => x.kind === 'result') })
      // Working hours and shares of a fee are terms, not promised results.
      .filter((i) => !(i.name.startsWith('quotation') && !l.edited && OURS.has(l.made)))
      .filter((i) => !(i.name.startsWith('result claim') && ['payment', 'priceOrQuote', 'approvedRemedy'].includes(l.slot))));
    if (l.edited && ['priceOrQuote', 'payment', 'approvedRemedy', 'levels.0', 'levels.1'].includes(l.slot)) {
      const has2 = numbersIn(l.text).map((n) => n.value);
      if (numbersIn(l.made).some((n) => !has2.includes(n.value))) add([{ name: 'price or terms incomplete', line: l.text, why: 'A number that customers must see is gone from this line.', fix: `Put it back. The full line is: “${l.made}”` }]);
    }
    if (/PRIVATE_SENTINEL_724/.test(l.text) || secrets.some((x) => l.text.toLowerCase().includes(x))) add([{ name: 'private leakage', line: l.text, why: 'These words come from an answer we told you stays private.', fix: 'Take them out, or say it another way.' }]);
  }
  const pub = toOffer(lines);
  const signature = JSON.stringify(pub);
  return { pub, lines, issues, missing, notes, signature, clean: !missing.length && !issues.length && e.approved === signature, costs, allowed };
}
function toOffer(lines: { slot: string; text: string }[]): PublicOffer {
  const pub = { included: [], howItWorks: [], approvedProof: [], approvedExtras: [], levels: [], approvedConstraint: [], title: '', buyerLine: '', benefit: '' } as PublicOffer;
  for (const l of lines) if (l.text) { const [k] = l.slot.split('.'); if (LISTS.includes(k)) ((pub as any)[k] ??= []).push(l.text); else (pub as any)[k] = l.text; }
  return pub;
}
/** For a draft file: lines with a problem go back to our words, or are left out. */
export const safeOffer = (d: Draft): PublicOffer => toOffer(d.lines.map((l) => ({ slot: l.slot, text: !d.issues.some((i) => i.slot === l.slot) ? l.text : l.edited && !lintLine(l.made, d.allowed).length ? l.made : '' })));

// ---------- strength ----------
/** What the answers already settle. Everything else is unknown until the visitor says. */
function derived(e: Entry, d: Draft): Flag[] {
  const a = e.a, yes = (v: unknown): Flag => (v ? 1 : null), win = firstWin(a);
  const asked = vals(a, 'q09'), proof = goodProof(e), story = proof.some((r) => ['result', 'testimonial'].includes(val(r, 'p02')));
  const past = ['t03a', 't03b', 't03c'].map((k) => wholeNumber(val(a, k))), done = spanOf(a, 'q12');
  const timed = past.every((n) => n) && done && val(a, 't03U') === done.unit;
  const duties = dutiesOf(a), thing = a.kindOf === 'product', arrives = thing && !!d.pub.completion;
  const O1: Flag = !val(a, 'q04') || !val(a, 'q03') ? null : a.q04 === 'unsure' ? 0 : 1;
  const O4: Flag = !val(a, 'q08') ? null : a.q08 === 'unsure' ? 0 : 1;
  const L4: Flag = proof.some((r) => r.p01 === a.q10) || d.pub.approvedRemedy || a.ideaUse === 'yes' || d.pub.approvedProof.length > 1 ? 1 : has(a, 'q09', 'nothing') ? 0 : null;
  return [
    O1, yes(val(a, 'q06')), a.v08 === 'told' ? 1 : a.v08 === 'guess' ? 0 : null, O4,
    d.pub.howItWorks.length > 1 ? 1 : null, asked.some((x) => ['sample', 'demo'].includes(x)) || has(a, 'belief', 'before', 'try') || proof.some((r) => ['sample', 'demo'].includes(val(r, 'p02'))) ? 1 : asked.length ? 0 : null,
    story ? 1 : asked.length && !asked.includes('review') && !asked.includes('result') ? 0 : null, L4,
    yes(val(a, 'start') || arrives), win?.sure || arrives ? 1 : a.q19 === 'nothing' ? 0 : null, arrives ? 1 : !val(a, 'q12') ? null : a.q12 === 'unsure' ? 0 : 1,
    timed ? (Math.max(...(past as number[])) <= done!.n ? 1 : val(a, 't03x') ? null : 0) : null,
    has(a, 'q13', 'unsure') ? 0 : yes(vals(a, 'q13').length), a.extraPay === 'unsure' ? 0 : yes(val(a, 'extraPay') && vals(a, 'e01').length),
    has(a, 'q13', 'nothing') || (duties.length && duties.every((x) => x.text && x.who)) ? 1 : null, d.pub.approvedRemedy && (has(a, 'safety', 'life') || !['', 'none'].includes(val(a, 'kind'))) ? 1 : a.kind === 'none' ? 0 : null,
  ];
}
const spoken = (v: YesNo | undefined): Flag => (v === 'yes' ? 1 : v === 'no' ? 0 : null);
export const flagsNow = (e: Entry, d: Draft): Flag[] => derived(e, d).map((f, i) => f ?? spoken(e.own[CHECKS[i].id]));
/** Checks the answers leave open, so the visitor can say yes or no. */
export const openChecks = (e: Entry, d: Draft) => { const f = derived(e, d); return CHECKS.filter((_, i) => f[i] === null); };
export const flagsBefore = (e: Entry): Flag[] => CHECKS.map((c) => spoken(e.before[c.id]));

export interface Next { id: string; title: string; why: string; go: string; questions: number }
const count = (go: string, a: Row) => { const m = go.startsWith('refine/') ? findModule(go.slice(7)) : null; const s = SCREENS.find((x) => x.id === go); return shownFields(m?.fields ?? s?.fields ?? [], a).length || 1; };
/** The one thing to do next, then up to two more. */
export function whatNext(e: Entry, d: Draft): { now: Next; later: Next[] } {
  const a = e.a, flags = flagsNow(e, d), worry = val(a, 'q10') || null;
  const about = (id: string): Next => { const c = CHECKS.find((x) => x.id === id)!; return { id, title: c.fix, why: c.ask, go: c.go, questions: count(c.go, a) }; };
  const test: Next = { id: '', title: 'Show it to five people', why: 'All your checks are done. Now see if people understand it.', go: 'refine/readers', questions: 2 };
  const open = (f: Flag[], id: string) => SCREEN_CHECKS[id].filter((c) => f[CHECKS.findIndex((x) => x.id === c)] === null).length;
  const undone = Object.keys(SCREEN_CHECKS).filter((s) => !e.done.includes(s) && !e.skipped.includes(s));
  const worst = worry && nextFix(Array(16).fill(null), worry).id!.charAt(0);
  undone.sort((x, y) => open(flags, y) - open(flags, x) || Number(SCREEN_CHECKS[y].some((c) => c.startsWith(worst || '?'))) - Number(SCREEN_CHECKS[x].some((c) => c.startsWith(worst || '?'))));
  const screens = undone.map((id): Next => { const s = SCREENS.find((x) => x.id === id)!, n = open(flags, id); return { id, title: s.title, why: n ? `This screen answers up to ${n} open checks.` : 'This finishes your offer.', go: id, questions: count(id, a) }; });
  const blockers: Next[] = [
    ...d.issues.map((i) => ({ id: i.name, title: 'Fix a line on your offer', why: i.why, go: i.go ? `refine/${i.go}` : 'preview', questions: 1 })),
    ...(d.costs.econ?.status === 'loss' ? [{ id: 'price below cost', title: 'Your price is lower than your costs', why: 'You lose money on each sale. Look at your price or your costs first.', go: 'refine/costs', questions: 1 }] : []),
    ...(undone.length ? [] : d.missing.map((m) => ({ id: m.text, title: m.text, why: 'Your offer isn’t ready without this.', go: m.go, questions: 1 }))),
  ];
  const list = [...blockers.slice(0, 2), ...screens];
  const left = [...flags];
  while (list.length < 3) {
    const f = nextFix(left, worry);
    if (!f.id) { list.push(test); break; }
    left[CHECKS.findIndex((c) => c.id === f.id)] = 1;
    list.push(about(f.id));
  }
  return { now: list[0], later: list.slice(1, 3) };
}
export const weakest = (flags: Flag[], worry: string | null): Lever => {
  const { cards } = clarity(flags), id = nextFix(flags, worry).id;
  return (id?.charAt(0) as Lever) ?? LEVERS[cards.indexOf([...cards].sort((x, y) => x[0] - y[0])[0])];
};
export function plays(e: Entry, flags: Flag[]) {
  const lever = weakest(flags, val(e.a, 'q10') || null), open = (c: string) => flags[CHECKS.findIndex((x) => x.id === c)] !== 1;
  return PLAYS.filter((p) => p.lever === lever && p.checks.some(open) && !(p.go === 'refine/remedy' && e.a.kind === 'none') && !(p.title.includes('72') && e.a.q19 === 'nothing'))
    .sort((x, y) => Number(!!x.cost) - Number(!!y.cost) || x.questions - y.questions).slice(0, 3);
}
export const barWords = (flags: Flag[]) => LEVERS.map((l, i) => {
  const [low, high] = clarity(flags).cards[i], open = flags.slice(i * 4, i * 4 + 4).filter((f) => f === null).length;
  return { lever: l, name: LEVER_NAMES[l].name, means: LEVER_NAMES[l].means, low, high, open, words: `${low === high ? low : `${low} to ${high}`} out of 100${open ? `, ${open} ${open === 1 ? 'check' : 'checks'} not answered yet` : ''}` };
});
export const overall = (flags: Flag[]): string => {
  const { total, band } = clarity(flags);
  return total === null ? '' : `${Math.round(total * 10) / 10} out of 100. ${({ 'clarify fundamentals': 'Start with the basics.', 'refine the weakest lever': 'Work on the shortest bar.', 'ready for a buyer comprehension test': 'Ready to show to a few people.' } as Record<string, string>)[band]}`;
};

/** Which kind of help fits what we saw. */
export function helpKey(e: Entry, d: Draft): string {
  if (d.costs.econ?.status === 'loss' || d.costs.econ?.status === 'margin miss' || d.costs.capacity === 0) return 'cost';
  if (e.a.q02 === 'late') return 'reply';
  if (['none', 'enquiries'].includes(val(e.a, 'q05'))) return 'buyers';
  const flags = flagsNow(e, d);
  if (!nextFix(flags).id) return 'test';
  return weakest(flags, val(e.a, 'q10') || null) === 'L' ? 'trust' : 'promise';
}

// ---------- saving and opening a draft ----------
export const SCHEMA = 1;
const known = (() => {
  const map = new Map<string, Set<string> | null>();
  const add = (fields: Field[]) => { for (const f of fields) { if (f.parts) for (const p of f.parts) map.set(p.id, p.options ? new Set(p.options.map((o) => o.value)) : null); else map.set(f.id, f.options ? new Set(f.options.map((o) => o.value)) : null); } };
  SCREENS.forEach((s) => add(s.fields.filter((f) => !['story', 'facts', 'crowd', 'mix'].includes(f.kind)))); add(FINAL_FIELDS); MODULES.filter((m) => !m.list).forEach((m) => add(m.fields));
  const packs = [...TRADES, ...NICHES], ideas = packs.flatMap((t) => t.problems.flatMap((_, i) => [0, 1, 2].map((k) => `${t.id}-${i}.${k}`))), blocks = packs.flatMap((t) => t.problems.map((_, i) => `${t.id}-${i}`));
  map.set('problems', new Set(blocks)); map.set('big', new Set(blocks)); map.set('ideas', new Set(ideas)); map.set('bonus', new Set([...ideas, ...OWN, ...packs.flatMap((t) => [`x-${t.id}-0`, `x-${t.id}-1`])]));
  for (const id of [...ideas, ...OWN]) { map.set(`love-${id}`, new Set(['lots', 'bit'])); map.set(`cost-${id}`, new Set(['little', 'lots'])); }
  OWN.forEach((k) => map.set(k, null)); ['cr1', 'cr2', 'cr3', 'cr4'].forEach((k) => map.set(k, new Set(['0', '1', '2', '3'])));
  // Answers from the short way.
  map.set('sub', new Set(NICHES.map((n) => n.id))); map.set('route', new Set(['new', 'own'])); map.set('option', new Set(['0', '1', '2', '3', '4', '5'])); map.set('headache', new Set(['few', 'quiet', 'haggle', 'once', 'full'])); map.set('head', null); map.set('hook', null);
  map.set('personalUse', new Set(['keep', 'drop'])); map.set('personal', null); map.set('ideaUse', new Set(['yes', 'later', 'no'])); map.set('chosen', null);
  for (const d of Object.keys(DUTY_WORDS)) { map.set(`dutyText-${d}`, null); map.set(`duty-${d}`, new Set(['keep', 'prefill', 'handle'])); map.set(`dutyIn-${d}`, new Set(['yes', 'no'])); }
  return map;
})();
const modKeys = (m: Module) => new Map(m.fields.flatMap((f): [string, Set<string> | null][] => (f.parts ? f.parts.map((p) => [p.id, p.options ? new Set(p.options.map((o) => o.value)) : null]) : [[f.id, f.options ? new Set(f.options.map((o) => o.value)) : null]])));

export const exportJson = (e: Entry, now: string) => JSON.stringify({ kind: 'scale-with-olaiya-offer', schemaVersion: SCHEMA, savedAt: now, offer: { ...e, approved: undefined, approvedB: undefined } }, null, 2);
/** Reads a saved draft. Keeps only what we know, and never a saved "yes". */
export function importJson(text: string): { entry: Entry; ignored: number } | { error: string } {
  let raw: any;
  try { raw = JSON.parse(text); } catch { return { error: 'We can’t read this file. Choose the draft you saved from this page.' }; }
  const plain = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
  if (!plain(raw) || raw.kind !== 'scale-with-olaiya-offer' || !plain(raw.offer)) return { error: 'This isn’t a draft saved from this page.' };
  if (raw.schemaVersion !== SCHEMA) return { error: `This draft was saved by a different version of this tool (version ${String(raw.schemaVersion).slice(0, 10)}). This page reads version ${SCHEMA}.` };
  let ignored = 0;
  const str = (x: unknown, max = 2000): string => { if (typeof x === 'string') return x.slice(0, max); if (x !== undefined) ignored++; return ''; };
  const row = (x: unknown, keys: Map<string, Set<string> | null>): Row => {
    const out: Row = {};
    if (!plain(x)) { ignored++; return out; }
    for (const [k, v] of Object.entries(x)) {
      const allowed = keys.get(k), fine = (t: unknown): t is string => typeof t === 'string' && (!allowed || !t || allowed.has(t));
      if (!keys.has(k) || !(Array.isArray(v) ? allowed && v.every(fine) : fine(v))) { ignored++; continue; }
      out[k] = Array.isArray(v) ? [...new Set(v as string[])] : (v as string).slice(0, 2000);
    }
    return out;
  };
  const yesNo = (x: unknown) => Object.fromEntries(Object.entries(plain(x) ? x : {}).filter(([k, v]) => { const ok = CHECKS.some((c) => c.id === k) && (v === 'yes' || v === 'no'); if (!ok) ignored++; return ok; })) as Record<string, YesNo>;
  const names = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => { const ok = SCREENS.some((q) => q.id === s) || MODULES.some((m) => m.id === s); if (!ok) ignored++; return ok; }) : []);
  const o = raw.offer, e = emptyEntry();
  for (const k of Object.keys(o)) if (!(k in e)) ignored++;
  e.original = str(o.original);
  e.a = row(o.a ?? {}, known);
  if (plain(o.lists)) for (const [id, list] of Object.entries(o.lists)) {
    const m = findModule(id);
    if (!m?.list || !Array.isArray(list)) { ignored++; continue; }
    e.lists[id] = list.slice(0, m.list.max).map((r) => row(r, modKeys(m)));
  }
  e.own = yesNo(o.own); e.before = yesNo(o.before); e.done = names(o.done); e.skipped = names(o.skipped);
  if (plain(o.edits)) for (const [slot, x] of Object.entries(o.edits)) { if (/^[a-zA-Z]+(\.\d{1,2})?$/.test(slot) && plain(x) && typeof x.from === 'string' && typeof x.text === 'string') e.edits[slot] = { from: x.from.slice(0, 1000), text: x.text.slice(0, 600) }; else ignored++; }
  if (Array.isArray(o.copies)) e.copies = o.copies.filter((c): c is string => typeof c === 'string' && /^[a-z]{2,12}$/.test(c)).slice(0, 12);
  return { entry: e, ignored };
}
/** Answers that no longer fit once an earlier one changes. */
export function afterChange(e: Entry, id: string): string {
  const drop = (...ids: string[]) => ids.filter((k) => { const had = !!e.a[k]; delete e.a[k]; return had; }).length > 0;
  if (id === 'q07' && val(e.a, 'personal') && Object.values(MOMENTS).includes(val(e.a, 'personal'))) { drop('personal', 'personalUse'); return ''; }
  if (id === 'q10') { drop('ideaUse'); return ''; }
  if (id === 'trade') { drop('sub', 'problems', 'big', 'ideas', 'bonus', 'head', 'hook'); return ''; }
  if (id === 'q06' || id === 'evenIf' || id === 'problems' || id === 'myPain' || id === 'big') { drop('head', 'hook'); return ''; }
  if (id === 'q03') {
    // Proof and prices from one kind of customer may not fit another.
    let any = false;
    for (const r of e.lists.proof ?? []) if (r.p05) { delete r.p05; any = true; }
    for (const r of e.lists.paid ?? []) if (r.same) { delete r.same; any = true; }
    return any ? 'You changed who it’s for. Check that your proof and past prices still fit them.' : '';
  }
  if (/^item\d$/.test(id) || id === 'q16') { if (e.done.includes('costs')) { e.done = e.done.filter((x) => x !== 'costs'); return 'What’s included has changed, so check your costs again.'; } }
  return '';
}
/** What a small rise would do to what's left, from their own numbers. */
export function priceRoom(e: Entry, c: Costing): string {
  const fee = toBp(val(e.a, 'f05'));
  if (val(e.a, 'yesRate') !== '8' || !c.price || c.cost === null || fee === null) return '';
  const keep = (p: number) => p - c.cost! - Math.round((p * fee) / 10000), up = Math.ceil((c.price * 11) / 10), was = keep(c.price), now = keep(up), m = (n: number) => showMoney(n, c.currency);
  if (was <= 0 || now <= 0) return '';
  const need = Math.ceil((8 * was) / now);
  if (need >= 8) return '';
  return `Say eight of ten people buy at ${m(c.price)}. You keep ${m(8 * was)} after the cost of the work, before rent and other bills. At ${m(up)}, you’d keep at least as much with only ${need} of them. If fewer than ${need} say yes, go back to the old price.`;
}
export const moneyWords = (n: number | null | undefined, cur: string) => (n === null || n === undefined ? 'Not known yet' : showMoney(n, cur));
export type { V };
