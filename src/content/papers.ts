// The words of every proposal, quotation and agreement. The lead card fills in the client's own details.
// Changing a word here changes only papers made after that. One that has gone keeps the words it went with.
import { KIT_DIFFERENCE, smallKit } from './brand-kits.ts';
import { CARE_NAMES, PACKAGE_NAMES, mid } from './names.ts';
import { auditGuarantee, auditPromise } from './pricing.ts';
import { checkedFirst, isBuild, isStarter } from './sales.ts';

/** One piece of a paper. The page and the PDF both draw from these. **Two stars** make words bold. */
export type Block =
  | { t: 'h1' | 'h2' | 'h3'; text: string; page?: boolean }
  | { t: 'p'; text: string }
  | { t: 'cl'; n: string; text: string }
  | { t: 'ul' | 'ol'; items: string[] }
  | { t: 'table'; rows: string[][]; cols: number[]; head?: boolean; right?: number; total?: boolean }
  | { t: 'box'; title: string; lines: string[] }
  /** Boxes that only the client ticks, when they sign. */
  | { t: 'ticks'; items: { key: string; text: string }[] }
  | { t: 'sign' };

export type Build = 'starter' | 'smaller' | 'accelerator' | 'transformation' | 'site-crm';
type Rows = [string, string][];

const WEB = 'One page that says what you do and who it’s for, with a WhatsApp button, your contact details and a place for reviews. One round of changes. You pay for the web address and hosting';
/** What the full website includes, and where it stops. The one with the CRM starts from the same list. */
const SITE_ROWS: Rows = [
  ['Pages', 'Up to 7, such as Home, About, Services, Products, Articles, Reviews and Contact'],
  ['Words and pictures', 'We write the first version from what you tell us, and you check every fact. You give us your logo and your pictures'],
  ['Phones and computers', 'Every page works on both'],
  ['Ways to reach you', 'A WhatsApp button, your contact details, one enquiry form and a link to your booking page if you have one'],
  ['Changing it yourself', 'One simple page, behind your own sign-in, to change your articles, products and reviews'],
  ['Being found on Google', 'A clear title and description on every page, and a list of your pages for Google. We don’t promise a place in its results'],
];
/** The scholar's answer, Dec 30: the free website is a gift, not part of the sale. So it has no price, no stage or payment waits for it, and no refund counts it. */
/** What a build includes, and where it stops. {departments}, {assistants}, {systems} and {app} come from the card. */
export const SCOPE: Record<Build, Rows> = {
  starter: [
    ['AI business audit', 'One business, one location'],
    ['One place to manage every lead', 'One lead list, up to 3 people using it'],
    ['A free website, our gift', WEB],
    ['A page or form for enquiries', 'One. It sits on your free website, or on a website you already have, and sends each enquiry to your lead list'],
    ['AI assistant', 'One, on one channel, up to 30 approved questions'],
    ['Automatic follow-up', 'One series of up to 5 messages'],
    ['Booking, and handover to a person', 'One calendar, one person to alert'],
    ['Team training', 'One session, up to 10 people'],
    ['Changes before launch', 'Two rounds, and one for the free website'],
    ['Fixes after launch', 'Free for 7 days after handover, on anything in this table'],
  ],
  smaller: [
    ['AI business audit', 'One business, one location'],
    ['One place to manage every lead', 'One lead list, up to 3 people using it'],
    ['A free website, our gift', WEB],
    ['A page or form for enquiries', 'One. It sits on your free website, or on a website you already have, and sends each enquiry to your lead list'],
    ['Automatic follow-up', 'One series of up to 5 messages'],
    ['Booking, and an alert for new enquiries', 'One calendar, one person to alert'],
    ['Team training', 'One session, up to 10 people'],
    ['Changes before launch', 'Two rounds, and one for the free website'],
    ['Fixes after launch', 'Free for 7 days after handover, on anything in this table'],
  ],
  accelerator: [
    ['AI business audit', 'One business, one location'],
    ['Help to sharpen your offer', 'One main offer, one working session, one round of changes'],
    ['One place to manage every lead', 'One lead list, up to 5 people using it'],
    ['A free website, our gift', WEB],
    ['Ways to enquire', 'Up to 3, such as WhatsApp, Instagram and the form on your website. The form on your free website counts as one of the 3'],
    ['Free resource that attracts enquiries', 'One, up to 8 pages or one simple tool'],
    ['A system for creating content with AI', 'Templates and prompts for 2 channels, and a first 30-day plan. Your team posts'],
    ['AI text assistant', 'One, on up to 2 channels, up to 50 approved questions'],
    ['AI voice assistant', 'One, on your website, through the visitor’s microphone. Same approved answers. It doesn’t ring phone numbers'],
    ['Approved answers to objections', 'Up to 8'],
    ['Automatic follow-up', 'Two series of up to 5 messages each'],
    ['Booking, and handover to a person', 'Up to 2 calendars'],
    ['Messages to past enquiries', 'One campaign of up to 3 messages, to up to 500 people who agreed to hear from you'],
    ['Results dashboard', 'One page, up to 8 numbers'],
    ['Team training', 'Two sessions, up to 10 people each'],
    ['Changes before launch', 'Two rounds, and one for the free website'],
    ['Fixes after launch', 'Free for 7 days after handover, on anything in this table'],
  ],
  transformation: [
    [`Everything in ${mid(PACKAGE_NAMES.accelerator.name)}`, 'With the same limits, unless this table says otherwise'],
    ['A free website, our gift', `The same one-page website as in ${mid(PACKAGE_NAMES.accelerator.name)}. One for the whole business, not one for each department`],
    ['Departments', 'Up to 3: {departments}'],
    ['AI assistants', 'Up to 4, each with one job: {assistants}'],
    ['Automation for whole departments', 'Up to 3 processes in each department, written down before we build'],
    ['Custom connections', 'Up to 3: {systems}'],
    ['Simple apps', 'One: {app}'],
    ['Customer support automation', 'One support channel, up to 60 approved questions'],
    ['Advanced reports', 'One report for managers, each month during the build'],
    ['Staff training', 'Up to 30 people, in 3 groups'],
    ['Changes before launch', 'Two rounds for each department, and one for the free website'],
    ['Fixes after launch', 'Free for 7 days after each department goes live'],
  ],
  'site-crm': [
    ...SITE_ROWS,
    ['One place to manage every lead', 'One lead list, up to 3 people using it, each with their own sign-in. The form on your website sends each enquiry to it'],
    ['Automatic follow-up', 'One series of up to 5 emails. It stops when the person replies'],
    ['Booking', 'One calendar'],
    ['Proposals and quotations', 'One design with your logo and your words, for up to 5 services'],
    ['Agreements and signing', 'One agreement, signed online or on paper. You or your lawyer give us its words, because we don’t give legal advice'],
    ['Invoices and receipts', 'One design, for bank transfers, in up to 2 currencies. You type in your own bank details'],
    ['AI assistant', 'Not included. The parts of our agreement about an assistant apply only if you add one later'],
    ['Team training', 'One session, up to 10 people'],
    ['Changes before launch', 'Two rounds'],
    ['Fixes after launch', 'Free for 7 days after handover, on anything in this table'],
  ],
};

/** Name, what they have at the end, when, and its share of the price in hundredths. */
export const STAGES_OF: Record<Build, [string, string, string, number][]> = {
  starter: [
    ['1. Audit and plan', 'We look at your enquiries together and agree what gets built', 'Days 1 to 4', 20],
    ['2. Set-up', 'Your lead list, enquiry form and calendar are ready to see', 'Week 1 to 2', 30],
    ['3. Assistant and follow-up', 'Your assistant answers approved questions, and follow-up runs', 'Week 2', 30],
    ['4. Tests, training and handover', 'Your tests pass, your team is trained, and you hold the keys', 'Week 3', 20],
  ],
  smaller: [
    ['1. Audit and plan', 'We look at your enquiries together and agree what gets built', 'Days 1 to 4', 25],
    ['2. Set-up', 'Your lead list, enquiry form and calendar are ready to see', 'Week 1 to 2', 35],
    ['3. Follow-up', 'Your follow-up messages run, and stop when someone replies', 'Week 2', 20],
    ['4. Tests, training and handover', 'Your tests pass, your team is trained, and you hold the keys', 'Week 3', 20],
  ],
  accelerator: [
    ['1. Audit, plan and offer', 'We look at your enquiries together, sharpen your offer and agree what gets built', 'Week 1', 20],
    ['2. Enquiries', 'Lead list, forms, channels, free resource and content system are ready to see', 'Weeks 2 to 3', 30],
    ['3. Assistants and follow-up', 'Text and voice assistants, objection answers, follow-up and past enquiries are ready', 'Weeks 3 to 5', 30],
    ['4. Tests, training and handover', 'Dashboard done, tests passed, team trained, and you hold the keys', 'Weeks 5 to 6', 20],
  ],
  transformation: [
    ['1. Audit and plan', 'We map each department and agree every process in writing', '', 20],
    ['2. First department', 'Built, tested by you and in use', '', 30],
    ['3. Other departments', 'Built, tested by you and in use', '', 30],
    ['4. Reports, training and handover', 'Managers’ report done, staff trained, and you hold the keys', '', 20],
  ],
  'site-crm': [
    ['1. Plan', 'We agree every page in writing, and how an enquiry moves from the form to a paid invoice', 'Week 1', 20],
    ['2. Your website', 'Every page is ready to see, on a temporary address', 'Weeks 2 to 4', 30],
    ['3. Your CRM', 'The lead list, follow-up, booking, papers and invoices are ready to try', 'Weeks 5 to 7', 30],
    ['4. Tests, training and handover', 'Your tests pass, your team is trained, and you hold the keys', 'Week 8', 20],
  ],
};

const FIRST_TESTS = [
  'A new enquiry through your form shows in the lead list within 5 minutes.',
  'The assistant gives the right price for a service you choose.',
  'The assistant answers a question about your opening hours or area correctly.',
  'Asked something that isn’t on the approved list, it says so and offers a person.',
  'When someone asks for a person, your team gets an alert.',
  'A visitor books a free time, and it shows in your calendar.',
  'A new enquiry gets its first follow-up message on time.',
  'When that person replies, the follow-up stops.',
  'When someone asks you to stop, nothing more is sent to them.',
  'Two enquiries from one person make one entry in the list, not two.',
];
const MORE_TESTS = [
  'An enquiry from your second channel shows in the same list.',
  'The voice assistant says it’s an AI in its first sentence.',
  'The voice assistant answers the same price question correctly.',
  'The message to past enquiries goes only to people who agreed to hear from you.',
  'The numbers on the dashboard match the lead list on the same day.',
  'You’ve approved the sharpened offer in writing, after one round of changes.',
  'The free resource opens, and someone who asks for it shows in the lead list.',
  'Your team makes one post for each of the 2 channels with the templates, without our help.',
  'The assistant gives the approved answer to each of the agreed doubts, up to 8.',
  'The second follow-up series starts for the right people, and stops when they reply.',
];
// The free website is a gift, so it has no test here: a test holds back the last payment, and a gift never does.
export const TESTS: Record<Build, string[]> = {
  starter: FIRST_TESTS,
  // Tests 2 to 5 are about the assistant, which this one doesn't have.
  smaller: [FIRST_TESTS[0], 'When a new enquiry arrives, your team gets an alert.', ...FIRST_TESTS.slice(5)],
  accelerator: [...FIRST_TESTS, ...MORE_TESTS, 'Both training sessions are done, and each person has done their own task once.'],
  transformation: [...FIRST_TESTS, ...MORE_TESTS, 'Every training group has had its session, and each person has done their own task once.'],
  'site-crm': [
    'Every page opens on a phone and on a computer, and every button works.',
    'You change an article and a review yourself, without our help.',
    FIRST_TESTS[0], ...FIRST_TESTS.slice(5),
    'Each person signs in with their own account, and someone who isn’t signed in can’t open your CRM.',
    'You send a test proposal, and its price and words are right.',
    'A test client signs your agreement online, and you both get the signed copy.',
    'A test invoice shows the right amount and bank details, and a receipt follows once you mark it as paid.',
    'Your training session is done, and each person has done their own task once.',
  ],
};

const LEAD: Record<Build, string> = {
  starter: 'It gives you one place for every enquiry, quick first answers, and follow-up that doesn’t depend on who is free.',
  smaller: 'It gives you one place for every enquiry, an alert when one arrives, and follow-up that doesn’t depend on who is free.',
  accelerator: 'It brings in enquiries from more than one place, answers and follows them up, and shows you what works.',
  transformation: 'It puts AI to work across {departments}, one department at a time, with each one tested before the next begins.',
  'site-crm': 'It gives your business a complete website, and one private place to follow every enquiry from the first message to a paid invoice.',
};
const WONT: Record<Build, string> = {
  starter: 'It won’t bring you new enquiries. It helps you answer the ones you already get.',
  smaller: 'It has no AI assistant, so a person in your team answers each question. If you want one later, I’ll give you a price first. It also won’t bring you new enquiries. It helps you answer the ones you already get.',
  accelerator: 'It won’t make people buy an offer they don’t want, and it doesn’t include money for adverts. The voice assistant works on your website. It doesn’t ring phone numbers.',
  transformation: 'It won’t replace the people who make decisions, and it won’t fix a process nobody follows. We agree each process with you before we build it.',
  'site-crm': 'It won’t bring you visitors by itself, and it doesn’t include money for adverts. It has no AI assistant, no online card payments and no customer accounts.',
};
export const BUILD_TIME: Record<Build, string> = { starter: '3 weeks', smaller: '3 weeks', accelerator: '6 weeks', transformation: '', 'site-crm': '6 to 8 weeks' };

/** Monthly Care plans, with the lines that go into the agreement. "low" and "high" are the price range in dollars a month. */
export type CareKey = 'light' | 'essential' | 'growth' | 'managed';
export const CARE: Record<string, { name: string; low: number; high?: number; rows: Rows }> = {
  light: { name: CARE_NAMES.light, low: 100, high: 100, rows: [['A full check of your system', 'Once a month'], ['Fixes when something stops working', 'We start within 2 working days'], ['Updates to what your system says', 'Up to 3 answers or messages a month'], ['Help by message', 'Up to 30 minutes a month']] },
  essential: { name: CARE_NAMES.essential, low: 300, high: 500, rows: [['Checks on your system', 'Once a week'], ['Fixes when something stops working', 'We start within 1 working day'], ['Updates to what your AI knows', 'Up to 10 answers a month'], ['Help by message', 'Up to 2 hours a month']] },
  growth: { name: CARE_NAMES.growth, low: 750, high: 1500, rows: [[`Everything in ${mid(CARE_NAMES.essential)}`, 'Up to 20 answers a month'], ['Improvements to your AI assistant', 'Up to 2 a month, agreed with you'], ['A monthly count of your enquiries, with any gaps sent to your team to fix', 'One count a month'], ['A plain report', 'One a month, and a 30-minute call']] },
  managed: { name: CARE_NAMES.managed, low: 2000, rows: [[`Everything in ${mid(CARE_NAMES.growth)}`, 'For up to 3 assistants or automations'], ['New improvements', 'Up to 4 a month, agreed with you'], ['Planning', 'One 60-minute call a month']] },
};

/** The Monthly Check-Up fits a system with one assistant or none, so it is only for the first package, with or without its assistant. */
export const careFits = (plan: string | undefined, service: string | undefined) => plan !== 'light' || isStarter(service);
export const careRange = (plan: string) => { const { low, high } = CARE[plan], usd = (n: number) => `$${n.toLocaleString('en-US')}`; return high === low ? usd(low) : high ? `between ${usd(low)} and ${usd(high)}` : `from ${usd(low)}`; };

/** Everything a paper says about one client. Dates and amounts are already in words. */
export interface Facts {
  no: string; date: string; service: string; serviceName: string; naira: boolean;
  client: { legal: string; rc?: string; address: string; signer: string; role: string; email: string };
  total: string; parts: [string, string, string][]; stages: string[]; off?: string; left?: string; out?: string; offer?: OfferWords;
  /** Paid in three parts instead of two halves. */
  three?: boolean;
  /** The price is $1,000 or more, so the free branding comes with it. */
  brand?: boolean;
  priced: string; holds: string; start: string; handover: string;
  told: string; numbers: [string, string][]; guess?: boolean; fit?: string; back?: string;
  software: string; tools: string; access: string; keeper: string; holders: string;
  departments?: string; assistants?: string; systems?: string; app?: string; when?: string[];
  care?: { name: string; price: string; rows: Rows };
}

/** The client price of a website, in words: the usual price, what comes off, and why. */
export interface OfferWords { list: string; saved: string; why: string }
const offerRows = (name: string, o: OfferWords): string[][] => [[name, o.list], [o.why, `−${o.saved}`]];

/** The free branding, agreed on Dec 31. It follows the free website: a gift, so no price, stage, payment or refund counts it. */
const branding = (naira: boolean, build: boolean): Block => ({ t: 'p', text: `**Free branding.** If we agree that your branding needs fixing, you also get our Small Brand Kit as a gift from us: ${smallKit}, with one round of changes. We start it after your first payment. It adds nothing to the total${build ? ' or to what a stage costs' : ''}, and none of your payments depend on it. If you’re ever due a refund, the branding doesn’t change the amount. If you’d like the Full Brand Kit instead, you pay the ${naira ? 'difference between their prices' : `$${KIT_DIFFERENCE} difference`}, and we send you a quotation first. It’s one for each business, so it doesn’t come again if you buy something else from us.` });

const fill = (words: string, f: Facts) => words.replace(/\{(departments|assistants|systems|app)\}/g, (_, k: 'app') => f[k] ?? '');
const YOU = ['Ismail Olaiya, Scale with Olaiya Limited (RC 8910856)  ·  info@scalewitholaiya.com'];
export const SIGNER = { name: 'Ismail Olaiya', role: 'CEO, Founder and Lead Strategist' };

/** The proposal for a build. "inside": it is Schedule 1 of the agreement, so it no longer asks for a yes. */
export function proposal(f: Facts, inside = false): Block[] {
  const k = f.service as Build, big = k === 'transformation', site = k === 'site-crm';
  const h = (text: string, page = false): Block => ({ t: 'h2', text, ...(page && !inside && { page }) });
  const p = (text: string): Block => ({ t: 'p', text });
  const paid = f.naira
    ? `**A fixed price.** This price is in naira. I worked it out on ${f.priced}, and it won’t change: the agreement and every invoice use the same amount, as long as you say yes by the date at the end. You pay by bank transfer, and the bank details are on your invoice.`
    : '**Paying.** This price is in United States dollars. You pay by bank transfer, and the bank details are on your invoice.';
  const tests = TESTS[k], plain = k === 'smaller';
  return [
    h('What you told me'), p(f.told),
    ...(f.numbers.length ? [{ t: 'table', cols: [1, 1], head: true, rows: [['The numbers you gave me', ''], ...f.numbers] } as Block] : []),
    ...(f.numbers.length && f.guess ? [p('These numbers are a careful guess, and we’ll check them in the first week.')] : []),
    h('What I suggest'), p(`**${f.serviceName}.** ${fill(LEAD[k], f)}${f.fit ? ` ${f.fit}` : ''}`),
    { t: 'h3', text: 'What it won’t do' }, p(WONT[k]),
    h('What you get, and the limits', big), p('The limits keep the price fair for both of us. If you need more, I’ll give you a price first, and nothing extra starts without your written yes.'),
    { t: 'table', cols: [6.6, 10.2], head: true, rows: [['Included', 'Limit'], ...SCOPE[k].map(([a, b]) => [a, fill(b, f)])] },
    ...(f.out ? [p(`**Left out, to bring the price down:** ${f.out}. This comes before the table above.`)] : []),
    p(site ? '**About your website and CRM.** They live in accounts in your own name: the web address, the hosting, the database and the email service. If you have a free one-page website from us, this one takes its place. If your web address isn’t ready, we show your website on a temporary one.' : '**About the free website.** It’s a gift from us, one for each business, and not part of what you’re paying for. It has no price, so it doesn’t change the total or what a stage costs, and none of your payments depend on it. If you’re ever due a refund, the website doesn’t change the amount. The form for enquiries goes on it, or on a website you already have. It isn’t a second website. We agree what goes on the free website in writing before we build it, and if your web address isn’t ready, we show it on a temporary one. We plan to show it to you during stage 2. It’s finished when it opens on your phone, and its WhatsApp button and contact details work.'),
    ...(f.brand ? [branding(f.naira, true)] : []),
    h('Price and payment'),
    ...(f.offer ? [{ t: 'table', cols: [12.4, 4.4], head: true, right: 1, total: true, rows: [['Your client price', 'Amount'], ...offerRows(f.serviceName, f.offer), ['Your price', f.total]] } as Block] : []),
    { t: 'table', cols: [4.6, 8.4, 3.8], head: true, right: 2, total: true, rows: [['What you pay', 'When', 'Amount'], ...f.parts.map((x) => [...x]), ['Total', '', f.left ?? f.total]] },
    p(paid),
    ...(f.three ? [p('**Paying in parts.** It’s the same total as paying in two halves, or all at once. We add nothing for paying in parts, and the total doesn’t change.')] : []),
    p(`**Your software.** You pay for it directly, in your own name. I expect about ${f.software} a month: ${f.tools}. Advertising, call minutes, message charges, and the web address and hosting for your ${site ? '' : 'free '}website are separate too.`),
    p('**Our whole price.** The total above is all you pay us for this work.'),
    ...(f.back ? [p(`**Will it pay for itself?** ${f.back} Software costs come on top. This is a sum from your own numbers. It isn’t a promise.`)] : []),
    h('How the work goes'),
    p(`**Start:** ${f.start}, once your first payment and the things I need have arrived. **Handover:** by ${f.handover}.${BUILD_TIME[k] ? ` I expect ${BUILD_TIME[k]}.` : ''}`),
    { t: 'table', cols: [4.2, 6.8, 2.6, 3.2], head: true, right: 3, rows: [['Stage', 'What you have at the end', 'When', 'Share of price'], ...STAGES_OF[k].map(([name, what, when, share], i) => [name, what, f.when?.[i] || when, `${f.stages[i]}\n${share}%`])] },
    ...(f.off ? [p(`**You’ve already paid for an audit:** we take what you paid for it, ${f.off}, off this price, because you’re buying within 60 days of getting the report. It comes off your first payment, and each stage is then its share of the price that’s left.`)] : []),
    p('**If you stop early:** before the work starts, you get everything back. After that, you pay only for the stages that are finished.'),
    h('How we’ll know it works'),
    p(big ? 'Each department has its own test list, which we write together before we build. It covers every part listed above for that department. This is the starting list.'
      : site ? `You try each part yourself, on a phone and on a computer, and we help. The website and CRM pass when all ${tests.length} of these are true.`
      : k === 'accelerator' ? `You send at least fifteen test enquiries yourself, and we check the rest together. The system passes when all ${tests.length} of these are true.`
        : plain ? `You send at least five test enquiries yourself. The system passes when all ${tests.length} of these are true.`
        : `You send ten test enquiries yourself. The system passes when all ${tests.length} of these are true.`),
    { t: 'ol', items: tests },
    h('My commitment'), p(`If an agreed part fails its test during the build, or in the 7 days after ${big ? 'a department goes live' : 'handover'}, I’ll fix it at no extra cost. I don’t promise a sales figure, because your sales also depend on your offer, your market and your team.`),
    h('What I need from you'),
    { t: 'ul', items: [...(site ? ['Your logo, your pictures, your web address if you have one, and the facts for each page', 'Your price list, and the words of your own agreement', 'Your bank details, which you type in yourself. Please don’t send them to us'] : [plain ? 'Your services and prices, and what you’d like your follow-up messages to say' : 'Your price list, and your most common questions with the answers you want given', 'For the free website: your logo, your pictures, and your web address if you have one']), `Access to your ${f.access}. I never need your passwords`, `One person who will look after the system: ${f.keeper}`, 'Answers to my questions within 3 working days, so the dates hold'] },
    ...(inside ? [] : [{ t: 'box', title: 'To say yes', lines: [
      `Press “Yes, go ahead” on this page by **${f.holds}**. Your agreement then comes to you by email, to read and sign online or on paper, whichever you prefer. Your first invoice follows once you’ve signed.`,
      `I’m keeping this price and the ${f.start} start for you until then. This proposal becomes part of the agreement once we both sign it. Until then, neither of us owes the other anything.`, ...YOU] } as Block]),
  ];
}

export const SHOW = [
  { key: 'name', text: 'You may name us as a client' },
  { key: 'pictures', text: 'You may show pictures of the system, with no customer details' },
  { key: 'results', text: 'You may share our results, after we’ve seen and approved the words' },
];
export const CARE_TICK = { key: 'care', text: 'Yes, add Monthly Care after handover' };
/** What someone agrees to when they sign, word for word. It is kept with the signature. */
export const AGREE = 'I’ve read this agreement and its schedules. I agree to them, and I’m allowed to sign.';
/** What both sides say above the signatures, in every agreement. It is what someone agrees to when they sign by hand. */
export const SIGN_LINE = 'By signing, we each agree to this agreement and its schedules, and confirm we’re allowed to sign.';
/** The words beside Ismail's own box in the admin, kept with his signature exactly as they stand there. */
export const OUR_AGREE = 'I’ve read this agreement and its schedules, and I sign it for Scale with Olaiya Limited.';
/** The words beside the “Yes, go ahead” button, kept with the yes exactly as they stand there. */
export const YES_WORDS = {
  proposal: 'By pressing “Yes, go ahead”, I ask for the agreement for this proposal. I owe nothing until we’ve both signed it.',
  quotation: 'By pressing “Yes, go ahead”, I accept this quotation, and I’m allowed to do that.',
};
/** The same yes, for a quotation that someone signs by hand. */
export const PEN_YES = 'I accept this quotation, and I’m allowed to do that.';

/** The service agreement for a build, with the proposal inside it as Schedule 1. */
export function agreement(f: Facts, first: { no: string; date: string; blocks: Block[] }): Block[] {
  const out: Block[] = [];
  let n = 0, c = 0;
  const H = (text: string) => { n++; c = 0; out.push({ t: 'h2', text: `${n}. ${text}` }); };
  const C = (text: string) => { c++; out.push({ t: 'cl', n: `${n}.${c}`, text }); };
  const money = f.naira ? 'naira' : 'United States dollars', plain = f.service === 'smaller';
  out.push(
    { t: 'p', text: 'In this agreement, “we” and “us” mean Scale with Olaiya Limited. “You” means the client named below.' },
    { t: 'table', cols: [4.2, 12.6], head: true, rows: [['The main details', ''],
      ['Date', 'The day the last of us signs, shown under Signatures'],
      ['Us', 'Scale with Olaiya Limited, registered in Nigeria (RC 8910856)\nLagos, Nigeria'],
      ['You', `${f.client.legal}${f.client.rc ? `, ${f.client.rc}` : ''}\n${f.client.address}`],
      ['The work', `${f.serviceName}, as set out in the proposal dated ${first.date} (Schedule 1)`],
      ['Price', `${f.offer ? `${f.offer.list}, less ${f.offer.saved} (${f.offer.why}), so ${f.total}` : f.off ? `${f.total}, less ${f.off} already paid for the audit, so ${f.left}` : f.total}. This is our whole price for the work`],
      ['Payments', f.parts.map(([, when, amount]) => `${amount} ${when.charAt(0).toLowerCase()}${when.slice(1)}`).join('\n')],
      ['Planned dates', `Start on ${f.start}. Handover by ${f.handover}`],
      ['Who decides for you', `${f.client.signer}, ${f.client.role}`],
      ['Emails for notices', `Us: info@scalewitholaiya.com\nYou: ${f.client.email}`]] },
  );
  H('What this agreement covers');
  C('We’ll do the work in the proposal attached as Schedule 1. The proposal sets the scope, the limits, the stages, the price and the tests.');
  C('If two documents say different things, this agreement comes first, then the proposal, then the Terms of Service on our website.');
  C('The work starts when we’ve both signed, your first payment has arrived, and we have the information and access listed in the proposal. We’ll confirm the start date by email.');
  H('What we’ll do');
  C('We’ll work with reasonable care and skill, and tell you each week what’s done and what’s next.');
  C('Ismail Olaiya leads the work. If someone else helps us, we stay responsible for what they do, and they must keep your information private too.');
  C('We’ll tell you quickly if we find a problem that could change the dates, the price or the result.');
  H('What we need from you');
  C('One person who can make decisions, and answers to our questions within 3 working days.');
  C(plain ? 'Accurate information, and follow-up messages you’ve approved before they’re sent.' : 'Accurate information, and answers you’ve approved for the assistant to use.');
  C('Access to the accounts we need, as a team member. Please don’t send us passwords.');
  C('The right to share with us anything you give us, including your customers’ details.');
  C('If we’re waiting for something from you, the dates move by the same number of days. If we’ve waited 30 days, we may pause the work and agree a new date with you.');
  H('Price and payment');
  if (f.naira) {
    C('The price is in naira, and is the amount in the main details. You pay it in the parts shown there.');
    C(`We worked out this naira price on ${f.priced}. It stays the same for this agreement.`);
  } else C('The price is in United States dollars, and is the amount in the main details. You pay it in the parts shown there.');
  if (f.three) C('We add nothing for paying in parts. The total is the same as paying in two halves, or all at once, and it doesn’t change.');
  C('The price in the main details is our whole price for the work. We won’t add a tax later that we didn’t tell you about, unless the law changes.');
  C('If the law makes you hold back tax from a payment, pay us the rest and send us the tax credit note or receipt within 30 days. We’ll count the amount you held back as paid.');
  C('If a payment is late, we may pause the work until it arrives. We don’t charge interest or a late fee.');
  C('You pay directly for your own software, adverts, call minutes and messages. We won’t sign you up for anything that costs money without your written yes.');
  H('Changes');
  C('The proposal includes the number of rounds of changes shown there. A round is one list of changes, sent together.');
  C('For anything beyond the proposal, we’ll send a short quotation. We start it only when you say yes in writing.');
  H('Tests and handover');
  C('The tests are in the proposal. When the system is ready, we’ll tell you, and you’ll have 5 working days to run them. We’ll help.');
  C('We’ll both write each result on the test sheet in Schedule 2. If a test fails, we’ll fix the problem and you run that test again.');
  C('If we hear nothing within those 5 working days, we’ll remind you in writing. If we still hear nothing 5 working days after the reminder, we’ll treat the tests as passed.');
  C('Final handover happens when the tests have passed and your last payment has arrived. We’ll give you control of everything, a written guide and the training in the proposal.');
  H('Our commitment, and what we can’t promise');
  C('If an agreed part fails its test during the build, or in the 7 days after final handover, we’ll fix it at no extra cost. If the proposal counts the 7 days from the day each department goes live, we use that instead.');
  C('This doesn’t cover problems caused by changes that you or someone else made, by another company’s service, or by a new request.');
  C('We don’t promise particular results, sales or income. Those depend on many things we don’t control, including your market, your offer and how you use the system.');
  H('Stopping early, and refunds');
  C('You can stop at any time by telling us in writing.');
  C('**Before the work starts,** you get back everything you’ve paid.');
  C('**After the work starts,** you pay only for the stages that are finished. The proposal shows each stage and its share of the price. A stage is finished when we’ve given you what the proposal lists for it and told you in writing. We don’t charge for a stage we’re still working on.');
  C('If you’ve paid more than the finished stages cost, we’ll refund the difference. If you’ve paid less, you’ll pay the difference.');
  C('If we stop for a reason that isn’t your fault, you pay only for finished stages that you can use without the rest. We’ll refund anything else you’ve paid.');
  C('If we’ve tried twice to fix a failed test and it still fails, you can ask us to try again, or ask for a fair refund for that part.');
  C(`We send refunds within 14 days of agreeing the amount, in ${money}, to the way you paid where possible.`);
  C('Nothing here takes away any refund or other right the law gives you.');
  H('Who owns what');
  C('You own your accounts, your information, your customers’ details and your brand, always.');
  C('Once you’ve paid for a stage, you own the content and set-up we made only for you in that stage.');
  C('We keep the methods, templates and tools we already had, or that we could use for any client. You may keep using the ones inside your system for as long as you like, in your own business.');
  H('Your customers’ details');
  C('We’ll look after your customers’ details as Schedule 3 says.');
  H('How the AI behaves');
  if (plain) C('The system in Schedule 1 has no AI assistant. If we agree in writing to add one later, the rest of this section applies to it.');
  C('The assistant uses only the answers you’ve approved. It says that it’s an AI, and passes people to a person when they ask or when it doesn’t know.');
  C('It won’t give a discount, promise a date, take card details, or give medical, legal or financial advice.');
  C('AI can still make mistakes. Please read some of its conversations each week, and tell us if an answer is wrong. You’re responsible for the approved answers being true.');
  H('Keeping things private');
  C('We’ll each keep the other’s private information private, and use it only for this work. This continues after the agreement ends.');
  C('This doesn’t cover information that’s already public, or that the law makes one of us share.');
  H('Showing the work');
  C('We’ll show your business only in the ways you choose here. An empty box means no.');
  out.push({ t: 'ticks', items: SHOW });
  H('Our responsibility to each other');
  C('As far as the law allows, neither of us is responsible to the other for indirect losses, such as lost profit, or for problems caused by services we don’t control.');
  C('As far as the law allows, the most we would have to pay you under this agreement is the price of the work.');
  C('Nothing here limits any responsibility that the law doesn’t allow us to limit.');
  H('Ending because of a serious problem');
  C('Either of us may end this agreement if the other breaks it seriously and doesn’t put it right within 14 days of being told in writing.');
  C('We may also end it if we’re asked to build something that deceives people or breaks the law.');
  C('Section 8 says what is paid or refunded. When the agreement ends, we’ll give you everything you’ve paid for and remove our own access to your accounts.');
  H('Things nobody can control');
  C('If something outside our control stops one of us, such as a long power or network failure, illness or a new law, the dates move. If it lasts more than 30 days, either of us may end the agreement, and section 8 applies.');
  H('If we disagree');
  C('We’ll talk first, within 14 days of either of us asking.');
  C('If that doesn’t settle it, we’ll try mediation in Lagos, and share its cost equally. If mediation hasn’t settled it within 45 days of either of us asking for it, clause 17.3 applies.');
  C('All disputes arising out of or in connection with the present contract shall be finally settled under the Rules of Arbitration of the International Chamber of Commerce by one or more arbitrators appointed in accordance with the said Rules.');
  C('The place of arbitration is Lagos, Nigeria. The language is English. The laws of the Federal Republic of Nigeria govern this agreement and this section.');
  H('General points');
  C('This agreement and its schedules are the whole agreement between us about this work. We can change it only in writing, with a yes from both of us.');
  C('Email counts as writing. Notices go to the emails in the main details.');
  C('Neither of us is the other’s employee or partner. Neither of us may pass this agreement to someone else without the other’s written yes.');
  C('If one part can’t be enforced, the rest still stands.');
  C('We may each sign electronically and on separate copies.');
  out.push({ t: 'h2', text: 'Signatures' }, { t: 'p', text: SIGN_LINE }, { t: 'sign' });

  out.push({ t: 'h1', text: 'Schedule 1. The proposal', page: true }, { t: 'p', text: `This is the proposal ${first.no}, dated ${first.date}. It holds the scope and limits, the stages and their share of the price, the tests, the dates, and what we need from you.` }, ...first.blocks);

  out.push({ t: 'h1', text: 'Schedule 2. The test sheet', page: true }, { t: 'p', text: 'Run each test yourself. Write “pass” or “fail” and the date. A failed test is run again after we fix it.' },
    { t: 'table', cols: [0.9, 10.7, 2.6, 2.6], head: true, rows: [['', 'Test', 'Result', 'Date'], ...TESTS[f.service as Build].map((x, i) => [String(i + 1), x, '', ''])] },
    { t: 'table', cols: [4.2, 6.3, 6.3], head: true, rows: [['All tests passed', 'For us', 'For you'], ['Name', '', ''], ['Signature', '', ''], ['Date', '', '']] });

  out.push({ t: 'h1', text: 'Schedule 3. Looking after your customers’ details', page: true },
    { t: 'p', text: 'This follows the Nigeria Data Protection Act 2023. You decide why and how your customers’ details are used, so you’re the “controller”. We handle them only for you, so we’re the “processor”.' },
    { t: 'table', cols: [4.4, 12.4], head: true, rows: [['What', 'Details'],
      ['Whose details', 'Your customers, people who enquire, and your staff who use the system'],
      ['Which details', 'Names, phone numbers, email addresses, enquiries, bookings and messages'],
      ['Why', 'To answer enquiries, follow them up, book appointments and test the system'],
      ['Services that hold them', f.holders],
      ['When the work ends', 'The work ends 7 days after final handover, or when the last fix reported in that time is finished, or when Monthly Care stops, whichever is latest'],
      ['How long', 'Until the work ends, plus up to 30 days. After that, only you hold them'],
      ['Meta’s AI', 'If you use Meta’s AI on your own WhatsApp, that’s your choice. It isn’t part of our service']] },
    { t: 'h3', text: 'We will:' },
    { t: 'ul', items: ['use the details only as you tell us in writing, and never for our own marketing or to train an AI model;',
      'let only the people doing this work see them, and make sure those people keep them private;',
      'protect them with sensible security, such as two-step sign-in and separate accounts;',
      'ask you before a new service or person handles them, and give you a chance to say no;',
      'send them outside Nigeria only with a safeguard the law accepts;',
      'help you when someone asks to see, correct or delete their details;',
      'tell you within 24 hours if we learn that details were lost or seen by the wrong person, and help you report it;',
      'delete or return them within 30 days of the work ending, and tell you when it’s done;',
      'answer fair questions about how we do all this, and show you our records.'] },
    { t: 'h3', text: 'You will:' },
    { t: 'ul', items: ['have a lawful reason to hold the details, and permission for any marketing messages;', plain ? 'tell your customers, in your privacy notice, who handles their details;' : 'tell your customers, in your privacy notice, that an AI assistant may answer them and who handles their details;', 'send us only what the work needs, and never card numbers, passwords or health details.'] });

  out.push({ t: 'h1', text: 'Schedule 4. Monthly Care', page: true },
    ...(f.care ? [{ t: 'p', text: 'This part applies only if the box is ticked:' }, { t: 'ticks', items: [CARE_TICK] }] as Block[] : [{ t: 'p', text: 'This part applies only if Monthly Care is chosen. It isn’t chosen now.' } as Block]),
    { t: 'table', cols: [4.4, 12.4], head: true, rows: [['Point', 'What we agree'], ...careRows(f)] });
  return out;
}
const careRows = (f: Pick<Facts, 'care'>): Rows => [
  ['Plan and price', f.care ? `${f.care.name} at ${f.care.price} a month` : 'Not chosen'],
  ['What’s included', f.care ? f.care.rows.map(([a, b]) => `${a}: ${b.charAt(0).toLowerCase()}${b.slice(1)}`).join('\n') : 'Not chosen'],
  ['When you pay', 'Before each month begins, at the same price whenever you pay it. The amount stays the same each month until we tell you otherwise'],
  ['How long it lasts', 'One month at a time. A new month begins on the same day of each month, until you stop. Every invoice also names the day the month after it begins, and its price'],
  ['How to stop', 'On any day before the new month begins. Press “Stop Monthly Care” on the page of any invoice, or tell us in writing. There’s no fee. We don’t normally refund a month that has started'],
  ['If a month isn’t paid', 'We pause the care from the day after that month begins, and carry on when the payment arrives. Your system keeps running, and there’s no late fee'],
  ['If the price changes', 'We’ll tell you at least 30 days before. You can stop instead'],
  ['What it doesn’t replace', 'The free fixes in section 7. You never pay Monthly Care to get those'],
];

// ---------- quotations ----------

/** "site": a free website comes with it. "own": it is a website. "done": how we both know it's finished. */
/** "job": he names it himself, and writes how both sides know it's finished. */
interface Small { work: string; what?: Rows; not: string; cancel: string[]; late: string; ready: string; site?: boolean; own?: boolean; kit?: boolean; travel?: boolean; done?: string; job?: boolean;
  /** The audit, with its money-back guarantee. */
  audit?: boolean }
const NOTICE = 'With less notice there’s normally no refund, but you can';
const SESSION = `Cancel at least 48 hours before and you get a full refund. ${NOTICE} move it once at no extra cost.`;
const KIT_LOGO: Rows[number] = ['Logo', 'We show you different ideas, and you pick one. You get it in versions for light and dark backgrounds, and for small and large sizes'];
const KIT = {
  kit: true, not: 'Printing, photography, a website, registering your name or trademark, and changes after it’s finished', ready: 'the day the kit is ready',
  done: 'Everything in the table above is ready, and you’ve checked it.',
  late: 'Once we’ve shown you the first logo ideas, there’s normally no refund of the first half.',
  cancel: ['Cancel before we’ve shown you the first logo ideas and you get everything back.', 'After that, we keep the first half and you owe nothing more. We give you what we’ve made so far.', 'If the kit leaves out something promised above, we’ll add it at no extra cost.', 'If we’re waiting for something from you, the date moves by the same number of days.'],
};
const LATE = 'If you cancel with less than 48 hours to go, there’s normally no refund.', LATE_WEEK = 'If you cancel with less than 7 days to go, there’s normally no refund.';
/** The services with no long agreement: what goes on their quotation, before Ismail changes anything. */
export const SMALL: Record<string, Small> = {
  'session-online': { work: 'One-to-one time, 60 to 75 minutes online, to see where AI fits in your business. You get one written plan, and 2 weeks of follow-up support by message.', not: 'Building anything, software and adverts', cancel: [SESSION], late: LATE, ready: 'the day and time of the session' },
  'session-person': { work: 'One-to-one time, 90 minutes in person, to see where AI fits in your business. You get one written plan, and 2 weeks of follow-up support by message.', not: 'Building anything, software and adverts', cancel: [SESSION], late: LATE, ready: 'the day, time and place', travel: true },
  'workshop-online': { work: 'Two to three hours of practical training for up to 10 of your team, with examples from your own business, and 2 weeks of follow-up support.', not: 'Software subscriptions, more than 10 people, and changes to the website after it’s finished', cancel: [`Cancel at least 7 days before and you get a full refund. ${NOTICE} send someone in your place or ask about another date.`], late: LATE_WEEK, ready: 'the day and time of the workshop', site: true },
  'workshop-person': { work: 'Half a day of practical training in person for up to 10 of your team, with examples from your own business, and 2 weeks of follow-up support.', not: 'Software subscriptions, more than 10 people, and changes to the website after it’s finished', cancel: [`Cancel at least 7 days before and you get a full refund, less any travel or venue costs in this quotation that we can’t get back. ${NOTICE} send someone in your place or ask about another date.`], late: LATE_WEEK, ready: 'the day, time and place', site: true, travel: true },
  'site-page': { work: 'One page that says what you do and who it’s for, and makes it easy to contact you.', own: true,
    what: [['Your page', 'One page, with a place for reviews from your customers'], ['Ways to reach you', 'A WhatsApp button and your contact details. It has no forms, sign-ins or tools'], ['Phones and computers', 'It works on both'], ['Changes before launch', 'One round. A round is one list of changes, sent together'], ['Fixes after launch', 'Free for 7 days after it goes live, on anything in this table']],
    not: 'More pages, forms, online payments, a logo, photography, and changes after it’s finished', ready: 'the day the page is ready',
    done: 'The page opens on your phone, and its WhatsApp button and contact details work.',
    late: 'Once we’ve shown you the page, there’s normally no refund.',
    cancel: ['Cancel before we’ve shown you the page and you get everything back.', 'After that, there’s normally no refund. If the page leaves out something promised above, we’ll add it at no extra cost.', 'If we’re waiting for something from you, the date moves by the same number of days.'] },
  'site-full': { work: 'A complete website for your business, with a simple way to change its articles, products and reviews yourself.', own: true,
    what: [...SITE_ROWS, ['Training', 'One session online, up to 60 minutes'], ['Changes before launch', 'Two rounds. A round is one list of changes, sent together'], ['Fixes after launch', 'Free for 7 days after it goes live, on anything in this table']],
    not: 'Online payments, customer accounts, a CRM, an AI assistant, a logo, photography, and changes after it’s finished', ready: 'the day the website is ready',
    done: 'Every page opens on your phone and on a computer, every button works, a test enquiry reaches your email, and you’ve changed an article yourself.',
    late: 'Once we’ve shown you the first version, there’s normally no refund of the first half.',
    cancel: ['Cancel before we’ve shown you the first version and you get everything back.', 'After that, we keep the first half and you owe nothing more. We give you what we’ve built so far.', 'If the website leaves out something promised above, we’ll add it at no extra cost.', 'If we’re waiting for something from you, the date moves by the same number of days.'] },
  'brand-small': { ...KIT, work: 'What your business needs to look the same everywhere.',
    what: [KIT_LOGO, ['Colours and fonts', 'Chosen to go with your logo'], ['A short guide', 'How to use your logo, colours and fonts'], ['A profile picture', 'One'], ['Post designs', 'Five'],
      ['Time', 'One week, once your first payment and the things we need from you have arrived'], ['Changes', 'One round. A round is one list of changes, sent together']] },
  'brand-full': { ...KIT, work: 'A complete brand for your business, on screen and in print.',
    what: [KIT_LOGO, ['Brand guide', 'How to use your logo, colours, fonts and words'], ['Social media designs', 'Profile pictures, covers and post designs to reuse'], ['Stationery', 'Business cards, letterhead, invoices and email signature'], ['Packaging or signs', 'One of the two, whichever you choose. Packaging is labels, bags, boxes and tags. Signs are flyers, banners, menus and shop signs'],
      ['Time', 'Three weeks, once your first payment and the things we need from you have arrived'], ['Changes', 'Two rounds. A round is one list of changes, sent together']] },
  small: { work: '', job: true,
    what: [['Changes before it’s finished', 'One round. A round is one list of changes, sent together'], ['Fixes after that', 'Free for 7 days, on anything this page promises']],
    not: '', ready: 'the day it’s ready',
    late: 'Once the work has started, we keep a fair part of the price for what’s already done.',
    cancel: ['Cancel before the work starts and you get everything back.', 'After that, we keep a fair part of the price for what’s already done. We tell you how we worked it out, and send you the rest.', 'If the work leaves out something promised above, we’ll add it at no extra cost.', 'If we’re waiting for something from you, the date moves by the same number of days.'] },
  // The website's words for this are in pricing.ts. Its guarantee is below, in auditRule.
  audit: { work: auditPromise.replace('In 10 working days,', 'Within 10 working days of our first working call,'), audit: true,
    what: [['A review of your enquiries', 'How you get, answer and follow them up. One practice, up to 3 channels'], ['A message sent the way a patient would', 'One on each of those channels, to see when the reply comes and what it says. We tell you before we send them'], ['Two working calls', 'Up to 60 minutes each'], ['A written report', 'Up to 10 pages: where patients slip away, what it costs you, and what to fix first'],
      ['Three replies, ready to use', 'Written for your practice, and they come with the report: one for a price question, one for a late-night message, and one for “let me think about it”. One round of changes'], ['A call to go through it', 'Up to 45 minutes']],
    not: 'Building anything, software, adverts, and visits in person', ready: 'the day the report is due',
    late: 'Once our first working call has happened, there’s no refund if you change your mind. The guarantee on this page still stands.',
    cancel: ['Cancel before our first working call and you get everything back.', 'After that call, there’s no refund if you change your mind. The guarantee above still stands. If you never get the report, you get all your money back.', 'If the report leaves out something promised above, tell us and we’ll add it at no extra cost.', 'Buy a build within 60 days of getting the report, and we take what you paid for the audit off its price. If you’ve had that money back, there’s nothing to take off.', 'We keep what you tell us private. Your patients’ names and details stay with you.'] },
};
/** The guarantee, as one rule. The price on the quotation is also the amount we have to find. */
export const AUDIT_BACK = 7, AUDIT_WAIT = 30;
const auditRule = (paid: string): Block[] => {
  const price = paid.replace(/\.00$/, '');
  return [
    { t: 'h2', text: 'The guarantee' }, { t: 'p', text: `**${auditGuarantee(price)}**` },
    { t: 'table', cols: [5.6, 11.2], rows: [
      ['How we work it out', 'We multiply three numbers from a normal month:\n1. The patients who wrote to you and got no reply, or went quiet and never heard from you again.\n2. How many patients usually book when you do follow up.\n3. What one new patient is worth to you.'],
      ['Whose numbers they are', 'Yours. You agree each one with us on the second working call, and the report shows the whole sum'],
      [`If it’s less than ${price}`, `We send back the full ${price} within ${AUDIT_BACK} days of giving you the report. You don’t have to ask. You keep the report and the three replies`],
      ['Your part', 'Answer our questions, bring ten recent enquiries with the names taken out, and join both working calls'],
      ['If your part isn’t done yet', `We wait, and the report’s date moves by the same number of days. If something is still missing ${AUDIT_WAIT} days after our first working call, we write the report from what we have. The guarantee then no longer applies`],
      ['What it covers', 'What we find. It’s not a promise of new patients or more income'],
    ] },
  ];
};
export interface QuoteFacts {
  /** What else could cost them money: a room or anything else we charge for, software, and what a web address and hosting cost a year. */
  extra?: { what: string; amount: string }; tools?: string; hosting?: string;
  no: string; date: string; service: string; serviceName: string; naira: boolean; client: Facts['client'];
  /** The price is $1,000 or more, so the free branding comes with it. */
  brand?: boolean;
  /** What was taken out of a website for a lower price. */
  out?: string;
  /** For a small job: how both sides know it's finished, and the day of the agreement it comes after, if there is one. */
  done?: string; after?: string;
  price: string; travel?: { what: string; amount: string }; total: string; holds: string; work: string; ready: string; not: string; siteBy?: string;
  care?: Facts['care'] & { under: string; start: string };
  offer?: OfferWords;
  /** When it is paid in two halves: what, when and how much. */
  parts?: [string, string, string][];
}
/** What a yes to this quotation means, in a few plain lines. It stands beside the button, in the email and on the paper copy, and is kept with the yes. */
export const yesNote = (f: QuoteFacts): string[] => [
  'Your yes makes a firm agreement between you and Scale with Olaiya Limited.',
  ...(f.care ? [`You’ll owe ${f.care.price} every month. The first month begins on ${f.care.start}, and it carries on month by month until you stop. Each invoice comes by email before its month begins.`, 'You can stop on any day before a new month begins, with no fee. We don’t normally refund a month that has started.']
    : [f.parts ? `You’ll owe ${f.total}, in two halves. The first invoice, for ${f.parts[0][2]}, comes by email now. The second, for ${f.parts[1][2]}, comes when you’ve checked your ${checkedFirst(f.service)}.` : `You’ll owe ${f.total}, and the invoice comes by email.`, SMALL[f.service].late]),
  `If you’re not sure yet, ask Ismail before you answer. The price holds until ${f.holds}.`,
];
const BANK = ['Your own bank', 'It may charge you for sending the transfer. That goes to your bank, not to us'];
const costs = (rows: string[][]): Block => ({ t: 'table', cols: [5.6, 11.2], head: true, rows: [['What else you could pay', ''], ...rows] });
export function quotation(f: QuoteFacts): Block[] {
  const s = SMALL[f.service], done = f.done ? `${f.done}.` : s?.done;
  const top: Block = { t: 'table', cols: [4.2, 12.6], rows: [['Quotation no.', f.no], ['Date', f.date], ['For', `${f.client.signer}${f.client.legal !== f.client.signer ? `, ${f.client.legal}` : ''}`], ['Price holds until', f.holds]] };
  if (f.care) return [
    top, { t: 'h2', text: 'The work' }, { t: 'p', text: `**Monthly Care: ${f.care.name}.** It adds Schedule 4 to our agreement of ${f.care.under}. Everything else in that agreement stays the same.` },
    { t: 'table', cols: [6.6, 10.2], head: true, rows: [['Included each month', 'Limit'], ...f.care.rows] },
    { t: 'h2', text: 'What we agree' }, { t: 'table', cols: [4.4, 12.4], rows: [['Price', `${f.care.price} a month. This is our whole price`], ['First month', `Starts on ${f.care.start}`], ...careRows(f).slice(2)] },
    costs([['Your software', f.tools || 'You keep paying for the software your system uses, directly and in your own name, as you do now'], BANK, ['More than the limits above', 'Nothing starts and nothing is charged until we’ve sent you a price and you’ve said yes in writing']]),
    { t: 'box', title: 'To say yes', lines: [`Press “Yes, go ahead” on this page by **${f.holds}**. The invoice for the first month comes to you by email.`, ...YOU] },
  ];
  return [
    top, { t: 'h2', text: 'The work' }, { t: 'p', text: `**${f.serviceName}.** ${f.work}` }, ...(f.after ? [{ t: 'p', text: `This is the short quotation that our agreement of ${f.after} speaks about, for work beyond its proposal.` } as Block] : []),
    ...(s.what ? [{ t: 'table', cols: [5.6, 11.2], head: true, rows: [['What you get', 'Limit'], ...s.what] } as Block] : []),
    { t: 'h2', text: 'The price' },
    { t: 'table', cols: [12.4, 4.4], head: true, right: 1, total: true, rows: [['For', 'Price'], ...(f.offer ? offerRows(f.serviceName, f.offer) : [[f.serviceName, f.price]]), ...(f.travel ? [[f.travel.what, f.travel.amount]] : []), ...(f.extra ? [[f.extra.what, f.extra.amount]] : []), [f.parts ? 'Total' : 'Total, paid before the work starts', f.total]] },
    ...(f.out ? [{ t: 'p', text: `**Left out, to bring the price down:** ${f.out}. This comes before the table above.` } as Block] : []),
    ...(f.parts ? [{ t: 'table', cols: [4.6, 8.4, 3.8], head: true, right: 2, rows: [['What you pay', 'When', 'Amount'], ...f.parts] } as Block] : []),
    ...(f.travel ? [{ t: 'p', text: '**Travel.** The travel cost above is all you pay for our travel. If anything about the trip changes the cost, we agree it with you in writing first.' } as Block] : []),
    { t: 'p', text: f.naira ? '**A fixed price.** This price is in naira, and it won’t change if you say yes by the date above.' : '**Paying.** This price is in United States dollars. You pay by bank transfer.' },
    { t: 'p', text: '**Our whole price.** The total above is all you pay us for this work.' },
    ...(s.audit ? auditRule(f.price) : []),
    costs([['Software', f.tools || 'None. You don’t need to buy any for this work'],
      ...(s.site || s.own ? [[`Web address and hosting${s.own ? '' : ', for the free website'}`, `About ${f.hosting} a year. You pay the company that provides them, not us. If you already have both, there’s nothing new to pay`]] : []),
      ...(s.travel ? [...(f.travel ? [] : [['Our travel', 'Nothing. It’s included']]), ['A room, food or anything else for the day', f.extra ? 'We charge only what’s in the price above. Anything you arrange yourself is yours to pay' : 'We don’t charge for any. Anything you arrange yourself is yours to pay']] : []),
      BANK, ['Anything else', 'Nothing. If you ask for more, we send you a price first, and it starts only when you’ve said yes in writing']]),
    ...(s.site ? [{ t: 'p', text: `**Free website.** This workshop comes with a free website, as a gift from us: one page that says what you do and who it’s for, with a WhatsApp button, your contact details, a place for reviews and one round of changes. It has no price, so it adds nothing to the total. If you’re ever due a refund, the website doesn’t change the amount. You pay for the web address and hosting. We start it after the workshop, and it’s ready by ${f.siteBy}. It’s finished when it opens on your phone, and its WhatsApp button and contact details work. It’s one for each business, so if you also buy a package, it’s the same website and not a second one.` } as Block] : []),
    ...(f.brand ? [branding(f.naira, false)] : []),
    { t: 'p', text: `**Ready by:** ${f.service === 'audit' ? `Report by ${f.ready}, within 10 working days of our first working call` : s.own ? `${f.ready}, if we have your logo, pictures and facts when we start` : s.job || s.kit ? `${f.ready}, if we have what we need from you when we start` : f.ready}.` }, ...(done ? [{ t: 'p', text: `**How we’ll know it’s finished:** ${done}` } as Block] : []), ...(f.service === 'site-full' ? [{ t: 'p', text: '**If you have a free one-page website from us,** this one takes its place.' } as Block] : []), { t: 'p', text: `**Not included:** ${f.not}.${f.brand && s.own ? ' The only logo we make is the one in the free branding, if you get it.' : ''}` },
    { t: 'h2', text: 'If things change' }, s.cancel.length > 1 ? { t: 'ul', items: s.cancel } : { t: 'p', text: s.cancel[0] },
    { t: 'box', title: 'To say yes', lines: [`Press “Yes, go ahead” on this page by **${f.holds}**, and the ${f.parts ? 'first ' : ''}invoice with the bank details comes to you by email. Our Terms of Service, at scalewitholaiya.com/terms, apply to anything this page doesn’t cover.`, ...YOU] },
  ];
}

export const paperKind = (service: string) => (isBuild(service) ? 'proposal' as const : 'quotation' as const);
