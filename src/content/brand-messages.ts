// Messages Ismail sends himself to someone who wants a brand built. The lead card fills in what it knows.
import { LINKS } from './lead-emails.ts';
import type { Message } from './lead-messages.ts';

export interface KnownBrand { first: string; brand: string; done: boolean; missing: string[] }

/** The same six moments as the other follow-ups: the same day, then days 1, 3, 7, 14 and 30. */
export function brandFollowUps(k: KnownBrand): Message[] {
  const hi = k.first ? `Hi ${k.first},` : 'Hi,';
  const hello = k.first ? `Hello ${k.first}` : 'Hello';
  const brand = k.brand || 'your brand';
  const mail = (name: string, subject: string, body: string, whatsapp: string): Message => ({ name, subject, email: `${hi}\n\n${body}\n\nIsmail`, whatsapp: `${hello}, ${whatsapp}` });
  const need = k.missing.length ? `\n\nBefore anything is printed, I still need:\n${k.missing.map((m) => `- ${m}`).join('\n')}\n\nYou can reply with them whenever they’re ready.` : '';
  const page = 'https://www.scalewitholaiya.com/build-my-brand';
  return [
    k.done
      ? mail('Same day', `Your answers about ${brand}`, `Thank you for telling me about ${brand}. I’ve read your answers.\n\nWhat stood out to me: [one thing from their answers]\n\nThe next step is a free 20-minute call, where we agree what to make and the price. You can pick a time here: ${LINKS.book}${need}`,
        `this is Ismail from Scale with Olaiya. Thank you for your answers about ${brand}. The next step is a free 20-minute call to agree what to make and the price. Would you like the link to pick a time?`)
      : mail('Same day', `Your place for ${brand}`, `Thank you for registering ${brand}. Your place is saved, and a few questions are still open.\n\nIf you use the same phone or computer, you can carry on where you stopped: ${page}\n\nIf you’d rather talk, we can go through them together in a free 20-minute call: ${LINKS.book}`,
        `this is Ismail from Scale with Olaiya. Thank you for registering ${brand}. Would you like to finish the questions on the page, or go through them with me on a short call?`),
    mail('Day 1', 'The link to pick a time', `Here’s the link again in case yesterday’s email got buried: ${LINKS.book}\n\nIf a call doesn’t suit you, reply here and we’ll plan ${brand} by email.`,
      `here’s the link in case my message got buried: ${LINKS.book}. If a call doesn’t suit you, we can plan ${brand} here.`),
    mail('Day 3', `One small thing for ${brand}`, `Here’s something you can do without me: write the name of ${brand} exactly the same way everywhere, with the same capitals and spaces. It’s the first thing people notice when a brand looks unsure.\n\nIf you’d like to go further, my calendar is here: ${LINKS.book}`,
      `here’s one thing you can do without me: write ${brand} exactly the same way everywhere, with the same capitals and spaces.`),
    mail('Day 7', `Do you still want to build ${brand}?`, `Do you still want to build ${brand} soon?\n\nA yes or a no both help me. If it’s a no, I’ll stop here.`, `do you still want to build ${brand} soon? A yes or a no both help me. If it’s a no, I’ll stop here.`),
    mail('Day 14', 'Has something changed?', `When you registered ${brand}, this mattered to you. If something has changed, like the timing or the budget, tell me and I’ll come back when it suits you.`,
      `if something has changed since you registered ${brand}, like the timing or the budget, tell me and I’ll come back when it suits you.`),
    mail('Day 30', 'My last message about this', `This is my last message about ${brand}. If you need it later, my calendar stays open to you: ${LINKS.book}\n\nI wish you well with the business.`,
      `this is my last message about ${brand}. You can message me here any time. I wish you well with the business.`),
  ];
}
