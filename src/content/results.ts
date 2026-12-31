// Module 7: what happens after the work. The year in review, a client's written yes, client stories and referrals.
// Ismail sends every message here himself. [Square brackets] are for him to fill in.
import { LINKS } from './lead-emails.ts';
import type { Message } from './lead-messages.ts';
import type { Place, SentBy, Story } from '../lib/leads/types.ts';

export const PLACES: Record<Place, { name: string; words: string }> = {
  site: { name: 'Your website', words: 'my website' },
  social: { name: 'Social media', words: 'my social media pages' },
  papers: { name: 'Proposals', words: 'the proposals I send' },
};
export const KINDS: Record<SentBy['kind'], string> = { client: 'A client', friend: 'A friend or someone they know', partner: 'Someone who works with the same owners' };

/** The lawyer’s answer: this promise goes in writing, in the question itself. The record counts the same seven days. */
export const DOWN_PROMISE = 'You can ask me to take it down at any time, and I’ll do it within a week.';
/** A partner may ask what they get. */
export const PARTNERS = 'No fee, and no promise of one. You chose a thank-you only. If you ever want to pay partners, a scholar answers first, then you both sign one page, and every new client is told about the payment before they decide.';

/** The eight points of a client story. The words of the client and the last line are added by themselves. */
export const POINTS: { key: keyof Story; name: string; hint: string; area?: boolean }[] = [
  { key: 'who', name: 'Who they are, in one line', hint: 'A cleaning company in Yaba with 12 staff' },
  { key: 'problem', name: 'The problem, in their words', hint: 'We forget to write a second time, so people go quiet', area: true },
  { key: 'before', name: 'Their number before', hint: '12 of 40 enquiries a month never got a second message' },
  { key: 'beforeHow', name: 'How that was counted', hint: 'Counted by hand from their WhatsApp, in May' },
  { key: 'built', name: 'What you built, in three lines', hint: 'One lead list\nAn assistant with 30 approved answers\nFive follow-up messages', area: true },
  { key: 'after', name: 'Their number after', hint: '3 of 44 enquiries in June' },
  { key: 'afterHow', name: 'The date, and how that was counted', hint: 'Counted on 30 June, from the lead list' },
  { key: 'same', name: 'What didn’t change, or what surprised you both', hint: 'Bookings on Fridays stayed the same', area: true },
];
export const HONEST = 'Your result depends on your offer, your market and your team.';
export const THANKS = 'Thank you for trusting me with this for a year.';

const m = (first: string) => (name: string, subject: string, body: string): Message => ({ name, subject, email: `Hi${first ? ` ${first}` : ''},\n\n${body}\n\nIsmail`, whatsapp: `Hello${first ? ` ${first}` : ''}. ${body.replace(/\n\n/g, ' ')}` });
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const end = (t: string) => t.trim().replace(/\.$/, '');

export interface YearWords { first: string; before?: string; now?: string; what?: string; changed: string[]; didnt?: string; page: boolean }
export const yearMessage = (w: YearWords): Message => m(w.first)('The year in review', 'One year with your system', w.page
  ? `It’s a year since we handed over your system, so I’ve put the year on one page. It’s attached. It says what improved, and also what didn’t.\n\nThank you for trusting me with it. Is there one thing you’d like to be different next year?`
  : `A year ago, your number was ${w.before ?? '[first number]'}. Today it’s ${w.now ?? '[number]'}. This year we changed ${w.changed.length ? w.changed.map((c) => lower(end(c))).join('; ') : '[two or three things]'}. What didn’t work: ${w.didnt ? lower(end(w.didnt)) : '[what didn’t work]'}.\n\nThank you for trusting me with it. Is there one thing you’d like to be different next year?`);

const list = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0] ?? '[where]');
export interface AskWords { first: string; words: string; name: string; business?: string; bought?: string; where: Place[]; picture?: string }
export const askMessage = (w: AskWords): Message => m(w.first)('Asking for their written yes', 'May I show your words?',
  `Thank you for these words. May I show them on ${list(w.where.map((p) => PLACES[p].words))}? This is exactly how they’d look:\n\n“${w.words}”\n${[w.name, w.business, w.bought ?? '[what they bought, and the year]'].filter(Boolean).join(', ')}${w.picture ? `\nWith this picture: ${end(w.picture)}` : ''}\n\nPlease reply “yes, you may show this” if you’re happy with it, or change anything you like. ${DOWN_PROMISE} And if you’d rather not, that’s fine.`);
export const storyMessage = (first: string): Message => m(first)('A client story for them to check', 'One page about our work, for you to check', `I wrote one page about what we did together. It’s attached. It says what improved, and also what didn’t.\n\nPlease check every number and every word. Nobody else sees it until you say yes in writing. ${DOWN_PROMISE}`);
export const downMessage = (first: string): Message => m(first)('It’s taken down', 'It’s down', 'You asked me to stop showing your words, and that’s done. They’re gone from everywhere I had put them.\n\nThank you for letting me use them until now.');
export const introMessage = (first: string): Message => m(first)('Asking for an introduction', 'Do you know someone this would help?', `I’m glad the number moved. Do you know one owner who loses enquiries the way you did? If someone comes to mind, please send them this free tool: ${LINKS['lost-patient-check']}. They don’t have to talk to me to use it.`);
export const thankMessage = (first: string, friend: string): Message => m(first)('Thank you for sending someone', 'Thank you', `${friend} told me you sent them. Thank you. Whatever they decide, I’m grateful that you trusted me with a friend.`);
