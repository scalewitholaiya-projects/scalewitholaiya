// What the Business Check says to a dental practice, where the general words wouldn't fit. Everything else is turned into a dentist's words by ../side.ts.
// Question ids, areas and scoring never change.
export const AREA_DENTAL = {
  Direction: { hook: 'Busy all day. But is the practice moving?' },
  Marketing: { means: 'how new patients find out about you', hook: 'You post. You advertise. What actually brings patients?', after: 'You can see where people come from, and which ones started treatment (gold).' },
  Sales: { label: 'Enquiries', means: 'turning people who ask into patients who start', hook: 'Someone asked about braces last week. Did anyone get back to them?' },
  Support: { hook: 'Nobody likes explaining the same toothache three times.', intro: 'These four questions are about how patients are treated when they need an answer.' },
  Operations: { means: 'keeping the day running behind the scenes', hook: 'If your receptionist were ill tomorrow, would the day still run?', intro: 'These four questions are about the jobs your team does every day so that patients can be seen.' },
  'Data and AI': { label: 'AI and patient details', means: 'using smart tools without putting patients at risk', hook: 'You wouldn’t hand a new assistant your whole practice on day one.' },
};
export const SELLS_DENTAL = {
  question: 'What do most patients ask you about?',
  options: [
    { value: 'services', label: 'Braces and aligners', note: '' },
    { value: 'both', label: 'Implants and cosmetic work', note: '' },
    { value: 'other', label: 'A mix, or something else', note: '' },
  ],
};
export const WORKERS_DENTAL = {
  question: 'Who works at the practice?',
  options: [
    { value: 'solo', label: 'Just me', note: '' },
    { value: 'team', label: 'A team', note: 'dentists and a front desk' },
    { value: 'mixed', label: 'A mix', note: 'you, plus visiting dentists or part-time staff' },
  ],
};
export const QUESTIONS_DENTAL = {
  D1: { example: '“Book 10 first visits” or “reply to everyone within an hour”.' },
  D2: { example: 'If a patient complains while you are with someone else, everyone knows who will handle it.' },
  D3: { example: 'Jobs you repeat daily, like answering the same messages, confirming visits or chasing forms.' },
  M1: { example: 'A patient says “I want to smile in my wedding photos”. They don’t say “I need orthodontic treatment”.' },
  M2: { example: '“Send us a WhatsApp message” or “Book a first visit”. One thing, not five.' },
  M3: { example: 'Instagram, a friend, Google, another dentist or walking past.' },
  M4: { topic: 'What brings patients', question: 'Do you know which places bring patients who start treatment, and which only bring people who ask?', example: 'Instagram brings 50 messages and 2 patients. Friends bring 5 messages and 4 patients.', action: 'Pick one advert or post. Count how many of the people it brought started treatment.', measure: 'Patients who started, from each place' },
  S1: { question: 'Do you have one place where you can see everyone who has asked about a treatment?', action: 'Make one list. Give each new enquiry its own number, so nobody is in there twice.' },
  S2: { example: '“Message the person who asked about aligners on Thursday.”' },
  S3: { question: 'Do you have a set time for replying to new patients, and do you keep to it?', example: '“Everyone gets an answer within one hour.” While they wait, they may message another dentist.' },
  S4: { topic: 'Why patients book or leave', question: 'When someone books or goes quiet, do you write down why?', example: '“Too expensive”, “chose another dentist” or “stopped replying”.', action: 'Mark each enquiry as open, booked or lost. Add one short reason.' },
  C1: { example: 'Prices, opening hours and how long a treatment takes. Everyone gives the same answer.', solo: { example: 'Prices, opening hours and how long a treatment takes. You never type them from scratch.' } },
  C3: { question: 'Can a patient ask “What happens next?” and get an answer without explaining everything again?' },
  C4: { example: 'A quick “Is it feeling better now?” the next day.' },
  O1: { question: 'Are the steps for your front desk’s most common job written down, so someone else could do it without asking you?' },
  O2: { example: 'From a WhatsApp chat into your booking system, or from a paper form into the computer.' },
  O3: { example: 'Someone who was never called back, or one time given to two patients.' },
  O4: { topic: 'Running on time', question: 'Do you know how long each visit really takes, and how often you run late?', example: 'A 30-minute visit that always takes 45 keeps everyone after it waiting.', action: 'For one week, write down when each visit was due, when it began and when it ended.', measure: 'Minutes late for each visit' },
  A1: { example: 'Names, phone numbers, photos, health details and records should stay out of any tool you haven’t checked.' },
};
export const COPY_DENTAL = {
  toolName: 'Free business check for dental practices',
  headline: ['How many patients are you losing', 'without knowing it?'],
  inviteRequest: 'Hi Ismail, I’ve just done your business check for my dental practice. Could we spend 20 minutes on the first thing I should fix? I can bring some simple numbers, with no patient names.',
};
