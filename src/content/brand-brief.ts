// The questions on /build-my-brand. The page, the check on the server and the lead card all read this file,
// so they always agree. Changing what an answer means? Give it a new value, so older answers keep theirs.

export type Answer = string | string[];
export type BrandAnswers = Record<string, Answer>;
export interface Option { value: string; label: string; colour?: string }
export interface Question {
  id: string;
  ask: string;
  /** How it reads on the lead card. */
  short: string;
  hint?: string;
  kind: 'text' | 'area' | 'one' | 'many' | 'colours';
  options?: Option[];
  /** The most choices for "many", or the most letters for words. */
  most?: number;
  need?: string;
  example?: string;
  keyboard?: 'tel' | 'email' | 'url';
  wide?: boolean;
  /** Only asked when an earlier answer holds one of these. */
  when?: { id: string; is: string[] }[];
  /** Print waits for it, so the lead card lists it as missing. The words finish "I still need…". */
  chase?: string;
}
export interface Step { id: string; name: string; title: string; intro: string; questions: Question[] }

const same = (...labels: string[]): Option[] => labels.map((label) => ({ value: label, label }));

export const COLOURS: Option[] = [
  { value: 'red', label: 'Red', colour: '#B3261E' }, { value: 'orange', label: 'Orange', colour: '#D96C1E' }, { value: 'yellow', label: 'Yellow', colour: '#F2CF3B' },
  { value: 'gold', label: 'Gold', colour: '#C9A227' }, { value: 'green', label: 'Green', colour: '#2E7D4F' }, { value: 'teal', label: 'Teal', colour: '#1B8A8A' },
  { value: 'blue', label: 'Blue', colour: '#2B6CB8' }, { value: 'navy', label: 'Navy', colour: '#14284B' }, { value: 'purple', label: 'Purple', colour: '#6B3FA0' },
  { value: 'pink', label: 'Pink', colour: '#D9699A' }, { value: 'brown', label: 'Brown', colour: '#7A4B2A' }, { value: 'cream', label: 'Cream', colour: '#EFE3CC' },
  { value: 'grey', label: 'Grey', colour: '#8A8F98' }, { value: 'black', label: 'Black', colour: '#1A1A1A' }, { value: 'white', label: 'White', colour: '#FFFFFF' },
];

export const STEPS: Step[] = [
  {
    id: 'start', name: 'Register', title: 'Register your brand', intro: 'This step saves your place. You can finish the rest now or later.',
    questions: [
      { id: 'brand', ask: 'Your brand’s name', short: 'Name as it should appear', hint: 'Spell it exactly as it should appear, capitals and spaces included.', kind: 'text', wide: true, most: 80, need: 'Please type your brand’s name.' },
      { id: 'does', ask: 'In one sentence, what do you do, and for whom?', short: 'What they do', kind: 'text', most: 300, need: 'Please tell us what you do.', example: 'We bake celebration cakes for families in Ibadan.', wide: true },
      { id: 'stage', ask: 'Where is your brand today?', short: 'Brand today', kind: 'one', need: 'Please choose the one that fits best.', wide: true, options: [
        { value: 'new', label: 'I’m starting from nothing' }, { value: 'trading', label: 'I’m trading, with no proper logo yet' },
        { value: 'rebrand', label: 'I have a brand and want a new look' }, { value: 'extend', label: 'I like my brand and need more made from it' },
      ] },
    ],
  },
  {
    id: 'business', name: 'Business', title: 'What are we building for?', intro: 'A good logo starts with what you sell and who buys it.',
    questions: [
      { id: 'offers', ask: 'What do you offer?', short: 'What they offer', hint: 'List everything, with the main one first. Add the small things people also buy from you, because the brand has to fit those too.', kind: 'area', need: 'Please list at least one thing you offer.' },
      { id: 'customer', ask: 'Who is your best customer?', short: 'Best customer', hint: 'Picture one real person. If you teach or care for children, give their ages and say who pays.', kind: 'area', need: 'Please describe your best customer.' },
      { id: 'where', ask: 'Where are they?', short: 'Where customers are', kind: 'text', most: 200, example: 'Abuja, and online across Nigeria' },
      { id: 'why', ask: 'Why do they choose you?', short: 'Why people choose them', hint: 'What do people thank you for?', kind: 'area' },
      { id: 'rivals', ask: 'Who else could they buy from?', short: 'Who else is out there', hint: 'Names or links. We make sure you don’t end up looking like them.', kind: 'area' },
    ],
  },
  {
    id: 'feeling', name: 'Feeling', title: 'How should it feel?', intro: 'There are no wrong answers here. Say it the way you’d say it to a friend.',
    questions: [
      { id: 'say', ask: 'Which three words should people use about you?', short: 'Three words', hint: 'Think of a customer telling a friend.', kind: 'text', most: 120, need: 'Please give us at least one word.', example: 'Honest, quick, kind' },
      { id: 'feel', ask: 'Pick up to four feelings for the design', short: 'How it should feel', kind: 'many', most: 4, wide: true, options: same('Warm', 'Calm', 'Simple', 'Premium', 'Elegant', 'Bold', 'Playful', 'Modern', 'Classic', 'Trustworthy', 'Youthful', 'Scholarly', 'Handmade', 'Energetic') },
      { id: 'meaning', ask: 'What does the name mean, and why did you choose it?', short: 'Meaning of the name', hint: 'This is often where the logo comes from.', kind: 'area' },
      { id: 'admire', ask: 'Which brands do you admire, and what do you like about them?', short: 'Brands they admire', hint: 'Any trade, any country. Links help.', kind: 'area' },
      { id: 'never', ask: 'What should your brand never look like?', short: 'Never look like', hint: 'The symbols and styles you’re tired of seeing in your field.', kind: 'area' },
    ],
  },
  {
    id: 'look', name: 'Look', title: 'What should it look like?', intro: 'Skip anything you’d rather leave to us.',
    questions: [
      { id: 'have', ask: 'What do you have already?', short: 'Has already', kind: 'many', wide: true, options: same('A logo', 'Colours', 'Fonts', 'A brand guide', 'Photos of my products or work', 'Nothing yet') },
      { id: 'keep', ask: 'What should stay, and what should change?', short: 'Keep or change', kind: 'area', when: [{ id: 'stage', is: ['rebrand', 'extend'] }, { id: 'have', is: ['A logo', 'Colours', 'Fonts', 'A brand guide'] }] },
      { id: 'folder', ask: 'A link to your files', short: 'Link to files', hint: 'A shared folder with your logo, photos and past designs. Leave out photos of anyone who hasn’t agreed. No folder? Send them on WhatsApp later.', kind: 'text', most: 500, keyboard: 'url', example: 'drive.google.com/…', chase: 'your logo files and photos, or a link to them', when: [{ id: 'have', is: ['A logo', 'A brand guide', 'Photos of my products or work'] }] },
      { id: 'love', ask: 'Colours you’d love', short: 'Colours they love', kind: 'colours', wide: true, options: [...COLOURS, { value: 'choose', label: 'You choose for me' }] },
      { id: 'avoid', ask: 'Colours you don’t want', short: 'Colours to avoid', kind: 'colours', wide: true, options: COLOURS },
      { id: 'codes', ask: 'Exact colour codes, if you have them', short: 'Colour codes', kind: 'text', most: 200, example: '#0E7C66' },
      { id: 'symbols', ask: 'Is there a symbol or idea you’d love in the logo?', short: 'Symbols or ideas', kind: 'area' },
      { id: 'respect', ask: 'Are there rules every design must follow?', short: 'Rules to follow', hint: 'Such as no faces in pictures, your profession’s advertising rules, or values your brand keeps. Mention your faith only if it shapes the design. We use it for nothing else.', kind: 'area' },
    ],
  },
  {
    id: 'needs', name: 'Needs', title: 'What do you need made?', intro: 'This tells us which files to prepare and which sizes to test.',
    questions: [
      { id: 'places', ask: 'Where will people see your brand?', short: 'Where it will be seen', kind: 'many', wide: true, need: 'Please choose at least one place.', options: same('WhatsApp', 'Instagram', 'TikTok', 'Facebook', 'LinkedIn', 'YouTube', 'Website', 'Shop or office', 'Packaging', 'Letters and invoices', 'Events', 'Uniforms', 'Vehicles') },
      { id: 'items', ask: 'What should we make for you?', short: 'Wants made', kind: 'many', wide: true, options: same('Logo', 'Brand guide', 'Social media designs', 'Business cards', 'Letterhead and invoices', 'Packaging and labels', 'Menu or price list', 'Flyers and posters', 'Signs and banners', 'Presentation', 'Website look', 'Not sure, advise me') },
      { id: 'sizes', ask: 'The real sizes of your packs, bottles or boxes', short: 'Pack sizes', hint: 'Measure them, or ask your supplier for their template.', kind: 'area', chase: 'the real sizes of your packs, or your supplier’s template', when: [{ id: 'items', is: ['Packaging and labels'] }, { id: 'places', is: ['Packaging'] }] },
      { id: 'tagline', ask: 'Do you have a tagline?', short: 'Tagline', hint: 'The short line under the name.', kind: 'one', wide: true, options: [
        { value: 'keep', label: 'Yes, keep it' }, { value: 'improve', label: 'Yes, but improve it' }, { value: 'write', label: 'No, please write one' }, { value: 'none', label: 'I don’t want one' },
      ] },
      { id: 'tagwords', ask: 'What is it now?', short: 'Tagline words', kind: 'text', most: 160, when: [{ id: 'tagline', is: ['keep', 'improve'] }] },
      { id: 'languages', ask: 'Which languages will your brand use?', short: 'Languages', kind: 'text', most: 120, example: 'English and Yoruba' },
      { id: 'timing', ask: 'When do you need it?', short: 'When', kind: 'one', wide: true, need: 'Please choose one. “Not sure” is fine.', options: [
        // The same values as the seven questions, so the lead card can use them.
        { value: '30days', label: 'Within 30 days' }, { value: 'quarter', label: 'In the next three months' }, { value: 'exploring', label: 'Just exploring' }, { value: 'unsure', label: 'Not sure' },
      ] },
      { id: 'date', ask: 'Is there a date or event it must be ready for?', short: 'Date or event', kind: 'text', most: 160, example: 'Our shop opens on 6 March' },
    ],
  },
  {
    id: 'print', name: 'Details', title: 'What goes on the finished designs?', intro: 'These go on your cards, posts and signs. You can send any you skip later, but printing waits for them.',
    questions: [
      { id: 'pphone', ask: 'Phone or WhatsApp number to print', short: 'Phone to print', kind: 'text', most: 80, keyboard: 'tel', chase: 'the phone or WhatsApp number to print' },
      { id: 'pemail', ask: 'Email address to print', short: 'Email to print', kind: 'text', most: 160, keyboard: 'email', chase: 'the email address to print' },
      { id: 'address', ask: 'Business address and opening hours', short: 'Address and hours', hint: 'Leave out your home address if you don’t want it printed.', kind: 'area', chase: 'your business address and hours, if you want them printed' },
      { id: 'handles', ask: 'Website and social media names', short: 'Website and handles', kind: 'area', example: '@yourbrand on Instagram and TikTok', chase: 'your website and social media names' },
      { id: 'prices', ask: 'Your products or services, with prices', short: 'Prices to show', hint: 'Only prices you’re happy to show in public.', kind: 'area', chase: 'the prices you’re happy to show' },
      { id: 'pay', ask: 'How do people order and pay?', short: 'Ordering and payment', hint: 'For example, half before we start, half on delivery. Please don’t give account or card numbers.', kind: 'area', chase: 'how people order and pay you' },
      { id: 'people', ask: 'Names and job titles for business cards', short: 'Names for cards', kind: 'area', chase: 'the names and job titles for the business cards', when: [{ id: 'items', is: ['Business cards'] }] },
      { id: 'sample', ask: 'Paste something you’ve written for customers', short: 'Their own writing', hint: 'A post, a message or a price list. It shows us how you sound.', kind: 'area' },
      { id: 'registered', ask: 'Is the name registered?', short: 'Name registered', hint: 'We can’t register it for you, but it’s best checked before you print.', kind: 'one', wide: true, chase: 'whether your business name or trademark is registered', options: [
        { value: 'business', label: 'Yes, as a business' }, { value: 'trademark', label: 'Yes, and as a trademark' }, { value: 'started', label: 'It’s in progress' }, { value: 'no', label: 'Not yet' }, { value: 'unsure', label: 'Not sure' },
      ] },
      { id: 'decides', ask: 'Who gives the final yes on the design?', short: 'Who approves', kind: 'one', wide: true, need: 'Please tell us who decides.', options: [
        { value: 'me', label: 'I do' }, { value: 'together', label: 'I decide with someone else' }, { value: 'other', label: 'Someone else does' },
      ] },
      { id: 'approver', ask: 'Who are they?', short: 'Other person who approves', hint: 'Just a first name and their role.', kind: 'text', most: 120, when: [{ id: 'decides', is: ['together', 'other'] }] },
      { id: 'more', ask: 'Anything else we should know?', short: 'Anything else', kind: 'area' },
    ],
  },
];

export const QUESTIONS = STEPS.flatMap((s) => s.questions);
export const MOST_LETTERS = 1200;

/** Shown before anyone answers, in the same words as the Privacy Policy. */
export const POINTS_NOTICE = {
  title: 'Sending your answers means they get points.',
  text: 'They help Ismail decide who to help first and which service may fit. He reads every answer himself, and points never change a price or whether you get a reply.',
};
export const SAVE_NOTICE = 'Each time you press Next, we save your answers and may email you about your brand.';
/** Saved with each brand. Raise it when any wording above changes. */
export const BRAND_WORDING = 'v1, 29 December 2026';

const list = (a?: Answer) => (Array.isArray(a) ? a : a ? [a] : []);
export const asked = (q: Question, a: BrandAnswers): boolean => !q.when || q.when.some(({ id, is }) => {
  // A question nobody was asked can't open another one.
  const from = QUESTIONS.find((x) => x.id === id)!;
  return asked(from, a) && list(a[id]).some((v) => is.includes(v));
});
export const filled = (a?: Answer) => list(a).some((v) => v.trim());
const labelIn = (q: Question, v: string) => q.options?.find((o) => o.value === v)?.label ?? v;
export const words = (q: Question, a: BrandAnswers) => list(a[q.id]).map((v) => labelIn(q, v)).join(q.kind === 'many' || q.kind === 'colours' ? ', ' : '\n');

/** What still has to be answered in a step before it can be sent. */
export const unmet = (step: Step, a: BrandAnswers) => step.questions.filter((q) => q.need && asked(q, a) && !filled(a[q.id]));
/** What print is waiting for. */
export const missing = (a: BrandAnswers) => QUESTIONS.filter((q) => q.chase && asked(q, a) && !filled(a[q.id]));

/** Keeps only real answers to questions that were asked. Anything else is dropped, never guessed. */
export function cleanBrand(given: unknown): BrandAnswers {
  const from = (given && typeof given === 'object' ? given : {}) as Record<string, unknown>;
  const kept: BrandAnswers = {};
  for (const q of QUESTIONS) {
    const value = Object.hasOwn(from, q.id) ? from[q.id] : undefined;
    if (q.kind === 'many' || q.kind === 'colours') {
      const real = Array.isArray(value) ? q.options!.filter((o) => value.includes(o.value)).map((o) => o.value).slice(0, q.most ?? 99) : [];
      if (real.length) kept[q.id] = real;
    } else if (typeof value !== 'string' || !value.trim()) continue;
    else if (q.kind === 'one') { if (q.options!.some((o) => o.value === value)) kept[q.id] = value; }
    else kept[q.id] = (q.kind === 'area' ? value.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n') : value.replace(/\s+/g, ' ')).trim().slice(0, q.most ?? MOST_LETTERS);
  }
  for (const q of QUESTIONS) if (!asked(q, kept)) delete kept[q.id];
  return kept;
}

/** Every answer as plain words, to copy, keep or start the design work from. */
export function briefText(a: BrandAnswers, who?: { name: string; email?: string; phone?: string }): string {
  const parts = STEPS.map((s) => {
    const rows = s.questions.filter((q) => filled(a[q.id])).map((q) => { const w = words(q, a); return w.includes('\n') ? `${q.short}:\n${w}` : `${q.short}: ${w}`; });
    return rows.length ? `${s.name.toUpperCase()}\n${rows.join('\n')}` : '';
  }).filter(Boolean);
  const blank = missing(a);
  return [
    `BRAND BRIEF: ${words(QUESTIONS[0], a) || 'no name yet'}`,
    ...(who ? [`From ${[who.name, who.email, who.phone].filter(Boolean).join(', ')}`] : []),
    ...parts,
    ...(blank.length ? [`STILL MISSING BEFORE PRINT\n${blank.map((q) => `- ${q.short}`).join('\n')}`] : []),
  ].join('\n\n');
}
