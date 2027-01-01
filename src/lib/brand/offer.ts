// A first draft of someone's offer, made from their brand answers. Only Ismail sees it, on the lead card.
// It never invents proof, results, limits or a guarantee: what they didn't say stays an open gap.
// No secrets here, so the practice page uses it too.
import { FIELDS, filled, isDental, offerGaps, question, words, type BrandAnswers } from '../../content/brand-brief.ts';
import { parts as read } from './parts.ts';
import { lintLine, numbersIn } from '../../../tools/free-tools/src/offer/lint.ts';
import { findTrade, guessNiches, type Extra, type Problem } from '../../../tools/free-tools/src/offer/trades.v1.ts';

/** Their own words, an idea of ours to check with them, or something nobody has said yet. */
export type From = 'theirs' | 'idea' | 'gap';
export interface Line { from: From; text: string }
export interface Part { id: string; name: string; lines: Line[] }
export interface Score { name: string; level: 0 | 1 | 2; say: string }
export interface DraftOffer { kind: string; names: string[]; parts: Part[]; ready: number; value: Score[]; market: Score[]; fixes: { say: string; ways: string[] }[]; stall?: string; asks: string[]; watch: { line: string; why: string }[] }

/** What the ideas are drawn from. Each worry has three ways to ease it: how it feels, how easy it is, and doing it all for them. */
interface Pack { problems: Problem[]; extras: Extra[]; wow: [string, string]; boxes: [string, string] }
const DENTAL: Pack = {
  wow: ['Every Photo Smile', 'Finally Smiling'], boxes: ['Plan', 'Promise'],
  problems: [
    ['“I don’t like my smile.”', 'hiding your teeth in photos', 'Hidden Smiles', 'A picture of what the plan could look like, before they decide', 'Photos taken at every stage, so they see it changing', 'One person who follows their case from the first visit to the last'],
    ['“Nobody tells me the full price.”', 'never knowing the full price', 'Surprise Bills', 'The full price said out loud at the first visit', 'One written price for the whole treatment', 'The insurance forms filled in and sent for them'],
    ['“I’m scared it will hurt.”', 'dreading the chair for days', 'Chair Nerves', 'A raised hand stops everything, every time', 'A first visit that is only a talk and a scan', 'A call the evening after treatment to see how they are'],
    ['“I can’t keep taking time off work.”', 'losing half a day to every visit', 'Lost Mornings', 'A message when the chair is nearly ready', 'Evening or early visits kept for people who work', 'Every visit booked for the whole treatment on day one'],
    ['“I asked, and nobody got back to me.”', 'asking and hearing nothing', 'Unanswered Messages', 'A reply that says when a person will call', 'Times to choose from in the first message', 'One named person who looks after them until they start'],
  ],
  extras: [['A first photo and a last photo, side by side, for them to keep', 'The Then and Now Photo', 'they see how far they have come'], ['A small travel kit for cleaning', 'The Lunch Bag Kit', 'looking after it is easy away from home']],
};
/** Worry answers, and the kind of fix that eases each. */
const WORRY: Record<string, string> = {
  trust: 'They need to see it first. Show a real piece of work, or let them meet the person who does it.',
  price: 'Show what is included beside the price, and what it costs them to leave things as they are. Add something they would love before you cut the price.',
  time: 'Give them a good thing early, and a simple list of dates so they see each step coming.',
  effort: 'Take one job off their list, and ask for everything else at once.',
  risk: 'Say plainly what happens if it isn’t right. It has to be something they already do, or are ready to do.',
  other: 'Name one thing they do with care that nobody else talks about.',
  later: 'Find a true reason to start now, such as a date, a season or the few places they really have.',
};
const STALL: Record<string, string> = {
  quiet: 'They ask the price, then go quiet. Lead with what changes for them and what is included, and give the price last.',
  think: 'They say they’ll think about it. Ask what the one open question is, and make the first step smaller.',
  cheaper: 'They find someone cheaper. Put the two side by side, and show what the cheaper one leaves out.',
  late: 'They reply too late. This is where your follow-up system fits, once the brand is done.',
  few: 'Not many people ask in the first place. The offer needs to be seen where these people already gather.',
  unsure: 'They don’t know why people don’t buy. Ask them to write down the reason for the next ten.',
};

const one = (a: BrandAnswers, id: string) => (typeof a[id] === 'string' ? (a[id] as string).trim() : '');
const lines = (a: BrandAnswers, id: string, most = 6) => one(a, id).split('\n').map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean).slice(0, most);
const picks = (a: BrandAnswers, id: string) => (Array.isArray(a[id]) ? (a[id] as string[]) : []);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const lc = (t: string) => (/^(?:[A-Z][A-Z0-9]|I\b)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const bare = (t: string) => t.replace(/\s+/g, ' ').trim().replace(/[\s.;,]+$/, '');
const end = (t: string) => (/[.!?…”"]$/.test(t) ? t : `${t}.`);
/** Said to the customer, not about them. */
const toYou = (t: string) => t.replace(/\b(they|them)\b/gi, 'you').replace(/\btheir\b/gi, 'your').replace(/\bthemselves\b/gi, 'yourself').replace(/\btheirs\b/gi, 'yours');
const count = (t: string) => t.split(/\s+/).filter(Boolean).length;

/** What they can do afterwards, without “now they can” in front. */
const dream = (a: BrandAnswers) => toYou(bare(lines(a, 'after', 1)[0] ?? '').replace(/^[“"]|[”"]$/g, '').replace(/^(now[, ]+)?(they|you|people|customers|clients|patients)([’']ll| can| will| could)( now| be able to| finally)* /i, '').replace(/^(now[, ]+)?(can|to) /i, ''));
/** A tired-of line that reads well after “without”. Full sentences and lines with “never” don't, so they stay on their own. */
const fits = (p: string) => count(p) <= 10 && !/^(they|it|there|nobody|no|not|never|i|we|he|she|you|when|if|because|can[’']?t|don[’']?t)\b/i.test(p) && (/^\w+ing\b/i.test(p) || /\b(who|that|which)\b/i.test(p) || (count(p) <= 4 && !/\b(is|are|was|were|has|have|don[’']t|doesn[’']t|never|takes?|costs?|looks?|hurts?|feels?)\b/i.test(p)));
const pains = (a: BrandAnswers) => lines(a, 'tired').map((p) => lc(toYou(bare(p).replace(/^(they[’']re |i[’']m )?(tired|sick) of /i, ''))));

const SMALL = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'that', 'who', 'your', 'you', 'it', 'is', 'are', 'not', 'never', 'no', 'when', 'from', 'their', 'they', 'i', 'my', 'me', 'we', 'be', 'at', 'up', 'nothing', 'like', 'people', 'know', 'real', 'get', 'getting', 'want', 'always', 'them', 'this', 'one', 'will', 'have', 'don', 'can', 'ever', 'just']);
const keys = (t: string) => new Set(t.toLowerCase().replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 2 && !SMALL.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, '')));
/** The trade's own problem that is closest to what they wrote, if any word is shared. */
const nearest = (pain: string, all: Problem[]) => { const mine = keys(pain); return all.map((p) => ({ p, n: [...keys(`${p[0]} ${p[1]} ${p[2]}`)].filter((w) => mine.has(w)).length })).sort((x, y) => y.n - x.n).find((x) => x.n > 0)?.p; };

const theirs = (text: string): Line => ({ from: 'theirs', text }), idea = (text: string): Line => ({ from: 'idea', text }), gap = (text: string): Line => ({ from: 'gap', text });
const proofWord = (a: BrandAnswers) => { const q = question('proof'); return picks(a, 'proof').filter((v) => v !== 'none').map((v) => q.options!.find((o) => o.value === v)!.label); };

export function draftOffer(given: BrandAnswers): DraftOffer {
  // A joined answer is read back into its parts, so a half that is missing stays a gap.
  const a = read(given);
  const dental = isDental(a), field = one(a, 'field'), person = dental ? 'patient' : 'customer';
  // A cake shop gets ideas for cakes, where the tool knows that smaller trade. Otherwise, ideas for the whole trade.
  const close = guessNiches(`${lines(a, 'offers', 1)[0] ?? ''} ${one(a, 'does')}`).find((n) => n.parent === field);
  const pack: Pack = dental ? DENTAL : (close ?? findTrade(field) ?? findTrade('other')!);
  const win = dream(a), tired = pains(a), said = lines(a, 'tired').map(cap), main = bare(lines(a, 'offers', 1)[0] ?? ''), near = tired.map((t) => nearest(t, pack.problems));
  const good = tired.find(fits), proof = proofWord(a), worry = picks(a, 'worry');

  const promise = win && end(good && !/\b(without|no more|instead of)\b/i.test(win) ? `${cap(win)}, without ${good}` : cap(win));
  const notice = bare(one(a, 'notice')), who = one(a, 'customer').split('\n')[0];
  const some = (id: string, most?: number) => lines(a, id, most).map((l) => theirs(cap(l)));
  const or = (found: Line[], ...rest: Line[]) => (found.length ? found : rest);
  const full = [...new Set([...near.filter((p) => p !== undefined), ...pack.problems])];

  const parts: Part[] = [
    { id: 'promise', name: 'The promise', lines: [...(promise ? [theirs(promise)] : [gap('What changes for them. Finish “Now they can…” with something you could film with a phone.')]), ...(notice ? [theirs(`What they’d love to hear: ${/^[“"]/.test(notice) ? notice : `“${cap(notice)}”`}`)] : [])] },
    { id: 'who', name: 'Who it’s for', lines: [...(who ? [theirs(cap(who))] : [gap(`One kind of ${person}, not everyone.`)]), ...(one(a, 'notfor') ? [theirs(`Not for: ${lc(one(a, 'notfor'))}`)] : [])] },
    { id: 'get', name: 'What they get', lines: [...(main ? [theirs(main)] : []), ...or(some('inside').filter((l) => bare(l.text).toLowerCase() !== main.toLowerCase()), gap('Everything that’s included in the main one, one thing on each line.'))] },
    { id: 'extras', name: 'Extras that come with it', lines: [...some('extra'), ...pack.extras.map(([what, name, so]) => idea(`${name}. ${what}, so ${so}.`))] },
    { id: 'hands', name: 'What’s taken off their hands', lines: [...some('handle'), ...full.slice(0, one(a, 'handle') ? 1 : 2).map((p) => idea(p[5]))] },
    { id: 'steps', name: 'How it works', lines: or(some('way', 7).map((l, i) => theirs(`${i + 1}. ${l.text}`)), gap('Three short steps, from the first message to the finished thing.')) },
    { id: 'soon', name: 'How soon', lines: [...or(some('first', 1).map((l) => theirs(`First good thing: ${lc(l.text)}`)), gap('A good thing they get early, and how soon. This matters more than the full length.')), ...or(some('finish', 1).map((l) => theirs(`The whole thing: ${lc(l.text)}`)), gap('How long the whole thing takes.'))] },
    { id: 'effort', name: 'What they have to do', lines: or(some('effort'), gap('What they must do, bring or wait for. Shorter is better.')) },
    { id: 'proof', name: 'Why believe it', lines: [...proof.map((p) => theirs(p)), ...some('unseen', 2),
      ...(proof.length || one(a, 'unseen') ? [] : [gap(picks(a, 'proof').includes('none') ? 'They have nothing to show yet.' : 'Something real a person can look at before they pay.')]),
      ...(proof.length ? [] : [idea(dental ? 'Show how a first visit goes, step by step, and who they will meet. No patient needs to be in it.' : 'Make one sample with made-up details, or show the steps behind the work.')])] },
    { id: 'mend', name: 'If something isn’t right', lines: or(some('mend', 3), gap('What they already do when something goes wrong. Write no guarantee until they’ve said it.'), idea(dental ? 'Promise the service and never the result: seen on time, the price agreed in writing, one person to call.' : 'Ask if they’d be ready to put it right at no charge, and for how long.')) },
    { id: 'price', name: 'The price', lines: or(some('mainprice', 1), gap('What the main one costs, or a range.')) },
    { id: 'now', name: 'A true reason to start now', lines: [...or([...some('room', 1).map((l) => theirs(`Room each month: ${lc(l.text)}`)), ...some('season', 1).map((l) => theirs(`Busy times: ${lc(l.text)}`))], gap('No real limit or season given. Leave this out unless there is one.'))] },
    { id: 'next', name: 'The next step', lines: [idea(dental ? 'One small step: send a message and choose a time for a first visit.' : 'One small step: send one message to ask for a place or a price.')] },
  ];

  const stalls = [a.stall ?? []].flat().map((s) => STALL[s]).filter(Boolean);

  const level = (...have: unknown[]): 0 | 1 | 2 => { const n = have.filter(Boolean).length; return n === 0 ? 0 : n === have.length ? 2 : 1; };
  const say = (l: 0 | 1 | 2, ...t: [string, string, string]) => t[l];
  const dreamLevel = level(win && count(win) >= 4, notice, tired.length), sure = level(proof.length > 1, one(a, 'mend'), one(a, 'unseen')), soon = level(one(a, 'first'), one(a, 'finish')), easy = level(one(a, 'handle'), one(a, 'effort'));
  const value: Score[] = [
    { name: 'Dream outcome', level: dreamLevel, say: say(dreamLevel, 'We don’t know what changes for them yet.', 'Make it clearer: what people will see them doing, and what stops bothering them.', 'You have the change, the worry it ends, and what others will say.') },
    { name: 'Belief that it will work', level: sure, say: say(sure, 'Nothing here makes a stranger sure yet.', `Add what’s missing: ${[proof.length < 2 && 'more real proof', !one(a, 'mend') && 'what happens if it isn’t right', !one(a, 'unseen') && 'the care people never see'].filter(Boolean).join(', ')}.`, 'They can show real proof, they say what happens if it goes wrong, and there is a good story behind the work.') },
    { name: 'Time until they get it', level: soon, say: say(soon, 'We don’t know how long anything takes.', one(a, 'first') ? 'Ask how long the whole thing takes.' : 'Find one good thing they can have in the first days.', 'There is an early win, and a clear finish. See if the early win can come sooner.') },
    { name: 'Effort and sacrifice', level: easy, say: say(easy, 'We don’t know what it asks of them.', one(a, 'handle') ? 'Ask what the person has to do, then take one thing off that list.' : 'Ask what they could take off the person’s hands.', 'Look at the list of what they have to do, and ask if the business could do one of them instead.') },
  ];

  const mark = (id: string, map: Record<string, [0 | 1 | 2, string]>, name: string): Score => { const [l, text] = map[one(a, id)] ?? [0, 'Not answered yet.']; return { name, level: l, say: text }; };
  const market: Score[] = [
    mark('urgent', { now: [2, 'They want it gone now.'], month: [2, 'They want it within weeks.'], someday: [1, 'It can wait, so aim at the people it bothers most.'], unsure: [0, 'They’re not sure. Ask three customers.'] }, 'It hurts enough'),
    mark('spend', { gladly: [2, 'They pay gladly when it’s right.'], compare: [2, 'They compare, then pay for the better one. Make the difference easy to see.'], cheapest: [1, 'Most choose the cheapest. Look for the part of this group that already pays for good work.'], unsure: [0, 'They’re not sure. Ask what the last five paid for something like it.'] }, 'They can pay'),
    filled(a.gather) ? { name: 'Easy to find', level: 2, say: lines(a, 'gather', 3).join(', ') } : { name: 'Easy to find', level: 0, say: 'We don’t know where they gather.' },
    mark('growing', { more: [2, 'More people ask than last year.'], same: [1, 'About the same as last year.'], fewer: [1, 'Fewer people ask than last year. Find out why before they spend on adverts.'], unsure: [0, 'They’re not sure yet.'] }, 'Growing'),
  ];

  const tag = near.find((p) => p !== undefined)?.[2], [w1, w2] = pack.wow, [b1, b2] = pack.boxes, brand = bare(one(a, 'brand'));
  const names = [`The ${w1} ${b1}`, tag && `The No More ${tag} ${b2}`, `The ${w2} ${b2}`, brand && count(brand) <= 4 && `The ${brand.replace(/^the /i, '')} ${b1}`].filter((n): n is string => Boolean(n));

  const numbers = ['1', '2', '3', '4', '5', ...Object.values(a).flat().flatMap((t) => numbersIn(String(t)).map((n) => n.value))];
  const watch = parts.flatMap((p) => p.lines.filter((l) => l.from === 'theirs')).flatMap((l) => lintLine(l.text, { approvedNumbers: numbers, hasRemedy: Boolean(one(a, 'mend')), hasEvidence: l.text.startsWith('What they’d love') }).slice(0, 1).map((i) => ({ line: l.text, why: `${i.why} ${i.fix}` })));

  return {
    kind: FIELDS.find((f) => f.value === field)?.label ?? 'They didn’t say what kind of business it is', names, parts, ready: parts.filter((p) => !p.lines.some((l) => l.from === 'gap')).length, value, market,
    fixes: [...tired.flatMap((_, i) => (near[i] ? [{ say: said[i], ways: [near[i]![3], near[i]![4], near[i]![5]] }] : [])),
      ...(tired.some((_, i) => !near[i]) ? [{ say: said.filter((_, i) => !near[i]).map(bare).join('. '), ways: ['Find three ways to end it: one that makes it feel better, one that makes it easier, and one where the business does it all.'] }] : []), ...worry.map((w) => ({ say: words(question(given.stops ? 'stops' : 'worry'), { stops: [w], worry: [w] }), ways: [WORRY[w]] }))],
    ...(stalls.length > 0 && { stall: stalls.join(' ') }),
    asks: offerGaps(given).map((q) => q.ask), watch,
  };
}

const TAG: Record<From, string> = { theirs: '', idea: ' (our idea, check with them)', gap: '' };
/** The draft in plain words, to copy and work on. */
export const offerText = (a: BrandAnswers, d = draftOffer(a)): string => [
  `DRAFT OFFER: ${one(a, 'brand') || 'no name yet'}`, `NAME IDEAS\n${d.names.map((n) => `- ${n}`).join('\n')}`,
  ...d.parts.map((p) => `${p.name.toUpperCase()}\n${p.lines.map((l) => `- ${l.from === 'gap' ? 'STILL MISSING: ' : ''}${l.text}${TAG[l.from]}`).join('\n')}`),
].join('\n\n');
/** What is still missing, as a message about their brand. */
export const askText = (name: string, asks: string[]): string => `Hi ${name.trim().split(/\s+/)[0]}, a few more answers will help me shape your brand. Short ones are fine.\n\n${asks.map((q, i) => `${i + 1}. ${q}`).join('\n')}`;
