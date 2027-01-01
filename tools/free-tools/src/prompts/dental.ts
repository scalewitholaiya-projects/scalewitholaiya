// What the Ready-Made Prompts say to a dental practice, where the general words wouldn't fit. Everything else is turned into a dentist's words by ../side.ts.
// The examples are made up. Nothing here asks for a patient's name or details, and nothing gives medical advice.
export const COPY_DENTAL = {
  toolName: 'Ready-made prompts for dental practices',
  headline: ['Your front desk shouldn’t', 'start from a blank page.'],
  intro: 'Reply to “How much are braces?” in seconds. Pick from 24 ready-made pieces of writing, add your own details, and copy.',
  caution: 'Use made-up details only, and ask someone who is allowed to decide to check it. Never put a patient’s name, number, photos or records into an AI tool.',
  inviteBody: 'Then a simple system could write the first draft for your front desk, while a person still checks it. In 20 minutes, you and Ismail can look at whether that makes sense.',
  inviteRequest: 'Hi Ismail, I’ve just used your ready-made prompts for dental practices. There’s something my front desk writes again and again. Could we spend 20 minutes on whether a simple system could write the first draft, with a person still checking it? I’ll leave out patient details.',
};
/** Shown on every prompt, whatever they answered. */
export const PATIENT_NOTE = 'Leave your patients out of it. No names, numbers, photos or records. Say “a patient” instead.';
export const RISKY_HELP = 'For example, a patient’s health or bank details, or a decision that could hurt someone if it’s wrong.';
export const WORDS_HELP = 'Type a few words, like “price reply” or “missed visit”. Leave out patients’ names. You can skip this.';

export const SAMPLE_REPLY_DENTAL = 'A full aligner treatment costs US$3,200 and includes the scan, the aligners and all visits. Would you like to come in for a first look?';

export const CARDS_DENTAL: Record<string, { title?: string; gives?: string; prompt?: string; template?: string; examples?: string[] }> = {
  P01: { examples: ['calling patients who missed a visit', 'call someone who missed a visit'] },
  P02: {
    title: 'Turn a patient’s question into a post', gives: 'A 30-second video script built on one real question',
    prompt: 'Using [a question patients ask, with no names], write a 30-second video script. Start with the question, show one practical thing and end with [your invitation]. Don’t give medical advice. Point out anything I need to check.',
    template: 'You asked “[their question]”. Here’s [one useful answer]. Not sure about yours? [your invitation].',
    examples: ['Do aligners hurt at first?', 'Send us a message', 'Do aligners hurt at first?', 'what most people notice in the first few days'],
  },
  P03: { gives: 'A short, clear reply that gives the price first', examples: ['Aligners: US$3,200. Includes the scan, the aligners and all visits.', 'How much are aligners?', 'A full aligner treatment', 'US$3,200', 'the scan, the aligners and all visits', 'that'] },
  P04: {
    prompt: 'Read [the enquiry, with names removed] and compare it with [what you can and can’t do]. List what we know for sure, and what we don’t know. Ask one question about the most important missing detail. Don’t suggest a treatment. Leave the decision to me.',
    examples: ['Can you straighten just my front teeth? I’m getting married in June.', 'We do braces and aligners for adults. We don’t see children under 12.', 'straighter front teeth', 'before June', '“I’m getting married in June”', 'when can they come in?', 'offer a first visit'],
  },
  P05: { examples: ['Braces, paid over 18 months', 'They asked us to message them on Friday.', 'how the payments work'] },
  P06: { examples: ['I waited 40 minutes and nobody told me why.', 'Say sorry, find out why, and reply the same day.', 'the long wait', 'your afternoon', 'our practice manager', 'the appointment book', '4pm today'] },
  P07: { gives: 'A help page your patients can use themselves', examples: ['Do you see children? Are you open on Saturday?', 'We open Monday to Friday, 9 to 6. We see children from age 6.', 'Are you open on Saturday?', 'No, we open Monday to Friday', 'our opening times', 'they’re in pain'] },
  P08: { examples: ['Patient arrives. Check the time. Give them the form. Tell the dentist.', 'an arrival', 'Sam', 'the time of the visit', 'the welcome', 'the dentist knows they’re here', 'a missing booking'] },
  P10: { title: 'Review your week in bookings', prompt: 'Compare [this week’s numbers] for new enquiries, bookings, people who turned up and treatments started. Work out how many in every 100 moved on at each step. If a number is missing, say “not known”. Suggest one test for the biggest drop.', examples: ['20 enquiries, 9 bookings, 8 turned up, 5 started treatment', '9', '20', 'a booking', 'replying within an hour', 'bookings', 'Friday'] },
  P11: { examples: ['Confirming visits: 60 minutes a week. Chasing forms: 90 minutes a week.', 'confirming visits', '30 a week', '2', 'someone has moved their visit', 'the owner'] },
  P13: { title: 'Make a treatment easy to understand', gives: 'Your treatment in three clear sentences', examples: ['Clear aligners for adults', 'hiding their smile at work', 'busy adults', 'straightening their teeth little by little', 'the scan, the aligners and the visits', 'a first look'],
    template: 'For [who it’s for], we help with [the patient’s problem] by [how you do it]. It includes [what they get]. Ask for [the next step].' },
  P14: { examples: ['more people booking a first visit', 'Instagram', '50 in total', 'adults nearby who want straighter teeth', 'a first look and a clear price', 'our booking page', 'a booking', '50', 'day 7'] },
  P15: { prompt: 'Use [your approved steps] to teach [the task] in a 45-second video. Start with the annoying moment, show one worked example on a model and end with one question. Don’t give medical advice. Say clearly that the example is made up.', examples: ['Brush behind the wire, then along the gum, then rinse', 'cleaning around braces', 'Food stuck in your braces again?', 'brushing behind the wire, on a model', 'clean braces', 'ask what they find hardest'] },
  P16: { examples: ['How long do braces take? Does it hurt? Can I pay monthly?', 'Monday', 'How long do braces take?', 'short video', 'a model, not a patient', 'send us your question'] },
  P17: {
    title: 'Check if a business nearby could send you patients', gives: 'Facts you can see, one guess, and a polite question',
    prompt: 'From [public facts about the business], list three things we can see, one way we might help the people there, marked clearly as a guess, and one polite question to ask. Show which line each fact came from. Never guess anyone’s private contact details.',
    examples: ['Their website says they’re a school with 400 pupils, ten minutes away.', 'their website', 'a school close to us', 'parents may have questions about braces', 'would a short talk on looking after teeth help?'],
  },
  P18: { title: 'Ask someone to tell a friend about you', template: 'If you know someone who is thinking about [the problem], feel free to share [something useful to share]. I’m happy to answer questions.', examples: ['We finished their braces last year', 'our guide to choosing aligners', 'straightening their teeth'] },
  P19: { title: 'Answer a worry before they book', prompt: 'Someone told me they’re worried about [their worry]. Using only [what you can promise], show I understand, clear up one fact and offer one easy next step. Never make up a guarantee, and don’t give medical advice.', examples: ['whether braces will hurt', 'We go through every step first, and they can stop and ask at any time.', 'we go through every step with you before we begin', 'a first visit'] },
  P20: { title: 'Write down what a treatment includes', examples: ['Braces, top and bottom', 'We don’t replace a lost retainer for free.', 'straighter teeth, top and bottom', 'the braces, the fitting and the monthly visits', 'replacing a lost retainer', 'the braces are off and the retainer fits', 'to be agreed'] },
  P21: { title: 'Tell a patient what’s happening', prompt: 'Turn [what you know for sure] into a short update. Say what’s done, what we don’t know yet and when we’ll look again. Never make up a date.', examples: ['The aligners are made. The delivery is late.', 'making your aligners', 'when they arrive', 'Thursday at noon'] },
  P22: { examples: ['One retainer isn’t back from the lab. Two calls to return.', 'the retainer from the lab', 'morning shift', 'Tuesday', 'the lab hasn’t replied', 'call the lab'] },
  P23: { examples: ['Bookings: 14. Enquiries: 12. Booked means a date is set.', 'bookings', '1 to 7 June', '14', '12 enquiries', 'look for enquiries from last week'] },
};
