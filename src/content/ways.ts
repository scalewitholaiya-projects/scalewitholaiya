// Module 8: how each job is done, the Friday review, the four pots, and the questions before anything reaches a client.

export interface JobPage { name: string; starts: string; steps: string[]; done: string; ask: string }
/** The seven jobs a helper would take first. Ismail can change every word in his admin, and his words win. */
export const JOBS: Record<string, JobPage> = {
  video: {
    name: 'Edit and schedule a video', starts: 'Ismail puts a new recording in the Drive folder for videos.',
    steps: ['Watch it once from start to end. Write down the best first line.', 'Cut the silence, the false starts and anything that names a client.', 'Put the best line in the first three seconds.', 'Add captions, and read every word against the sound.', 'Use voice only, or sounds without instruments. Never add music.', 'Open Links and Views, press Every other business, and copy the link for the place you’re posting in.', 'Schedule it, and put the link in the profile or the first comment.', 'Write the day and the place in the content list.'],
    done: 'It plays on a phone with the sound off, the words match, and the link opens the right page.', ask: 'The video names a client, a price or a result, or it talks about religion, law, health or money.',
  },
  enquiries: {
    name: 'Sort new enquiries, and pass on what needs Ismail', starts: 'Every working morning, before 10.',
    steps: ['Open Leads, press Dental practices, and read who is new and who is hot. Then do the same under Every other business.', 'Open To Sort. Put each person there on the right side, and ask Ismail when you can’t tell. Never guess.', 'Check WhatsApp, Instagram, TikTok and the enquiries inbox for anyone who isn’t there yet.', 'Add them from the right side, dentists under Dental practices, and choose where they found us.', 'Answer the easy questions with the approved messages for that kind of business. Use the words as they are.', 'Send the booking link to anyone who wants to talk.', 'Tell Ismail about every hot lead the same morning, with one line on what they need.', 'Give everyone else a next step and a date.'],
    done: 'Nobody has waited more than one working day, every card has a next step, and To Sort is empty.', ask: 'They want a discount, a promise, a refund or a date, or they’re upset. Say, “Ismail will answer you.”',
  },
  calls: {
    name: 'Book, move and remind about calls', starts: 'Someone wants to talk, or asks for another time.',
    steps: ['Send the booking link, and let them choose the time.', 'If they ask you to move it, send the link in their own booking email. It frees the old time.', 'Check that the call shows on their lead card.', 'The day before, check that the reminder went out.', 'On the morning of the call, put the notes from the card where Ismail can see them.', 'After the call, ask Ismail to press “It took place” or “They missed it”.'],
    done: 'The call is on the calendar once, at the right time in both countries, with notes ready.', ask: 'They want a time outside working hours, or it’s the third time they’ve moved it.',
  },
  folder: {
    name: 'Set up a client folder, and chase what’s missing', starts: 'The first payment is recorded, and the client agreed that you may help.',
    steps: ['Copy the right empty client folder in Drive, the one for a dental practice or the one for every other business. Name it after the client.', 'Share it only with the client’s own email address.', 'Open Projects, choose the client’s side, and read what we still wait for.', 'Send one message that lists everything missing, with one day to send it by.', 'Tick each thing in Projects as it arrives, and open it to check that it works.', 'After two working days, send one friendly reminder.', 'After four, tell Ismail, because the finish date may move.'],
    done: 'Every item on the list is ticked, and somebody opened each file.', ask: 'They send a password, a card number or a list of their patients or customers. Don’t save it anywhere.',
  },
  payment: {
    name: 'Get a payment ready to record', starts: 'Ismail has seen the money in the bank.',
    steps: ['Open Invoices, choose the client’s side, and find the invoice number.', 'Compare the amount, the currency and the name with what Ismail saw.', 'Write the amount, the day and the bank’s reference in one message to Ismail.', 'Ismail presses the button, because the receipt goes out at once.', 'Check that the invoice shows Paid, and that the receipt went out.', 'If it’s the first part of a build, tell Ismail that the work can start.'],
    done: 'The invoice shows Paid, and the client has a receipt.', ask: 'A free audit shows an invoice, because it should have none. Or the amount is different, you don’t know the name, or the money came twice. If anyone sends new bank details, stop, and call them on a number we already had.',
  },
  check: {
    name: 'Run a care check with a made-up enquiry', starts: 'Monthly Care shows that a client’s check is due, and that client agreed that you may help.',
    steps: ['Open Monthly Care, choose the client’s side, and then the client. The list there is already the right one for a practice or for another business.', 'Send an enquiry with a made-up name and our own test address, as a patient or a customer would ask. Never use a real person.', 'See that it reaches their lead list, and that the alert arrives.', 'Check that the follow-up goes out, and stops when you reply.', 'Book a test call, then cancel it.', 'Delete the made-up enquiry.', 'Press “It all passed”, or “I found a problem”, and write what you saw.'],
    done: 'The check is saved on their care page, and nothing made up is left in their system.', ask: 'Anything failed, or you can see a real patient’s or customer’s private details that you didn’t need.',
  },
  numbers: {
    name: 'Type the week’s numbers and costs', starts: 'Friday morning, before 9.',
    steps: ['Open each app’s own numbers page: TikTok, Instagram and YouTube.', 'Open Links and Views, press Every other business, choose the week, and type the views.', 'Open Hours and Costs, and look for days with no hours. Ask Ismail about each one.', 'Add each new cost from its receipt, with the day it was paid. For an advert, choose the side it was for.', 'Look at what renews next week, and ask Ismail whether to keep it.', 'Open To Sort, and ask Ismail about anyone still there, so each side is counted right.', 'Tell Ismail that the numbers are ready.'],
    done: 'The numbers page asks for nothing about views, hours or costs.', ask: 'A cost is new, bigger than last month, or nobody knows what it is.',
  },
};

/** The Friday review, 9 to 11. "short": the ones that still count when he has only 20 minutes. */
export const REVIEW: { key: string; text: string; short?: boolean; go?: [string, string] }[] = [
  { key: 'numbers', text: 'Read the six numbers, then your two sides and both of them together. What changed on each side, and do you know why?', go: ['', 'Numbers'] },
  { key: 'money', text: 'Money: who owes you, what renews next week, and what can go?', short: true, go: ['invoices', 'Invoices'] },
  { key: 'paid', text: 'Record any payment that arrived', go: ['invoices', 'Invoices'] },
  { key: 'clients', text: 'Look at every client for one minute. Are they waiting for you?', short: true, go: ['projects', 'Projects'] },
  { key: 'typed', text: 'Type the week’s views, and any missing hours', go: ['links', 'Links and Views'] },
  { key: 'copy', text: 'Make a full copy, save it on your computer, and delete any older than four weeks', short: true, go: ['copy', 'Full Copy'] },
  { key: 'jobs', text: 'Choose three jobs for next week, and block the time' },
];
/** Once a month, in the first week. */
export const MONEY_HOUR: { key: string; text: string }[] = [
  { key: 'bank', text: 'Check the money received against your bank statement, payment by payment' }, { key: 'pots', text: 'Split what you earned last month into the four pots' }, { key: 'costs', text: 'Read the costs list, and cancel one thing if you can' },
  { key: 'hour', text: 'Look at what each offer paid for an hour of your time' }, { key: 'away', text: 'Put one full copy on a memory stick that stays at home' }, { key: 'change', text: 'Choose one thing to change this month' },
];

/** The four pots for money he has earned. His own shares, in his admin, win over these. */
export const POTS = { you: { name: 'You', share: 40 }, tax: { name: 'Tax and yearly filings', share: 30 }, running: { name: 'Running the business', share: 20 }, safety: { name: 'Safety', share: 10 } } as const;
export type Pot = keyof typeof POTS;

/** What only a person can answer. All seven need a yes before it goes. */
export const SECOND: [key: string, ask: string][] = [
  ['same', 'Is every name, price and date the same everywhere in it?'], ['sums', 'Does each sum add up, when someone else does it?'], ['promise', 'Does it promise only what the agreement promises?'], ['facts', 'Is every fact from the client, or from a source?'],
  ['clear', 'Would the client’s newest employee understand it?'], ['works', 'Does each button and link work, on a phone too?'], ['private', 'Is it free of anyone else’s private details?'],
];
export const PIECES = { message: 'A message or email', paper: 'A proposal or quotation', report: 'A report or audit', page: 'A page or a post', answers: 'Answers for an assistant', system: 'A system we hand over' } as const;
export type Piece = keyof typeof PIECES;
