// The private report: the same sections for the screen, the PDF and the plain text.
import { formatCompleted } from '../dates.ts';
import { showBp, showMoney, toMinor } from './core.ts';
import type { Num } from './core.ts';
import { COPY, YES_SAYS, FEELINGS, HESITATIONS, LADDER, MODULES, SCREENS, STALL_ADVICE, STALLS, THREE_WAYS, TRIGGERS } from './data.v1.ts';
import type { Option, Row } from './data.v1.ts';
import { barWords, bare, cap, flagsBefore, flagsNow, groups, limits, overall, plays, priceRoom, proofProblem, sentence, sortFixes, val, vals, weakest, whatNext, wholeNumber } from './model.ts';
import type { Draft, Entry } from './model.ts';
import { kit } from './kit.ts';
import { CROWD, FIX_KINDS, angles, chosenBlocks, copyTips, coreOf, crowd, ideasOf, ownLadder, refresh, worthWords } from './engine.ts';
import { CHECKED, CORE_WORDS, packOf } from './trades.v1.ts';
import { afterYes, firstFive, firstLines, notSure } from './voice.ts';
import type { Move } from './voice.ts';

export type Block = string | { head: string } | { list: string[] } | { rows: [string, string][] };
export interface Section { id: string; title: string; parts: Block[] }
export const nameOf = (options: Option[], value: string) => options.find((o) => o.value === value)?.label ?? '';
const MARKET: Record<string, { name: string; words: string[]; action: string }> = {
  pain: { name: 'How bad it is for them', words: ['Not bad', 'A small problem', 'It keeps costing them', 'Urgent'], action: 'Ask three recent customers what finally made them act.' },
  'purchasing power': { name: 'If they can pay', words: ['They can’t', 'Only interested', 'One has paid', 'Several have paid'], action: 'Look at what they really paid for the same kind of work.' },
  reach: { name: 'If you can reach them', words: ['No', 'Maybe', 'Yes, tried it', 'Yes, again and again'], action: 'Ask one happy customer to introduce you to someone like them.' },
  'demand trend': { name: 'If more are asking', words: ['Fewer', 'About the same', 'More', 'More, again and again'], action: 'Count how many asked in two equal periods, from the same place.' },
};
const KEYS = Object.keys(MARKET);

export function marketView(e: Entry) {
  const g = groups(e);
  return g.list.map((x, i) => ({
    name: val(x.row, 'm01') || `Group ${i + 1}`, best: g.order[0] === String(i) && !g.ownerChooses, tie: g.ownerChooses && g.order.slice(0, 2).includes(String(i)),
    score: x.result.score === null ? 'No score yet, because some answers are missing' : `${Math.round(x.result.score * 10) / 10} out of 100`,
    rows: KEYS.map((k, n): [string, string] => [MARKET[k].name, x.seg.ratings[n] === null ? 'Not known yet' : MARKET[k].words[x.seg.ratings[n]!]]),
    gaps: [
      ...x.result.unknown.map((k) => `We don’t know yet: ${MARKET[k].name.toLowerCase()}. ${MARKET[k].action}`),
      ...x.result.deficits.filter((k) => k in MARKET).map((k) => `Too low: ${MARKET[k].name.toLowerCase()}. ${MARKET[k].action}`),
      ...(x.clash ? ['Your numbers don’t match one of your answers. Check them.'] : []),
      ...(x.result.deficits.includes('would not repeat at these terms') ? [val(x.row, 'm08') ? `You wouldn’t do another job like this as it is.${val(x.row, 'm08x') ? ` What must change: ${sentence(val(x.row, 'm08x'))}` : ''}` : 'Tell us if you’d do another job like this.'] : []),
    ],
    flat: x.seg.ratings[3] === 1, fits: x.result.eligible,
  }));
}

export function moneyView(d: Draft): { rows: [string, string][]; notes: string[] } {
  const c = d.costs, m = (n: Num) => showMoney(n!, c.currency), rows: [string, string][] = [], notes: string[] = [];
  const row = (name: string, n: Num | undefined, show: (n: Num) => string = m) => { if (n !== null && n !== undefined) rows.push([name, show(n)]); };
  const count = (word: string) => (n: Num) => `${n} ${word}${n === 1 ? '' : 's'}`;
  row('Your time and your team’s time', c.labour);
  row('What one sale costs you in all', c.cost);
  if (!c.econ || c.econ.needsReview) return { rows, notes: [`We can’t check your price yet. Still needed: ${c.missing.join('; ')}.`] };
  row('Price where you only get your costs back', c.econ.breakEven);
  if (c.econ.floor === null) notes.push('Your fees and what you want left add up to 100 or more out of every 100. No price can do that, so lower one of them.');
  row('Lowest price that leaves what you want', c.econ.floor);
  if (c.price !== null) {
    row('Your price now', c.price);
    row('Left from one sale', c.econ.contribution);
    row('Left out of every 100', c.econ.marginBp, (n) => showBp(n!));
    notes.push({ loss: 'You lose money on each sale at this price.', 'margin miss': 'You make some money on each sale, but less than you wanted.', 'meets target': 'Your price leaves what you wanted.' }[c.econ.status!]);
  }
  row('Most you can do in a month', c.capacity, count('sale'));
  row('Sales needed to pay the monthly bills', c.sales, count('sale'));
  if (c.left !== null) row(`Left after bills, if you sell ${c.forecast}`, c.left);
  if (c.capacity === null) notes.push('We can’t tell how many you can do in a month. Add free minutes for each person.');
  if (c.capacity !== null && c.sales !== null && c.sales > c.capacity) notes.push('You’d need more sales than you have time for. Take out work, change the price or offer less.');
  if (c.paid.count) row('Middle price people really paid', c.paid.median);
  if (c.paid.count) notes.push(`You added ${c.paid.count} matching ${c.paid.count === 1 ? 'sale' : 'sales'}, from ${m(c.paid.low)} to ${m(c.paid.high)}.${c.paid.count < 3 ? ' You need at least three to get a middle price.' : ''}`);
  if (c.paid.ignored) notes.push(`We left out ${c.paid.ignored} past ${c.paid.ignored === 1 ? 'sale' : 'sales'}, because the work, money or customer was different.`);
  if (c.suggested) {
    row(c.suggested.note === 'test price' ? 'A fair price to try' : 'The least you’d need to charge', c.suggested.price);
    if (/no payment evidence/.test(c.suggested.note)) notes.push('You have no proof yet of what people pay, so this is only the lowest price that works for you.');
    if (/exceeds/.test(c.suggested.note)) notes.push('You need more than anyone has paid so far. Test the price with real customers, or offer less for less.');
  }
  if (c.trial) { row('The price you’d like to try', c.trial.price); row('Left from one sale at that price', c.trial.econ.contribution); notes.push('A higher price can bring fewer sales. Compare what is left from every ten offers, not only the price.'); }
  if (c.exposure) { row('If everyone asked you to put it right', c.exposure.worst); row('What to set aside for it', c.exposure.reserve); if (!c.exposure.withinBudget) notes.push('That’s more than you said you could afford, so your promise stays private.'); }
  if (c.mismatch) notes.push('Your customer pays more than they gain in the same time. Offer more, charge less, or show what else they gain.');
  if (d.pub.priceOrQuote && /stay for at least|a month|a week|a year/.test(d.pub.priceOrQuote)) notes.push('This looks at one paid period on its own. A set-up charge can’t rescue a monthly price that loses money.');
  notes.push('What’s left still has to pay for rent, adverts and other bills. It isn’t your profit.');
  return { rows, notes };
}
export function levelView(d: Draft): { name: string; rows: [string, string][] }[] {
  const c = d.costs, m = (n: Num) => showMoney(n!, c.currency);
  return c.levels.filter((l) => val(l.row, 'name')).map((l) => ({ name: val(l.row, 'name'), rows: ([
    ['Kind', l.row.level === 'small' ? 'Smaller' : l.row.level === 'big' ? (l.row.how === 'add' ? 'Added on top' : 'Bigger') : ''], ['What they get', cap(val(l.row, 'gets'))], ['What’s left out', cap(val(l.row, 'not'))], ['Price', l.price ? m(l.price) : ''], ['Price with your main offer', l.total !== null ? m(l.total) : ''],
    ['Left from one sale', l.econ?.contribution !== undefined ? m(l.econ.contribution) : 'Add your costs first'], ['More than your main offer leaves', l.more !== null ? m(l.more) : ''],
    ['Things included', val(l.row, 'items')], ['Working days to finish', val(l.row, 'days')], ['Rounds of changes', val(l.row, 'rounds')], ['Weeks of help', val(l.row, 'help')], ['Hours of their time', val(l.row, 'hours')],
  ] as [string, string][]).filter(([, v]) => v) }));
}
export function funnelView(a: Row): { rows: [string, string][]; notes: string[] } {
  const steps = ['Asked', 'Had a real chat', 'Got a price', 'Bought'], n = (k: string) => [1, 2, 3, 4].map((i) => wholeNumber(val(a, `${k}${i}`)));
  const now = n('fu'), old = n('fo');
  if (now.some((x) => x === null)) return { rows: [], notes: [] };
  if (now.some((x, i) => i && x! > now[i - 1]!)) return { rows: [], notes: ['Each number should be the same as the one before it, or smaller. Check them.'] };
  const lost = [1, 2, 3].map((i) => now[i - 1]! - now[i]!), worst = lost.indexOf(Math.max(...lost));
  return {
    rows: [1, 2, 3].map((i): [string, string] => [`From “${steps[i - 1].toLowerCase()}” to “${steps[i].toLowerCase()}”`, now[i - 1] ? `${now[i]} of ${now[i - 1]}${old[i] !== null && old[i - 1] ? `. Before: ${old[i]} of ${old[i - 1]}` : ''}` : 'Nobody got this far']),
    notes: [...(lost[worst] ? [`Most people drop out between “${steps[worst].toLowerCase()}” and “${steps[worst + 1].toLowerCase()}”. Look there first.`] : []), 'These are small numbers from your own business. Only compare yourself with yourself.'],
  };
}
export function testView(e: Entry): { name: string; rows: [string, string][] }[] {
  const cur = val(e.a, 'currency').toUpperCase() || 'USD';
  return (e.lists.tests ?? []).filter((r) => val(r, 'what')).map((r) => {
    const n = (k: string) => wholeNumber(val(r, k)), m = (k: string) => toMinor(val(r, k), cur), cash = m('cash'), back = m('refunds'), spent = m('spent');
    const left = cash === null || back === null || spent === null ? null : cash - back - spent, offers = n('offers'), hours = Number(val(r, 'hours').replace(/,/g, '')) || 0;
    const per = (d: number | null) => (left === null || !d ? 'Can’t work it out yet' : showMoney(Math.round(left / d), cur));
    return { name: val(r, 'what'), rows: [['Sales', offers ? `${n('wins') ?? 'Not known'} from ${offers} offers` : 'Can’t work it out yet'], ['Left for each offer you sent', per(offers)], ['Left for each hour of work', per(hours)], ['Usual days to a yes', val(r, 'days') || 'Not known yet']] };
  });
}

/** Three gentle things to say. They stay private, for the owner's own use. */
export function sayings(d: Draft): [string, string][] {
  const p = d.pub, pitch = kit(p, false).find((x) => x.id === 'pitch')!.text;
  return [['When someone asks what you do', pitch], ['When you follow up', `You told me what matters most to you. Would it help to ${p.approvedProof.length ? 'look at this before you decide' : 'talk through any part of it'}?${p.approvedProof[0] ? ` ${p.approvedProof[0]}` : ''}`], ['When they aren’t sure', 'Is it the result, the time it takes, the work involved or the price that worries you most? (Then listen. A smaller option, a later date or a kind “no” are all fine.)']];
}

export function buildReport(e: Entry, d: Draft, now: string): Section[] {
  const a = e.a, after = flagsNow(e, d), before = flagsBefore(e), next = whatNext(e, d), out: Section[] = [];
  const add = (id: string, title: string, ...parts: (Block | false | '')[]) => { const some = parts.filter((x): x is Block => !!x && (typeof x === 'string' || 'head' in x || ('list' in x ? x.list.length > 0 : x.rows.length > 0))); out.push({ id, title, parts: some.filter((x, i) => !(typeof x === 'object' && 'head' in x && (i === some.length - 1 || (typeof some[i + 1] === 'object' && 'head' in (some[i + 1] as object))))) }); };
  const stall = val(a, 'q02');

  add('words', 'What changed, and why',
    { head: 'Your words before' }, e.original || val(a, 'q01') || 'You didn’t paste any.', { head: 'Your offer now' }, { list: d.lines.map((l) => l.text).filter(Boolean) },
    { head: 'Lines you changed by hand' }, { list: d.lines.filter((l) => l.edited).map((l) => `We wrote: “${l.made}” You changed it to: “${l.text || '(taken out)'}”`) },
    { head: 'What we think will happen' }, 'People will understand faster who it’s for, what changes and what to do next. If five people still can’t tell you those things, this idea was wrong, so change the words again.',
    stall && { head: 'Where your sales get stuck' }, stall && `${sentence(nameOf(STALLS, stall))} ${STALL_ADVICE[stall].ask} Try this: ${STALL_ADVICE[stall].test}`,
    { head: 'Kept private, and why' }, { list: d.notes.map((n) => n.text) }, { head: 'Still to do before you share it' }, { list: [...d.missing.map((m) => m.text), ...d.issues.map((i) => `“${i.line}”: ${i.why}`)] });

  const seen = marketView(e), c = crowd(a), t = packOf(a), core = coreOf(a), worth = worthWords(a), sortedIdeas = ideasOf(a);
  add('buyers', 'Who to go after, and what they want',
    c.done && { head: 'Is your crowd hungry?' }, c.done && c.line, c.done && { rows: CROWD.map((x): [string, string] => [x.ask, x.options.find(([v]) => v === val(a, x.id))?.[1] ?? '']) }, { list: c.warnings },
    !!t?.facts.length && { head: 'What’s happening in your market' }, !!t && { list: t.facts.map((f) => `${f.text} (${f.source}. Checked ${CHECKED}.)`) }, core && CORE_WORDS[core].say,
    !!val(a, 'niche') && { head: 'From everyone to someone' }, !!val(a, 'niche') && { list: ownLadder(a) }, !!val(a, 'niche') && 'The clearer the person, the better your offer fits, and the more you can fairly ask. Test one step at a time.',
    { head: 'The customers you compared' },
    ...(seen.length ? seen.flatMap((g): Block[] => [{ head: cap(g.name) }, `${g.score}.${g.best ? ' Try this group first.' : g.tie ? ' It’s a tie. You choose.' : ''}${g.fits && g.flat ? ' The number asking is steady, not growing.' : ''}`, { rows: g.rows }, { list: g.gaps }]) : [`You chose “${val(a, 'q03') || 'nobody yet'}”. ${['none', 'enquiries'].includes(val(a, 'q05')) ? 'They haven’t paid you yet, so this is still a guess. Talk to three of them before you spend money on it.' : 'Compare them with your other customers in “Which customers should you go after?”'}`]),
    { head: 'What they’re really buying' },
    { rows: ([['What they get', val(a, 'item1')], ['What they can do then', cap(val(a, 'q06'))], ['Why it matters to them', nameOf(FEELINGS, val(a, 'q07'))], ['How you know', { told: 'A customer told you', seen: 'You’ve seen it happen again and again', guess: 'It’s your guess. Ask your next customer.' }[val(a, 'v08')] ?? 'Not checked yet. Ask your next customer.'], ['Who else would notice', val(a, 'v05')], ['A good day afterwards', val(a, 'v07')], ['How you both know it’s done', val(a, 'q08x') || val(a, 'v09')], ['What depends on them, not you', val(a, 'v09x')]] as [string, string][]).filter(([, v]) => v) },
    { head: 'Ask your next customer' }, { list: ['What was your last bad day like, before you bought?', 'What does a good, normal day look like now?', 'If nothing else changed, what would still be missing?'] },
    { head: 'What you can show them' }, { list: (e.lists.proof ?? []).filter((r) => val(r, 'words')).map((r) => `${sentence(val(r, 'words'))} ${proofProblem(r) || 'Ready to show.'}${val(r, 'ref') ? ` Kept in: ${bare(val(r, 'ref'))}.` : ''}`) },
    { list: vals(a, 'q21').filter((x) => x !== 'none').map((x) => `Get this ready: ${nameOf(LADDER, x).toLowerCase()}.`) });

  const lever = weakest(after, val(a, 'q10') || null), worry = val(a, 'q10'), sorted = sortFixes(e.lists.fixes ?? []);
  add('strength', 'How strong your offer is',
    before.some((f) => f !== null) && { head: 'Before' }, before.some((f) => f !== null) && { rows: barWords(before).map((b): [string, string] => [b.name, b.words]) },
    { head: 'Now' }, { rows: barWords(after).map((b): [string, string] => [b.name, b.words]) }, overall(after) && `Altogether: ${overall(after)}`, COPY.caption,
    { head: 'Worries, turned into answers' }, { rows: chosenBlocks(a).map((b): [string, string] => [b.say, sortedIdeas.filter((x) => x.id.startsWith(`${b.id}.`) && ['lead', 'big'].includes(x.box)).map((x) => `${x.text} (${FIX_KINDS[Number(x.id.slice(-1))].toLowerCase()})`).join('. ') || 'No fix chosen yet.']) },
    { head: 'What you kept, and what you let go' }, { list: sortedIdeas.map((x) => `${x.text}: ${{ lead: 'keep, and lead with it. They love it, and it costs you little.', big: 'keep, if your price covers it. They love it, but it costs you a lot.', small: 'let go. It’s cheap, but they don’t care much.', heavy: 'let go. It costs you a lot, and they don’t care much.' }[x.box]}`) },
    { head: 'Do this next' }, { list: [next.now, ...next.later].map((n) => n.title) },
    { head: `Ways to lift “${barWords(after).find((b) => b.lever === lever)!.name}”` }, { list: plays(e, after).map((p) => `${p.title}. ${p.how} Check first: ${p.first}`) },
    worry && { head: `Three ways to calm “${nameOf(HESITATIONS, worry)}”` }, worry && { list: [...(THREE_WAYS[worry] ?? THREE_WAYS.other)] },
    { head: 'Your ideas, sorted' }, { list: sorted.map((v) => `${bare(val(v.row, 'idea'))}: ${{ core: 'keep in your main offer', yes: 'add it', simplify: 'make it simpler', check: 'check it first', no: 'leave it out' }[v.keep]}. ${v.why}`) },
    { head: 'Something free anyone could use today' }, val(a, 'gift'), val(a, 'gift') && 'Afterwards, ask: “What did you use, and what wasn’t clear?”');

  const room = priceRoom(e, d.costs), says = YES_SAYS[val(a, 'yesRate')], told = (list: Move[]) => ({ list: list.map((m) => `${m.title}. ${m.say ? `Say: ${m.say} ` : ''}${m.how}`) });
  const money = moneyView(d), lim = limits(e, d.costs, now);
  add('money', 'Your price and your time',
    worth && { head: 'Are you charging what it’s worth?' }, worth, !!says && { head: 'Could you charge a little more?' }, says, room, { head: 'Your sums' }, { rows: money.rows }, { list: money.notes }, ...levelView(d).flatMap((l): Block[] => [{ head: `Option: ${l.name}` }, { rows: l.rows }]),
    { head: 'What they’d do without you' }, val(a, 'f10'), { head: 'What people said when they said no' }, { list: (e.lists.nos ?? []).map((r) => sentence(val(r, 'f14'))).filter(Boolean) },
    { head: 'Limits and dates' }, { list: lim.notes }, 'These are estimates from your own numbers.');

  const readers = e.lists.readers ?? [], knew = (k: string) => readers.filter((r) => vals(r, 'got').includes(k)).length, f = funnelView(a);
  add('use', 'What to say, and how to test it',
    { rows: sayings(d) }, { head: 'When they’re not sure' }, told(notSure(d.pub, a)), { head: 'After they say yes' }, told(afterYes(d.pub, a)), { head: 'Your first five customers' }, told(firstFive(a)), { head: 'First lines to choose from' }, { list: firstLines(d.pub, a).map((x) => x.line) }, { head: 'What to post' }, { list: angles(d.pub, a).map((x) => `${x.title}. Start with: ${x.hook} ${x.how}`) }, { head: 'How to write it' }, { list: copyTips(d.pub, a).map((x) => `${x.tip} Try: ${x.try}`) }, { head: 'When people stop noticing it' }, 'Change the smallest thing first, and only one at a time.', { list: refresh(d.pub, a).map((x) => `${x.what}. ${x.how}`) }, { head: 'Test it' },
    { list: ['Show your offer to five people like your customers. Don’t explain it.', 'Ask: Who is it for? What changes? What must I do? What does it cost? What happens next? What do you still doubt?', 'Then change one thing only, and count what happens. Keep everything else the same.', 'Stop if a line turns out to be untrue, or if you can’t keep up with the work.'] },
    readers.length > 0 && { rows: ([['Knew who it’s for', 'who'], ['Knew what changes', 'change'], ['Knew what they must do', 'do'], ['Knew the cost', 'cost'], ['Knew the next step', 'next']] as const).map(([n, k]): [string, string] => [n, `${knew(k)} of ${readers.length}`]) },
    { list: readers.map((r) => val(r, 'doubt')).filter(Boolean).map((t) => `Still doubted: ${sentence(t)}`) },
    { head: 'Where people drop out' }, { rows: f.rows }, { list: f.notes }, ...testView(e).flatMap((t): Block[] => [{ head: t.name }, { rows: t.rows }]),
    { head: 'Words you copied' }, { list: kit(d.pub, false).filter((k) => e.copies.includes(k.id)).map((k) => k.title) },
    { head: 'Not answered yet' }, { list: [...SCREENS.filter((s) => e.skipped.includes(s.id)).map((s) => s.title), ...MODULES.filter((m) => !e.done.includes(m.id)).map((m) => m.title)] },
    `Made ${formatCompleted(now)}. Check prices, times and limits again before each new customer. If you’ve already sent a page, changing it here doesn’t change their copy.`, COPY.notLegal);
  return out;
}

export const reportText = (sections: Section[], made: string) => ['PRIVATE STRATEGY REPORT', `Only for you. Made ${made}.`, ...sections.map((s) => `${s.title.toUpperCase()}\n\n${s.parts.map((x) => (typeof x === 'string' ? x : 'head' in x ? `\n${x.head}` : 'list' in x ? x.list.map((i) => `- ${i}`).join('\n') : x.rows.map(([k, v]) => `${k}: ${v}`).join('\n'))).join('\n')}`)].join('\n\n');

export function resultEmail(e: Entry, d: Draft, name: string) {
  const { now } = whatNext(e, d);
  return { subject: `${name}, your new offer is ready`, lines: [`Hello ${name},`, `Here’s what to do next: ${now.title}`, 'Your new offer:', ...[d.pub.title, d.pub.buyerLine, d.pub.headline, d.pub.benefit, d.pub.priceOrQuote].filter((x): x is string => !!x), 'Show it to five people this week, and don’t explain it. If they can tell you what changes, you’re ready to use it.', 'Ismail, Scale with Olaiya'] };
}
