// Every email the lead system sends by itself, in Ismail's words. Change the wording here and nowhere else.
// {first} is their first name. Words in [square brackets](link) become links. Each one ends with "Ismail".
// Rules for these: no invented results, no false deadlines, and every made-up example says it is made up.
import { asDental } from '../../tools/free-tools/src/side.ts';
import { GENERAL_NAMES } from './names.ts';
import type { Pathway } from './pathways.ts';
import { TWO_VERSIONS } from './tool-state.ts';
import type { Tool } from '../lib/leads/types.ts';
import type { Track } from '../lib/leads/score.ts';

export interface Mail { subject: string; body: string }

const BASE = 'https://www.scalewitholaiya.com';
export const LINKS = {
  book: 'https://calendly.com/scalewitholaiya/growth-call',
  questions: `${BASE}/questions`,
  'lost-patient-check': `${BASE}/lost-patient-check`, 'lost-customer-check': `${BASE}/lost-customer-check`, 'win-back': `${BASE}/win-back`, 'win-back-dental': `${BASE}/win-back/dental`, plan: `${BASE}/pricing#start-small`, 'plan-general': `${BASE}/services#start-small`,
  offer: `${BASE}/offer`, assessment: `${BASE}/assessment`, calculator: `${BASE}/calculator`,
  checklist: `${BASE}/checklist`, prompts: `${BASE}/prompts`, diagnostic: `${BASE}/diagnostic`, 'website-check': `${BASE}/website-check`,
};

/** The main problem, as it reads in the middle of a sentence. */
export const PROBLEM: Record<Track, string> = { enquiries: 'getting enquiries', replies: 'replying faster', followup: 'following up', closing: 'closing sales', time: 'saving time' };

// ---------- 2. Unfinished tool: once, a day after they started ----------

export const unfinished = (tool: Tool, name: string): Mail => ({
  subject: `Your ${name} ${tool === 'prompts' ? 'are' : 'is'} still open to you`,
  body: `You opened the ${name} but didn’t reach the end. That’s fine. Days get busy.

If you still want your result, you can [start it again here](${LINKS[tool]}). The tool doesn’t keep your answers once the page closes, so you’ll begin from the first question.

If a question didn’t make sense for your business, reply and tell me which one. I’d like to fix it.

This is the only reminder I’ll send about it.`,
});

// ---------- 3. Tool check-in: once, on day 2, for people who didn't ask for tips ----------

const CHECK_IN: Record<Tool, string> = {
  'lost-patient-check': 'Did you send the first of the five messages? What did people say?',
  'lost-customer-check': 'Did you send the first of the five messages? What did people say?',
  offer: 'Does the new offer sound like you?',
  assessment: 'Did the first fix make sense for your business?',
  calculator: 'Did the number look about right to you?',
  checklist: 'Did it find the right job to hand over first?',
  prompts: 'Did the words you copied do the job?',
  diagnostic: 'Does the plan fit the time you have?',
  'website-check': 'Did it find the right thing to fix on your website?',
};
/** "more": one line for someone who was offered the three win-back messages. */
export const checkIn = (tool: Tool, name: string, more?: string): Mail => ({
  subject: tool === 'prompts' ? `Did the ${name} help?` : `How did the ${name} go?`,
  body: `You used the ${name} this week. ${CHECK_IN[tool]}${more ? `\n\n${more}` : ''}

If anything was unclear, reply to this email and I’ll explain it. This is the only follow-up you’ll get about it.`,
});

// ---------- 4. The 14-day series, for people who ticked the tips box ----------

/** Day 1: use the result. One for each tool. */
export const DAY_1: Record<Tool, Mail> = {
  'lost-patient-check': { subject: 'Your quiet patients are still in your phone', body: `Yesterday’s check showed you what last month looked like. The people behind that number are still in your chats.

So today, open the five newest ones that went quiet. Send each person the second message from your list. Change the words until they sound like you.

It takes about ten minutes. Then write down who answers, because next month that’s the number to beat.

Only write to people who agreed to hear from your practice. If someone says no, thank them and stop.

If you’re not sure which message fits someone, reply and tell me what they asked. Leave out their name and their details.` },
  'lost-customer-check': { subject: 'Your quiet customers are still in your phone', body: `Yesterday’s check showed you what last month looked like. The people behind that number are still in your chats.

So today, open the five newest ones that went quiet. Send each person the second message from your list. Change the words until they sound like you.

It takes about ten minutes. Then write down who answers, because next month that’s the number to beat.

If someone says no, thank them and stop.

If you’re not sure which message fits someone, reply and tell me what they asked. Leave out their name and their details.` },
  offer: { subject: 'Put your new offer in one place today', body: `You made an offer with the Offer Builder. It only helps when people can see it.

So do one thing this week. Put it where your next customer will look: your WhatsApp Business description, the top of your Instagram page, or the first line of your next message.

Then listen. When someone new asks about your work, what do they still need explained? That’s the part of the offer to make clearer.

If you’d like a second opinion, reply with the question people keep asking.` },
  assessment: { subject: 'Start with the first fix, and only that one', body: `Your Business Check gave you one thing to fix first. Work on that one this week and leave the rest.

Before you change anything, write down where you are today. How many replies went out late? How many enquiries did you lose track of? Without that number, you won’t know whether the fix worked.

Then pick a day next week to count again.

If the first fix doesn’t fit your business, reply and tell me why. I’ll help you choose another.` },
  calculator: { subject: 'Turn your estimate into a real number', body: `The Follow-Up Calculator showed what better follow-up could be worth to you. It’s an estimate from the figures you typed, not a promise.

You can test it this week. Look at your last ten enquiries. How many got a second message from you?

Write once, politely, to the ones who didn’t. Then count how many answer.

Now you have a real number in place of a guess. The [2-Minute Lost Customer Check](${LINKS['lost-customer-check']}) shows what it may have cost you last month.` },
  checklist: { subject: 'Do the job once more, and write it down', body: `The Time Back Checklist found a job for you to hand over first. Before you hand it over, do it by hand one more time and write down every step as you go.

That page is what a simple system, an AI tool or a new member of staff will follow.

If a step needs your judgement, put a star beside it. That’s the part you keep.

If your page has no stars, it’s a good job to hand over.` },
  prompts: { subject: 'Use one prompt three times', body: `You picked some Ready-Made Prompts. Choose one, and use it on real work three times this week.

The first time is the slowest, because you’re adding your own details. Save the version that worked. The second time is quicker. By the third, you’ll know whether it saves you time.

Read everything it writes before you send it. Check the names, prices and dates first. Those are the mistakes your customers will notice.` },
  'website-check': { subject: 'Try the five-second test on your website', body: `Your Website Check gave you something to fix first. Before you change it, try this.

Show your home page to three people who don’t know your business well. Give them five seconds, then close it. Ask what you sell, and what they would press next.

If all three get it right, leave your words alone and fix the next thing on your list. If they can’t say, start with your main heading. Say who you help and what they get.

If you’re not sure what to write, reply with your web address and your best try. I’ll read it.` },
  diagnostic: { subject: 'The first week of your 30-day plan', body: `Your plan covers 30 days, but only the first week matters today.

Look at the first step. Choose the day you’ll do it, and tell one person in your business. Then write down the number the plan asks you to watch.

If it looks like too much, cut it. One finished step is worth more than four you started.

If you’re stuck on the first step, reply and tell me where.` },
};

/** Day 3: one example. One for each track. */
export const DAY_3: Record<Track, Mail> = {
  enquiries: { subject: 'Two ways to say the same thing', body: `Here’s a made-up example.

A cleaning company says, “We offer quality cleaning at affordable prices.” So does nearly every other cleaning company.

Now the same company says, “We clean small offices near the harbour after closing time, so your team walks into a fresh office every morning. Tell me your office size and I’ll send you a price.”

Nothing about the work changed. The second one says who it’s for, what they get and what to do next.

Try yours with those three parts. If it’s on your website, the [Website Check](${LINKS['website-check']}) shows you whether a new customer would see it.` },
  replies: { subject: 'The question you answer every day', body: `Here’s a made-up example.

A furniture seller gets the same three messages all day. How much is it? Do you deliver? Is it still available? He types each answer again, and some people wait until evening.

So he writes each answer once, properly. The delivery one ends with a question: “Which area are you in, so I can check the cost?” Now a reply takes seconds, and it moves the conversation on.

You can do this today without any AI. Write down the three questions people ask you most. The [Ready-Made Prompts](${LINKS.prompts}) can help you word the answers.` },
  followup: { subject: 'What a simple list can change', body: `Here’s a made-up example.

A caterer sends quotes every week. Some people say yes. The rest go quiet, and she moves on to the next enquiry.

Then she starts a list with four columns: the name, what they asked for, the day she last wrote, and the day she’ll write next. Every morning she writes to whoever is due. “Did you still want the quote for the 14th, or shall I let the date go?”

Some say yes and some say no. Either way, she knows.

A notebook is enough to start. The [2-Minute Lost Customer Check](${LINKS['lost-customer-check']}) shows what the quiet ones may have cost you last month. If you run a dental practice, [this one is made for you](${LINKS['lost-patient-check']}).` },
  closing: { subject: 'When someone says “I’ll think about it”', body: `Here’s a made-up example.

A photographer quotes for a wedding, and the couple say, “We’ll think about it.” She used to say “No problem” and wait.

Now she asks one question. “Of course. What would you like to be sure about before you decide?” They tell her they don’t know how many finished pictures they’d get. It was never about the price.

She answers in writing, and they decide from there.

It isn’t a trick. It helps the people who want to say yes, and it lets the others say no comfortably. The [Ready-Made Prompts](${LINKS.prompts}) can help you word the question and the answer.` },
  time: { subject: 'One job, handed over', body: `Here’s a made-up example.

On the first of every month, a property manager types the same rent reminder to thirty tenants. It takes most of the morning.

She writes it once, with a space for the name, the amount and the date. Her list fills the spaces. She checks it, and it goes out.

When a tenant replies, she still answers it herself. The typing went to the system. The care stayed with her.

Which job do you repeat most? If it’s typing the same message, the [Ready-Made Prompts](${LINKS.prompts}) give you the words to start with.` },
};

/** For owners who did the Lost Patient Check, in place of days 3, 5, 7, 10 and 14. Every example is about a dental practice. */
export const DENTAL: Record<3 | 5 | 7 | 10 | 14, Mail> = {
  3: { subject: 'The patient who wrote at 9 PM', body: `Here’s a made-up example.

Someone has thought about aligners for two years. One night at nine, they finally write to three practices.

One answers at twenty past nine. “Good evening. Yes, we do aligners. What would you most like to change about your smile?”

The second answers the next afternoon, with a price. The third never does.

The first practice didn’t have a lower price, and it didn’t have a bigger team. Somebody was simply there while the person still had the phone in their hand.

Who answers at nine in your practice? If the answer is nobody, choose one person for this week, and see what changes.` },
  5: { subject: 'Nobody decides to forget a patient', body: `Your front desk doesn’t forget people because they don’t care. A patient arrives, the phone rings, and the message from this morning moves down the screen.

A better memory won’t fix that. A date will.

Before anyone closes a chat, they write one thing: the day you’ll write to this person next. A page beside the phone is enough to begin.

Tomorrow morning, whoever opens the practice looks at the page and writes to the people whose day it is.

If a chat has no date, it’s already on its way to being lost.` },
  7: { subject: 'Count again, one week later', body: `It’s been a week since your check. Count three things for these seven days: how many people asked, how many booked, and how many never heard from you a second time.

Then put this week beside last month. Is the last number smaller?

If it is, somebody on your team did that. Tell them.

If it isn’t, look at where it stopped. Was there no time, nobody in charge of it, or no list to work from? Reply with the one that’s true for you, and I’ll tell you what I’d try first.

You can [do the check again](${LINKS['lost-patient-check']}) whenever you like.` },
  10: { subject: 'What to say to “How much are braces?”', body: `When someone asks the price and gets only a number, the number is all they can compare.

Answer it, and then ask one thing about them. Here’s one way to say it. Change it until it sounds like you.

“Hello [name], braces with us are between [price] and [price], and most of the difference is how long the treatment takes. What would you like to change about your teeth? If you tell me, I can say which end you’re likely to be at.”

It gives a straight answer. It doesn’t hide the price, and it doesn’t send them away with only a price.

Ask whoever answers your messages to try it for one week. Then ask them what people wrote back.` },
  14: { subject: 'If you’d like one plan for your practice', body: `This is the last email in this series.

You know your number now, and you have the five messages. If you’ve used them, you’re ahead of where you were two weeks ago.

If you’d like to know what to do after that, we can sit down together once, online, and make one plan for your practice. You leave knowing what to do first, and we stay with you for two weeks after it. It’s called [The One-Sitting Practice Plan](${LINKS.plan}).

If you don’t need it, keep the messages and keep counting. They’re yours.` },
};

/** The same email for an owner who doesn't run a dental practice: without the line about the Lost Patient Check. */
export const forGeneral = (mail: Mail): Mail => ({ ...mail, body: mail.body.split(/\n\n/).map((p) => p.replace(/ ?If you run a dental practice\b[^\n]*$/, '')).filter(Boolean).join('\n\n') });

/** Every email goes out in the words of the side they're on, and its links open that side's pages. Someone with no side yet gets the words that fit any business. */
export function forSide(mail: Mail, side?: Pathway): Mail {
  if (side !== 'dental') return side ? forGeneral(mail) : mail;
  // "Business Check" and "WhatsApp Business" are names, so they stay as they are.
  const words = (t: string) => asDental(t.replace(/Business(?= Check)|(?<=WhatsApp )Business/g, 'B§')).replaceAll('B§', 'Business');
  const body = TWO_VERSIONS.reduce((t, tool) => t.replaceAll(`${BASE}/${tool})`, `${BASE}/${tool}/dental)`), words(forGeneral(mail).body)).replaceAll(`${BASE}/shop)`, `${BASE}/shop/dental)`);
  return { subject: words(mail.subject), body };
}

/** For owners who did the Lost Customer Check, in place of the same five days. */
export const GENERAL: Record<3 | 5 | 7 | 10 | 14, Mail> = {
  3: { subject: 'The customer who wrote at 9 PM', body: `Here’s a made-up example.

A couple need a caterer for 60 people. One night at nine, they write to three.

One answers at twenty past nine. “Good evening, and congratulations. Yes, I’m free on the 14th. What kind of food does your family love?”

The second answers the next afternoon, with a price. The third never does.

The first one wasn’t cheaper, and didn’t have a bigger team. Somebody was simply there while the couple still had the phone in their hand.

Who answers at nine in your business? If the answer is nobody, or always you, choose one hour each evening for this week, and see what changes.` },
  5: { subject: 'Nobody decides to forget a customer', body: `You don’t forget people because you don’t care. Someone walks in, the phone rings, and the message from this morning moves down the screen.

A better memory won’t fix that. A date will.

Before you close a chat, write one thing: the day you’ll write to this person next. A page in a notebook is enough to begin.

Tomorrow morning, look at the page and write to the people whose day it is.

If a chat has no date, it’s already on its way to being lost.` },
  7: { subject: 'Count again, one week later', body: `It’s been a week since your check. Count three things for these seven days: how many people asked, how many bought, and how many never heard from you a second time.

Then put this week beside last month. Is the last number smaller?

If it is, you did that. Keep going.

If it isn’t, look at where it stopped. Was there no time, nobody in charge of it, or no list to work from? Reply with the one that’s true for you, and I’ll tell you what I’d try first.

You can [do the check again](${LINKS['lost-customer-check']}) whenever you like.` },
  10: { subject: 'What to say to “How much is it?”', body: `When someone asks the price and gets only a number, the number is all they can compare.

Answer it, and then ask one thing about them. Here’s one way to say it. Change it until it sounds like you.

“Hello [name], it’s between [price] and [price], and most of the difference is [what changes it]. What do you need it for? If you tell me, I can say which end you’re likely to be at.”

It gives a straight answer. It doesn’t hide the price, and it doesn’t send them away with only a price.

Try it for one week, and look at what people write back.` },
  14: { subject: 'If you’d like one plan for your business', body: `This is the last email in this series.

You know your number now, and you have the messages. If you’ve used them, you’re ahead of where you were two weeks ago.

If you’d like to know what to do after that, we can sit down together once, online, and make one plan for your business. You leave knowing what to do first, and we stay with you for two weeks after it. It’s called [${GENERAL_NAMES.session}](${LINKS['plan-general']}).

If you don’t need it, keep the messages and keep counting. They’re yours.` },
};

/** For someone who did one of the two checks and isn't offered the Growth Call: the three messages to send tonight. "line" goes into the one question on day 2. */
const winBack = (link: string, people: string, rule: string) => ({
  line: `There are also [three short messages for the ${people} who went quiet last month](${link}). They’re free. Pick the one that fits each person and send it tonight.`,
  mail: { subject: 'Three messages to send tonight', body: `Some of the ${people} who asked you last month haven’t decided yet. They’ve only stopped hearing from you.

I wrote [three short messages for them](${link}). One is for people you never answered. One is for people who got your answer and went quiet. One is for people who were nearly ready, then stopped.

Open your chats from last month tonight. Find where each person stopped, and send the one that fits. Start with the five newest.

${rule} If someone says no, thank them and stop.

Tell me tomorrow how many answered. Just the number, without anyone’s name.` } satisfies Mail,
});
export const WIN_BACK = {
  dental: winBack(LINKS['win-back-dental'], 'patients', 'Only write to people who agreed to hear from your practice.'),
  general: winBack(LINKS['win-back'], 'customers', 'Only write to people who wrote to you first, or agreed to hear from you.'),
};

/** Day 5: the mistake that stops most fixes. */
export const DAY_5: Record<Track, Mail> = {
  enquiries: { subject: 'Before you post more, check this', body: `When enquiries are slow, it’s natural to post more. It feels like work, and it is.

But if the offer isn’t clear, more people will see something they don’t understand. Fix the words first. Then show them to more people.

Here’s a quick test. Send your offer to someone outside your business. Ask them three things: what do I sell, who is it for, and what should you do next?

If they miss one, you’ve found the part to fix.` },
  replies: { subject: 'Write the answers before you add AI', body: `An AI assistant can reply in seconds. But if nobody has written down your prices, your delivery areas and what you don’t do, it can reply in seconds with a guess.

So write the answers first. One page is enough: ten questions, ten answers.

Then decide which messages always go to a person. I’d start with complaints, refunds and special prices.

After that, a tool can help you, because it has something true to say.` },
  followup: { subject: 'You don’t need a better memory', body: `Nobody decides to forget a customer. The day gets busy, and the follow-up never happens.

A better memory won’t fix that. A date will.

Each time you finish talking to someone, write down the day you’ll contact them next. Do it before you close the chat. If there’s no date, there’s no follow-up.

And give people an easy way out. “If now isn’t the time, tell me and I’ll stop.” It’s fair to them, and it saves you from writing to someone who has already decided.` },
  closing: { subject: 'One question before the price', body: `Someone asks, “How much?” and we send a number. Now the number is the only thing they can compare.

Before the price, ask one thing about what they need. “Sure. What do you need it for, and by when?”

Then give the price, and say what it covers.

Don’t hide the price or make people wait for it. One question, then a straight answer. People can tell the difference.` },
  time: { subject: 'Don’t hand over a messy job', body: `If a job is confusing when a person does it, a system will only do the confusing thing faster.

So tidy it first. Do it by hand once and write down each step. Cross out the steps nobody needs. Decide who checks the result.

Then hand it over.

If your list still has more than ten steps, start with a smaller job. An easy first win will teach you more than a big one that never gets finished.` },
};

/** Day 7: find out who wants help. The second one is for people who already answered the questions. */
export const DAY_7: Mail = { subject: 'Would you like me to look at this with you?', body: `You’ve had a few emails from me now. This one is a question.

If you’d like me to look at your business, [answer seven short questions](${LINKS.questions}). They ask what you do, what’s costing you time or sales, and what kind of help you’d want. Skip any you like.

I read the answers myself. If I don’t think I can help, I’ll tell you.

If you’d rather look on your own first, the [2-Minute Lost Customer Check](${LINKS['lost-customer-check']}) shows what last month may have cost you. If you run a dental practice, [this one is made for you](${LINKS['lost-patient-check']}).` };
export const DAY_7_ANSWERED: Mail = { subject: 'Is it the first thing to fix?', body: `You’ve told me what you’d like help with. Before you spend money on it, check that it’s the first thing to fix.

Sometimes slow sales come from slow replies. Sometimes slow replies come from having enquiries in five different places.

Look at your last ten enquiries. How many got an answer the same day, and how many got a second message?

If the second number surprises you, reply and tell me what it was.` };

/** Day 10: a short demonstration of the fix. */
export const DAY_10: Record<Track, Mail> = {
  enquiries: { subject: 'Watch one sentence get better', body: `Here’s a made-up sentence, fixed in four steps.

**It starts as:** “We help businesses grow with quality marketing solutions.”

**1. Say who it’s for.** “We help family restaurants”

**2. Say what they get.** “fill quiet weekday evenings”

**3. Say how.** “with one weekly offer to past customers.”

**4. Say what to do next.** “Send me your two quietest days and I’ll suggest a first offer.”

Read the four parts together and you know exactly what this person does. Now do the same with yours.` },
  replies: { subject: 'A reply prompt you can copy', body: `Paste this into the AI tool you use, and fill in the brackets.

“You’re helping a [type of business]. Write a short, friendly reply to this customer message: [message]. Use only these facts: [prices, areas, opening hours]. If the facts don’t answer the question, say that a person will reply. End with one question.”

The line that matters is “Use only these facts”. Without it, the tool may make something up.

Leave out the customer’s private details, and read every reply before you send it.` },
  followup: { subject: 'Three follow-ups you can copy', body: `Here are three messages for someone who asked for a price and went quiet. Change them until they sound like you.

**Day 1:** “Hello [name], here’s the quote we talked about. Is anything missing?”

**Day 4:** “Hello [name], did you get a chance to look? If something isn’t right, tell me and I’ll see what I can change.”

**Day 10:** “Hello [name], I’ll close this quote on Friday. If you want it later, message me and I’ll open it again.”

Only say you’ll close it on Friday if you will. People remember a deadline that wasn’t true.` },
  closing: { subject: 'What to say to “It’s expensive”', body: `Ask one question first. “Is it more than you planned to spend, or are you not sure it’s worth it?” Those are two different problems.

**If it’s more than they planned:** offer a smaller version with less in it. Don’t offer the same thing for less, or they’ll wonder about your first price.

**If they’re not sure it’s worth it:** go back to what the problem costs them today, in their own numbers.

**If the numbers don’t work for them:** say so. You’ll lose one sale and keep your name.` },
  time: { subject: 'Turn rough notes into a clear plan', body: `Try this after your next meeting.

**1.** Type or speak what was agreed, just as it comes out. Leave out anyone’s private details.

**2.** Give it to the AI tool you use, with this: “Turn this into three lists: what we decided, who does what and by when, and what is still open. Don’t add anything I didn’t say.”

**3.** Read it against your own memory and fix it.

**4.** Send it.

That’s the whole method, and it works for many jobs. Rough words go in, a clear page comes out, and a person checks it.` },
};

/** Day 14: the next step, offered once and clearly. */
export const day14 = (track: Track): Mail => ({
  subject: 'If you’d like to talk it through',
  body: `This is the last email in this series.

If ${PROBLEM[track]} is still a problem in your business, we can look at it together in a free 20-minute call. We’ll talk about where you may be losing time or sales, whether AI is the right fix or something simpler, and what you could do next, with or without me.

[Pick a time that suits you](${LINKS.book}). There’s no charge and no pressure to buy.

If you don’t need a call, keep using [the free tools](${BASE}/shop). They stay open to you.`,
});

// ---------- For people who answered the questions ----------

/** Warm, and happy to hear by email: one personal invitation, the next working morning. */
export const invite = (track: Track): Mail => ({
  subject: 'Thank you for your answers',
  body: `Thank you for telling me about your business. You said you’d most like help with ${PROBLEM[track]}.

If you want, we can look at it together in a free 20-minute call. You’ll leave with a sensible next step, whether or not we work together.

[Pick a time here](${LINKS.book}), or reply with a question and I’ll answer it by email.

If you’d rather think about it, that’s fine too.`,
});

/** Not known yet: one question, the most useful one still blank. */
export const ONE_QUESTION: Record<'timing' | 'often' | 'help' | 'decides', string> = {
  timing: 'When would you like this fixed? Soon, in the next few months, or are you just looking for now?',
  often: 'How often does this cost you a sale or hours of work? Every day, every week, or now and then?',
  help: 'What kind of help would suit you? Doing it yourself with the free tools, learning how, or having it built for you?',
  decides: 'Would you decide on something like this yourself, or with someone else?',
};
export const oneQuestion = (missing: keyof typeof ONE_QUESTION): Mail => ({
  subject: 'One question about your business',
  body: `Thank you for telling me about your business. One more thing would help me point you the right way.

${ONE_QUESTION[missing]}

A one-line reply is enough.`,
});

// ---------- 6. Growth Call ----------

export interface CallWords { when: string; join?: string; reschedule?: string; cancel?: string }
const change = (c: CallWords) => (c.reschedule || c.cancel
  ? `\n\nIf the time no longer suits you, ${[c.reschedule && `[choose another](${c.reschedule})`, c.cancel && `[cancel the call](${c.cancel})`].filter(Boolean).join(' or ')}. That’s no trouble.` : '');

export const dayBefore = (c: CallWords): Mail => ({
  subject: `Our call: ${c.when}`,
  body: `We’re speaking on ${c.when}.

You don’t need to prepare much. It helps if you know roughly how many enquiries you get in a month, and what happens after someone enquires. If someone else decides with you, they’re welcome to join.

${c.join ? `[Join the call here](${c.join}) when it’s time.` : 'The link to join is in your booking email.'}${change(c)}`,
});
export const hourBefore = (c: CallWords): Mail => ({
  subject: 'We’re speaking in about an hour',
  body: `Our call starts at ${c.when}.

${c.join ? `[Join the call here](${c.join}).` : 'The link to join is in your booking email.'}

If something came up, reply to this email and we’ll find another time.`,
});
/** Sent when Ismail marks a call as missed. */
export const missed = (track: Track): Mail => ({
  subject: 'We missed each other today',
  body: `We missed each other today. If you still want to look at ${PROBLEM[track]}, you can [pick a new time here](${LINKS.book}).

If now isn’t right, that’s fine too.`,
});

// ---------- 7. Quiet for 90 days ----------

export const quiet: Mail = {
  subject: 'Shall I stop these emails?',
  body: `I haven’t heard from you in a while, so I’ll stop these emails next week. [The free tools](${BASE}/shop) stay open to you.

If you’d like to keep getting tips, reply YES.`,
};
