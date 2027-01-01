export const channels = {
  instagram: { name: 'Instagram', href: 'https://www.instagram.com/scalewitholaiya' },
  tiktok: { name: 'TikTok', href: 'https://www.tiktok.com/@scalewitholaiya' },
  youtube: { name: 'YouTube', href: 'https://www.youtube.com/@scalewitholaiya' },
} as const;

export type Channel = keyof typeof channels;
export type SeriesSlug = 'ai-on-the-streets' | 'ai-business-school' | 'building-ai-in-public' | 'ai-business-makeover';

/** The Diary speaks to owners of any business who run everything themselves. Nothing here is about dental practices: they have their own pages. */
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
  check: string; // why this viewer should do the Lost Customer Check while they wait
};

export const seriesList: Series[] = [
  {
    slug: 'ai-on-the-streets',
    title: 'AI on the Streets',
    short: 'Real owners, one honest question: what still follows you home?',
    intro: 'I stop business owners where they work and ask how much AI they use. Then we get to the real question: what follows you home after you close?',
    about: [
      'The salon owner who books clients from bed. The caterer who sends prices at midnight. The school owner who answers parents all weekend. Everyone talks about AI, and hardly anyone asks them.',
      'So I go and ask. We find the one job that keeps taking their evenings, and I leave them with one simple way to hand it over.',
    ],
    learn: [
      'What keeps other owners working after they close, in their own words',
      'Where customers slip away on a normal, busy day',
      'One job you could hand over this week',
      'How owners like you really feel about AI, good and bad',
    ],
    quote: 'The aim is to teach, never to embarrass anyone. You don’t need to know anything about AI to take part or to watch.',
    steps: [
      { title: 'The question', text: 'How much AI are you using in your business right now?' },
      { title: 'The evening', text: 'What they’re still doing when everyone else has gone home.' },
      { title: 'The cost', text: 'What that one job takes from them, in time and in customers.' },
      { title: 'The way out', text: 'One simple step they can take, and so can you.' },
    ],
    frequency: 'About every two weeks, once it starts',
    format: 'Street interviews',
    length: 'About 90 seconds',
    watch: ['instagram', 'tiktok'],
    watchNote: 'Short episodes will be on Instagram first, then TikTok.',
    topicsTitle: 'Questions I’ll Be Asking',
    topics: [
      'How much AI are you using in your business?',
      'What did you do for work after dinner last night?',
      'What happens when someone asks your price and goes quiet?',
      'If you could hand over one job tomorrow, which one?',
    ],
    check: 'Ask yourself the same kind of questions. Seven quick answers show you what last month’s quiet customers cost.',
  },
  {
    slug: 'ai-business-school',
    title: 'AI Business School',
    short: 'One lesson, one job off your plate, one evening back.',
    intro: 'You started a business to have a better life. Each lesson takes one job off your evenings and shows you how to hand it to AI.',
    about: [
      'You answer the messages, send the prices, chase the payments and plan the posts. By the time you sit down, the day is gone, and the same jobs are waiting tomorrow.',
      'You don’t need to be good with computers. Every lesson starts with a job you’ll recognise, from a restaurant, a school, an estate agency or a salon. By the end, that job is no longer waiting for you at night.',
    ],
    learn: [
      'Which job to hand over first, so you feel it the same week',
      'How to answer people while they’re still interested, even when you’re busy',
      'How to follow up kindly, without having to remember everyone',
      'Which jobs should always stay with you',
    ],
    quote: 'Your evening first. AI second. If a simple notebook solves it, I’ll tell you that too.',
    steps: [
      { title: 'The evening job', text: 'One job that keeps you working after you close.' },
      { title: 'What it costs', text: 'The time, and the customers, it quietly takes from you.' },
      { title: 'The handover', text: 'We pass it to AI together, one small step at a time.' },
      { title: 'Your turn', text: 'One thing to do tonight, so tomorrow evening is lighter.' },
    ],
    frequency: 'One full lesson about every two weeks, once it starts',
    format: 'Video lessons you can follow along',
    length: '8 to 20 minutes, with short clips',
    watch: ['youtube', 'instagram'],
    watchNote: 'Full lessons will be on YouTube, with short clips on Instagram.',
    topicsTitle: 'Lessons I’m Preparing',
    topics: [
      'The messages you answer from bed',
      'The price question that goes quiet',
      'The follow-up you keep meaning to send',
      'The posts you plan at midnight',
    ],
    check: 'Before the first lesson, find out which job is costing you most. Seven quick questions, and you’ll see it in numbers.',
  },
  {
    slug: 'building-ai-in-public',
    title: 'Building AI in Public',
    short: 'Watch a tired owner’s job get handed over, mistakes included.',
    intro: 'I take one job that keeps owners up at night and build the help that takes it over, on camera, including the parts that break.',
    about: [
      'Everyone shows you the finished thing. Nobody shows you the wrong answers, the second try and the moment it finally works, so you’re left guessing what’s real.',
      'Here you watch the whole thing. You’ll know what to expect before you spend your own money or your own weekend on it.',
    ],
    learn: [
      'What it really takes to get one job off an owner’s plate',
      'What goes wrong, and how I put it right',
      'Which jobs you could hand over yourself, and when to get help',
      'The questions to ask before you pay anyone to build for you',
    ],
    quote: 'I’ll only say something works when I’ve built it and tested it myself.',
    steps: [
      { title: 'The job', text: 'Something an owner does every night and wishes they didn’t.' },
      { title: 'The promise', text: 'What the help must do, and what it must never do.' },
      { title: 'The build', text: 'We put it together and watch what breaks.' },
      { title: 'The first quiet evening', text: 'We test it, and I tell you honestly how it went.' },
    ],
    frequency: 'Every two weeks, once it starts',
    format: 'Build diaries',
    length: '8 to 20 minutes, with short clips',
    watch: ['youtube', 'instagram'],
    watchNote: 'Full builds will be on YouTube, with short updates on Instagram.',
    topicsTitle: 'Builds on My List',
    topics: [
      'Answering the customer who writes at 11 PM',
      'Following up with everyone who asked for a price',
      'Reminding people, so they turn up',
      'Knowing who’s waiting for you, at a glance',
    ],
    check: 'I build for the job that costs owners most. Two minutes will show you what yours cost you last month.',
  },
  {
    slug: 'ai-business-makeover',
    title: 'The AI Business Makeover',
    short: 'One real owner, one job handed over, and the evenings that follow.',
    intro: 'One owner who does everything. One job that never ends. We hand it over, then go back to see what their evenings look like.',
    about: [
      'Most owners don’t see what slips away. The message answered too late. The customer who asked twice, then bought somewhere else. We sit with one owner and find it.',
      'Then we put one thing right and follow it all the way. Everything is shared with the owner’s permission, and if something doesn’t work, you’ll see that as well.',
    ],
    learn: [
      'How to see where your own business loses customers',
      'How to choose the one job to hand over first',
      'What changes in a normal week, and what doesn’t',
      'What the owner would do differently next time',
    ],
    quote: 'No made-up numbers. If I show a result, it happened and the owner agreed to share it.',
    steps: [
      { title: 'The visit', text: 'We meet the owner and follow a normal day, right up to closing.' },
      { title: 'The leak', text: 'We find where time and customers are slipping away.' },
      { title: 'The handover', text: 'We take one job off their hands and test it.' },
      { title: 'The return', text: 'We go back and ask what their evenings are like now.' },
    ],
    frequency: 'About once a month, once it starts',
    format: 'Real business stories',
    length: '15 to 20 minutes, with short clips',
    watch: ['youtube', 'instagram'],
    watchNote: 'Full makeovers will be on YouTube, with short clips on Instagram.',
    topicsTitle: 'Businesses I’d Like to Feature',
    topicTag: 'Looking for one',
    topics: [
      'A food business that takes orders late into the night',
      'A school that answers the same parents’ questions all week',
      'An estate agent who loses track of who wanted a viewing',
      'A salon that takes bookings between clients',
    ],
    check: 'Start your own makeover. See what slipped away last month, and which mistake to put right first.',
  },
];

/** Everything in the Diary, in the order shown in the menu and on the Diary page. */
export const diaryLinks = [
  ...seriesList.map((s) => ({ href: `/diary/${s.slug}`, label: s.title, description: s.short, art: s.slug as ArtName, status: 'Coming soon', action: 'About this series' })),
  { href: '/diary/reviews', label: 'Reviews', description: 'What clients say, in their own words.', art: 'reviews' as ArtName, status: '', action: 'Read the reviews' },
];

export type ArtName = SeriesSlug | 'reviews';
