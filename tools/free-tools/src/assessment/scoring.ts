// Pure rules. No DOM, no clock, no network. Scores are held as whole-number
// fractions so the 40, 70 and 85 boundaries are exact and never drift.
import { DENTAL, say } from '../side.ts';
import {
  AI_USES, ANSWERS, AREAS, ASSET_ID, BANDS, COPY, QUESTIONS, RULES_VERSION, SAFEGUARD_IDS,
} from './data.v1.ts';
import type { Answer, Area, Profile, Question } from './data.v1.ts';

export type Answers = Record<string, Answer>;

export interface AreaResult {
  area: Area;
  status: 'scored' | 'insufficient' | 'outside';
  points: number;
  maxPoints: number;
  answered: number;
  applicable: number;
  percent: number | null;
}

export interface Action {
  id: string;
  kind: 'safeguard' | 'gap' | 'verify' | 'improve' | 'stress' | 'scope';
  area: Area | null;
  topic: string;
  text: string;
  measure: string;
  owner: string;
  day7: string;
}

export interface Result {
  assetId: string;
  rulesVersion: string;
  completedAt: string;
  sample: boolean;
  input: { profile: Profile; answers: Answers };
  derived: {
    areas: AreaResult[];
    validAreas: number;
    answered: number;
    applicable: number;
    /** Unrounded. Null when the evidence rules are not met. */
    overall: number | null;
    band: string | null;
    bandHeld: boolean;
    strongest: Area | null;
    unresolved: string[];
    strengths: string[];
  };
  safety: { hold: boolean; items: { id: string; answer: Answer; text: string }[] };
  allInapplicable: boolean;
  actions: Action[];
  experiment: { area: Area; text: string } | null;
  exclusions: string[];
}

// k can only be 2, 3 or 4, so points * 12 / k is always a whole number out of 36.
const UNIT = 36;
const units = (a: AreaResult) => (a.points * 12) / a.answered;
const isNumeric = (a: Answer) => a !== 'U' && a !== 'X';
const questionText = (id: string) => QUESTIONS.find((q) => q.id === id)!;

export function bandFor(numerator: number, denominator: number) {
  let band: (typeof BANDS)[number] = BANDS[0];
  for (const b of BANDS) if (100 * numerator >= b.from * denominator) band = b;
  return band;
}

export function formatPercent(value: number): string {
  return `${(Math.round(value * 10) / 10).toFixed(1)}%`;
}

export function missingIds(answers: Partial<Answers>): string[] {
  return QUESTIONS.filter((q) => !(ANSWERS as readonly unknown[]).includes(answers[q.id])).map((q) => q.id);
}

export function answersFromString(text: string): Answers {
  const flat = text.replace(/\s/g, '');
  return Object.fromEntries(QUESTIONS.map((q, i) => [q.id, flat[i] as Answer]));
}

export function wording(q: Question, profile: Partial<Profile>) {
  const { question, example, action, measure } = q;
  return { question, example, action, measure, ...(profile.workers === 'solo' ? q.solo : {}) };
}

/** What to do about one answer. */
export function actionFor(q: Question, profile: Partial<Profile>, answer: Answer): string {
  const { action, measure } = wording(q, profile);
  switch (answer) {
    case 'U': return `${COPY.unverifiedPrefix} ${action}`;
    case 'X': return `${COPY.inapplicableSafeguardPrefix} ${action}`;
    case '2': return `You already do this most of the time. To make it every time, check this each week: ${measure}.`;
    default: return action;
  }
}

export function scoreArea(area: Area, answers: Answers): AreaResult {
  const given = QUESTIONS.filter((q) => q.area === area).map((q) => answers[q.id]);
  const numeric = given.filter(isNumeric);
  const answered = numeric.length;
  const applicable = given.filter((a) => a !== 'X').length;
  const points = numeric.reduce((sum, a) => sum + Number(a), 0);
  const maxPoints = 3 * answered;
  const status = applicable === 0 ? 'outside'
    : answered < 2 || answered * 2 < applicable ? 'insufficient' : 'scored';
  return {
    area, status, points, maxPoints, answered, applicable,
    percent: status === 'scored' ? (100 * points) / maxPoints : null,
  };
}

export function assess(profile: Profile, answers: Answers, completedAt: string, sample = false): Result {
  const missing = missingIds(answers);
  if (missing.length) throw new Error(`Unanswered or invalid: ${missing.join(', ')}`);

  const areas = AREAS.map((area) => scoreArea(area, answers));
  const valid = areas.filter((a) => a.status === 'scored');
  const answered = areas.reduce((n, a) => n + a.answered, 0);
  const applicable = areas.reduce((n, a) => n + a.applicable, 0);
  const allInapplicable = applicable === 0;

  const available = valid.length >= 4 && answered * 10 >= applicable * 7;
  const numerator = valid.reduce((n, a) => n + units(a), 0);
  const denominator = UNIT * valid.length;
  const band = available ? bandFor(numerator, denominator) : null;

  const idsWith = (test: (a: Answer) => boolean) => QUESTIONS.filter((q) => test(answers[q.id])).map((q) => q.id);
  const safeguards = SAFEGUARD_IDS.filter((id) => answers[id] !== '2' && answers[id] !== '3');
  const hold = safeguards.length > 0;

  const solo = profile.workers === 'solo';
  const owner = solo ? 'You' : 'One person. Decide who on day 1.';
  const day7 = 'Count it again. Is it better than when you started?';
  const actionText = (q: Question) => actionFor(q, profile, answers[q.id]);
  const toAction = (id: string, kind: Action['kind']): Action => {
    const q = questionText(id);
    return { id, kind, area: q.area, topic: q.topic, text: actionText(q), measure: wording(q, profile).measure, owner, day7 };
  };

  const areaRank = (area: Area) => {
    const a = areas.find((x) => x.area === area)!;
    return a.status === 'scored' ? units(a) : Infinity;
  };
  const compare = (x: number, y: number) => (x === y ? 0 : x < y ? -1 : 1);
  const printed = (q: Question) => QUESTIONS.indexOf(q);
  const gaps = QUESTIONS
    .filter((q) => (answers[q.id] === '0' || answers[q.id] === '1') && !(safeguards as string[]).includes(q.id))
    .sort((a, b) =>
      compare(Number(answers[a.id]), Number(answers[b.id]))
      || compare(Number(a.area !== profile.preference), Number(b.area !== profile.preference))
      || compare(areaRank(a.area), areaRank(b.area))
      || compare(printed(a), printed(b)));

  let actions: Action[];
  if (allInapplicable) {
    actions = [{
      id: 'SCOPE', kind: 'scope', area: null, topic: 'Check what applies to you', owner,
      text: 'List the jobs you did in the last 30 days. Then answer again for the questions that fit.',
      measure: say('Questions that fit your business'),
      day7: 'Go through the questions again with your list beside you.',
    }];
  } else if (hold || gaps.length) {
    actions = [
      ...safeguards.map((id) => toAction(id, 'safeguard')),
      ...gaps.map((q) => toAction(q.id, 'gap')),
    ];
  } else {
    actions = [
      ...idsWith((a) => a === 'U').map((id) => toAction(id, 'verify')),
      ...idsWith((a) => a === '2').slice(0, 1).map((id) => toAction(id, 'improve')),
      {
        id: 'STRESS', kind: 'stress', area: profile.preference === 'Unsure' ? 'Operations' : profile.preference, owner,
        topic: 'Test it on purpose',
        text: DENTAL ? 'Make up one enquiry that comes in twice and one forgotten call back. See if your practice catches both.' : 'Make up one repeated order and one forgotten job. See if your business catches both.',
        measure: 'Made-up mistakes nobody caught', day7,
      },
    ];
  }
  actions = actions.slice(0, 3);

  const experimentArea = actions[0].area;
  const strongest = valid.reduce<AreaResult | null>((best, a) => (!best || units(a) > units(best) ? a : best), null);

  return {
    assetId: ASSET_ID,
    rulesVersion: RULES_VERSION,
    completedAt,
    sample,
    input: { profile: { ...profile }, answers: { ...answers } },
    derived: {
      areas, validAreas: valid.length, answered, applicable,
      overall: available ? (100 * numerator) / denominator : null,
      band: band ? band.label : null,
      bandHeld: !!band && band.liveUse && hold,
      strongest: strongest ? strongest.area : null,
      unresolved: idsWith((a) => a === 'U'),
      strengths: idsWith((a) => a === '3'),
    },
    safety: { hold, items: safeguards.map((id) => ({ id, answer: answers[id], text: actionText(questionText(id)) })) },
    allInapplicable,
    actions,
    experiment: experimentArea ? { area: experimentArea, text: AI_USES[experimentArea] } : null,
    exclusions: idsWith((a) => a === 'X'),
  };
}
