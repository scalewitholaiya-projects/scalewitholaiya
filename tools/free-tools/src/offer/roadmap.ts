// Where the offer is today, what to do next, and how. Five levels, in our own words.
// The level comes from the owner's own answers. It is a guide, not a score or a forecast.
import type { Row } from './data.v1.ts';
import { bonusesOf, chosenBlocks, painsOf, stackOf } from './engine.ts';
import type { Draft, Entry } from './model.ts';
import { HEADACHES } from './quick.ts';
import type { Section } from './report.ts';
import { packOf } from './trades.v1.ts';
import { firstLines, notSure } from './voice.ts';

const val = (a: Row, id: string): string => (typeof a[id] === 'string' ? (a[id] as string).trim() : '');
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const lc = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const bare = (t: string) => t.trim().replace(/[\s.;,]+$/, '');

interface Move { title: string; why: string; how: string[] }
interface Level { name: string; short: string; is: string; feels: string; goal: string; leave: string[]; moves: [Move, Move, Move]; good: string[]; bad: string[]; up: string[]; weeks: [string, string, string, string]; count: string }
export const LEVELS: Level[] = [
  { name: 'The Idea', short: 'Nobody has paid for it yet', is: 'You have something people could want. Nobody has paid for it yet, so today everything is a guess, and that’s normal.', feels: 'You may feel shy about asking for money. Everybody does at first. You don’t need a logo, a website or a perfect plan to begin.',
    goal: 'Get one person to pay you.', leave: ['A logo, a website and business cards', 'Paid adverts', 'A second thing to sell', 'Worrying about what others charge'],
    moves: [
      { title: 'Tell ten people you know', why: 'The first yes nearly always comes from someone who already trusts you.', how: ['Open your phone and write down thirty names.', 'Pick the ten who’d be happy to hear from you.', 'Write to each one by name. Ask about them first, then tell them what you’ve started.', 'Ask if they know anyone who needs it. That’s easier to answer than “will you buy?”'] },
      { title: 'Do it for a few people, and watch', why: 'You’ll learn more from three real customers than from three months of planning.', how: ['Take a small number at a lower first price, and tell them honestly why it’s lower.', 'Do the work as if they paid full price.', 'Notice where they look confused, wait or ask a question.', 'Ask, “What nearly stopped you?” Write down the exact words.'] },
      { title: 'Ask for the money out loud', why: 'If you sound unsure of the price, they will be too.', how: ['Say what they get, then the price, then stop talking.', 'Practise it in the mirror five times.', 'Have one easy way for them to pay you, and test it yourself.', 'Write down who paid, how much and when.'] }],
    good: ['People ask you questions about it', 'Someone paid, even a little', 'You can say what you do in one sentence'], bad: ['You keep changing the idea before anyone has tried it', 'You’ve told nobody the price', 'You spend your days on colours and fonts'],
    up: ['One person has paid you', 'They got what you promised', 'You know why they said yes'],
    weeks: ['Write to ten people you know. One message each, by name.', 'Do the work for the first one or two. Watch closely.', 'Ask what nearly stopped them. Change one line of your offer.', 'Say your price to five new people, without saying sorry for it.'], count: 'How many people you told, and how many asked a question back' },
  { name: 'The First Yes', short: 'One or two people have paid', is: 'Someone has paid you. That’s a big step, and it proves it can happen. Now you need to find out if it can happen again, with a stranger.', feels: 'One good week, then a quiet one. You may wonder if the first time was luck.',
    goal: 'Get five happy customers who’d all describe it the same way.', leave: ['Adding more services', 'Hiring', 'Copying what bigger businesses do', 'Being on every app'],
    moves: [
      { title: 'Find the customer you want more of', why: 'When you speak to one kind of person, that person listens.', how: ['Think of the customer you enjoyed most.', 'Write down where they were, what had gone wrong, and what they said.', 'Find where five more like them already meet or talk.', 'Send them the first line of your offer, not a list of services.'] },
      { title: 'Do the same thing in the same order', why: 'If every job is different, every job is hard, and nobody can tell a friend what you do.', how: ['Write your steps on one page.', 'Follow them every time.', 'Keep one early moment that makes people smile.', 'Fix the step where people wait or worry most.'] },
      { title: 'Collect one honest story each time', why: 'A stranger needs to hear it from someone who isn’t you.', how: ['A few days later, ask how it’s been.', 'If they’re happy, ask them to write a line or two, good and bad.', 'Ask if you may share it, and keep their yes.', 'Never pay for a review, or give a gift for one.'] }],
    good: ['Customers use the same words about you', 'Someone came from a friend', 'The job takes less out of you than before'], bad: ['Every customer wants something different', 'You say yes to anything', 'You can’t say who it’s for'],
    up: ['Five people have paid the same price', 'At least one was a stranger', 'You have two stories you’re allowed to share'],
    weeks: ['Write down your steps on one page.', 'Find one place where your kind of customer meets. Say hello, and help.', 'Send your offer to five strangers who fit.', 'Ask every happy customer for an honest line or two.'], count: 'New customers, and where each one came from' },
  { name: 'The Steady Seller', short: 'People buy, but many say no', is: 'People pay you, more than once. But a lot of them go quiet, ask for less money or say “I’ll think about it”. The work is fine. The offer isn’t doing its job yet.', feels: 'Busy, but not calm. You explain yourself too much, and you end up lowering your price.',
    goal: 'Get more of the right people to say yes, at the same price.', leave: ['Cutting your price', 'More adverts, until more people say yes', 'A new product', 'Changing five things at once'],
    moves: [
      { title: 'Answer their biggest worry first', why: 'People don’t say no to you. They say no to the thing they’re scared of.', how: ['Choose the one worry you hear most.', 'Say it out loud before they do.', 'Follow it with the thing you do about it.', 'Put that at the top of your offer, not at the bottom.'] },
      { title: 'Add something they’d love that costs you little', why: 'A gift keeps your price strong. A discount teaches people to wait.', how: ['Say what they get, then the price, then the gift.', 'Give the gift a name.', 'Choose something quick to use, like a list, a kit or a visit.', 'If they need to pay less, take something out.'] },
      { title: 'Take the risk off their shoulders', why: 'When it’s safe to say yes, more people do.', how: ['Pick one thing you can both check.', 'Say what you’ll do if it goes wrong, and how fast.', 'Work out what it would cost if everyone asked.', 'Put it in writing, next to the price.'] }],
    good: ['Fewer people ask for a lower price', 'They repeat your words back to you', 'They ask “when can you start?”'], bad: ['You give a discount before they ask', 'You send long messages, and they reply with one word', 'You blame the customers'],
    up: ['More than half of the right people say yes', 'You haven’t lowered your price', 'You know the reason for most of the noes'],
    weeks: ['Use the new offer with the next five people. Change nothing.', 'Write down every yes, no and reason.', 'Change one line: the one that answers the most common reason.', 'Compare the two weeks. Keep the one that worked.'], count: 'How many heard the price, how many said yes, and why the others didn’t' },
  { name: 'The Favourite', short: 'Most people say yes', is: 'Most of the right people say yes. That’s rare, and you’ve earned it. It can also mean your price is too low, or that you’re doing too much of the work yourself.', feels: 'Proud, and a little tired. You may be afraid to change anything in case it stops.',
    goal: 'Earn more from each yes, without working longer days.', leave: ['Working weekends to fit more in', 'Saying yes to people who don’t fit', 'Cheaper versions of the same thing', 'Big plans that need a loan'],
    moves: [
      { title: 'Raise your price a small step', why: 'If nearly everybody says yes, some of them would have paid more.', how: ['Add about a tenth for new customers only.', 'Watch the next five. If they still say yes, keep it.', 'Tell your regular customers early and kindly, if theirs will change.', 'If it gets much harder, go back, and add something they’d love first.'] },
      { title: 'Offer the next thing they’ll need', why: 'The people who already trust you are the easiest to help again.', how: ['Ask what they had to do next, after you finished.', 'Make that your second offer.', 'Offer it when they start to need it, not on the first day.', 'Keep it easy to say no to.'] },
      { title: 'Get your time back', why: 'If only you can do it, it stops when you stop.', how: ['Write down everything you do for one customer.', 'Mark the parts that don’t need you.', 'Hand over one of them this month, with a page that shows how.', 'Check it yourself until it’s as good as yours.'] }],
    good: ['People say yes without a long talk', 'Customers send friends', 'You have a free afternoon'], bad: ['You’re busier, with the same money left', 'Small mistakes are creeping in', 'You answer messages in bed'],
    up: ['People still say yes at the new price', 'Someone else does part of the work well', 'You have more people asking than you have room for'],
    weeks: ['Try a price about a tenth higher with new customers.', 'Ask three past customers what they needed next.', 'Hand over one part of the job.', 'Look at the numbers, and decide which price stays.'], count: 'What’s left after each job, and how many hours it took you' },
  { name: 'The Sold-Out Offer', short: 'You have more yes than room', is: 'More people want it than you can serve. Now the danger is different: doing too much, too fast, and letting down the people who made you busy.', feels: 'Excited and stretched. Every new customer feels good and heavy at once.',
    goal: 'Keep it as good as it is, with more hands and a fair price.', leave: ['Saying yes to everyone', 'Ten new ideas at once', 'Hiring in a hurry', 'Pretend waiting lists and fake deadlines'],
    moves: [
      { title: 'Choose how many you can look after well', why: 'A true limit protects your work, and people respect it.', how: ['Count how many you served well last month.', 'Set that as your number.', 'Say it plainly: “We take this many, so nobody gets rushed.”', 'Give everyone else a real date, or the name of someone good.'] },
      { title: 'Put the price where the demand is', why: 'When there’s more yes than room, a low price only makes the queue longer.', how: ['Raise it for new customers, one step at a time.', 'Put more care into the first week, so it feels worth it.', 'Leave out the extras nobody mentions.', 'Keep what’s left aside to pay for help.'] },
      { title: 'Teach someone to do it your way', why: 'Your way of working is the business now. It should live on paper, not only in your head.', how: ['Let them watch you, then do it with you, then do it while you watch.', 'Give them your list, and the reason behind each step.', 'Look at the finished work together.', 'Tell customers who’s coming, by name.'] }],
    good: ['Customers can’t tell which of you did it', 'You turned someone away, and they came back', 'You took a week off'], bad: ['Late replies', 'Complaints you’ve never had before', 'Good people leaving'],
    up: ['It runs well for a week without you', 'The work is as good as before', 'You choose your next offer because you want to'],
    weeks: ['Set your number, and tell people.', 'Write your way of working on one page.', 'Teach one person one part.', 'Take one day off. See what breaks, and fix that.'], count: 'Late jobs, complaints and days you didn’t work' },
];

export function levelOf(a: Row): number {
  const paid = val(a, 'q05'), yes = val(a, 'yesRate');
  if (['', 'none', 'enquiries'].includes(paid)) return 1;
  if (paid === 'once') return 2;
  if (!['5', '8'].includes(yes)) return 3;
  return val(a, 'headache') === 'full' ? 5 : 4;
}
/** Why we put them there, from what they said. */
export function whyLevel(a: Row): string {
  const n = levelOf(a), yes: Record<string, string> = { 8: 'Eight or more out of ten people say yes', 5: 'Five to seven out of ten people say yes', 3: 'Three or four out of ten people say yes', 0: 'Two or fewer out of ten people say yes' };
  if (n === 1) return a.q05 === 'enquiries' ? 'You told us people have asked, but nobody has paid yet.' : 'You told us nobody has paid for this yet.';
  if (n === 2) return 'You told us one or two people have paid you.';
  const rate = yes[val(a, 'yesRate')];
  return `You told us people pay you.${rate ? ` ${rate}.` : ' You’re not sure how many say yes, so we start here. Count your next ten to find out.'}${n === 5 ? ' And you’re too busy to take more.' : ''}`;
}

/** The whole plan, page by page. Each section is one page in the PDF. */
export function buildRoadmap(e: Entry, d: Draft): Section[] {
  const a = e.a, n = levelOf(a), me = LEVELS[n - 1], next = LEVELS[n], p = d.pub, pack = packOf(a), head = HEADACHES.find((h) => h.value === val(a, 'headache')), worry = chosenBlocks(a)[0], pains = painsOf(a), stack = stackOf(a), gift = bonusesOf(a)[0];
  const touch = [
    [`Start with people like this: ${lc(val(a, 'q03'))}.`, worry && `Listen for this: ${worry.say}`], [p.headline && `Your first line: ${p.headline}`, stack[0] && `Show them this: ${lc(bare(stack[0].text))}.`], [p.priceOrQuote && `Your price line: ${p.priceOrQuote}`, gift?.name && `Your gift: ${gift.name}.`],
  ];
  const lead: Record<number, (string | false | undefined)[][]> = { 3: [[worry && `The worry to answer first: ${worry.say}`, stack[0] && `What you do about it: ${lc(bare(stack[0].text))}.`], [gift?.name && `Your gift is ready: ${gift.name}. ${gift.text}.`], [p.approvedRemedy && `Your promise is written: ${p.approvedRemedy}`]] };
  const move = (m: Move, i: number): Section['parts'] => { const own = ((lead[n] ?? touch)[i] ?? []).filter((x): x is string => !!x); return [{ head: `${i + 1}. ${m.title}` }, m.why, { list: m.how }, ...(own.length ? [{ rows: own.map((x): [string, string] => [x.slice(0, x.indexOf(':')), cap(x.slice(x.indexOf(':') + 1).trim())]) }] : [])]; };
  const lines = firstLines(p, a).slice(0, 5), talk = notSure(p, a).slice(0, 3);
  return [
    { id: 'here', title: `You are here: level ${n}, ${me.name}`, parts: [me.is, whyLevel(a), { rows: [['Your goal at this level', me.goal], ['What to count', me.count]] }, { head: 'What it feels like' }, me.feels] },
    { id: 'focus', title: 'What to fix now, and what to leave', parts: ['You don’t have to do everything. Do these three, in this order.', { list: me.moves.map((m) => m.title) }, { head: 'Leave these for later' }, { list: me.leave }, ...(head ? [{ head: `You said: “${head.label}”` }, head.tip] : [])] },
    { id: 'offer', title: 'Your offer on one page', parts: [{ rows: ([['Name', p.title], ['The promise', p.headline ?? ''], ['The moment', p.benefit], ['Who it’s for', cap(val(a, 'q03'))], ['What they get', p.included.join('. ')], ['The gift', p.approvedExtras[0]?.replace(/^Bonus: /, '') ?? ''], ['The price', p.priceOrQuote ?? ''], ['If something goes wrong', p.approvedRemedy ?? '']] as [string, string][]).filter(([, v]) => v) }, ...(d.clean ? [] : ['This is still a draft. Read it, and say yes to it, before you share it.'])] },
    { id: 'how', title: 'How to do it, step by step', parts: me.moves.slice(0, 2).flatMap(move) },
    { id: 'then', title: 'Then this', parts: [...move(me.moves[2], 2), ...(pack && pains.length ? [{ head: 'More ways to help, when you’re ready' }, 'We looked at the same problem from different sides. Pick one a month to try.', { list: chosenBlocks(a).flatMap((b) => b.fixes).filter((t) => !p.included.includes(t)).slice(0, 5) }] : [])] },
    { id: 'say', title: 'What to say', parts: [{ head: 'First lines to try' }, { list: lines.map((x) => x.line) }, { head: 'When they’re not sure' }, { rows: talk.map((x): [string, string] => [x.title, x.say]) }] },
    { id: 'weeks', title: 'Your next four weeks', parts: [{ rows: me.weeks.map((w, i): [string, string] => [`Week ${i + 1}`, w]) }, { head: 'It’s working when' }, { list: me.good }, { head: 'Slow down if' }, { list: me.bad }, { head: next ? `You’re ready for level ${n + 1}, ${next.name}, when` : 'You’ve finished the map when' }, { list: me.up }, 'This is a guide built from your answers. It can’t promise sales.'] },
  ];
}
