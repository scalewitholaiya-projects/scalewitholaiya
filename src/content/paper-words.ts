// The papers are written once. This file turns their words into a dental practice's own, or back into words for any business.
// Only our words pass through here. What a client told us, and their name, stay exactly as he typed them.
import { CARE_NAMES, GENERAL_NAMES as G, PACKAGE_NAMES, mid } from './names.ts';
import type { Pathway } from './pathways.ts';

type Swap = [from: string | RegExp, to: string];
/** Whole lines that a practice needs said differently. They come before the single words. */
const DENTAL_LINES: Swap[] = [
  ['AI business audit', 'A look at where your enquiries go'],
  ['How many buy when you do follow up', 'How many book when you do follow up'],
  ['Up to 7, such as Home, About, Services, Products, Articles, Reviews and Contact', 'Up to 7, such as Home, About, Treatments, Our dentists, Articles, Reviews and Contact'],
  ['to change your articles, products and reviews', 'to change your articles, treatments and reviews'],
  ['to change its articles, products and reviews yourself', 'to change its articles, treatments and reviews yourself'],
  ['Asked something that isn’t on the approved list, it says so and offers a person.', 'Asked about pain, or anything that isn’t on the approved list, it gives no advice and offers a person.'],
  ['The assistant gives the right price for a service you choose.', 'The assistant gives the right price for a treatment you choose.'],
  ['The assistant answers a question about your opening hours or area correctly.', 'The assistant answers a question about your opening hours or your address correctly.'],
  ['It won’t make people buy an offer they don’t want, and', 'It won’t make patients choose a treatment they don’t want, and'],
  ['I don’t promise a sales figure, because your sales also depend on your offer, your market and your team.', 'I don’t promise a number of new patients, because that also depends on your treatments, your prices and your team.'],
  ['We don’t promise particular results, sales or income. Those depend on many things we don’t control, including your market, your offer and how you use the system.', 'We don’t promise a number of new patients, bookings or income. Those depend on many things we don’t control, including your treatments, your prices and how your team uses the system.'],
  ['You send ten test enquiries yourself.', 'You send ten test enquiries yourself, as a made-up patient.'],
  ['You send at least five test enquiries yourself.', 'You send at least five test enquiries yourself, as a made-up patient.'],
  ['You send at least fifteen test enquiries yourself,', 'You send at least fifteen test enquiries yourself, as made-up patients,'],
  ['Your services and prices, and what you’d like', 'Your treatments and prices, and what you’d like'],
  ['Your price list, and your most common questions with the answers you want given', 'Your treatment prices, and the questions patients ask most, with answers that one of your dentists has approved'],
  ['Your price list, and the words of your own agreement', 'Your treatment prices, and the words of your own agreement'],
  ['for up to 5 services', 'for up to 5 treatments'],
  ['Names, phone numbers, email addresses, enquiries, bookings and messages', 'Names, phone numbers, email addresses, the treatment they asked about, bookings and messages'],
];
const DENTAL_WORDS: Swap[] = [[/\bcustomers\b/g, 'patients'], [/\bcustomer\b/g, 'patient'], [/\bCustomers\b/g, 'Patients'], [/\bCustomer\b/g, 'Patient'], [/\bbusiness\b/g, 'practice'], [/\bBusiness audit\b/g, 'Practice audit']];
/** The audit was written for practices first, so for everyone else its words go the other way. */
const GENERAL: Swap[] = [['your braces, aligner and implant patients', 'your customers'], [/\bpatients\b/g, 'customers'], [/\bpatient\b/g, 'customer'], [/\bPatients\b/g, 'Customers'], [/\bPatient\b/g, 'Customer'], [/\bpractice\b/g, 'business'], ['How many customers usually book when', 'How many customers usually buy when']];
/** The names of our own offers inside a line, such as “Everything in the Weekly Check-Up”. */
const NAMES: Swap[] = [...(['starter', 'accelerator', 'transformation'] as const).map((k): [string, string] => [PACKAGE_NAMES[k].name, G[k].name]), ...(Object.keys(CARE_NAMES) as (keyof typeof CARE_NAMES)[]).map((k): [string, string] => [CARE_NAMES[k], G.care[k]])].flatMap(([a, b]): Swap[] => [[a, b], [mid(a), mid(b)]]);
const swap = (words: string, list: Swap[]) => list.reduce((s, [from, to]) => (typeof from === 'string' ? s.split(from).join(to) : s.replace(from, to)), words);

/** Our words for one pathway. Without a pathway they stay as they were first written. */
export const wordsFor = (path?: Pathway) => (words: string): string => (path === 'dental' ? swap(swap(words, DENTAL_LINES), DENTAL_WORDS) : path === 'general' ? swap(words, NAMES) : words);
/** The same for the audit, which was written for dental practices. */
export const auditWords = (path?: Pathway) => (words: string): string => (path === 'general' ? swap(words, GENERAL) : words);
export const rowsFor = (path: Pathway | undefined, rows: [string, string][]): [string, string][] => rows.map(([a, b]) => [wordsFor(path)(a), wordsFor(path)(b)]);
