// What every offer is called. The pages, the admin and the papers all read the names from here, so an owner never meets two names for one thing.
// The website speaks to dental practices, so the names at the top are theirs. Every other business has its own, in GENERAL_NAMES, on its card and its papers.
// "full" is for the package cards. "name" is the short form, for everything else. "line" is the headline under a package's name.
import type { Pathway } from './pathways.ts';

export const PACKAGE_NAMES = {
  starter: {
    full: 'The Never-Closed Front Desk That Books Patients While You Sleep', name: 'The Never-Closed Front Desk',
    line: 'How to Answer Patients at 10 PM Without Hiring Night Staff, Even If Your Front Desk Goes Home at 6',
  },
  accelerator: {
    full: 'The Never-Forget Follow-Up System That Brings Quiet Patients Back', name: 'The Never-Forget Follow-Up System',
    line: 'How to Win Back Patients Who Went Quiet Without Chasing Them Yourself, Even If They Asked Months Ago',
  },
  transformation: {
    full: 'The Self-Running Front Office That Gives You Your Evenings Back', name: 'The Self-Running Front Office',
    line: 'How to Take Two Weeks Off Without Your Phone Buzzing, Even If Every Question Ends With You Today',
  },
} as const;
/** The first package with no assistant in it. Nothing in it answers at night, so it has a name of its own. */
export const SMALLER_FULL = 'The Organised Front Desk That Keeps Every Enquiry in Sight', SMALLER_NAME = 'The Organised Front Desk';
export const CARE_NAMES = { light: 'The Monthly Check-Up', essential: 'The Weekly Check-Up', growth: 'The Check-Up and Polish', managed: 'The Full-Care Plan' } as const;
export const SITE_NAMES = { 'site-page': 'The One-Week Patient Page', 'site-full': 'The Website Patients Trust', 'site-crm': 'The Website That Remembers Every Patient' } as const;
export const SESSION_NAME = 'The One-Sitting Practice Plan', WORKSHOP_NAME = 'The AI-Ready Practice Workshop';

/** The same offers, for every other business. Same work and same prices. What someone bought keeps the name on its papers: see saleName in deal.ts. */
export const GENERAL_NAMES = {
  starter: {
    full: 'The Never-Closed Sales Desk That Answers Customers While You Sleep', name: 'The Never-Closed Sales Desk',
    line: 'How to Answer Customers at 10 PM Without Hiring Night Staff, Even If Your Team Goes Home at 6',
  },
  accelerator: {
    full: 'The Never-Forget Follow-Up System That Brings Quiet Customers Back', name: 'The Never-Forget Follow-Up System',
    line: 'How to Win Back Customers Who Went Quiet Without Chasing Them Yourself, Even If They Asked Months Ago',
  },
  transformation: {
    full: 'The Self-Running Office That Gives You Your Evenings Back', name: 'The Self-Running Office',
    line: 'How to Take Two Weeks Off Without Your Phone Buzzing, Even If Every Question Ends With You Today',
  },
  smaller: 'The Organised Sales Desk', audit: 'The Lost Customer Audit', session: 'The One-Sitting Growth Plan', workshop: 'The AI-Ready Team Workshop',
  'site-page': 'The One-Week Customer Page', 'site-full': 'The Website Customers Trust', 'site-crm': 'The Website That Remembers Every Customer',
  care: { light: 'The Monthly Tune-Up', essential: 'The Weekly Tune-Up', growth: 'The Tune-Up and Polish', managed: 'The Full-Care Plan' },
} as const;
export const careName = (plan: keyof typeof CARE_NAMES, path?: Pathway): string => (path === 'general' ? GENERAL_NAMES.care : CARE_NAMES)[plan];

/** A name in the middle of a sentence: “the Weekly Check-Up”. A name that doesn't begin with "The" stays as it is. */
export const mid = (name: string) => name.replace(/^The /, 'the ');
/** A name where there is little room, such as the top of a table: “Weekly Check-Up”. */
export const bare = (name: string) => name.replace(/^The /, '');

/** What each service was called until Dec 31, 2026. A sale whose papers went out before then keeps this name: see saleName in deal.ts. */
export const OLD_NAMES: Record<string, string> = {
  'session-online': 'AI Growth Strategy Session, online', 'session-person': 'AI Growth Strategy Session, in person', 'workshop-online': 'AI Workshop for Teams, online', 'workshop-person': 'AI Workshop for Teams, in person',
  starter: 'AI Growth Starter', smaller: 'AI Growth Starter without the AI assistant', accelerator: 'AI Growth Accelerator', transformation: 'AI Business Transformation',
  'site-page': 'Landing Page', 'site-full': 'Full Website', 'site-crm': 'Website with CRM',
};
export const OLD_CARE_NAMES = { light: 'Light Care', essential: 'Essential Care', growth: 'Growth Care', managed: 'Fully Managed AI' } as const;
