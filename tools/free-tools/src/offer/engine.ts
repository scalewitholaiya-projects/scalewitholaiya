// Turns a few taps into a stronger offer: the promise, the fixes, the extras, the name
// and what to post. No screen code. Nothing here reaches a customer until the owner says yes.
import { BELIEFS, CORE_WORDS, EASIER, FASTER, findTrade, guessTrade, packOf } from './trades.v1.ts';
import type { Core, Problem, Trade } from './trades.v1.ts';
import type { Row } from './data.v1.ts';
import type { PublicOffer } from './model.ts';

const val = (a: Row, id: string): string => (typeof a[id] === 'string' ? (a[id] as string).trim() : '');
const vals = (a: Row, id: string): string[] => (Array.isArray(a[id]) ? (a[id] as string[]) : []);
const bare = (t: string) => t.replace(/\s+/g, ' ').trim().replace(/[\s.;,]+$/, '');
const lc = (t: string) => (/^(?:[A-Z][A-Z0-9]|I\b)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const title = (t: string) => bare(t).split(' ').map((w, i) => (i && /^(a|an|and|the|for|of|to|in|on|with|or|at)$/i.test(w) ? w.toLowerCase() : cap(w))).join(' ');

export const tradeOf = (a: Row): Trade | undefined => packOf(a) ?? guessTrade(`${val(a, 'label')} ${val(a, 'q01')}`);
export const buyerOf = (a: Row) => lc(bare(val(a, 'q03')).replace(/^for /i, ''));

// ---------- what stops them, and the fixes ----------
export interface Block { id: string; say: string; pain: string; tag: string; fixes: string[] }
/** Lines written for a shop or salon, said another way when the owner goes to the customer. */
export const AT_YOURS: Record<string, string> = {
  'We tell you before you come if we’re running late': 'We message you when we’re on our way',
  'One chair, one customer, at your time': 'Done in your own living room, at your time',
  'A little care kit to take home': 'A little care kit to keep',
  'We message you when your chair is nearly free': 'We message you when we’re on our way',
  'You come at your time, and the chair is empty and waiting.': 'We come at your time, and there’s no bench to sit on.',
  'You’re back outside before the second half.': 'You’re back on the sofa before the second half.',
  'A quiet time for children, away from the busy hours': 'A quiet time, with his own toys nearby',
  'We ask for your phone at the door, kindly': 'We ask you to put your phone in a drawer, kindly',
  'A warm drink and a quiet seat before you go': 'We pack up quietly, so you can stay where you are',
  'You sit in the car afterwards, and don’t start it straight away.': 'The door closes softly, and you stay right where you are.',
  'Leave it with us, and get your day back.': 'Hand it over at your own door, and carry on with your day.',
  'You walk out with the same phone, and most of your money.': 'You keep the same phone, and most of your money.',
  'A message when we’re nearly ready for you': 'A message when we’re on our way',
  'Your forms done at home, before you come': 'Your forms done before we arrive',
};
export const fitPlace = (a: Row, text: string): string => (val(a, 'where') === 'theirs' ? AT_YOURS[text] ?? text : text);
const blockOf = (id: string, p: Problem): Block => ({ id, say: p[0], pain: p[1], tag: p[2], fixes: [p[3], p[4], p[5]] });
export const blocksFor = (a: Row): Block[] => { const t = packOf(a); return t ? t.problems.map((p, i) => { const b = blockOf(`${t.id}-${i}`, p); return { ...b, fixes: b.fixes.map((f) => fitPlace(a, f)) }; }) : []; };
/** The ones the owner ticked, with the most painful first. */
export const chosenBlocks = (a: Row): Block[] => blocksFor(a).filter((b) => vals(a, 'problems').includes(b.id)).sort((x, y) => Number(y.id === val(a, 'big')) - Number(x.id === val(a, 'big')));
export const painsOf = (a: Row): string[] => { const mine = lc(bare(val(a, 'myPain')).replace(/^(they[’']re |i[’']m )?(tired|sick) of /i, '')); return [...chosenBlocks(a).map((b) => b.pain), ...(mine ? [mine] : [])]; };

export const FIX_KINDS = ['Changes how it feels', 'Makes it easy', 'You do it all'];
export type Box = 'lead' | 'big' | 'small' | 'heavy';
export interface Idea { id: string; text: string; love: 'lots' | 'bit'; cost: 'little' | 'lots'; box: Box }
export const OWN = ['own1', 'own2', 'own3'];
const boxOf = (love: string, cost: string): Box => (love === 'lots' ? (cost === 'little' ? 'lead' : 'big') : cost === 'little' ? 'small' : 'heavy');
/** Every idea the owner says they could do, sorted into four boxes. */
export function ideasOf(a: Row): Idea[] {
  const picked = vals(a, 'ideas');
  const make = (id: string, text: string, guess: 'little' | 'lots'): Idea => { const love = val(a, `love-${id}`) === 'bit' ? 'bit' : 'lots', cost = (val(a, `cost-${id}`) || guess) as Idea['cost']; return { id, text, love, cost, box: boxOf(love, cost) }; };
  return [...chosenBlocks(a).flatMap((b) => b.fixes.map((text, k) => make(`${b.id}.${k}`, text, k === 2 ? 'lots' : 'little'))).filter((x) => picked.includes(x.id)), ...OWN.filter((k) => val(a, k)).map((k) => make(k, cap(bare(val(a, k))), 'little'))];
}
export const keptIdeas = (a: Row) => ideasOf(a).filter((x) => x.box === 'lead' || x.box === 'big').sort((x, y) => Number(x.box === 'big') - Number(y.box === 'big'));
/** Good extras cost little: ideas from the "lead with these" box, plus two for this kind of business. */
export interface Gift { id: string; text: string; name?: string; so?: string }
export const MOST_BONUSES = 5;
export function bonusOptions(a: Row): Gift[] {
  const t = packOf(a);
  return [...(t ? t.extras.map(([text, name, so], i) => ({ id: `x-${t.id}-${i}`, text, name, so })) : []), ...keptIdeas(a).filter((x) => x.box === 'lead').map(({ id, text }) => ({ id, text }))];
}
/** Ticked bonuses, then a head start on their next need, then a gift from a partner who has said yes. */
export const bonusesOf = (a: Row): Gift[] => [...bonusOptions(a).filter((x) => vals(a, 'bonus').includes(x.id)), ...(val(a, 'giftNext') ? [{ id: 'giftNext', text: cap(bare(val(a, 'giftNext'))) }] : []), ...(val(a, 'giftPal') && a.palOk === 'yes' ? [{ id: 'giftPal', text: cap(bare(val(a, 'giftPal'))) }] : [])].slice(0, MOST_BONUSES);
export const bonusLine = (x: Gift) => `Bonus: ${x.name ? `${x.name}. ${bare(x.text)}, so ${x.so}` : lc(bare(x.text))}. It’s included.`;
/** Kept ideas that sit in the main package. */
export const stackOf = (a: Row) => { const held = bonusesOf(a).map((x) => x.id); return keptIdeas(a).filter((x) => !held.includes(x.id)).slice(0, 6); };

export const beliefLines = (a: Row) => BELIEFS.filter((b) => b.line && vals(a, 'belief').includes(b.id)).map((b) => b.line);
export function easeLines(a: Row): string[] {
  const where: Record<string, string> = { theirs: 'We come to you.', online: 'It all happens online, so you never have to travel.' };
  return [val(a, 'kindOf') !== 'product' ? where[val(a, 'where')] : '', val(a, 'kindOf') !== 'service' && a.made === 'order' ? 'It’s made just for you, once you order.' : '',
    ...FASTER.filter((x) => vals(a, 'faster').includes(x.id)).map((x) => x.line), ...EASIER.filter((x) => vals(a, 'easier').includes(x.id)).map((x) => x.line)].filter(Boolean).slice(0, 5);
}

// ---------- the promise ----------
/** What they can do afterwards, without "they can" in front. */
export const dreamOf = (a: Row) => bare(val(a, 'q06')).replace(/^(now[, ]+)?(they|you|customers|people|clients)([’']ll| can| will| could)( now| be able to)* /i, '').replace(/^(now[, ]+)?(can|to) /i, '').replace(/\btheir\b/g, 'your').replace(/\bthemselves\b/g, 'yourself').replace(/\bthey\b/g, 'you');
/** The thing they think makes it impossible for them, said to them. */
export const evenIfOf = (a: Row) => lc(bare(val(a, 'evenIf')).replace(/^(\W*even (if|when|though) )/i, '')).replace(/\btheir\b/gi, 'your').replace(/\bthemselves\b/gi, 'yourself').replace(/\b(they|them)\b/gi, 'you');
/** The good thing, the pain that goes away with it, and the doubt it answers. */
export function promise(a: Row): string {
  const dream = dreamOf(a), pain = painsOf(a)[0], even = evenIfOf(a) && `, even if ${evenIfOf(a)}`;
  if (!dream || !pain) return '';
  return /\b(without|instead of|with no|no more)\b/i.test(dream) ? `${cap(dream)}${even}. No more ${pain.replace(/^(a|an|the) /, '')}.` : `${cap(dream)}, without ${pain}${even}.`;
}
const LEAD: Record<string, [string, string]> = {
  busy: ['When there’s already too much to do', 'one more thing to worry about'], deadline: ['When the date is getting close', 'more guessing'], mistake: ['When it’s already gone wrong once', 'the same thing twice'],
  team: ['When someone has just joined or left', 'starting from zero'], missed: ['When you’ve already missed one good chance', 'to miss another'],
};
/** Speaks to the customer about their own day, instead of saying "For X". */
export function whoLine(a: Row): string {
  const lead = LEAD[val(a, 'q04')], second = painsOf(a)[1];
  if (!buyerOf(a)) return '';
  if (val(a, 'hook')) return val(a, 'hook');
  return lead ? `${lead[0]}, the last thing you need is ${second ?? lead[1]}.` : second ? `Nobody should have to put up with ${second}.` : 'You shouldn’t have to settle for less.';
}

// ---------- the name ----------
const shortBuyer = (a: Row) => { const b = title(buyerOf(a).split(/ (?:who|that|whose|sending|with|in|near|looking|needing|and|to) /i)[0]); return b && b.split(' ').length <= 4 && !/^(People|Customers|Owners|Adults|Friends)\b/.test(b) ? b : ''; };
export function strongNames(a: Row, days: string): string[] {
  const t = packOf(a);
  if (!t) return [];
  const tag = chosenBlocks(a)[0]?.tag, plain = title(val(a, 'n1') || val(a, 'label')), buyer = shortBuyer(a), why = title(val(a, 'n3')), [one, two] = t.wow, [box, plan] = t.boxes;
  return [`The ${one} ${box}`, tag && `The No More ${tag} ${plan}`, buyer && `${one} for ${buyer}`, `The ${two} ${plan}`, tag && plain && `${plain} Without the ${tag}`, days && `The ${days} ${one} ${box}`, why && `The ${why} ${two} ${box}`, plain && `${two} ${plain}`]
    .filter((n): n is string => !!n && n.split(' ').length <= 9);
}
/** Small parts of a name. The owner picks a few, and we put them in order. */
export interface NamePart { id: 'why' | 'long' | 'goal' | 'shape' | 'who'; label: string; options: string[] }
export function nameParts(a: Row, days: string): NamePart[] {
  const t = packOf(a) ?? findTrade('other')!, buyer = shortBuyer(a), once = (x: string[]) => [...new Set(x.filter(Boolean))];
  const all: NamePart[] = [
    { id: 'goal', label: 'What changes for them', options: once([...t.wow, title(val(a, 'n2')), ...chosenBlocks(a).map((b) => `No More ${b.tag}`)]) },
    { id: 'who', label: 'Who it’s for', options: once([buyer]) },
    { id: 'shape', label: 'What kind of thing it is', options: once([...t.boxes, 'Plan', 'Kit', 'Club', 'Challenge', 'Package']) },
    { id: 'long', label: 'How long it takes', options: once([days]) },
    { id: 'why', label: 'Why now (only if it’s true)', options: once([title(val(a, 'n3')), 'New Year', 'Holiday', 'Summer', 'Back-to-School', 'First-Timer']) },
  ];
  return all.filter((p) => p.options.length);
}
export const joinName = (p: Partial<Record<NamePart['id'], string>>) => { const main = [p.why, p.long, p.goal, p.shape].filter(Boolean).join(' '); return main && `The ${main}${p.who ? ` for ${p.who}` : ''}`; };
/** What is good about a name, in plain words. */
export function nameNotes(name: string, a: Row): string[] {
  const has = (t: string) => t.toLowerCase().split(' ').some((w) => w.length > 3 && name.toLowerCase().includes(w)), t = packOf(a);
  return [has(buyerOf(a).split(/ (?:who|that) /)[0] || '-') && 'says who it’s for', (/No More|Without/.test(name) || t?.wow.some((w) => name.includes(w))) && 'says what changes', /\d/.test(name) && 'says how long', has(val(a, 'label') || '-') && 'says what it is', name.split(' ').length <= 5 && 'short enough to remember'].filter((x): x is string => !!x);
}

// ---------- the market ----------
export const CROWD: { id: string; ask: string; why: string; options: [string, string][]; low: string }[] = [
  { id: 'cr1', ask: 'How much does the problem hurt them?', why: 'A toothache gets a dentist today. A slightly yellow tooth can wait a year.', options: [['3', 'They want it gone now'], ['2', 'It bothers them often'], ['1', 'It would be nice to fix'], ['0', 'I’m not sure']], low: 'They can live with the problem, so they’ll keep putting it off. Aim at the people it hurts most.' },
  { id: 'cr2', ask: 'Can they pay for help?', why: 'Many students want a private chef. Few can pay one.', options: [['3', 'Yes, they already pay for things like this'], ['2', 'Some can'], ['1', 'Most can’t'], ['0', 'I’m not sure']], low: 'They may love it and still not buy. Look for the part of this group that already pays for something like it.' },
  { id: 'cr3', ask: 'Is it easy to find them in one place?', why: 'School gates, a trade group, one street, one WhatsApp group. If they gather, you can reach them.', options: [['3', 'Yes, I know where they gather'], ['2', 'Some of them'], ['1', 'No, they’re all over'], ['0', 'I’m not sure']], low: 'If you can’t find them, you can’t sell to them. Pick a group that already meets somewhere.' },
  { id: 'cr4', ask: 'Are there more of them than last year?', why: 'It’s easier to sail with the wind behind you.', options: [['3', 'More'], ['2', 'About the same'], ['1', 'Fewer'], ['0', 'I’m not sure']], low: 'Be careful. When fewer people need something, more sellers fight over them. Move to a part that’s growing, or sell something extra to the customers you have.' },
];
export function crowd(a: Row): { done: boolean; strong: number; line: string; warnings: string[]; unknown: number } {
  const n = CROWD.map((c) => val(a, c.id)), known = n.filter((x) => x && x !== '0'), strong = n.filter((x) => x === '3').length, warnings = CROWD.filter((c, i) => n[i] === '1').map((c) => c.low);
  const unknown = n.filter((x) => x === '0').length;
  const line = warnings.length ? 'This group has a weak spot. Fix it before you spend money on adverts.' : unknown ? 'You don’t know enough about this group yet. Ask three of them this week.' : strong >= 3 ? 'This is a hungry crowd. They want it, and you can reach them.' : 'This is a fair group. A clearer slice of it would be stronger.';
  return { done: known.length + unknown === CROWD.length, strong, line, warnings, unknown };
}
export const coreOf = (a: Row): Core | '' => (val(a, 'core') in CORE_WORDS ? (val(a, 'core') as Core) : '');
/** The same offer, for a clearer and clearer person. */
export const ownLadder = (a: Row): string[] => {
  const what = cap(bare(val(a, 'label'))), who = buyerOf(a), pain = painsOf(a)[0], slim = bare(val(a, 'niche')).replace(/^for /i, '');
  return [`${what} for anyone`, ...(shortBuyer(a) ? [`${what} for ${shortBuyer(a).toLowerCase()}`] : []), `${what} for ${who}${pain ? `, without ${pain}` : ''}`, ...(slim ? [`${what} for ${lc(slim)}`] : [])].filter((x, i, all) => all.indexOf(x) === i);
};
/** Compares the price with what the problem costs. Private advice only. */
export function worthWords(a: Row): string {
  const n = (k: string) => { const v = val(a, k).replace(/,/g, ''); return /^\d+(\.\d+)?$/.test(v) ? Number(v) : 0; };
  // Never compares one visit with a whole year: without a yearly figure, only a yearly price or a one-off job counts.
  const cost = n('worthCost'), year = n('worthPaid') || n('price') * (a.q16 === 'recurring' ? ({ week: 52, month: 12, year: 1 } as Record<string, number>)[val(a, 'unit')] ?? 0 : ['project', 'job', 'event', 'setup'].includes(val(a, 'unit')) ? 1 : 0);
  if (!cost || !year) return '';
  const times = cost / year, by = times >= 10 ? Math.round(times) : Math.round(times * 10) / 10;
  return times >= 10 ? `The problem costs them about ${by} times what they pay you. You may be charging too little. Try a higher price with your next three customers.`
    : times >= 3 ? `The problem costs them about ${by} times what they pay you. That’s a healthy gap, so help them see it.`
      : times > 1 ? `The problem costs them only about ${by} times what they pay you. Add more that they’d love and that costs you little, before you charge more.`
        : 'The problem costs them less than they pay you. People will hesitate. Pick someone it hurts more, or solve a bigger part of it.';
}

// ---------- when an answer is too wide ----------
const WIDE_WHO = /^(the |all |any |my |our )?(people|parents?|women|men|customers?|clients?|businesses|business owners?|companies|families|students?|entrepreneurs?|professionals?|adults?|homeowners?|individuals?|smes?)$/i;
const WIDE_WIN = /\b(better|improve\w*|grow\w*|success\w*|quality|good|great|happy|happier|nice|amazing|solutions?|results?|satisf\w*|more (customers|sales|money|clients))\b/i;
export function nudge(id: string, a: Row): { say: string; ideas: string[]; adds: boolean } | null {
  if (id === 'q03') {
    const who = bare(val(a, 'q03'));
    if (who && (WIDE_WHO.test(who) || who.split(' ').length < 2)) return { say: `“${who}” is a big crowd. Which ones need you most? Add one detail, so the offer sounds like it was made for them.`, ideas: ['who have no time to spare', 'who are doing this for the first time', 'who were let down before', 'who need it done soon'].map((x) => `${who} ${x}`), adds: true };
  }
  if (id === 'q06') {
    const win = dreamOf(a);
    if (win && (win.split(' ').length < 4 || (WIDE_WIN.test(win) && win.split(' ').length < 9))) return { say: `“${win}” could be about anyone. If you stood next to them on a good day, what would you see them doing?`, ideas: [...(tradeOf(a)?.outcomes ?? findTrade('other')!.outcomes)], adds: false };
  }
  return null;
}

// ---------- what to post and how to say it ----------
export interface Angle { title: string; hook: string; how: string }
export function angles(p: PublicOffer, a: Row): Angle[] {
  const label = lc(bare(val(a, 'label'))), pains = painsOf(a), blocks = chosenBlocks(a), dream = dreamOf(a), ease = p.ease ?? [], stack = stackOf(a), buyer = buyerOf(a), moment = p.benefit;
  const out: (Angle | false | '')[] = [
    pains[0] && { title: 'Name what they’re tired of', hook: `Tired of ${pains[0]}?`, how: `Say it like a friend, then stop and let them nod. Next, say what a good day looks like. End with your next step: ${p.nextStep ?? 'one small thing they can do'}` },
    dream && { title: 'Sell the feeling, not the job', hook: `Nobody wakes up wanting ${label}. They want to ${dream}.`, how: 'Tell the story of one customer’s normal day afterwards. Use one small detail, like the time on the clock or what’s on the table. Make the story up only if you say so.' },
    moment && { title: 'Picture this', hook: `Picture this. ${moment}`, how: 'Show it in one photo or ten seconds of video. No logo at the start.' },
    blocks[0] && { title: 'Answer the worry out loud', hook: `A fair worry: ${lc(blocks[0].say.replace(/[“”]/g, ''))}`, how: `Look into the camera and answer it honestly in thirty seconds. You could say: ${stack[0]?.text ?? blocks[0].fixes[0]}.` },
    stack[0] && { title: 'Show it happening', hook: 'Here’s the part most people never see.', how: `Film this while you really do it: ${lc(stack[0].text)}. No talking needed.` },
    buyer && { title: 'Call one person by name', hook: `This is for ${buyer}. If that’s not you, please share it with someone it fits.`, how: 'People share posts that describe a friend. Say three small things only they would know.' },
    p.unseen && { title: 'Show what they never see', hook: p.unseen, how: 'Film ten seconds of it on a normal day. Then say what it means for them, starting with “so you…”.' },
    p.honest ? { title: 'Talk them out of it', hook: p.honest, how: 'Say it, then tell them what to do instead. The people who do need you will believe you more.' } : { title: 'Say who it’s not for', hook: 'Please don’t buy this if…', how: 'Finish the sentence with two honest reasons. Turning some people away makes the right ones trust you more.' },
    ease.length > 0 && { title: 'List what they don’t have to do', hook: 'Here’s what you don’t have to do.', how: `Make a list and cross each job off, one by one. Use these: ${ease.map((x) => bare(x)).join('; ')}.` },
    { title: 'Give one thing away', hook: 'You can do this today, without paying anyone.', how: val(a, 'gift') ? `Teach this: ${val(a, 'gift')}` : `Teach one small tip about ${label || 'what you do'} that takes five minutes. When it helps them, they’ll wonder what the paid version is like.` },
    p.included.length > 1 && { title: 'Open the box', hook: `Here’s everything inside ${p.title}.`, how: 'Show one part in each slide or photo. Under each part, write the worry it takes away. Put the price at the end.' },
    p.approvedRemedy && { title: 'Talk about what goes wrong', hook: 'What if something goes wrong?', how: `Read your promise out loud, slowly: ${p.approvedRemedy}` },
    { title: 'Tell the story of the name', hook: `Why did we call it ${p.title}?`, how: 'Tell them about the moment you noticed the problem. Names with a story get remembered.' },
  ];
  return out.filter((x): x is Angle => !!x).slice(0, 14);
}
/** When people stop noticing an offer: what to change, from the smallest job to the biggest. */
export function refresh(p: PublicOffer, a: Row): { what: string; how: string }[] {
  const core = p.title.replace(/^The /, ''), the = core === p.title ? '' : 'The ', other = angles(p, a)[1] ?? angles(p, a)[0];
  return [
    { what: 'The picture', how: 'Keep every word, and show a different person or moment.' },
    { what: 'The first line', how: `Open with something new, such as: “${other.hook}”` },
    { what: 'The name', how: `Keep everything inside the same, and change the wrapping paper: “${the}New Year ${core}”, “${the}Summer ${core}” or “${the}Back-to-School ${core}”. Use one that’s true for the season.` },
    { what: 'How long it lasts', how: 'Try a shorter first step, or a longer plan. Do it only if you can still do it well.' },
    { what: 'The bonus', how: 'Swap one gift for another. A new gift gives people a new reason to look.' },
    { what: 'The price, or what they buy first', how: 'Leave this until last. It’s the most work, and it changes your sums.' },
  ];
}
export interface Tip { tip: string; try: string }
export function copyTips(p: PublicOffer, a: Row): Tip[] {
  const pain = painsOf(a)[0], first = p.included[0];
  return [
    { tip: 'Start with their day, not your business name.', try: pain ? `Tired of ${pain}?` : p.headline ?? p.benefit },
    { tip: 'Let them feel it before you explain it.', try: p.headline ?? p.benefit },
    { tip: 'Join each thing they get to the worry it removes. “So” is a magic word.', try: first ? `${bare(first)}, so…` : 'You get this, so…' },
    { tip: 'Say “you” more than “we”. Count them. “You” should win.', try: p.benefit },
    { tip: 'Tell them how little they have to do.', try: p.ease?.[0] ?? p.buyerDuties ?? 'One message from you is enough.' },
    { tip: 'Say what they get, then the price, then the bonuses. The last thing they hear is a gift.', try: p.approvedExtras.find((x) => x.startsWith('Bonus:')) ?? p.priceOrQuote ?? 'First what they get, then the price.' },
    { tip: 'Give them one small next step. Two choices make people wait.', try: p.nextStep ?? 'Reply to get started.' },
    { tip: 'Read it out loud. If you wouldn’t say it to a friend, change it.', try: p.buyerLine },
  ];
}
/** What the visitor came with, next to what they leave with. */
export function gains(p: PublicOffer, a: Row): [string, string][] {
  const n = (x: number, one: string, many = `${one}s`) => `${x} ${x === 1 ? one : many}`;
  return ([
    ['A name people remember', p.title], ['A promise they can feel', p.headline ?? ''],
    ['Worries you now answer', painsOf(a).length ? n(painsOf(a).length, 'worry', 'worries') : ''], ['Things they get', p.included.length ? n(p.included.length, 'thing') : ''], ['Bonuses', bonusesOf(a).length ? n(bonusesOf(a).length, 'bonus', 'bonuses') : ''],
    ['Reasons to believe you', p.approvedProof.length ? n(p.approvedProof.length, 'reason') : ''], ['Work you take off their hands', p.ease?.length ? n(p.ease.length, 'way') : ''], ['A promise if something goes wrong', p.approvedRemedy ? 'Yes, in writing' : ''], ['A real reason to decide now', p.approvedConstraint.length ? 'Yes, and it’s true' : ''],
  ] as [string, string][]).filter(([, v]) => v);
}
