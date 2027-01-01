// One card per person. Everything Module 4 knows about them is on it.
import type { BrandAnswers } from '../../content/brand-brief.ts';
import type { Place as Found } from '../../content/business.ts';
import type { CareKind, CloseKey, Colour, SignKey, WhyKey } from '../../content/care.ts';
import type { Pathway } from '../../content/pathways.ts';
import type { Round, StepKey } from '../../content/project.ts';
import type { Bought } from '../../content/websites.ts';
import type { Answers } from '../../../tools/free-tools/src/questions/data.v1.ts';
import type { Answers as CheckAnswers, Headline } from '../../../tools/free-tools/src/lost-patient-check/model.ts';

export type Tool = 'lost-patient-check' | 'lost-customer-check' | 'offer' | 'assessment' | 'calculator' | 'checklist' | 'prompts' | 'diagnostic' | 'website-check';
export const TOOL_NAMES: Record<Tool, string> = {
  'lost-patient-check': 'Lost Patient Check', 'lost-customer-check': 'Lost Customer Check',
  offer: 'Offer Builder', assessment: 'Business Check', calculator: 'Follow-Up Calculator',
  checklist: 'Time Back Checklist', prompts: 'Ready-Made Prompts', diagnostic: '30-Day Growth Plan', 'website-check': 'Website Check',
};
export const isTool = (value: unknown): value is Tool => typeof value === 'string' && Object.hasOwn(TOOL_NAMES, value);

export const STAGES = {
  new: 'New', qualifying: 'Qualifying', qualified: 'Qualified', booked: 'Call booked', held: 'Call held', ready: 'Ready for sales',
  scoping: 'Scoping', proposal: 'Proposal sent', deciding: 'Deciding', agreed: 'Agreed', won: 'Won', later: 'Later', lost: 'Lost', notfit: 'Not a fit',
  nurturing: 'Nurturing', quiet: 'Quiet', closed: 'Closed', stop: 'Do not contact',
} as const;
export type Stage = keyof typeof STAGES;
/** Cards in these lists get no next action and no automatic email. */
export const RESTING: Stage[] = ['quiet', 'closed', 'stop', 'lost', 'notfit'];
/** Module 5. These stages show only when the sales switch in Settings is on. Nobody in them gets an automatic selling email. */
export const SALES: Stage[] = ['scoping', 'proposal', 'deciding', 'agreed', 'won', 'later', 'lost', 'notfit'];
/** A sale in progress. A new call or a moved booking never takes a card out of these. */
export const DEALS: Stage[] = ['scoping', 'proposal', 'deciding', 'agreed', 'won'];

export const GROUPS = { hot: 'Hot', warm: 'Warm', learning: 'Learning', unknown: 'Not known yet' } as const;
export type Group = keyof typeof GROUPS;

/** What someone agreed to, in which words, when, and when they took it back. */
export interface Permission { at: string; wording: string; stoppedAt?: string }
export interface Call {
  event: string; start: string; end: string; status: 'booked' | 'held' | 'missed' | 'cancelled';
  join?: string; reschedule?: string; cancel?: string;
  /** The time zone they booked in, and when they booked. */
  zone?: string; bookedAt?: string;
  /** The email service's number for each reminder it is holding, so it can be stopped. */
  waiting?: { day?: string; hour?: string };
}
/** "own": Ismail typed it, so the website leaves it alone until he marks it done. */
export interface NextStep { what: string; who: string; due: string; own?: boolean }
export interface Entry { at: string; kind: 'tool' | 'answers' | 'email' | 'message' | 'reply' | 'call' | 'note' | 'change' | 'stop'; text: string }
export interface Checks { problem: boolean; number: boolean; decider: boolean; realistic: boolean }

/** One brand someone wants built, from /build-my-brand. */
export interface Brand {
  id: string;
  /** Held by the browser that registered it, so only that person can change these answers. */
  key: string;
  at: string; savedAt: string; doneAt?: string;
  /** The version of the notices they saw. */
  wording: string;
  answers: BrandAnswers;
}

/** The newest Lost Patient Check, in counts only. What it comes to is worked out from these every time, so the card and the owner always see the same number. "headline": which of the two brought them, from the first time. */
export interface LostCheck { at: string; pathway: Pathway; answers: CheckAnswers; headline?: Headline }

/** What was heard on the Growth Call. The four numbers are always theirs, never ours, and money is in their own currency. */
export interface Sheet {
  goal?: string; ten?: string; words?: string; enquiries?: number; bought?: number; worth?: number; missed?: number;
  /** They weren't sure, so the numbers are a careful guess. */
  guess?: boolean; fix?: string; fit?: string; limit?: string; software?: number;
}
/** A client in Nigeria has one fixed price in naira. A client abroad has one in dollars. Nobody sees both. */
export type Money = 'NGN' | 'USD';
/** One press of the Pay button. "odd": Paystack shows another amount. "again": the payment was already paid. */
export interface PayTry { ref: string; at: string; odd?: boolean; again?: boolean }
/** One line on an invoice: what it is, the price of one, and how many. */
export interface BillLine { what: string; each: number; many: number }
export interface BillTo { name: string; business?: string; address?: string; email: string }
/** An invoice that has its number. What it says never changes after that: a mistake gets a new invoice and a new number. */
export interface Bill {
  no: string; date: string; to: BillTo; lines: BillLine[]; less?: { what: string; amount: number };
  /** How much of the agreed price it asks for, so a line added by hand never changes what the next invoice asks for. */
  ofPrice?: number;
  /** What the agreement says about this payment, such as "before the work starts". */
  why?: string;
  /** For Monthly Care: the first day of the month it pays for. */
  from?: string;
  /** How many times it was emailed, the last time it was handed over, and the last time the email service took it. */
  tries: number; tried?: string; mailed?: string;
  paused?: string; cancelled?: string; replaces?: string; replacedBy?: { no: string; key: string };
  receipt?: { no: string; date: string; left?: number; next?: string; tries: number; tried?: string; mailed?: string };
}
export interface Payment {
  bill?: Bill;
  id: string; key: string; what: string; amount: number; currency: Money;
  /** Which sale on this card it belongs to, and which part of the price it is. */
  sale: number; part?: number; service?: string;
  /** For Monthly Care: the first day of the month it pays for. */
  from?: string;
  /** The month after that: when it begins and what it costs. It is said on the invoice, so they can stop in good time. */
  next?: { from: string; amount: number };
  /** They had asked to stop before this invoice went, so no month comes after it. */
  lastMonth?: true;
  number?: string; due?: string; createdAt: string; status: 'open' | 'paid' | 'cancelled'; tries: PayTry[];
  /** "check": the money came after Ismail cancelled it, so he looks before it counts. */
  paid?: { at: string; ref: string; amount: number; how: 'paystack' | 'transfer'; test?: boolean; check?: boolean };
}
/** The naira price, worked out once from the dollar price at the official rate, and then fixed. */
export interface NairaPrice { total: number; usd: number; rate: number; date: string; on: string; moved?: number }
/** Who signs, and the legal details that go on the papers. */
export interface PaperClient { legal?: string; rc?: string; address?: string; signer?: string; role?: string; email?: string }
/** What a proposal or quotation needs that the call sheet doesn't hold. */
export interface PaperPlan {
  told?: string; fit?: string; tools?: string; access?: string; keeper?: string; holders?: string; handover?: string;
  departments?: string; assistants?: string; systems?: string; app?: string; when?: string[];
  care?: string; carePrice?: number; work?: string; ready?: string; not?: string; siteBy?: string; travelFor?: string; travelCost?: number; extraFor?: string; extraCost?: number; hosting?: number; buy?: string;
  /** A small job: its name, how both sides know it's finished, and the hours he counted for himself. No client sees the hours. */
  job?: string; done?: string; hours?: number;
  /** The general agreement: the parts he took out for this client, and what else they agreed. A dental practice's agreement never changes. */
  cut?: string[]; extra?: string;
}
/** One signature or yes, and everything that shows who gave it. "hash" is the fingerprint of the exact words they saw. */
export interface Signature { name: string; role?: string; email: string; at: string; how: string; words: string; hash: string; ip?: string; agent?: string; ticks?: Record<string, boolean>;
  /** Signed by hand: the day written on the paper, and the scan that is kept with it. */
  pen?: { on: string; files?: ScanFile[] } }
/** One page or file of a signed paper. "hash" is its SHA-256 fingerprint. */
export interface ScanFile { name: string; type: string; size: number; hash: string }
export type PaperKind = 'proposal' | 'quotation' | 'agreement';
/** A paper on a card. The words themselves are kept apart, and never change after it is made. */
export interface PaperRef {
  id: string; key: string; kind: PaperKind; no: string; date: string; to: { name: string; email: string };
  /** The last day it can be answered. An agreement gets its own once it goes. */
  until?: string;
  /** An agreement that is ready and waits for their yes to the proposal. */
  waits?: boolean;
  tries: number; tried?: string; mailed?: string; opened?: string;
  /** They would rather sign by hand. "sent": a signed copy has come back and waits for Ismail to check it. */
  pen?: { at: string; by: 'them' | 'you'; tried?: string; mailed?: string; sent?: string };
  yes?: { name: string; at: string; by?: 'you' | 'paper' }; signed?: { name: string; at: string; ticks: Record<string, boolean>; /** The day they wrote on the paper copy. */ pen?: string; copies?: { tried: string; mailed?: string } };
  stopped?: string; replacedBy?: string;
}
export interface Paper {
  id: string; card: string; sale: number; kind: PaperKind; no: string; date: string; title: string; to: { legal: string; name: string; role: string; email: string };
  /** The agreement of a free audit: no invoice follows it. */
  free?: boolean;
  /** The blocks of the paper as one text, and its SHA-256 fingerprint. */
  text: string; hash: string; madeAt: string;
  ours?: Signature; yes?: Signature; theirs?: Signature;
  code?: { hash: string; until: string; wrong: number; at: string[] };
  /** The signed copy that came back, one still on its way up, and how many were tried. The files are kept apart, in pieces. */
  scan?: { id: string; at: string; by: 'them' | 'you'; files: ScanFile[] }; adding?: { id: string; files: Omit<ScanFile, 'hash'>[] }; scans?: number;
}
/** One step of a build: the date typed over the planned one, the day it was finished, and the day the client was told in writing. */
export interface WorkDate { plan?: string; done?: string; told?: string }
export interface WorkAccount { id: string; account: string; owner?: string; role?: string; two?: 'yes' | 'no'; given?: string; removed?: string }
/** One question the client's assistant may answer. It says only what is approved here. */
export interface WorkAnswer { id: string; topic: string; ask: string; answer?: string; state: 'waiting' | 'approved' | 'change'; by?: string; on?: string }
export interface WorkChange { id: string; on: string; what: string; round: Round; price?: number; yes?: string; done?: string }
/** One line of the test list in the signed agreement. "dept": which department it belongs to, for the biggest package. */
export interface WorkTest { id: string; dept: number; text: string; ours?: string; result?: 'pass' | 'fail'; on?: string; note?: string; again?: 'pass' | 'fail'; againOn?: string; skip?: boolean }
export interface WorkFix { id: string; on: string; what: string; part?: 'yes' | 'no'; dept?: number; began?: string; fixed?: string }
/** The build itself, from the signed agreement to thirty days after handover. Module 6. */
export interface Work {
  madeAt: string; start: string;
  /** Working days we waited for the client. Every planned date after the start moves by them. */
  waited: number;
  decides?: string; keeper?: string; alerts?: string; holidays: string[];
  /** Whose words its steps, questions and tests use. It is fixed on the day the project starts. */
  path?: Pathway;
  /** The biggest package has up to three departments, each with its own tests and its own day it went live. */
  departments: string[]; live: string[];
  dates: Partial<Record<StepKey, WorkDate>>;
  access: WorkAccount[]; answers: WorkAnswer[]; changes: WorkChange[]; tests: WorkTest[]; fixes: WorkFix[];
  /** The number to beat, before and after. */
  number: { what: string; before?: number; beforeOn?: string; now?: number; nowOn?: string };
}
/** One thing done for a client on Monthly Care. "n": answers changed, or minutes of help. "ok": whether a check passed. */
export interface CareEntry { id: string; on: string; kind: CareKind; what: string; n?: number; ok?: boolean; began?: string; fixed?: string }
/** What goes in the report for one month, beside what the entries already say. "k": which month, from 0. */
export interface CareMonth { k: number; came?: number; booked?: number; waiting?: number; number?: number; suggest?: string; words?: string; sent?: string }
/** Monthly Care, Module 7. It lives on its own sale, which the invoices follow. */
export interface Care {
  log: CareEntry[]; months: CareMonth[];
  signs: Partial<Record<SignKey, { is: Colour; on: string }>>;
  /** Each three-month look back. "worth": they said it is still worth what they pay. */
  looks: { on: string; worth: boolean; score?: number; note?: string }[];
  /** A new price in the client's own currency, from month "k". "told": the day they were told, at least 30 days before. */
  prices: { k: number; amount: number; told: string }[];
  /** The day the price was last looked at and left alone. */
  priceLook?: string;
  /** Month "k" starts on a new day, after a pause. */
  shifts: { k: number; from: string }[];
  /** They asked to stop. "last" is the last day of care. */
  /** "them": they pressed it themselves, on their own invoice page. */
  stop?: { asked: string; last: string; why?: WhyKey; words?: string; them?: true };
  /** Money for a month that won't happen, until it has gone back. */
  back?: { pay: string; amount: number; on?: string }[];
  closing: Partial<Record<CloseKey, string>>; ended?: string;
  /** Their own page, opened once every morning. */
  page?: CarePage;
}
/** "form" and "words": what must be on the page. "down": what is wrong now, and since when. "falls": the times it was wrong and came back. */
export interface CarePage { url: string; form?: boolean; words?: string; last?: { at: string; ok: boolean }; down?: { since: string; why: string }; falls?: { from: string; to: string; why: string }[] }

/** Where a client lets him show something. */
export type Place = 'site' | 'social' | 'papers';
/** The eight points of a client story, without their two sentences and the closing line. */
export interface Story { who?: string; problem?: string; before?: string; beforeHow?: string; built?: string; after?: string; afterHow?: string; same?: string }
/** One thing a client may let him show, exactly as it would look, and their written yes to it. Module 7. */
export interface Proof {
  id: string; kind: 'review' | 'story'; madeAt: string;
  words: string; name: string; business?: string;
  /** Which picture, in words. Empty means no picture. */
  picture?: string; where: Place[];
  bought?: string; year?: string;
  /** Anything they got from him beyond what they paid for. It is said beside the review. */
  got?: string;
  story?: Story;
  asked?: string; no?: string;
  /** "kept": where their written yes can be found again. */
  yes?: { on: string; words: string; kept: string };
  /** They changed their mind. "done": the day it was gone everywhere. */
  down?: { on: string; done?: string };
  /** Its id on the Testimonials page, once it is on the website. */
  shown?: string;
}
/** Who sent this person. "named": the friend is happy to be named in the thank-you. */
export interface SentBy { name: string; card?: string; kind: 'client' | 'friend' | 'partner'; named?: boolean; thanked?: string }
/** One year in review, for one build. "k": which year after handover, from 1. */
export interface YearReview { sale: number; k: number; now?: number; changed?: string; didnt?: string; next?: string; sent?: string }
/** What belongs to one sale. A second sale on the same card starts these again. */
export interface BillEdit { hold?: string; lines?: BillLine[]; less?: number; due?: string; replaces?: string }
/** The client price of a website: how much comes off, in hundredths and in dollars, and what they bought that brings it. */
export interface ClientOff { share: number; had: Bought; saved: number }
export interface OneSale {
  /** The price above already has this taken off. */
  offer?: ClientOff;
  service?: string; price?: number; currency?: Money; naira?: NairaPrice; auditOff?: number;
  sentAt?: string; agreedAt?: string; signedAt?: string; wonAt?: string; handedOver?: string; startOn?: string;
  /** The agreement went to the client. */
  paperAt?: string;
  /** The later payments that are due now, by part, and when: a stage or the whole system passed their tests. */
  reached?: Record<string, string>;
  /** What Ismail changed on an invoice before it went, by part. "hold": it waits until he says so. */
  edits?: Record<string, BillEdit>;
  plan?: PaperPlan; papers?: PaperRef[]; work?: Work; care?: Care;
  /** The pathway of this sale: the card's, until its papers go out, and then the one they went out with. */
  path?: Pathway;
  /** The same price in three parts instead of two halves. Only for the first package with its assistant, and nothing is added for it. */
  three?: boolean;
  /** An audit that went out with its new name and the money-back guarantee. One without this went out before Dec 31, 2026, and keeps its old name and terms. */
  guarantee?: boolean;
  /** What it was called when its papers went out, so a new name later never changes what this client bought. Without this it went out before Dec 31, 2026, under its old name. */
  called?: string;
  lost?: { reason: string; at: string; words?: string };
}
export interface Deal extends OneSale {
  sheet: Sheet; sale: number; past: (OneSale & { sale: number })[];
  /** When the proposal was promised for, and how long its price holds. */
  promised?: string; holdsUntil?: string; followUps: number;
  doubts: { key: string; at: string }[]; payments: Payment[];
  /** Who signs. Invoices use these too, unless he chose someone else for them. */
  client?: PaperClient;
  /** Who invoices are for, where it differs from the card. */
  billTo?: Partial<BillTo>;
  /** What they bought before, where this card doesn't show it. "none": nothing that brings a client price. */
  had?: Bought | 'none';
  promises?: string; leftOut?: string; later?: { on: string; why?: string }; notFit?: string;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
  language?: string;
  business: { name?: string; sector?: string; website?: string };
  answers: Answers;
  answeredAt?: string;
  /** "talk": they asked to talk. "email": email only for now. */
  contact?: 'talk' | 'email';
  /** The notice about points they saw before their latest answers. */
  pointsNotice?: { at: string; version: string };
  /** Which of the two roads they are on: a dental practice, or any other business. */
  pathway?: Pathway;
  /** How his own messages to them open. Without it they open with “Assalamu alaikum”. */
  greet?: 'hello';
  check?: LostCheck;
  /** Brands they asked us to build. */
  brands?: Brand[];
  tools: Partial<Record<Tool, { startedAt: string; finishedAt?: string }>>;
  source: { first: string; latest: string; campaign?: string; /** Where they found him: the place in the link they came through, or what he picked himself. */ place?: Found };
  may: { tips?: Permission; contact?: Permission; whatsapp?: Permission };
  stage: Stage;
  stageAt: string;
  closedReason?: string;
  /** Learned on the call: customers already enquire, and someone can look after the system. */
  readiness: { enquiries?: boolean; owner?: boolean };
  checks: Checks;
  manual?: { group: Group; reason: string; at: string };
  next?: NextStep;
  /** Every automatic email that went out, by its name, so none is ever sent twice. */
  sent: Record<string, string>;
  /** The same list for test mode, so practice emails never count as real ones. */
  tested?: Record<string, string>;
  call?: Call;
  deal?: Deal;
  /** Module 7: what they let him show, who sent them, and each year in review. */
  proofs?: Proof[]; sentBy?: SentBy; years?: YearReview[];
  repliedAt?: string;
  hotAt?: string;
  /** When Ismail first wrote to them himself after they turned hot. */
  answeredHotAt?: string;
  followUps: number;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
  /** Added from the older free tools list. These people never get automatic emails. */
  imported?: boolean;
  stopKey: string;
  history: Entry[];
  score?: number;
  group?: Group;
  scoredAt?: string;
}

export interface Settings {
  /** off: nothing leaves the website. test: everything goes to alertTo only. on: real people get their emails. */
  sending: 'off' | 'test' | 'on';
  /** Whether the seven questions show to visitors. Needs the new Privacy Policy wording first. */
  questions: boolean;
  alertTo: string;
  /** Module 5: the sales stages, call sheet and doubts on each card. */
  sales: boolean;
  /** Whether clients can open a payment link. Needs PAYSTACK_SECRET_KEY too. */
  pay: boolean;
  /** Proposals and agreements that clients answer and sign online. */
  papers: boolean;
  /** How many free audits he gives in all, to his first dental practices. */
  freeAudits: number;
  /** The last official rate that was used, so a big move can be pointed out. */
  rate?: { value: number; date: string };
  /** The video beside the three win-back messages, one for each page. Nothing shows until there is a link. */
  videoDental?: string; videoGeneral?: string;
  calendly?: string;
  lastRun?: string;
  lastRunNote?: string;
}
export const DEFAULT_SETTINGS: Settings = { sending: 'off', questions: false, sales: false, pay: false, papers: false, freeAudits: 10, alertTo: 'info@scalewitholaiya.com' };

/** Where clients send money, in one currency. Kept only in the private database, and typed in only by Ismail. */
export interface Bank {
  bank: string; name: string; number: string;
  /** For dollars: the kind of account, the routing numbers, the SWIFT code and the bank's address. */
  kind?: string; routing?: string; wire?: string; swift?: string; address?: string;
}
/** Invoices. Everything here starts off. */
export interface Billing {
  on: boolean; since?: string;
  /** When the first invoice for a build goes: once the agreement is sent, or only once it is signed. */
  start: 'sent' | 'signed';
  /** Days a client has to pay. */
  days: number;
  address: string;
  ngn?: Bank; usd?: Bank;
}
export const DEFAULT_BILLING: Billing = { on: false, start: 'sent', days: 7, address: 'Lagos, Nigeria' };
