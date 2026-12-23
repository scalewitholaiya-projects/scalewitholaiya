// The short way: a few taps in, whole offers out. The owner says what they do, and this file
// does the thinking: who, worries, ways to help, bonus, promise and name. No screen code.
// It runs on this device from our own written ideas. No live AI is connected.
import type { Row } from './data.v1.ts';
import { blocksFor, chosenBlocks, fitPlace, promise } from './engine.ts';
import type { Block } from './engine.ts';
import { extract } from './extract.ts';
import { NICHES, findTrade, guessNiches, guessTrade, packOf } from './trades.v1.ts';
import type { Niche, Trade } from './trades.v1.ts';

const val = (a: Row, id: string): string => (typeof a[id] === 'string' ? (a[id] as string).trim() : '');
const vals = (a: Row, id: string): string[] => (Array.isArray(a[id]) ? (a[id] as string[]) : []);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const yours = (t: string) => t.replace(/\btheir\b/g, 'your').replace(/\bthemselves\b/g, 'yourself').replace(/\bthey’re\b/g, 'you’re').replace(/\bthey\b/g, 'you');
export const nicheOf = (a: Row): Niche | undefined => NICHES.find((n) => n.id === val(a, 'sub'));

export const HEADACHES: { value: string; label: string; stall: string; tip: string }[] = [
  { value: 'few', label: 'Not enough people ask', stall: 'few', tip: 'A better offer can’t help people who never see it. Put the first line of your new offer in one place they already look, and leave it there for a month.' },
  { value: 'quiet', label: 'They go quiet when they hear the price', stall: 'hesitate', tip: 'Say what they get before you say the price. Then ask, “What would make this an easy yes?” and wait.' },
  { value: 'haggle', label: 'They always ask for a lower price', stall: 'discount', tip: 'Never give the same thing for less. Take something out, or add a small gift and keep your price.' },
  { value: 'once', label: 'They buy once and don’t come back', stall: 'disappointed', tip: 'Message every customer a few days later and ask how it’s going. Then offer the next thing they’ll need.' },
  { value: 'full', label: 'I’m too busy to take more', stall: 'unsure', tip: 'This is the right time to raise your price for new customers, before you hire or work longer days.' },
];

// ---------- understanding what they told us ----------
export interface Understood { niches: Niche[]; trade?: Trade; set: Row; where: string; buyer: string }
export function understand(text: string): Understood {
  const found = extract(text), set: Row = {};
  for (const id of ['price', 'from', 'setup']) Object.assign(set, found.find((f) => f.id === id)?.set);
  const items = found.filter((f) => /^item\d$/.test(f.id)).slice(0, 2);
  items.forEach((f, i) => { set[`item${i + 2}`] = cap(Object.values(f.set)[0]); });
  const where = /\b(come|comes|go|travel|drive) to (you|your|them|their|people|customers|clients|homes?)\b|\bmobile\b|\bhome (service|visits?)\b|\bat (your|their) (home|door|office|place|house)s?\b/i.test(text) ? 'theirs'
    : /\bonline\b|\bzoom\b|\bremote(ly)?\b|\bvideo calls?\b|\bvirtual(ly)?\b/i.test(text) ? 'online' : /\b(my|our) (shop|salon|studio|office|clinic|store|place|garage|workshop|restaurant|gym)\b|\bwalk[- ]?ins?\b/i.test(text) ? 'ours' : '';
  const buyer = found.find((f) => f.id === 'buyer')?.set.q03 ?? '';
  return { niches: guessNiches(text), trade: guessTrade(text), set, where, buyer: buyer.split(' ').length <= 9 && !/\b(home|homes|events?|weddings?|part(y|ies)|birthdays?)$/i.test(buyer) ? buyer : '' };
}
const LATER = ['q03', 'q06', 'problems', 'big', 'ideas', 'bonus', 'title', 'head', 'hook', 'personal', 'personalUse', 'evenIf', 'item1', 'item2', 'item3', 'option', 'trigger', 'kind', 'pledgeOk', 'q15', 'price', 'priceTo', 'unit', 'q16', 'q16from', 'setup', 'setupPrice', 'gets', 'made', 'where', 'delivN', 'delivU', 'steps', 'step1', 'step2', 'step3'];
/** Chooses the kind of business, and forgets ideas that belonged to a different one. */
export function useKind(a: Row, id: string): void {
  const pack = findTrade(id);
  if (!pack) return;
  const read = understand(val(a, 'q01')), niche = NICHES.find((n) => n.id === id);
  for (const k of LATER) delete a[k];
  a.trade = niche ? niche.parent : id;
  if (niche) { a.sub = id; a.label = niche.plain; } else { delete a.sub; a.label = val(a, 'label'); }
  a.kindOf = niche?.sells ?? 'service';
  if (a.kindOf !== 'product') a.where = read.where || niche?.where || 'mix';
  if (a.kindOf !== 'service') a.made = 'order';
  Object.assign(a, read.set);
  a.unit = val(a, 'unit') || niche?.unit || 'project';
}
export const whoOptions = (a: Row): string[] => { const own = understand(val(a, 'q01')).buyer, list: string[] = [...(packOf(a)?.parts ?? [])]; return own && !list.includes(own) ? [own, ...list] : list; };

// ---------- the thinking ----------
/** The ones they tapped, topped up so there are always two worries to answer. */
const worries = (a: Row): Block[] => { const mine = chosenBlocks(a), rest = blocksFor(a).filter((b) => !mine.some((m) => m.id === b.id)); return [...mine, ...rest].slice(0, Math.max(2, mine.length)); };
export const STYLES = ['Kind little touches', 'Easy for them', 'You do it all'];
export interface Ready { id: string; name: string; line: string; moment: string; win: string; hook: string; even: string; style: number; ideas: { id: string; text: string }[]; bonus: { id: string; name: string; text: string }; blocks: string[] }
/** One problem, many ways out: how it feels, how to make it easy, and how to take it away completely. */
const waysOut = (list: Block[], style: number) => [[list[0], style], [list[1], style], [list[0], (style + 1) % 3]].map(([b, k]) => ({ id: `${(b as Block).id}.${k}`, text: (b as Block).fixes[k as number] }));
const HOOKS = [(p: string) => `Nobody should have to put up with ${p}.`, (p: string) => `You’ve had enough of ${p}.`, (p: string) => `You can say goodbye to ${p}.`];
export function readyOffers(a: Row): Ready[] {
  const pack = packOf(a) ?? findTrade('other')!, niche = nicheOf(a), list = worries(a);
  const [box, plan] = pack.boxes;
  const written = niche ? niche.offers.map(([name, line, moment], i) => ({ name, line: fitPlace(a, line), moment: fitPlace(a, moment), win: niche.outcomes[i] }))
    : pack.outcomes.map((win, i) => ({ name: [`The ${pack.wow[0]} ${box}`, `The ${pack.wow[1]} ${plan}`, `The ${pack.wow[0]} ${plan}`][i], line: `${cap(yours(win))}.`, moment: '', win }));
  const taken = new Set(written.map((x) => x.name));
  // The first name that is new, and doesn’t say the same word twice.
  const fresh = (...names: string[]) => { const n = names.find((x) => !taken.has(x) && !/\b(\w+) \1\b/i.test(x)) ?? names[0]; taken.add(n); return n; };
  const made = [0, 1, 2].map((i) => {
    const b = i ? list[1] : list[0], win = pack.outcomes[(i + 1) % 3];
    return { name: i === 2 ? fresh(`The ${pack.wow[0]} ${plan}`, `The ${pack.wow[1]} ${plan}`, `The ${pack.wow[1]} ${box}`, `The ${pack.wow[0]} ${box}`) : fresh(`The No More ${b.tag} ${i ? box : plan}`, `The No More ${b.tag} ${i ? plan : box}`), line: promise({ q06: win, myPain: b.pain, evenIf: pack.evens[i % 2] }), moment: written[(i + 1) % 3].moment, win };
  });
  return [...written, ...made].map((x, i) => {
    const style = i % 3, gift = pack.extras[i % 2], second = list[1].pain;
    return { ...x, id: String(i), style, hook: HOOKS[i % 3](second), even: pack.evens[i % 2], ideas: waysOut(list, style), bonus: { id: `x-${pack.id}-${i % 2}`, name: gift[1], text: `${gift[0]}, so ${gift[2]}` }, blocks: list.map((b) => b.id) };
  });
}
/** Fills in the whole offer from one tap. Everything can be changed, and nothing goes out without a yes. */
export function compose(a: Row, id: string): void {
  const x = readyOffers(a).find((o) => o.id === id), pack = packOf(a)!, niche = nicheOf(a);
  if (!x) return;
  const again = val(a, 'option') === id && x.ideas.every((i) => x.blocks.some((b) => i.id.startsWith(`${b}.`))) && vals(a, 'ideas').every((i) => x.blocks.some((b) => i.startsWith(`${b}.`)));
  Object.assign(a, { option: id, title: x.name, head: x.line, hook: x.hook, q06: x.win, evenIf: x.even, problems: x.blocks, big: x.blocks[0], personalUse: x.moment ? 'keep' : 'drop', personal: x.moment });
  if (!again) {
    Object.assign(a, { ideas: x.ideas.map((i) => i.id), bonus: [x.bonus.id] });
    // Safe starting points for the parts most people never think about.
    a.item1 = val(a, 'item1') || (niche?.gets ?? `${cap(val(a, 'label') || 'The work')}, just as we agree it with you`);
    a.trigger = pack.triggers[0];
    Object.assign(a, { kind: niche?.pledge ?? 'fix', windowN: '3', windowU: 'calendar days', replyN: '5', replyU: 'working days', q17: val(a, 'q17') || 'discuss', q12: a.q16 === 'recurring' ? 'ongoing' : 'agreed', start: 'agreed', sc: 'nothing', ur: 'nothing', q15: ['none'] });
    Object.assign(a, { q13: ['answer'], 'dutyText-answer': 'answers to a few questions', 'duty-answer': 'keep' });
    delete a.pledgeOk;
  }
  // Private answers the longer questions would have asked. "Not sure" is the honest one.
  for (const k of ['q04', 'q07', 'q08']) a[k] = val(a, k) || 'unsure';
  a.q02 = HEADACHES.find((h) => h.value === val(a, 'headache'))?.stall ?? 'unsure';
  a.core = pack.core;
}
/** Turns "a price each month" into the answers the price line needs. */
export function settlePrice(a: Row): void {
  if (a.q16 === 'quote') { a.quoteOk = 'yes'; return; }
  const repeats = ['week', 'month', 'year'].includes(val(a, 'unit'));
  if (a.q16 === 'recurring' && !repeats) a.q16 = 'fixed';
  if (a.q16 !== 'range' && a.q16 !== 'from') a.q16 = repeats ? 'recurring' : 'fixed';
  if (a.q16 === 'from' && !val(a, 'base')) a.q16 = repeats ? 'recurring' : 'fixed';
  if (repeats && a.q16 === 'recurring') Object.assign(a, { q16from: 'same', setup: val(a, 'setup') || 'no' });
}

/** Which short step still needs an answer, or 0 when the offer is built. */
export function quickGap(a: Row): number {
  if (!packOf(a) || !val(a, 'label')) return 1;
  if (!val(a, 'q03')) return 2;
  if (!vals(a, 'problems').length) return 3;
  if (!val(a, 'q05') || !val(a, 'q16') || (a.q16 !== 'quote' && !val(a, 'price'))) return 4;
  if (!val(a, 'title') || !val(a, 'head')) return 5;
  return val(a, 'pay') && val(a, 'extraPay') && val(a, 'pledgeOk') ? 0 : 6;
}

/** Other good words for one line, so changing it is a tap and not a blank box. */
export function alternatives(slot: string, a: Row, now: string): string[] {
  const all = packOf(a) ? readyOffers(a) : [], [kind] = slot.split('.');
  const list = ({ title: all.map((x) => x.name), headline: all.map((x) => x.line), benefit: all.map((x) => x.moment), buyerLine: worries(a).slice(1).flatMap((b) => HOOKS.map((f) => f(b.pain))),
    included: blocksFor(a).flatMap((b) => b.fixes).filter((t) => !vals(a, 'ideas').some((id) => { const [b, k] = id.split('.'); return blocksFor(a).find((x) => x.id === b)?.fixes[Number(k)] === t; })) } as Record<string, string[]>)[kind] ?? [];
  return [...new Set(list)].filter((t) => t && t !== now).slice(0, 5);
}
