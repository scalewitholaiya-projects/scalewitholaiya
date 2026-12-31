export const channels = {
  instagram: { name: 'Instagram', href: 'https://www.instagram.com/scalewitholaiya' },
  tiktok: { name: 'TikTok', href: 'https://www.tiktok.com/@scalewitholaiya' },
  youtube: { name: 'YouTube', href: 'https://www.youtube.com/@scalewitholaiya' },
} as const;

export type Channel = keyof typeof channels;
export type SeriesSlug = 'ai-business-school' | 'ai-business-makeover' | 'building-ai-in-public';

export type Series = {
  slug: SeriesSlug;
  title: string;
  short: string; // one line, for cards and menus
  intro: string; // under the title on the series page
  about: string[];
  learn: string[];
  quote: string;
  steps: { title: string; text: string }[];
  frequency: string;
  format: string;
  length: string;
  watch: [Channel, Channel]; // main home first
  watchNote: string;
  topicsTitle: string;
  topicTag?: string; // instead of "Coming soon"
  topics: string[]; // planned, not yet recorded
  tool: { href: string; title: string; text: string; button: string };
};

/**
 * The three series, for owners of dental practices. Each one opens with the patient who was lost, never with the tool.
 * Until a real practice agrees to be shown, every practice and patient in them is made up, and the pages say so.
 */
export const seriesList: Series[] = [
  {
    slug: 'ai-business-school',
    title: 'AI Business School',
    short: 'One problem that costs you patients. One lesson to fix it.',
    intro: 'Someone asks about an implant at 10 PM. By morning, they’ve booked somewhere else. Each lesson takes one moment like that and shows you how to keep the next patient.',
    about: [
      'You never see the patient you lost. There’s no complaint and no cancelled visit. Only a message nobody answered, and a chair that stayed empty.',
      'Each lesson starts with one of those patients and works back to the moment you could have kept them. The examples are always dental, and they’re made up unless I tell you otherwise. You don’t need to know anything about AI.',
    ],
    learn: [
      'Where a patient slipped away, and why nobody noticed',
      'What that one moment can cost a practice',
      'What your front desk could say instead, in words they can copy',
      'What AI can take off your team, and what should always stay with a person',
    ],
    quote: 'The patient first. AI second. If a notebook at the front desk solves it, I’ll tell you that too.',
    steps: [
      { title: 'The patient', text: 'Someone wanted braces, aligners or an implant. We start with what happened to them.' },
      { title: 'The moment', text: 'We find where they slipped away, and what it cost.' },
      { title: 'The lesson', text: 'One change, step by step, so the next patient gets an answer.' },
      { title: 'Tomorrow morning', text: 'One thing to try before your first appointment.' },
    ],
    frequency: 'Every week, once it starts',
    format: 'Step-by-step video lessons',
    length: '8 to 20 minutes, with short clips',
    watch: ['youtube', 'instagram'],
    watchNote: 'Full lessons will be on YouTube, with short clips on Instagram.',
    topicsTitle: 'Lessons I’m Preparing',
    topics: [
      'The implant patient who messaged at 10 PM',
      '“How much are braces?” And then silence',
      'The missed call nobody called back',
      'The patient who said “let me think about it”',
    ],
    tool: { href: '/calculator', title: 'Follow-Up Calculator', text: 'Patients ask, then go quiet. Type in a few numbers and see what better follow-up could be worth to your practice each month.', button: 'Work Out My Numbers' },
  },
  {
    slug: 'ai-business-makeover',
    title: 'The AI Business Makeover',
    short: 'One dental practice, before and after the leak is fixed.',
    intro: 'The dentistry is beautiful, and patients still disappear before they ever sit in the chair. I find where they go, fix it, and show you the before and after. The first practices are demonstrations, and I’ll say so on screen.',
    about: [
      'The waiting room looks full. But three people asked about aligners this week, and nobody got back to them. Each makeover follows one practice from the patient it lost to the moment the next one gets an answer.',
      'The first makeovers are demonstrations: a made-up practice with made-up patients, and a fix I really build from start to finish. When a real practice agrees to be filmed, I’ll tell you it’s real. Patients’ details never go on screen.',
      'You don’t have to be a dentist to learn from it. If people ask your price and then go quiet, you’ll recognise the problem.',
    ],
    learn: [
      'Where a busy practice loses people without noticing',
      'Which leak to fix first, and which can wait',
      'What changes for the patient, the front desk and the owner',
      'What didn’t work, told honestly',
    ],
    quote: 'If it’s a demonstration, I’ll say so. If it’s a real practice, the owner said yes. I’ll never show you a made-up result as a real one.',
    steps: [
      { title: 'The lost patient', text: 'Who asked, what they wanted, and what they heard back.' },
      { title: 'The leak', text: 'We follow their message through the practice until it stops.' },
      { title: 'The fix', text: 'We put one thing right, not ten.' },
      { title: 'The same message again', text: 'We send it a second time, and see what the patient gets now.' },
    ],
    frequency: 'About once a month, once it starts',
    format: 'Before-and-after stories: demonstrations first, real practices when they agree',
    length: '15 to 20 minutes, with short clips',
    watch: ['youtube', 'instagram'],
    watchNote: 'Full makeovers will be on YouTube, with short clips on Instagram.',
    topicsTitle: 'Makeovers I’m Planning',
    topicTag: 'Demonstration',
    topics: [
      'The practice that closes at 6, when patients ask at 10',
      'One front desk, a ringing phone and a patient at the counter',
      'The orthodontist who sends the price and never hears back',
      'Three inboxes, and nobody watching all of them',
    ],
    tool: { href: '/assessment', title: 'Business Check', text: 'Start with your own practice. Answer 24 simple questions to see where you may be losing patients, and what to fix first.', button: 'Check My Practice Free' },
  },
  {
    slug: 'building-ai-in-public',
    title: 'Building AI in Public',
    short: 'Watch the fix being built, including the parts that break.',
    intro: 'A patient asks about braces at night, and nobody’s there to answer. I build the fix in front of you, one part at a time, until that patient gets a reply.',
    about: [
      'This is the other half of the Makeover. There, you see the before and after. Here, you see everything in between: the choices, the mistakes and how I put them right.',
      'The example is always a dental practice, with made-up patients. The lesson is for anyone who’s curious, or who’s about to pay someone to build something like it and wants to know what good looks like.',
    ],
    learn: [
      'What the patient needs to hear, before any tool is chosen',
      'What the system must never say to a patient',
      'What broke, and how I fixed it',
      'What you could do yourself, and when it’s worth getting help',
    ],
    quote: 'I’ll only say something works when I’ve built it and tested it myself.',
    steps: [
      { title: 'The patient', text: 'Who wrote in, what they asked, and who should have answered.' },
      { title: 'The promise', text: 'What the fix must do for them, and what it must never do.' },
      { title: 'The build', text: 'I put it together on screen, one part at a time.' },
      { title: 'The test', text: 'I write in as a made-up patient, and we see what comes back.' },
    ],
    frequency: 'About once a month, with each makeover, once it starts',
    format: 'Screen recordings and build diaries',
    length: '8 to 20 minutes, with short clips',
    watch: ['youtube', 'instagram'],
    watchNote: 'Full builds will be on YouTube, with short updates on Instagram.',
    topicsTitle: 'Builds on My List',
    topics: [
      'A first reply for the patient who writes at 10 PM',
      'A message back for the call nobody picked up',
      'A kind second message for the patient who went quiet',
      'One list, so no enquiry gets lost in someone’s phone',
    ],
    tool: { href: '/checklist', title: 'Time Back Checklist', text: 'Which question does your front desk answer again and again? Find the first job to hand over, and how much time you could get back.', button: 'Find a Job to Hand Over' },
  },
];

/** Everything in the Diary, in the order shown in the menu and on the Diary page. */
export const diaryLinks = [
  ...seriesList.map((s) => ({ href: `/diary/${s.slug}`, label: s.title, description: s.short, art: s.slug as ArtName, status: 'Coming soon', action: 'About this series' })),
  { href: '/diary/reviews', label: 'Reviews', description: 'What clients say, in their own words.', art: 'reviews' as ArtName, status: '', action: 'Read the reviews' },
];

export type ArtName = SeriesSlug | 'reviews';
