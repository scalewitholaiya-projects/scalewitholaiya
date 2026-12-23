// How we speak: first lines to choose from, what to say when someone isn't sure,
// what to do after a yes, and a gentle check on the owner's own words. No screen code.
import { bonusesOf, buyerOf, chosenBlocks, dreamOf, evenIfOf, painsOf } from './engine.ts';
import type { Row } from './data.v1.ts';
import type { PublicOffer } from './model.ts';

const val = (a: Row, id: string): string => (typeof a[id] === 'string' ? (a[id] as string).trim() : '');
const bare = (t: string) => t.replace(/\s+/g, ' ').trim().replace(/[\s.;,]+$/, '');
const lc = (t: string) => (/^(?:[A-Z][A-Z0-9]|I\b)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Different doors into the same offer. Every fact comes from the finished page. */
export function firstLines(p: PublicOffer, a: Row): { kind: string; line: string }[] {
  const dream = dreamOf(a), pain = painsOf(a)[0], even = evenIfOf(a), gift = bonusesOf(a).find((x) => x.name), buyer = buyerOf(a), label = cap(bare(val(a, 'label'))), trigger = lc(bare(val(a, 'trigger')));
  const all: [string, string | false | undefined][] = [
    ['What they get', dream && `${cap(dream)}.`],
    ['What they’re tired of', pain && `Tired of ${pain}?`],
    ['Something they never see', p.unseen],
    ['The right person', buyer && `${cap(buyer)}, this one’s yours.`],
    ['A helpful guide', dream && `How to ${dream}.`],
    ['Their doubt', even && `Yes, even if ${even}.`],
    ['The awkward question', chosenBlocks(a)[0] && `What should you ask before you pay for ${lc(label)}?`],
    ['How soon', p.firstMilestone],
    ['The price', p.priceOrQuote && `${bare(p.priceOrQuote.split('. ')[0])}. Here’s everything inside.`],
    ['The gift', gift && `${gift.name}: ${lc(bare(gift.text))}.`],
    ['The promise', !!p.approvedRemedy && !!trigger && `If ${trigger}, we put it right.`],
    ['The honest one', p.honest],
    ['The name', `Why do we call it ${p.title}?`],
  ];
  return all.filter((x): x is [string, string] => !!x[1]).map(([kind, line]) => ({ kind, line }));
}

export interface Move { title: string; say: string; how: string }
const ASK: Record<string, string> = {
  price: 'It’s a lot to spend in one go. Is it more than you have right now, or more than you expected?', trust: 'It’s fair to wonder if it’ll work. What happened last time?', time: 'Waiting is no fun. When do you need it by?',
  effort: 'You’ve got enough to do already. Which part sounds like the most work?', risk: 'You don’t want to pay for the same thing again. What are you most worried could go wrong?', comparison: 'There are plenty of us out there. What else are you looking at, and what do you like about it?',
};
/** For the owner only. Each answer gives something up in return, so the first price stays true. */
export function notSure(p: PublicOffer, a: Row): Move[] {
  const less = lc(bare(val(a, 'leaveOut'))), start = lc(bare(val(a, 'q19x')));
  return [
    { title: 'Ask before you answer', say: ASK[val(a, 'q10')] ?? 'Of course. What would make this an easy yes?', how: 'Say their worry back in their own words. Ask one question. Then wait, even if it feels long.' },
    ...(['fixed', 'from', 'range'].includes(val(a, 'q16')) ? [{ title: 'Same price, paid another way', say: 'The price stays the same, but you could pay half now and half on your payday. Would that help?', how: 'Use this when they want it, and the timing is wrong. Offer it only if you can wait for the money.' }] : []),
    { title: 'Less money, smaller job', say: less ? `I can bring the price down if we leave out ${less}. Would that work for you?` : 'I can bring the price down if we do a smaller job. Which part matters most to you?', how: 'Never give the same thing for less. If the price drops for nothing, they’ll wonder what else wasn’t true.' },
    { title: 'A small first step', say: start ? `Would you like to start with just ${start}, and see how it feels?` : 'Would you like to start with one small part, and see how it feels?', how: 'Agree a fair price for the small part first. A small yes is easier than a big one.' },
    ...(p.honest ? [{ title: 'Tell them if they don’t need it', say: p.honest, how: 'You may lose this sale. You’ll also be the person they trust, and the one they tell friends about.' }] : []),
    { title: 'Leave the door open', say: 'No problem at all. Shall I check in next month, or leave you in peace?', how: 'Do what they say. Write down their reason. After ten of them, look for the one that keeps coming back.' },
  ];
}
/** From the yes to the second sale. */
export function afterYes(p: PublicOffer, a: Row): Move[] {
  const next = bare(val(a, 'giftNext'));
  return [
    { title: 'The same day', say: `Thank you, [first name]. Here’s what happens now. ${p.firstMilestone ?? p.howItWorks[0] ?? p.completion ?? 'We’ll message you with the first step.'}`, how: 'People feel nervous right after they pay. Tell them the next thing before they have to ask.' },
    { title: 'The first visit or delivery', say: '', how: 'Do your best thing first. Find out if they’re new, and let everyone who serves them know. Add one small surprise you didn’t promise.' },
    { title: 'A few days later', say: 'Hi [first name], how has it been so far? Is there anything you’d like us to change?', how: 'Ask it as a real question, and fix what they tell you. It shows you still care after they’ve paid.' },
    { title: 'When they tell you they’re happy', say: 'That’s lovely to hear. Would you write a line or two about it? Say it however you like, good and bad.', how: 'Ask everybody. Never give money, a gift or a discount for a review.' },
    { title: 'When the next need shows up', say: next ? `Now that’s done, this might help with the next part: ${lc(next)}.` : 'Now that’s done, what’s next on your list?', how: 'Offer the next thing when they start to need it. Too early feels pushy.' },
    { title: 'When they mention a friend', say: 'Here’s something you can give them from you: [your small gift].', how: 'A gift to pass on feels kinder than a reward for finding you customers.' },
  ];
}
/** Only for owners who haven't sold this more than once. */
export function firstFive(a: Row): Move[] {
  if (!['none', 'enquiries', 'once'].includes(val(a, 'q05'))) return [];
  const label = lc(bare(val(a, 'label'))) || 'something new';
  return [
    { title: 'Start with people who know you', say: '', how: 'Open your phone and write down thirty names. Start with the ones who’d be pleased to hear from you.' },
    { title: 'Ask about them first', say: `Hi [name], how did [the thing in their life] go? By the way, I’ve started ${label}. Do you know anyone who could do with it?`, how: 'You’re asking if they know someone. That’s easy to answer, and some will say “me”. Send ten a day, each one written for that person.' },
    { title: 'Take five, and say why it’s cheap', say: 'I’m taking five people at a lower price while I get this right. All I ask is that you use it, and tell me honestly what to fix.', how: 'It must be true, so stop at five. The honest reason is what makes it fair.' },
    { title: 'Raise the price a step', say: '', how: 'After each five happy customers, ask a little more. Stop when it gets clearly harder to get a yes.' },
    { title: 'Keep every reason for “no”', say: 'Thanks for being straight with me. What put you off?', how: 'Those answers will improve your offer faster than anything we can tell you.' },
  ];
}

const RULES: { re: RegExp; what: string; fix: string }[] = [
  { re: /\b(high[- ]?quality|premium|top[- ]notch|first[- ]class|excellent|amazing|professional (service|team)|quality (service|work|\w+ services?)|best)\b/i, what: 'You praise yourself.', fix: 'Say the small thing you do that proves it. “We dry the taps” beats “quality cleaning”.' },
  { re: /\b(affordable|competitive|reasonable|cheap) (price|rate|cost)s?|\bat (affordable|great|low) prices\b/i, what: 'You talk about the price without saying it.', fix: 'Give the number, and what it covers.' },
  { re: /\b(solutions?|leverag\w+|optimi[sz]\w+|streamlin\w+|seamless\w*|effortless\w*|cutting[- ]edge|innovative|bespoke|holistic|empower\w*|unlock\w*|elevate\w*)\b/i, what: 'This word belongs in a meeting.', fix: 'Say what they’ll see, hold or stop doing.' },
  { re: /\bwe(’|'| a)re (so |very |truly )?(passionate|committed|dedicated|proud)\b/i, what: 'You tell them how you feel about your work.', fix: 'Show it. What do you do that nobody asked for?' },
  { re: /\b(contact us|get in touch|reach out|call us) (today|now)\b|\b(don[’']t miss out|act now|hurry)\b/i, what: 'The ending pushes, and doesn’t say what happens next.', fix: 'Name one small step. “Reply with your street, and I’ll send you two times.”' },
  { re: /\bmost people\b|\b\d+ ?% of (all |our |the )?(people|customers|clients|businesses|owners|homes|men|women|parents)\b/i, what: 'You speak for a lot of people.', fix: 'Only say it if you can show where it came from. Or tell them about one customer, with their permission.' },
  { re: /\b(isn[’']t|aren[’']t|not) (just |only )?[^.!?]{2,60}[,.] (but|it[’']s|they[’']re) /i, what: 'It sounds like “not this, but that”.', fix: 'People hear that everywhere now. Say the second half on its own.' },
  { re: /\bhere[’']s the thing\b|\blet that sink in\b|\bread that again\b|\bgame[- ]chang\w*|\bin today[’']s (world|fast)/i, what: 'Everybody uses this line.', fix: 'Cut it. Your next sentence is probably the real start.' },
  { re: / [—–] |—/, what: 'Long dashes make it look written by a machine.', fix: 'Use a full stop, or the word “because”.' },
  { re: /^\s*(are you (looking|tired)|do you (want|need)|welcome to|we are a|we offer)\b/i, what: 'The first line could belong to anyone.', fix: 'Start with one true thing from their day, or one fact only you could write.' },
];
/** Friendly notes on any words the owner pastes. Advice only: nothing is blocked. */
export function wordCheck(text: string): { what: string; fix: string }[] {
  const t = text.trim(), out = RULES.filter((r) => r.re.test(t)).map(({ what, fix }) => ({ what, fix }));
  const count = (re: RegExp) => (t.match(re) ?? []).length, we = count(/\b(we|our|us|i|my)\b/gi), you = count(/\b(you|your|yours)\b/gi);
  const sentences = t.split(/(?<=[.!?])\s+|\n+/).filter(Boolean), long = sentences.find((s) => s.split(/\s+/).length > 28);
  if (we > 2 && we > you * 1.5) out.push({ what: `You say “we” or “I” ${we} times, and “you” ${you} ${you === 1 ? 'time' : 'times'}.`, fix: 'Turn two of those sentences around, so they start with the customer.' });
  if (long) out.push({ what: `This one is hard to say in one breath: “${long.split(/\s+/).slice(0, 7).join(' ')}…”`, fix: 'Cut it into two.' });
  if (count(/!/g) > 1) out.push({ what: 'There are a lot of exclamation marks.', fix: 'Keep one at most. Calm words sound surer.' });
  const lines = t.split(/\n\s*\n/).map((x) => x.trim().split(/\s+/).length);
  if (lines.some((_, i) => i > 1 && lines.slice(i - 2, i + 1).every((n) => n < 10))) out.push({ what: 'There are lots of tiny paragraphs in a row.', fix: 'Join a few. A short line only hits hard after a longer one.' });
  return out;
}
