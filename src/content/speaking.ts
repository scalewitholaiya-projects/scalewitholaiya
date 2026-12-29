import { Compass, GraduationCap, HandCoins, MessageCircleX, Mic, Users, Wrench, type LucideIcon } from 'lucide-react';

export type Topic = { id: string; title: string; short: string; icon: LucideIcon; question: string; learn: string[]; slide: { label: string; lines: { text: string; mark: 'good' | 'bad' }[] } };

export const topics: Topic[] = [
  {
    id: 'lost-customers',
    title: 'How businesses lose customers without noticing',
    short: 'Lost customers',
    icon: MessageCircleX,
    question: 'Where do your customers go quiet?',
    learn: ['Where enquiries usually get lost', 'How to check your own business', 'What to fix first'],
    slide: { label: 'A normal week of enquiries', lines: [{ text: 'Replied the same hour', mark: 'good' }, { text: 'Seen, but never answered', mark: 'bad' }, { text: 'Price sent, no follow-up', mark: 'bad' }] },
  },
  {
    id: 'ai-for-sales',
    title: 'AI for sales',
    short: 'AI for sales',
    icon: HandCoins,
    question: 'What if every enquiry got a reply?',
    learn: ['How AI helps you reply faster', 'How to follow up without sounding like a robot', 'Which parts a person should still handle'],
    slide: { label: 'From first message to sale', lines: [{ text: 'AI drafts the first reply', mark: 'good' }, { text: 'Follow-ups go out on time', mark: 'good' }, { text: 'A person closes the sale', mark: 'good' }] },
  },
  {
    id: 'team-ready',
    title: 'Getting your team ready for AI',
    short: 'Team ready',
    icon: Users,
    question: 'Is your team using AI safely?',
    learn: ['Everyday jobs AI can help with', 'How to give AI clear instructions', 'What should never go into an AI tool'],
    slide: { label: 'Your team and AI', lines: [{ text: 'Ask clearly', mark: 'good' }, { text: 'Check before you send', mark: 'good' }, { text: 'Paste in private customer details', mark: 'bad' }] },
  },
  {
    id: 'principled-growth',
    title: 'Growth with principles',
    short: 'Principled growth',
    icon: Compass,
    question: 'Can you grow and stay honest?',
    learn: ['How to use AI without misleading people', 'How to make promises you can keep', 'How trust helps a business grow'],
    slide: { label: 'Before you press send', lines: [{ text: 'Is it true?', mark: 'good' }, { text: 'Is it fair?', mark: 'good' }, { text: 'Is it only there to rush them?', mark: 'bad' }] },
  },
];

export type Format = { id: string; title: string; icon: LucideIcon; best: string; happens: string[] };

export const formats: Format[] = [
  { id: 'talk', title: 'A talk', icon: Mic, best: 'For conferences, business groups and company events.', happens: ['One clear topic', 'Live demos of real AI tools', 'Time for questions'] },
  { id: 'workshop', title: 'A workshop', icon: Wrench, best: 'For business owners who want to try AI for themselves.', happens: ['Short lessons, then practice', 'People work on their own business', 'Help while they try it'] },
  { id: 'training', title: 'Team training', icon: GraduationCap, best: 'For companies that want their staff to use AI well at work.', happens: ['Built around your team’s daily work', 'Safe ways to use AI', 'Practice on real tasks'] },
];

export const audiences = ['Business owners', 'My team', 'A conference', 'Another group'];

export const steps = [
  { title: 'Tell us about it', text: 'Send us your topic, your audience and the date you have in mind.' },
  { title: 'We plan it together', text: 'We agree on what people should leave with, then confirm the date and price in writing.' },
  { title: 'Ismail delivers it', text: 'Plain words, live demos and examples that suit the people in the room.' },
];

export const speakingFaqs = [
  { question: 'How much does it cost?', answer: 'A workshop for a team of 2 to 10 people has a set price, which you’ll find on our Services page. For talks and bigger groups it depends on the format, the place and how many people are coming. Tell us those and we’ll send you a price before you decide.' },
  { question: 'Can it be online?', answer: 'Yes. Talks, workshops and training can be online or in person. Tell us which you prefer when you message us.' },
  { question: 'Do people need to know about AI already?', answer: 'No. Everything is explained in plain words, and complete beginners are welcome.' },
  { question: 'Can you use examples from our kind of business?', answer: 'Yes. Tell us who’s in the room and what they do, and the examples will be chosen to suit them.' },
  { question: 'What do we need to provide?', answer: 'For most sessions in person, that’s a screen, sound and a steady internet connection. We’ll confirm the exact list when we plan it with you.' },
  { question: 'How early should we book?', answer: 'As early as you can. A date is only held once we’ve confirmed it with you in writing.' },
];

/** The words at the top of the page, until they are changed in the admin. */
export const speakingIntro = {
  title: 'Talks and workshops that make AI simple',
  subtitle: 'Speaking and workshops',
  description: 'Ismail speaks to business owners, teams and conferences about using AI to win more customers. Live demos, plain words and no jargon.',
  priceInfo: 'Tap your answers and we’ll write the message for you.',
};
