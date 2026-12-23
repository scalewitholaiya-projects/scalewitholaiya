import { Search, Settings2, TrendingUp } from 'lucide-react';

export const services = [
  {
    icon: Search,
    title: 'AI Business Growth Audit',
    summary: 'Find out where you lose enquiries and time, and where AI can help, before you spend on tools.',
    includes: [
      'A review of how you get, answer and follow up enquiries',
      'The problems worth fixing first',
      'A written plan for what to do next',
    ],
    bestFor: 'Owners who want clear answers before they build anything.',
  },
  {
    icon: TrendingUp,
    title: 'AI Business Growth Engine',
    summary: 'We design and set up the system that captures your enquiries, follows them up and helps you win more of them.',
    includes: [
      'One place to see and manage every lead',
      'An AI assistant that answers approved questions',
      'Automatic follow-up and booking',
      'Handover to a person when it matters',
      'Training for your team',
    ],
    bestFor: 'Service businesses that already get enquiries but answer them by hand.',
  },
  {
    icon: Settings2,
    title: 'Managed AI Services',
    summary: 'We look after your AI systems each month, so you don’t have to manage the technology.',
    includes: [
      'Regular checks and fixes',
      'Updates as your business changes',
      'Plain reports on what is working',
    ],
    bestFor: 'Businesses that want ongoing help after launch.',
  },
];
