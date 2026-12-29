// Everything on the Websites page that is likely to change.

/** The simple website, for anyone who isn't buying a package. */
export const WEBSITE_PRICE = '$200';

export interface Website { name: string; address: string; about: string; built: string[]; computer: string; phone: string }

/**
 * Websites we built. To add one: save two pictures of it in public/images (one from a computer, one from a phone),
 * then copy the block below and change the details. Only add a website when its owner has agreed.
 */
export const websites: Website[] = [
  {
    name: 'Scale with Olaiya',
    address: 'https://www.scalewitholaiya.com',
    about: 'Our own website. We built it to show people what we do, help them for free, and make it easy to talk to us.',
    built: ['Seven free tools that visitors can use', 'Booking and WhatsApp, one tap away', 'Articles, events and reviews we can update ourselves', 'Made for phones as well as computers'],
    computer: '/images/website-olaiya-computer.jpg',
    phone: '/images/website-olaiya-phone.jpg',
  },
];

export const simple = ['One page that says what you do and who it’s for', 'A WhatsApp button and your contact details', 'A place for reviews from your customers', 'Made to work well on every phone', 'One round of changes before it goes live'];

export const freeWebsiteAnswer = 'Yes. Any package or workshop above $1,000 comes with a free website, one for each business. We agree what goes on it with you in writing before we start. Your web address, hosting and later changes are separate, and monthly care plans don’t count towards it.';

export const steps = [
  { title: 'Tell us about your business', text: 'Send a WhatsApp message or book a free 20-minute call.' },
  { title: 'We agree the plan', text: 'You see what goes on your website, the price and the date in writing.' },
  { title: 'We build it, you check it', text: 'You look at it on your own phone and tell us what to change.' },
  { title: 'It goes live', text: 'We put it on your web address and show you how it works.' },
];

export const websiteFaqs = [
  { question: 'Is the website really free with a package?', answer: freeWebsiteAnswer },
  { question: 'What isn’t included in the price?', answer: 'Your web address (such as yourbusiness.com), hosting, paid software and later changes are separate. We tell you the likely costs before you decide.' },
  { question: 'I need more than one page. Can you do that?', answer: 'Yes. Online shops, booking systems and larger websites are priced after a short talk, because each one is different.' },
  { question: 'I already have a website. Can you improve it?', answer: 'Yes. Start with the free Website Check to see what to fix first. Then talk to us if you’d like our team to do it.' },
  { question: 'Will a website bring me more customers?', answer: 'We build it to turn visitors into enquiries, with clear words and easy ways to reach you. How many come depends on your market, your offer and how you share it, so we don’t promise a number.' },
];
