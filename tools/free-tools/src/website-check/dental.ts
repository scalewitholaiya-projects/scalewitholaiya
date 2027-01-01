// What the Website Check says to a dental practice, where the general words wouldn't fit. Everything else is turned into a dentist's words by ../side.ts.
export const CHECKS_DENTAL = {
  says: { yes: 'You have a main heading. Would a stranger know what you treat from it?', how: 'Write who you help and what they get, in one line. “Braces and aligners for adults who never had the time” tells people more than “Welcome to our clinic”.', count: 'Show it to three people for five seconds. How many can tell you what you treat?' },
  next: { no: 'We couldn’t find a button that asks patients to book or message you.', how: 'Choose the one thing you want patients to do. Put it on a button near the top, in plain words, such as “Book a first visit” or “Ask about braces”.' },
  whatsapp: { how: 'Many people would rather send a message than call a dentist. Add a button that opens a chat with you, with the first words already typed.' },
  proof: { how: 'Ask three patients for one honest line each, and for permission to use it. Put the words near your button, with only the name they’re happy to show.' },
  reach: { how: 'Put a phone number patients can tap, and your opening hours, at the top or bottom of every page. Someone with toothache won’t hunt for them.' },
  google: { how: 'Give the page a title with what you treat and where, and a description of one or two plain sentences. Google may choose its own words, but this gives it good ones.', count: 'Search for your practice’s name. Do the words make you want to click?' },
};
export const SAMPLE_DENTAL = { host: 'brightsmiles.example', seen: { title: 'Bright Smiles Dental' } };
export const COPY_DENTAL = {
  toolName: 'Free website check for dental practices',
  headline: ['What do new patients notice', 'on your website?'],
  intro: 'They look you up before they call. Type your web address. We’ll look at the page the way a new patient would, and show you what to fix first.',
  scope: ['We looked at one page: the one you typed.', 'We followed simple rules. No AI read your page, and nobody judged how it looks.', 'We can miss things, such as words inside pictures or parts that load later. If you have something we missed, tell us beside it.', 'Fixing these makes it easier for patients to choose you. It doesn’t promise more bookings.'],
  buildMessage: 'Hi Ismail, my dental practice doesn’t have a website yet. I’d like your team to help me build one.',
};
