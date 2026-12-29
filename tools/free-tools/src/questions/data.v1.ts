// The seven questions people can answer after a free result, and the exact words of each permission.
// The website reads this file too (src/lib/leads), so the form, the score and the lead card always agree.
// Changing the meaning of an answer? Give it a new value, so older answers keep theirs.

export interface Option { value: string; label: string }
export interface Question { id: 'what' | 'team' | 'problem' | 'often' | 'timing' | 'decides' | 'help'; ask: string; options: Option[] }

export const HEADING = 'Want a personal reply from Ismail?';
export const INTRO = 'Tell him a little about your business. Seven short questions, and you can skip any you like. You keep your free result either way.';
/** On the page that holds only the questions. */
export const PAGE_HEADING = 'Seven short questions';
export const PAGE_INTRO = 'Skip any you like. We only need your name, your email and the last answer.';

export const QUESTIONS: Question[] = [
  { id: 'what', ask: 'What does your business do?', options: [] },
  { id: 'team', ask: 'How many people work in it, including you?', options: [
    { value: '1', label: 'Just me' }, { value: '2', label: '2' }, { value: '3-10', label: '3 to 10' }, { value: '11-50', label: '11 to 50' }, { value: '50+', label: 'More than 50' },
  ] },
  { id: 'problem', ask: 'What would you most like help with?', options: [
    { value: 'enquiries', label: 'Getting enquiries' }, { value: 'replies', label: 'Replying faster' }, { value: 'followup', label: 'Following up' }, { value: 'closing', label: 'Closing sales' }, { value: 'time', label: 'Saving time' },
  ] },
  { id: 'often', ask: 'How often does that problem cost you a sale or hours of work?', options: [
    { value: 'daily', label: 'Every day' }, { value: 'weekly', label: 'Every week' }, { value: 'sometimes', label: 'Now and then' }, { value: 'unsure', label: 'Not sure' },
  ] },
  { id: 'timing', ask: 'When would you like it fixed?', options: [
    { value: '30days', label: 'Within 30 days' }, { value: 'quarter', label: 'In the next three months' }, { value: 'exploring', label: 'Just exploring' }, { value: 'unsure', label: 'Not sure' },
  ] },
  { id: 'decides', ask: 'Who decides on spending like this?', options: [
    { value: 'me', label: 'I do' }, { value: 'together', label: 'I decide with someone else' }, { value: 'other', label: 'Someone else does' }, { value: 'private', label: 'Prefer not to say' },
  ] },
  // These prices must match the Services page (src/content/pricing.ts). A test checks it.
  { id: 'help', ask: 'What kind of help suits you best?', options: [
    { value: 'self', label: 'I’ll do it myself with the free tools' }, { value: 'teach', label: 'Teach me or my team (from $99.99)' }, { value: 'build', label: 'Build it for me (from $3,214)' }, { value: 'unsure', label: 'Not sure yet' },
  ] },
];

/** The one answer the form needs. Someone who says no sends nothing at all. */
export const CONTACT_ASK = 'May Ismail contact you about these answers?';
export const CONTACT_OPTIONS: Option[] = [
  { value: 'talk', label: 'Yes, and I’d like to talk to him' },
  { value: 'email', label: 'Yes, by email is fine for now' },
  { value: 'no', label: 'No, thank you' },
];
export const WHATSAPP_ASK = 'Ismail may also message me on WhatsApp about this. I can reply STOP at any time.';
/** The tick box on the name and email form (details.ts). Kept here so its words are saved with the permission. */
export const TIPS_ASK = 'Also email me practical AI tips. I can stop at any time.';
export const HOW_USED = 'Ismail reads your answers himself. They help him decide who to help first and which kind of help fits. They never change a price or whether you get a reply.';

/** The small note the lawyer asked for: shown above the questions, before anyone answers. It matches section 4 of the Privacy Policy. */
export const POINTS_NOTICE = {
  title: 'Sending your answers means they get points.',
  text: 'They help Ismail decide who to help first and which service may fit. He reads every answer himself, and points never change a price or whether you get a reply. The questions are optional.',
};
/** Saved with each set of answers. Change the words above? Add a new version at the front, and keep the older ones. */
export const NOTICE_VERSIONS = ['v1, 29 December 2026'];

/** Saved with each permission, so we can always show what someone agreed to. Raise it when any wording above changes. */
export const WORDING_VERSION = 'v1, 29 December 2026';

export const MAX_WHAT = 300;
export type Answers = Partial<Record<Question['id'], string>>;

/** Keeps only real answers. Anything else is dropped, never guessed. */
export function cleanAnswers(given: unknown): Answers {
  const from = (given && typeof given === 'object' ? given : {}) as Record<string, unknown>;
  const kept: Answers = {};
  for (const q of QUESTIONS) {
    const value = from[q.id];
    if (typeof value !== 'string' || !value.trim()) continue;
    if (!q.options.length) kept[q.id] = value.trim().replace(/\s+/g, ' ').slice(0, MAX_WHAT);
    else if (q.options.some((o) => o.value === value)) kept[q.id] = value;
  }
  return kept;
}
export const labelOf = (id: Question['id'], value?: string) => QUESTIONS.find((q) => q.id === id)?.options.find((o) => o.value === value)?.label ?? value ?? '';
