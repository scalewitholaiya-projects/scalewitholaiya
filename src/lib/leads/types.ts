// One card per person. Everything Module 4 knows about them is on it.
import type { BrandAnswers } from '../../content/brand-brief.ts';
import type { Answers } from '../../../tools/free-tools/src/questions/data.v1.ts';

export type Tool = 'offer' | 'assessment' | 'calculator' | 'checklist' | 'prompts' | 'diagnostic';
export const TOOL_NAMES: Record<Tool, string> = {
  offer: 'Offer Builder', assessment: 'Business Check', calculator: 'Follow-Up Calculator',
  checklist: 'Time Back Checklist', prompts: 'Ready-Made Prompts', diagnostic: '30-Day Growth Plan',
};
export const isTool = (value: unknown): value is Tool => typeof value === 'string' && Object.hasOwn(TOOL_NAMES, value);

export const STAGES = {
  new: 'New', qualifying: 'Qualifying', qualified: 'Qualified', booked: 'Call booked', held: 'Call held', ready: 'Ready for sales',
  nurturing: 'Nurturing', quiet: 'Quiet', closed: 'Closed', stop: 'Do not contact',
} as const;
export type Stage = keyof typeof STAGES;
/** Cards in these lists get no next action and no automatic email. */
export const RESTING: Stage[] = ['quiet', 'closed', 'stop'];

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
  /** Brands they asked us to build. */
  brands?: Brand[];
  tools: Partial<Record<Tool, { startedAt: string; finishedAt?: string }>>;
  source: { first: string; latest: string; campaign?: string };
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
  calendly?: string;
  lastRun?: string;
  lastRunNote?: string;
}
export const DEFAULT_SETTINGS: Settings = { sending: 'off', questions: false, alertTo: 'info@scalewitholaiya.com' };
