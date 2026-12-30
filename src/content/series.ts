export const channels = {
  instagram: { name: 'Instagram', href: 'https://www.instagram.com/scalewitholaiya' },
  tiktok: { name: 'TikTok', href: 'https://www.tiktok.com/@scalewitholaiya' },
  youtube: { name: 'YouTube', href: 'https://www.youtube.com/@scalewitholaiya' },
} as const;

export type Channel = keyof typeof channels;
export type SeriesSlug = 'ai-on-the-streets' | 'ai-business-school' | 'building-ai-in-public' | 'ai-business-makeover';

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

export const seriesList: Series[] = [
  {
    slug: 'ai-on-the-streets',
    title: 'AI on the Streets',
    short: 'Real business owners, one simple question about AI.',
    intro: 'I stop business owners where they work and ask one question: how much AI are you using in your business right now?',
    about: [
      'Most talk about AI starts with the tools. This series starts with people: the school owner, the salon owner, the shop owner on your street.',
      'We talk about how customers find them, who replies to messages and what happens when nobody does. Then I show one practical way AI could help.',
    ],
    learn: [
      'How real businesses are using AI today, and where they are not',
      'Where enquiries and sales quietly slip away in a normal working day',
      'One practical way AI could fix the problem we find',
      'Honest advice from one business owner to another',
    ],
    quote: 'The aim is to teach, never to embarrass anyone. You don’t need to know anything about AI to take part or to watch.',
    steps: [
      { title: 'The question', text: 'We open with the most interesting question or answer.' },
      { title: 'The business', text: 'Who they are, what they do and how customers reach them.' },
      { title: 'The problem', text: 'The one thing that keeps costing them time or sales.' },
      { title: 'The AI idea', text: 'I explain or show a simple way to improve it.' },
    ],
    frequency: 'About every two weeks, once it starts',
    format: 'Street interviews',
    length: 'About 90 seconds',
    watch: ['instagram', 'tiktok'],
    watchNote: 'Short episodes will be on Instagram first, then TikTok.',
    topicsTitle: 'Questions I’ll Be Asking',
    topics: [
      'How much AI are you using in your business?',
      'What is the hardest part of running your business?',
      'What happens when a customer asks the price and goes quiet?',
      'If you could hand over one job tomorrow, which one?',
    ],
    tool: { href: '/assessment', title: 'Business Check', text: 'Answer the same kind of questions about your own business and see what to fix first.', button: 'Check My Business Free' },
  },
  {
    slug: 'ai-business-school',
    title: 'AI Business School',
    short: 'Practical AI lessons for running and growing a business.',
    intro: 'Clear, practical lessons on using AI for marketing, sales, customer service and the daily running of your business.',
    about: [
      'You don’t need a technical background. Every lesson starts with a business problem you’ll recognise, then shows the steps on screen so you can follow along.',
      'You’ll also see what goes wrong and where AI still needs a person to check its work.',
    ],
    learn: [
      'What AI can and can’t do for a business like yours',
      'How to give AI clear instructions so the answers are useful',
      'How to use it for offers, content, enquiries and follow-up',
      'How to protect your customers’ information and keep a person in charge',
    ],
    quote: 'Business problem first. AI second. If a simple notebook solves it, I’ll tell you that too.',
    steps: [
      { title: 'The problem', text: 'What is going wrong, and why it matters to your business.' },
      { title: 'The way it works now', text: 'How most businesses handle it today.' },
      { title: 'The lesson', text: 'I set up the solution on screen, step by step.' },
      { title: 'The test', text: 'We try it, look at its limits, and you get a next step.' },
    ],
    frequency: 'One full lesson about every two weeks, once it starts',
    format: 'Step-by-step video lessons',
    length: '8 to 20 minutes, with short clips',
    watch: ['youtube', 'instagram'],
    watchNote: 'Full lessons will be on YouTube, with short clips on Instagram.',
    topicsTitle: 'Lessons I’m Preparing',
    topics: [
      'How small businesses can actually use AI',
      'How to answer customer enquiries with help from AI',
      'How to create a stronger offer using AI',
      'How to follow up without forgetting anyone',
    ],
    tool: { href: '/prompts', title: 'Ready-Made Prompts', text: 'Start practising now with 24 ready-made pieces of writing you can make your own.', button: 'Get the Free Prompts' },
  },
  {
    slug: 'building-ai-in-public',
    title: 'Building AI in Public',
    short: 'Watch me build AI tools, including the parts that break.',
    intro: 'I build AI assistants, simple apps and follow-up systems on camera, and show you what works and what doesn’t.',
    about: [
      'It’s easy to show a finished tool. This series shows the work behind it: the idea, the choices, the mistakes and the fixes.',
      'If you’re thinking of building something yourself, or paying someone to build it, you’ll understand what really goes into it.',
    ],
    learn: [
      'How an AI tool goes from an idea to something people can use',
      'Which tools I choose, and why',
      'What broke, and how I fixed it',
      'Which parts you could build yourself, and when to get help',
    ],
    quote: 'I’ll only say something works when I’ve built it and tested it myself.',
    steps: [
      { title: 'The idea', text: 'The business problem I want the tool to solve.' },
      { title: 'The plan', text: 'What it must do, and what it must never do.' },
      { title: 'The build', text: 'I put it together on screen, one part at a time.' },
      { title: 'The result', text: 'We test it and I tell you honestly how it went.' },
    ],
    frequency: 'Every two weeks, once it starts',
    format: 'Screen recordings and build diaries',
    length: '8 to 20 minutes, with short clips',
    watch: ['youtube', 'instagram'],
    watchNote: 'Full builds will be on YouTube, with short updates on Instagram.',
    topicsTitle: 'Builds on My List',
    topics: [
      'An AI assistant that answers phone enquiries',
      'A simple system for keeping track of customers',
      'A free tool that brings in new enquiries',
      'An automatic follow-up system for a small team',
    ],
    tool: { href: '/offer', title: 'Offer Builder', text: 'Try one of the free tools on this website. It turns what you sell into a clear offer.', button: 'Build Your Offer Free' },
  },
  {
    slug: 'ai-business-makeover',
    title: 'The AI Business Makeover',
    short: 'One real business, one real problem, fixed step by step.',
    intro: 'I look inside a real business, find where time and customers are being lost, and show how AI could help put it right.',
    about: [
      'Each makeover follows one business from start to finish. We look at how enquiries come in, how quickly they are answered and what happens next.',
      'Everything is shared with the owner’s permission. If something doesn’t work, you’ll see that as well.',
    ],
    learn: [
      'How to spot the weak points in the way a business handles customers',
      'How to choose what to fix first',
      'What the change looks like, step by step',
      'What really changed, told honestly',
    ],
    quote: 'No made-up numbers. If I show a result, it happened and the owner agreed to share it.',
    steps: [
      { title: 'The visit', text: 'We meet the owner and see how the business runs today.' },
      { title: 'The check', text: 'We find where time and enquiries are being lost.' },
      { title: 'The fix', text: 'We set up one practical improvement and test it.' },
      { title: 'The follow-up', text: 'We go back to see what changed and what didn’t.' },
    ],
    frequency: 'About once a month, once it starts',
    format: 'Real business stories',
    length: '15 to 20 minutes, with short clips',
    watch: ['youtube', 'instagram'],
    watchNote: 'Full makeovers will be on YouTube, with short clips on Instagram.',
    topicsTitle: 'Businesses I’d Like to Feature',
    topicTag: 'Looking for one',
    topics: [
      'A school that wants to answer parents faster',
      'A beauty business that takes bookings by message',
      'A shop that gets the same questions every day',
      'A business that struggles to follow up',
    ],
    tool: { href: '/diagnostic', title: '30-Day Growth Plan', text: 'Start your own makeover. Put your customers, sales and time into one clear plan.', button: 'Build My 30-Day Plan' },
  },
];

/** Everything in the Diary, in the order shown in the menu and on the Diary page. */
export const diaryLinks = [
  ...seriesList.map((s) => ({ href: `/diary/${s.slug}`, label: s.title, description: s.short, art: s.slug as ArtName, status: 'Coming soon', action: 'About this series' })),
  { href: '/diary/reviews', label: 'Reviews', description: 'What clients say, in their own words.', art: 'reviews' as ArtName, status: '', action: 'Read the reviews' },
  { href: 'https://wa.me/2348100985574?text=Hello%2C%20I%20would%20like%20to%20join%20Page%20to%20Purpose.', label: 'Page to Purpose™', description: 'A book club for reading, reflecting and taking action.', art: 'page-to-purpose' as ArtName, status: '', action: 'Join on WhatsApp' },
];

export type ArtName = SeriesSlug | 'reviews' | 'page-to-purpose';
