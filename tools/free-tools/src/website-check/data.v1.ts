// The words of the Website Check. A dental practice reads its own version of them: see dental.ts and ../side.ts. The website does the looking (src/lib/website-check/read.ts in the main folder).
import { words, wordsFor } from '../side.ts';
import { CHECKS_DENTAL, COPY_DENTAL, SAMPLE_DENTAL } from './dental.ts';

export type Answer = 'yes' | 'no' | 'unsure';
export type CheckId = 'says' | 'whatsapp' | 'next' | 'proof' | 'reach' | 'phone' | 'speed' | 'safe' | 'google' | 'share';
export interface Seen { headline?: string; action?: string; title?: string; seconds: number }
export interface Reading { host: string; checks: Record<CheckId, Answer>; seen: Seen; readable: boolean }

export interface Check { id: CheckId; icon: string; name: string; yes: string; no: string; unsure: string; fix: string; how: string; count: string }

/** Most important first. The first three that are missing become "what to fix first". */
export const CHECKS: Check[] = wordsFor<Check>([
  { id: 'says', icon: 'D1', name: 'It says what you do', yes: 'You have a main heading. Would a stranger know what you sell from it?', no: 'We couldn’t find a main heading that says what you do.', unsure: 'We couldn’t read your main heading.',
    fix: 'Say what you do in your main heading', how: 'Write who you help and what they get, in one line. “We clean small offices in town after closing time” tells people more than “Welcome to our website”.', count: 'Show it to three people for five seconds. How many can tell you what you sell?' },
  { id: 'next', icon: 'S3', name: 'There’s a clear next step', yes: 'You have a button or link that asks people to act.', no: 'We couldn’t find a button that asks people to book, buy or message you.', unsure: 'We couldn’t read your buttons.',
    fix: 'Give people one clear next step', how: 'Choose the one thing you want people to do. Put it on a button near the top, in plain words, such as “Book a visit” or “Ask for a price”.', count: 'How many people press the button each week.' },
  { id: 'whatsapp', icon: 'M1', name: 'People can WhatsApp you in one tap', yes: 'We found a link that opens WhatsApp.', no: 'We couldn’t find a link that opens WhatsApp.', unsure: 'We couldn’t tell if you have a WhatsApp link.',
    fix: 'Add a WhatsApp button', how: 'Many people would rather send a message than fill in a form. Add a button that opens a chat with you, with the first words already typed.', count: 'How many new chats begin from your website.' },
  { id: 'proof', icon: 'C4', name: 'Happy customers speak for you', yes: 'We found signs of reviews or customers.', no: 'We couldn’t find reviews or any mention of past customers.', unsure: 'We couldn’t look for reviews.',
    fix: 'Show what real customers say', how: 'Ask three customers for one honest line each, and for permission to use it. Put the words near your button, with their first name.', count: 'How many people say they read your reviews.' },
  { id: 'reach', icon: 'M3', name: 'It’s easy to contact you', yes: 'We found a way to call, email or write to you.', no: 'We couldn’t find a phone number to tap, an email link or a contact page.', unsure: 'We couldn’t look for your contact details.',
    fix: 'Make your contact details easy to find', how: 'Put a phone number people can tap, and an email address, at the top or bottom of every page. Say which hours you answer.', count: 'How many people say they had trouble reaching you.' },
  { id: 'phone', icon: 'O2', name: 'It’s ready for phones', yes: 'Your page tells phones to fit it to the screen.', no: 'Your page doesn’t tell phones to fit it to the screen, so the words may look tiny.', unsure: 'We couldn’t tell if it fits a phone.',
    fix: 'Make it fit a phone', how: 'Open your website on your own phone. If you have to pinch and zoom, ask whoever looks after it to make it fit small screens.', count: 'How many visits come from phones.' },
  { id: 'speed', icon: 'D3', name: 'It answers quickly', yes: 'Your website answered us quickly.', no: 'Your website took a long time to answer us.', unsure: 'It wasn’t fast, and it wasn’t slow. Try it on your own phone, on mobile data.',
    fix: 'Make it open faster', how: 'Ask the company that hosts your website why it answers slowly. Large pictures and too many add-ons are common reasons.', count: 'The seconds it takes to open on your phone, on mobile data.' },
  { id: 'safe', icon: 'A1', name: 'It opens safely', yes: 'Your page opens with a secure address (https).', no: 'Your page opens without a secure address, so some browsers warn people.', unsure: 'We couldn’t tell.',
    fix: 'Turn on the secure padlock', how: 'Ask the company that hosts your website to turn on “HTTPS” or “SSL”. Many include it at no extra cost.', count: 'Whether your address starts with https on every page.' },
  { id: 'google', icon: 'O3', name: 'Google has words to show', yes: 'Your page has a title and a short description for search results.', no: 'Your page is missing a clear title or a short description for search results.', unsure: 'We couldn’t tell.',
    fix: 'Write the words Google shows', how: 'Give the page a title with what you do and where, and a description of one or two plain sentences. Google may choose its own words, but this gives it good ones.', count: 'Search for your business name. Do the words make you want to click?' },
  { id: 'share', icon: 'A3', name: 'It looks good when shared', yes: 'There’s a picture for when someone shares your link.', no: 'There’s no picture for when someone shares your link on WhatsApp.', unsure: 'We couldn’t tell.',
    fix: 'Add a picture for shared links', how: 'Ask for a “share picture” to be added to your page. Then send your link to yourself on WhatsApp to see how it looks.', count: 'How your link looks in a WhatsApp chat.' },
], CHECKS_DENTAL);

export const PROBLEMS: Record<string, [title: string, text: string]> = words<Record<string, [title: string, text: string]>>({
  address: ['Please check the address', 'It should look like yourbusiness.com.'],
  'not-found': ['We couldn’t find that website', 'Please check the spelling. If it’s right, the website may be down, and that’s worth fixing first.'],
  refused: ['That website wouldn’t let us in', 'Some websites block visits like ours. It doesn’t mean anything is wrong with yours.'],
  'not-a-page': ['That link isn’t a web page', 'It may be a file or a picture. Please try your home page.'],
  'no-answer': ['That website didn’t answer in time', 'Please try again in a minute. If it opens slowly for you too, that’s the first thing to fix.'],
  busy: ['You’ve checked a lot of websites', 'Please try again in an hour.'],
  offline: ['We couldn’t run the check', 'Please check your internet connection and try again.'],
});

export const SAMPLE: Reading = words<Reading>({
  host: 'brightoffices.example', readable: true,
  checks: { says: 'no', next: 'yes', whatsapp: 'no', proof: 'no', reach: 'yes', phone: 'yes', speed: 'yes', safe: 'yes', google: 'no', share: 'yes' },
  seen: { headline: 'Welcome to our website', action: 'Contact us', title: 'Bright Offices', seconds: 0.8 },
}, SAMPLE_DENTAL);

export const COPY = words({
  toolName: 'Free website check',
  headline: ['What do new customers notice', 'on your website?'],
  intro: 'Type your web address. We’ll look at the page the way a new customer would, and show you what to fix first.',
  ask: 'Your website address',
  start: 'Check my website',
  none: 'I don’t have a website',
  sample: 'See an example first',
  reassurance: 'It’s free and takes a few seconds. We only look at the one page you type.',
  sampleLabel: 'EXAMPLE. This business is made up.',
  leaving: 'If you refresh or close this page, your result is cleared.',
  scope: ['We looked at one page: the one you typed.', 'We followed simple rules. No AI read your page, and nobody judged how it looks.', 'We can miss things, such as words inside pictures or parts that load later. If you have something we missed, tell us beside it.', 'Fixing these makes it easier for people to choose you. It doesn’t promise more sales.'],
  inviteHeading: 'Want us to fix it for you?',
  inviteBody: 'In 20 minutes, you and Ismail look at your website together and agree what’s worth changing first.',
  inviteRequest: 'Hi Ismail, I’ve just used your Website Check. Could we spend 20 minutes looking at my website together?',
  diy: 'Happy to do it yourself? Save your result and start with number one.',
  paidStep: 'Our team can improve the website you have, or build you a new one. This part is paid. You’ll find what’s included on our Websites page.',
  buildMessage: 'Hi Ismail, I don’t have a website yet. I’d like your team to help me build one.',
}, COPY_DENTAL);
