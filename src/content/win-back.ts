// The three win-back messages: what someone gets when a check shows they aren't ready for the audit. One version for dental practices, one for every other business.
// They are free. The smaller plan sits under them, and the last words say how to have it done every day.
// Rules for these: no pressure, no made-up deadline, no discount, and an easy way to say no in every message.
import { SERVICES } from './sales.ts';
import { GENERAL_NAMES, SESSION_NAME } from './names.ts';
import type { Pathway } from './pathways.ts';

export interface WinBack {
  path: string; eyebrow: string; title: [string, string]; intro: string;
  messages: { title: string; spot: string; words: string }[];
  rule: string; answers: [when: string, then: string][];
  plan: { name: string; text: string; ask: string };
  end: { title: string; text: string };
  video: string;
}

const hello = (place: string) => `Hello [name], it’s [your name] at [${place}].`;
const price = `$${SERVICES['session-online'].price}`;
const shared = {
  title: ['Three messages', 'to send tonight.'] as [string, string],
  video: 'Watch Ismail do it with you',
};

export const WIN_BACK: Record<Pathway, WinBack> = {
  dental: {
    ...shared, path: '/win-back/dental', eyebrow: 'For dental practices',
    intro: 'Some of the patients who asked you last month haven’t said no. They’ve only stopped hearing from you. Open last month’s chats, find where each person stopped, and send the message that fits.',
    messages: [
      { title: 'Nobody answered them', spot: 'Their question is there, and there’s nothing from you under it.',
        words: 'Hello [name], this is [your name] at [practice]. You asked us about [braces, aligners or an implant] on [day], and nobody answered you. I’m sorry about that.\n\nIf you’re still thinking about it, tell me what you’d most like to know, and I’ll reply myself today. If you’ve already found your dentist, tell me that too, and I won’t write again.' },
      { title: 'You answered, and they went quiet', spot: 'You sent a price or some details, and the chat stopped there.',
        words: `${hello('practice')} I sent you the details about [braces, aligners or an implant], and I never asked what you thought.\n\nWas it the cost, the time it takes, or just a busy month? You can tell me any of the three. If there’s something I can do about it, I’ll tell you honestly.` },
      { title: 'They were nearly ready', spot: 'They asked about a day, or said they’d come back to you.',
        words: `${hello('practice')} You were close to choosing a day for your first visit, and then life got busy. It happens.\n\nWe can carry on from where you stopped. Would [day] suit you, or [day]? And if you’ve changed your mind, just say so. I won’t keep asking.` },
    ],
    rule: 'Send them only to people who agreed to hear from your practice.',
    answers: [
      ['If they say yes', 'Offer two days, and write the one they choose in your book before you close the chat.'],
      ['If they ask the price', 'Give a straight answer. Then ask what they’d most like to change about their smile.'],
      ['If they say no', 'Thank them, and don’t write again.'],
      ['If they don’t answer', 'Wait one week, write one more time, and then stop.'],
    ],
    plan: { name: SESSION_NAME, ask: 'Hi Ismail, I’m using your three win-back messages. I’d like the One-Sitting Practice Plan, online. When can we do it?',
      text: `If you’d like to know what to do after tonight, we can sit down together once, online, for 60 to 75 minutes, and make one plan for your practice. You leave knowing what to do first, and we stay with you for 2 weeks after it. It’s ${price}.` },
    end: { title: 'Tonight, you did it by hand. Who will do it next month?', text: 'We can set it up so every braces, aligner and implant enquiry gets a quick answer, and someone keeps writing until they book or say no. You don’t have to remember, and neither does your front desk.' },
  },
  general: {
    ...shared, path: '/win-back', eyebrow: 'For any business where people ask first, then buy',
    intro: 'Some of the people who asked you last month haven’t said no. They’ve only stopped hearing from you. Open last month’s chats, find where each person stopped, and send the message that fits.',
    messages: [
      { title: 'Nobody answered them', spot: 'Their question is there, and there’s nothing from you under it.',
        words: 'Hello [name], this is [your name] at [business]. You asked about [what they asked about] on [day], and nobody answered you. I’m sorry about that.\n\nIf you still need it, tell me what you’d most like to know, and I’ll reply myself today. If you’ve already found it somewhere else, tell me that too, and I won’t write again.' },
      { title: 'You answered, and they went quiet', spot: 'You sent a price or some details, and the chat stopped there.',
        words: `${hello('business')} I sent you the price for [what they asked about], and I never asked what you thought.\n\nWas it more than you planned to spend, not quite what you had in mind, or just a busy month? You can tell me any of the three. If there’s something I can do about it, I’ll tell you honestly.` },
      { title: 'They were nearly ready', spot: 'They asked how to pay, asked about a day, or said they’d come back to you.',
        words: `${hello('business')} You were close to going ahead with [what they asked about], and then life got busy. It happens.\n\nWe can carry on from where you stopped. Would you like me to get it ready for [day]? And if you’ve changed your mind, just say so. I won’t keep asking.` },
    ],
    rule: 'Send them only to people who wrote to you first, or agreed to hear from you.',
    answers: [
      ['If they say yes', 'Tell them the one next step and the day, before you close the chat.'],
      ['If they ask for a lower price', 'Ask what they planned to spend. Then tell them what you can do for that, or that you can’t.'],
      ['If they say no', 'Thank them, and don’t write again.'],
      ['If they don’t answer', 'Wait one week, write one more time, and then stop.'],
    ],
    plan: { name: GENERAL_NAMES.session, ask: 'Hi Ismail, I’m using your three win-back messages. I’d like the One-Sitting Growth Plan, online. When can we do it?',
      text: `If you’d like to know what to do after tonight, we can sit down together once, online, for 60 to 75 minutes, and make one plan for your business. You leave knowing what to do first, and we stay with you for 2 weeks after it. It’s ${price}.` },
    end: { title: 'Tonight, you did it by hand. Who will do it next month?', text: 'We can set it up so everyone who asks gets a quick answer, and someone keeps writing until they buy or say no. You don’t have to remember, and you get your evenings back.' },
  },
};

/** The part of a YouTube link that names the video. Anything else gives nothing, so no other website can ever open on the page. */
export function videoId(link: unknown): string | undefined {
  if (typeof link !== 'string') return undefined;
  let url: URL;
  try { url = new URL(link.trim()); } catch { return undefined; }
  const host = url.hostname.replace(/^(www|m)\./, '');
  const id = host === 'youtu.be' ? url.pathname.slice(1) : host === 'youtube.com' ? (url.pathname === '/watch' ? url.searchParams.get('v') : /^\/(?:shorts|embed|live)\/([^/]+)/.exec(url.pathname)?.[1]) : undefined;
  return url.protocol === 'https:' && id && /^[\w-]{11}$/.test(id) ? id : undefined;
}
