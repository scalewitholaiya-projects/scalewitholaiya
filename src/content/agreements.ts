// The agreements. A dental practice has its own, and it is always the same one. Every other business gets a template:
// Ismail takes out the parts a client doesn't need, on the card, before he sends it. A paper that has gone never changes.
import type { Block, Build, Facts } from './papers.ts';
import { CARE_TICK, SHOW, SIGN_LINE, TESTS, careRows } from './papers.ts';
import { rowsFor, wordsFor } from './paper-words.ts';
import { PATHWAYS, type Pathway } from './pathways.ts';

/** One part of an agreement. {§key} becomes its number, {§key.2} a clause in it and {S.key} a schedule. */
export interface Part { key: string; title: string; about: string; clauses: string[]; ticks?: boolean;
  /** Why this one always stays. Without a reason, he can take it out. */
  stays?: string }
export interface Schedule { key: string; title: string; about: string; stays?: string; blocks: Block[] }
/** Which parts he took out for this client. Only the template listens to it. */
export type Cut = readonly string[] | undefined;
const HAS_AI = (service: string) => service !== 'smaller' && service !== 'site-crm';

function partsOf(f: Facts): Part[] {
  const dental = f.path === 'dental', w = wordsFor(f.path), plain = f.service === 'smaller', ai = HAS_AI(f.service), sheet = !f.cut?.includes('tests') || dental;
  const money = f.naira ? 'naira' : 'United States dollars';
  const parts: (Part | false)[] = [
    { key: 'covers', title: 'What this agreement covers', about: 'The work, and which paper comes first', stays: 'It says what the client is buying', clauses: [
      `We’ll do the work in the proposal attached as {S.proposal}. The proposal sets the scope, the limits, the stages, the price and the tests.`,
      'If two documents say different things, this agreement comes first, then the proposal, then the Terms of Service on our website.',
      'The work starts when we’ve both signed, your first payment has arrived, and we have the information and access listed in the proposal. We’ll confirm the start date by email.'] },
    { key: 'we', title: 'What we’ll do', about: 'Care, skill and weekly news', stays: 'It’s our side of the work', clauses: [
      'We’ll work with reasonable care and skill, and tell you each week what’s done and what’s next.',
      'Ismail Olaiya leads the work. If someone else helps us, we stay responsible for what they do, and they must keep your information private too.',
      'We’ll tell you quickly if we find a problem that could change the dates, the price or the result.'] },
    { key: 'you', title: 'What we need from you', about: 'One person who decides, true information and access', stays: 'The dates depend on it', clauses: [
      dental ? 'One person at your practice who can make decisions, and answers to our questions within 3 working days.' : 'One person who can make decisions, and answers to our questions within 3 working days.',
      dental ? (plain ? 'True information about your treatments and prices, and follow-up messages you’ve approved before they’re sent.' : 'True information about your treatments and prices, and answers that one of your dentists has approved.') : plain ? 'Accurate information, and follow-up messages you’ve approved before they’re sent.' : f.service === 'site-crm' ? 'Accurate information, and words you’ve approved before they go out.' : 'Accurate information, and answers you’ve approved for the assistant to use.',
      'Access to the accounts we need, as a team member. Please don’t send us passwords.',
      dental ? 'The right to share with us anything you give us. Please don’t send us patients’ details, photos, X-rays or records. We don’t need them.' : 'The right to share with us anything you give us, including your customers’ details.',
      'If we’re waiting for something from you, the dates move by the same number of days. If we’ve waited 30 days, we may pause the work and agree a new date with you.'] },
    { key: 'price', title: 'Price and payment', about: 'The price, the parts and your own software', stays: 'It’s what the client pays', clauses: [
      ...(f.naira ? ['The price is in naira, and is the amount in the main details. You pay it in the parts shown there.', `We worked out this naira price on ${f.priced}. It stays the same for this agreement.`]
        : ['The price is in United States dollars, and is the amount in the main details. You pay it in the parts shown there.']),
      ...(f.three ? ['We add nothing for paying in parts. The total is the same as paying in two halves, or all at once, and it doesn’t change.'] : []),
      'The price in the main details is our whole price for the work. We won’t add a tax later that we didn’t tell you about, unless the law changes.',
      'If the law makes you hold back tax from a payment, pay us the rest and send us the tax credit note or receipt within 30 days. We’ll count the amount you held back as paid.',
      'If a payment is late, we may pause the work until it arrives. We don’t charge interest or a late fee.',
      'You pay directly for your own software, adverts, call minutes and messages. We won’t sign you up for anything that costs money without your written yes.'] },
    { key: 'changes', title: 'Changes', about: 'How many rounds, and what extra work costs', stays: 'It keeps extra work from starting without a price', clauses: [
      'The proposal includes the number of rounds of changes shown there. A round is one list of changes, sent together.',
      'For anything beyond the proposal, we’ll send a short quotation. We start it only when you say yes in writing.'] },
    { key: 'handover', title: 'Tests and handover', about: 'The client tests it, then gets the keys', stays: 'The last payment depends on the tests', clauses: [
      'The tests are in the proposal. When the system is ready, we’ll tell you, and you’ll have 5 working days to run them. We’ll help.',
      `${sheet ? 'We’ll both write each result on the test sheet in {S.tests}.' : 'You tell us each result by email.'} If a test fails, we’ll fix the problem and you run that test again.`,
      'If we hear nothing within those 5 working days, we’ll remind you in writing. If we still hear nothing 5 working days after the reminder, we’ll treat the tests as passed.',
      'Final handover happens when the tests have passed and your last payment has arrived. We’ll give you control of everything, a written guide and the training in the proposal.'] },
    { key: 'commitment', title: 'Our commitment, and what we can’t promise', about: 'Free fixes for 7 days, and no promised income', stays: 'It’s what you promise, and what you don’t', clauses: [
      'If an agreed part fails its test during the build, or in the 7 days after final handover, we’ll fix it at no extra cost. If the proposal counts the 7 days from the day each department goes live, we use that instead.',
      'This doesn’t cover problems caused by changes that you or someone else made, by another company’s service, or by a new request.',
      w('We don’t promise particular results, sales or income. Those depend on many things we don’t control, including your market, your offer and how you use the system.')] },
    { key: 'stopping', title: 'Stopping early, and refunds', about: 'What is paid or sent back', stays: 'It protects the client’s money and yours', clauses: [
      'You can stop at any time by telling us in writing.', '**Before the work starts,** you get back everything you’ve paid.',
      '**After the work starts,** you pay only for the stages that are finished. The proposal shows each stage and its share of the price. A stage is finished when we’ve given you what the proposal lists for it and told you in writing. We don’t charge for a stage we’re still working on.',
      'If you’ve paid more than the finished stages cost, we’ll refund the difference. If you’ve paid less, you’ll pay the difference.',
      'If we stop for a reason that isn’t your fault, you pay only for finished stages that you can use without the rest. We’ll refund anything else you’ve paid.',
      'If we’ve tried twice to fix a failed test and it still fails, you can ask us to try again, or ask for a fair refund for that part.',
      `We send refunds within 14 days of agreeing the amount, in ${money}, to the way you paid where possible.`, 'Nothing here takes away any refund or other right the law gives you.'] },
    { key: 'own', title: 'Who owns what', about: 'The client owns the system, you keep your methods', stays: 'It says who the finished system belongs to', clauses: [
      dental ? 'Your practice owns its accounts, its information, its patients’ details and its brand, always.' : 'You own your accounts, your information, your customers’ details and your brand, always.',
      'Once you’ve paid for a stage, you own the content and set-up we made only for you in that stage.',
      `We keep the methods, templates and tools we already had, or that we could use for any client. You may keep using the ones inside your system for as long as you like, in your own ${dental ? 'practice' : 'business'}.`] },
    dental && { key: 'patients', title: 'Your patients, and who cares for them', about: 'A dentist decides, and every patient detail stays with the practice', stays: 'It’s the heart of the dental agreement', clauses: [
      'We work with your practice, and not with its patients. The system writes to them in your practice’s name, in words you’ve approved.',
      'Diagnosis, treatment and every piece of dental or medical advice stay with your dentists. Nothing we build gives any.',
      'Your patients’ details stay in your practice’s own accounts. We don’t copy them, keep them or take them away. {S.details} says how.',
      'We build and test with made-up patients only.',
      'You tell us the rules your practice works under, such as the ones for advertising and for writing to patients, and you check our words against them before they’re used. If a rule changes, tell us and we’ll change the words.'] },
    !dental && { key: 'details', title: 'Your customers’ details', about: 'Points to the schedule on personal details', stays: 'The law asks for it when you handle customers’ details', clauses: ['We’ll look after your customers’ details as {S.details} says.'] },
    dental ? { key: 'ai', title: 'How the assistant behaves with a patient', about: 'Approved answers only, and a person for pain or advice', stays: 'It keeps patients safe', clauses: [
      ...(ai ? [] : ['The system in {S.proposal} has no AI assistant. If we agree in writing to add one later, the rest of this section applies to it.']),
      'The assistant uses only the answers you’ve approved. It says that it’s an AI, and passes people to your team when they ask or when it doesn’t know.',
      'It never gives dental or medical advice, never comments on a symptom or a photo, and never promises the result of a treatment.',
      'When someone writes about pain, swelling, bleeding or an injury, it gives no advice. It offers a person, and gives the urgent contact you’ve approved. It isn’t an emergency service.',
      'It won’t give a discount, promise a date or take card details.',
      'AI can still make mistakes. Please have someone at your practice read some of its conversations each week, and tell us if an answer is wrong. You’re responsible for the approved answers being true.'] }
      : { key: 'ai', title: 'How the AI behaves', about: 'Approved answers only, and a person when it doesn’t know', ...(ai && { stays: 'This system has an AI assistant' }), clauses: [
        ...(ai ? [] : ['The system in {S.proposal} has no AI assistant. If we agree in writing to add one later, the rest of this section applies to it.']),
        'The assistant uses only the answers you’ve approved. It says that it’s an AI, and passes people to a person when they ask or when it doesn’t know.',
        'It won’t give a discount, promise a date, take card details, or give medical, legal or financial advice.',
        'AI can still make mistakes. Please read some of its conversations each week, and tell us if an answer is wrong. You’re responsible for the approved answers being true.'] },
    { key: 'private', title: 'Keeping things private', about: 'Each side keeps the other’s information to itself', clauses: [
      'We’ll each keep the other’s private information private, and use it only for this work. This continues after the agreement ends.', 'This doesn’t cover information that’s already public, or that the law makes one of us share.'] },
    { key: 'show', title: 'Showing the work', about: 'The three boxes: name them, show pictures, share results. Without this part you show nothing', ticks: true, clauses: [
      `We’ll show your ${dental ? 'practice' : 'business'} only in the ways you choose here. An empty box means no.${dental ? ' We never show, name or describe a patient.' : ''}`] },
    { key: 'responsibility', title: 'Our responsibility to each other', about: 'The most either side could have to pay', stays: 'It limits what you could ever have to pay', clauses: [
      'As far as the law allows, neither of us is responsible to the other for indirect losses, such as lost profit, or for problems caused by services we don’t control.',
      'As far as the law allows, the most we would have to pay you under this agreement is the price of the work.', 'Nothing here limits any responsibility that the law doesn’t allow us to limit.'] },
    { key: 'serious', title: 'Ending because of a serious problem', about: 'When one side breaks the agreement badly', clauses: [
      'Either of us may end this agreement if the other breaks it seriously and doesn’t put it right within 14 days of being told in writing.',
      'We may also end it if we’re asked to build something that deceives people or breaks the law.',
      'Section {§stopping} says what is paid or refunded. When the agreement ends, we’ll give you everything you’ve paid for and remove our own access to your accounts.'] },
    { key: 'control', title: 'Things nobody can control', about: 'Power cuts, illness and new laws move the dates', clauses: [
      'If something outside our control stops one of us, such as a long power or network failure, illness or a new law, the dates move. If it lasts more than 30 days, either of us may end the agreement, and section {§stopping} applies.'] },
    Boolean(!dental && f.extra) && { key: 'extra', title: 'What else we agreed', about: 'Your own words for this client', stays: 'You wrote this for this client. Empty the box to remove it', clauses: f.extra!.split(/\n+/).map((x) => x.trim()).filter(Boolean) },
    { key: 'disagree', title: 'If we disagree', about: 'Talk first, then mediation, then arbitration', stays: 'It says what happens if talking doesn’t help', clauses: [
      'We’ll talk first, within 14 days of either of us asking.',
      'If that doesn’t settle it, we’ll try mediation in Lagos, and share its cost equally. If mediation hasn’t settled it within 45 days of either of us asking for it, clause {§disagree.3} applies.',
      'All disputes arising out of or in connection with the present contract shall be finally settled under the Rules of Arbitration of the International Chamber of Commerce by one or more arbitrators appointed in accordance with the said Rules.',
      'The place of arbitration is Lagos, Nigeria. The language is English. The laws of the Federal Republic of Nigeria govern this agreement and this section.'] },
    { key: 'general', title: 'General points', about: 'How it can change, and that email counts as writing', stays: 'The signatures and every notice rest on it', clauses: [
      'This agreement and its schedules are the whole agreement between us about this work. We can change it only in writing, with a yes from both of us.',
      'Email counts as writing. Notices go to the emails in the main details.',
      'Neither of us is the other’s employee or partner. Neither of us may pass this agreement to someone else without the other’s written yes.',
      'If one part can’t be enforced, the rest still stands.', 'We may each sign electronically and on separate copies.'] },
  ];
  return parts.filter((p) => p !== false);
}

const table = (rows: string[][], cols = [4.4, 12.4]): Block => ({ t: 'table', cols, head: true, rows });
const p = (text: string): Block => ({ t: 'p', text }), h3 = (text: string): Block => ({ t: 'h3', text }), ul = (items: string[]): Block => ({ t: 'ul', items });
function schedulesOf(f: Facts, first: { no: string; date: string; blocks: Block[] }): Schedule[] {
  const dental = f.path === 'dental', w = wordsFor(f.path), plain = !HAS_AI(f.service);
  return [
    { key: 'proposal', title: 'The proposal', about: 'The work, the limits, the stages and the price', stays: 'It’s the work itself', blocks: [
      p(`This is the proposal ${first.no}, dated ${first.date}. It holds the scope and limits, the stages and their share of the price, the tests, the dates, and what we need from you.`), ...first.blocks] },
    { key: 'tests', title: 'The test sheet', about: 'A page to write each result on. Without it, results come by email', blocks: [
      p(dental ? 'Run each test yourself, as a made-up patient. Write “pass” or “fail” and the date. A failed test is run again after we fix it.' : 'Run each test yourself. Write “pass” or “fail” and the date. A failed test is run again after we fix it.'),
      table([['', 'Test', 'Result', 'Date'], ...TESTS[f.service as Build].map((x, i) => [String(i + 1), w(x), '', ''])], [0.9, 10.7, 2.6, 2.6]),
      table([['All tests passed', 'For us', 'For you'], ['Name', '', ''], ['Signature', '', ''], ['Date', '', '']], [4.2, 6.3, 6.3])] },
    dental ? { key: 'details', title: 'Your patients’ details stay with you', about: 'What the system holds, where, and what we never do', stays: 'It protects patients', blocks: [
      p('Your practice decides why and how its patients’ details are used. They stay in your practice’s own accounts, and you can close our access on any day.'),
      table([['What', 'Details'],
        ['Whose details', 'Your patients, people who enquire, and your staff who use the system'],
        ['What the system holds', 'Names, phone numbers, email addresses, the treatment they asked about, bookings and messages'],
        ['What it must never hold', 'X-rays, photos, records, card numbers or passwords'],
        ['Where they’re kept', `In accounts in your practice’s own name: ${f.holders}`],
        ['What we use to build and test', 'Made-up patients'],
        ['When we can see real details', 'Only inside your accounts, and only while we fix something you asked us to fix'],
        ['When our access ends', 'The work ends 7 days after final handover, or when the last fix reported in that time is finished, or when Monthly Care stops, whichever is latest. We remove our own access that day, unless you’ve done it already'],
        ['Meta’s AI', 'If you use Meta’s AI on your own WhatsApp, that’s your choice. It isn’t part of our service']]),
      h3('We will:'),
      ul(['leave your patients’ details where they are, and never copy them, keep them, sell them or use them for marketing or to train an AI model;', 'let only the people doing this work into your accounts, each with their own sign-in and two-step sign-in where it’s offered;',
        'ask you before a new service handles your patients’ details, and tell you which country it keeps them in, so you can say no;', 'tell you within 24 hours if we learn that details were lost or seen by the wrong person, and help you report it;',
        'help you when a patient asks to see, correct or delete their details;', 'follow the data protection law we work under, and the instructions you give us about the law where your practice is;', 'answer fair questions about how we do all this, and show you our records.']),
      h3('You will:'),
      ul(['have a lawful reason to hold the details, and each patient’s permission before any marketing message;', plain ? 'tell your patients, in your privacy notice, who handles their details;' : 'tell your patients, in your privacy notice, that an AI assistant may answer them and who handles their details;',
        'choose services that the health and privacy rules where you are allow. We’ll show you what each one does;', 'send us counts and examples with the names taken out, and never a patient’s details.'])] }
      : { key: 'details', title: 'Looking after your customers’ details', about: 'Who holds customers’ details, for how long, and what each side does', stays: 'The law asks for it when you handle customers’ details', blocks: [
        p('This follows the Nigeria Data Protection Act 2023. You decide why and how your customers’ details are used, so you’re the “controller”. We handle them only for you, so we’re the “processor”.'),
        table([['What', 'Details'],
          ['Whose details', 'Your customers, people who enquire, and your staff who use the system'],
          ['Which details', 'Names, phone numbers, email addresses, enquiries, bookings and messages'],
          ['Why', 'To answer enquiries, follow them up, book appointments and test the system'],
          ['Services that hold them', `${f.holders}. The accounts are in your own name`],
          ['When the work ends', 'The work ends 7 days after final handover, or when the last fix reported in that time is finished, or when Monthly Care stops, whichever is latest'],
          ['How long', 'Until the work ends, plus up to 30 days. After that, only you hold them'],
          ['Meta’s AI', 'If you use Meta’s AI on your own WhatsApp, that’s your choice. It isn’t part of our service']]),
        h3('We will:'),
        ul(['use the details only as you tell us in writing, and never for our own marketing or to train an AI model;', 'let only the people doing this work see them, and make sure those people keep them private;', 'protect them with sensible security, such as two-step sign-in and separate accounts;',
          'ask you before a new service or person handles them, and give you a chance to say no;', 'send them outside Nigeria only with a safeguard the law accepts;', 'help you when someone asks to see, correct or delete their details;', 'tell you within 24 hours if we learn that details were lost or seen by the wrong person, and help you report it;',
          'delete or return them within 30 days of the work ending, and tell you when it’s done;', 'answer fair questions about how we do all this, and show you our records.']),
        h3('You will:'),
        ul(['have a lawful reason to hold the details, and permission for any marketing messages;', plain ? 'tell your customers, in your privacy notice, who handles their details;' : 'tell your customers, in your privacy notice, that an AI assistant may answer them and who handles their details;', 'send us only what the work needs, and never card numbers, passwords or health details.'])] },
    { key: 'care', title: 'Monthly Care', about: f.care ? 'The plan you’re offering them' : 'The terms, for the day they want Monthly Care. It isn’t offered now', ...(f.care && { stays: 'You’re offering Monthly Care in this agreement' }), blocks: [
      ...(f.care ? [p('This part applies only if the box is ticked:'), { t: 'ticks', items: [CARE_TICK] } as Block] : [p('This part applies only if Monthly Care is chosen. It isn’t chosen now.')]),
      table([['Point', 'What we agree'], ...rowsFor(f.path, careRows(f))])] },
  ];
}

/** What stays in this agreement, after his choices. Nothing that has a reason to stay can go, and nothing leaves the dental one. */
const keep = (f: Facts) => (x: { key: string; stays?: string }) => f.path === 'dental' || Boolean(x.stays) || !f.cut?.includes(x.key);

/** The service agreement for a build, with the proposal inside it as its first schedule. */
export function agreement(f: Facts, first: { no: string; date: string; blocks: Block[] }): Block[] {
  const dental = f.path === 'dental', parts = partsOf(f).filter(keep(f)), schedules = schedulesOf(f, first).filter(keep(f)), sets = (key: string) => `Schedule ${schedules.findIndex((s) => s.key === key) + 1}`;
  const ref = (text: string) => text.replace(/\{§(\w+)(\.\d+)?\}/g, (_, key: string, clause = '') => `${parts.findIndex((x) => x.key === key) + 1}${clause}`).replace(/\{S\.(\w+)\}/g, (_, key: string) => sets(key));
  return [
    { t: 'p', text: dental ? 'In this agreement, “we” and “us” mean Scale with Olaiya Limited. “You” and “your practice” mean the dental practice named below.' : 'In this agreement, “we” and “us” mean Scale with Olaiya Limited. “You” means the client named below.' },
    { t: 'table', cols: [4.2, 12.6], head: true, rows: [['The main details', ''],
      ['Date', 'The day the last of us signs, shown under Signatures'],
      ['Us', 'Scale with Olaiya Limited, registered in Nigeria (RC 8910856)\nLagos, Nigeria'],
      [dental ? 'You, the practice' : 'You', `${f.client.legal}${f.client.rc ? `, ${f.client.rc}` : ''}\n${f.client.address}`],
      ['The work', `${f.serviceName}, as set out in the proposal dated ${first.date} (${sets('proposal')})`],
      ['Price', `${f.offer ? `${f.offer.list}, less ${f.offer.saved} (${f.offer.why}), so ${f.total}` : f.off ? `${f.total}, less ${f.off} already paid for the audit, so ${f.left}` : f.total}. This is our whole price for the work`],
      ['Payments', f.parts.map(([, when, amount]) => `${amount} ${when.charAt(0).toLowerCase()}${when.slice(1)}`).join('\n')],
      ['Planned dates', `Start on ${f.start}. Handover by ${f.handover}`],
      ['Who decides for you', `${f.client.signer}, ${f.client.role}`],
      ['Emails for notices', `Us: info@scalewitholaiya.com\nYou: ${f.client.email}`]] },
    ...parts.flatMap((x, i): Block[] => [{ t: 'h2', text: `${i + 1}. ${x.title}` }, ...x.clauses.map((c, n): Block => ({ t: 'cl', n: `${i + 1}.${n + 1}`, text: ref(c) })), ...(x.ticks ? [{ t: 'ticks', items: showTicks(f.path) } as Block] : [])]),
    { t: 'h2', text: 'Signatures' }, { t: 'p', text: SIGN_LINE }, { t: 'sign' },
    ...schedules.flatMap((s, i): Block[] => [{ t: 'h1', text: `Schedule ${i + 1}. ${s.title}`, page: true }, ...s.blocks]),
  ];
}
export const showTicks = (path?: Pathway) => SHOW.map((x) => ({ ...x, text: wordsFor(path)(x.text) }));
/** The name on the first page. */
export const agreementTitle = (path?: Pathway) => (path === 'dental' ? 'Dental agreement' : 'Service agreement');

export interface Choice { key: string; title: string; about: string; stays?: string; out: boolean }
/** Every part of this client's agreement, for the switches on the card and the page where he reads them. */
export function choices(f: Facts): Choice[] {
  const one = (x: Part | Schedule): Choice => ({ key: x.key, title: x.title, about: x.about, ...(x.stays && { stays: x.stays }), out: !keep(f)(x) });
  return [...partsOf(f), ...schedulesOf(f, { no: '', date: '', blocks: [] })].map(one);
}

// ---------- the free audit, for the first dental practices ----------

export interface FreeFacts { no: string; date: string; client: Facts['client']; holds: string; ready: string; what: [string, string][]; not: string }
/** What a practice can add to its yes. Both are theirs to leave empty. */
export const FREE_TICKS = [
  { key: 'name', text: 'You may use our practice’s name with our review and our numbers. Without this, you call us “a dental practice” and the country' },
  { key: 'video', text: 'We’re happy to record our review on video' },
];
export const REVIEW_DAYS = 7;
/** A free audit in exchange for an honest review and the results as numbers. Ismail signs it first, and nobody pays anything. */
export function freeAudit(f: FreeFacts): Block[] {
  const parts: [string, string[]][] = [
    ['What you get', [`The Lost Patient Audit, the same one other practices pay for. It shows you where your braces, aligner and implant patients slip away, what it costs you, and what to fix first.`, `Your report is ready by ${f.ready}, within 10 working days of our first working call.`, `Not included: ${f.not}.`]],
    ['What it costs', ['Nothing. You never get an invoice for it, and a yes to it isn’t a yes to anything else. You don’t have to buy anything after it.', 'Because you pay nothing, the money-back guarantee on the paid audit and its credit towards later work don’t apply.']],
    ['What we need to do it', ['Answers to our questions, ten recent enquiries with the names taken out, and someone who can decide on both working calls.', 'If something is still missing 30 days after our first working call, we write the report from what we have.']],
    ['What we ask in return', [`**An honest review, within ${REVIEW_DAYS} days of the call where we go through the report.** Good or bad, in your own words. It doesn’t have to praise us, and the audit doesn’t depend on what you say.`, '**Your results, as numbers.** You let us share what the audit found, such as how many enquiries went quiet in a month and what that was worth.', 'Wherever we show the review or the numbers, we say that the audit was free.']],
    ['You see it before anyone else', ['We send you the exact words, numbers, pictures and video before we publish anything. Nothing goes out until you’ve said yes to them in writing.', 'You can take that yes back on any day. We take it down from our website and our own pages within a week.']],
    ['Your patients', ['We never show, name or describe a patient. Your patients’ names and details stay with you, and we don’t need them.', 'We send one message to each of your channels the way a patient would, and we tell you before we do.']],
    ['Stopping', ['Either of us can stop at any time by telling the other in writing. If we stop before your report is ready, you owe us no review. If you stop, you owe us nothing.', 'If you’ve had the report and can’t give a review after all, tell us. You never have to pay for the audit.']],
    ['The rest', ['We’ll work with reasonable care and skill, and keep what you tell us private. We don’t promise new patients or more income.', 'Our Terms of Service, at scalewitholaiya.com/terms, apply to anything this page doesn’t cover. Email counts as writing.']],
  ];
  return [
    { t: 'p', text: 'A short agreement between Scale with Olaiya Limited (“we” and “us”) and the dental practice named here (“you”).' },
    { t: 'table', cols: [4.2, 12.6], rows: [['Us', 'Scale with Olaiya Limited (RC 8910856)'], ['You', `${f.client.legal}${f.client.rc ? `, ${f.client.rc}` : ''}\n${f.client.address}`], ['Who signs for you', `${f.client.signer}, ${f.client.role}`], ['Date', 'The day the last of us signs, shown under Signatures'], ['Price', 'Free'], ['Please sign by', f.holds], ['Emails', `Us: info@scalewitholaiya.com\nYou: ${f.client.email}`]] },
    ...parts.flatMap(([title, clauses], i): Block[] => [{ t: 'h2', text: `${i + 1}. ${title}` }, ...clauses.map((text, n): Block => ({ t: 'cl', n: `${i + 1}.${n + 1}`, text })), ...(i === 0 ? [{ t: 'table', cols: [5.6, 11.2], head: true, rows: [['What you get', 'Limit'], ...f.what] } as Block] : []), ...(i === 4 ? [{ t: 'ticks', items: FREE_TICKS } as Block] : [])]),
    { t: 'h2', text: 'Signatures' }, { t: 'p', text: FREE_SIGN }, { t: 'sign' },
  ];
}
export const FREE_SIGN = 'By signing, we each agree to this page, and confirm we’re allowed to sign.';
export const whose = (path?: Pathway) => (path ? PATHWAYS[path] : 'Pathway not set');
