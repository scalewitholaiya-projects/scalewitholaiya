// Shown on the homepage, which speaks to owners of private dental practices. The Services page has its own words in pricing.ts.
import { Search, Settings2, TrendingUp } from 'lucide-react';

export const services = [
  {
    icon: Search,
    title: 'AI Business Growth Audit',
    summary: 'Find out where braces, aligner and implant enquiries slip away, and where AI can help, before you spend on tools.',
    includes: [
      'A review of how your practice gets, answers and follows up enquiries',
      'The problems worth fixing first',
      'A written plan for what to do next',
    ],
    bestFor: 'Owners who want clear answers before they build anything.',
  },
  {
    icon: TrendingUp,
    title: 'AI Business Growth Engine',
    summary: 'The full system: it answers braces, aligner and implant enquiries, follows up and helps people book.',
    includes: [
      'One place to see and manage every enquiry',
      'An AI assistant that gives answers you’ve approved',
      'Automatic follow-up and booking',
      'Handover to your team when it matters',
      'Training for your front desk',
    ],
    bestFor: 'Practices with 20 or more enquiries a month, answered by hand today.',
  },
  {
    icon: Settings2,
    title: 'Managed AI Services',
    summary: 'We look after your system each month, so your practice doesn’t have to manage the technology.',
    includes: [
      'Regular checks and fixes',
      'Updates as your treatments and prices change',
      'Plain reports on what is working',
    ],
    bestFor: 'Practices that want ongoing help after launch.',
  },
];
