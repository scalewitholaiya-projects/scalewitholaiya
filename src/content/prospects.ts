// Module 3: the words and limits behind the Prospects page.

/** How he may meet someone who doesn't know him yet. A first message on WhatsApp or by email isn't here: it waits for the lawyer's answer. */
export const REACH = { intro: 'Someone introduces you', visit: 'You visit', event: 'You meet at an event' } as const;
export type Reach = keyof typeof REACH;
export const isReach = (v: unknown): v is Reach => typeof v === 'string' && Object.hasOwn(REACH, v);

export const STEPS = { check: 'To check', chosen: 'Chosen', contacted: 'Contacted', stop: 'Do not contact' } as const;
export type Step = keyof typeof STEPS;

/** Offered while he types. Any other trade is fine too. */
export const TRADES = ['School', 'Beauty', 'Property', 'Food', 'Shop', 'Health', 'Professional services'];

/** The most in the list, the most pasted at once, and the days until a business that never answered is cleared. */
export const LIMITS = { list: 400, paste: 30, clear: 90, wait: 7 };

/** Three or more is enough to put a business on the list. */
export const FITS = ['It has staff, not only the owner', 'New customers ask it questions every week', 'One new customer makes $499 sensible, or it has a team of 2 to 10', 'You can meet the owner, or someone can introduce you', 'You’re glad to put your name beside its work'];

/** What to say, face to face. */
export const SAY: Record<Reach, string> = {
  intro: 'Thank you for making time, [name]. [Friend] said you might be dealing with [problem]. Is that right, or is something else more urgent?',
  visit: 'Good morning, I’m Ismail from Scale with Olaiya. I help [schools] keep up with the people who ask about them. Who looks after new enquiries here?',
  event: 'What kind of business do you run? What do you find yourself repeating every week?',
};
export const ASK_INTRO = 'Do you know one other business owner who has the same problem you had with [topic]? If they agree, would you introduce us?';
