// Every question and every word the offer builder says. Rules live in model.ts.
// Question IDs match the brief (Q01, M01, V01 and so on), in small letters.
import { BELIEFS, EASIER, FASTER, TRADES, findTrade, packOf } from './trades.v1.ts';
export const COPY_VERSION = '2.0';

export type V = string | string[];
export type Row = Record<string, V>;

export const COPY = {
  brand: 'Scale with Olaiya',
  toolName: 'Offer builder',
  headline: ['Would your ideal customer', 'know why to choose you?'],
  intro: 'Bring what you sell, even if it’s only one line. We’ll help you build it into an offer that people find hard to refuse: a new promise, a new name, bonuses, a fair guarantee, and words ready to send.',
  whatIsOffer: 'Your “offer” is what you tell people they’ll get, what it costs, and what to do next.',
  reassurance: 'It’s free. Tell us your name and email to start. Your answers stay on this page.',
  refreshWarning: 'If you refresh or close this page, your answers are cleared.',
  sampleLabel: 'This is a made-up example. It is not a real business.',
  caption: 'Working checks based on your answers. Not a prediction of sales.',
  notLegal: 'The checks help you avoid common mistakes in the UK, US and EU rules on selling. They are not legal advice.',
  diy: 'Happy to do it yourself? Save your offer and show it to five people this week.',
};

export interface Option { value: string; label: string; note?: string; /** Only offered when it fits what they sell. */ only?: (a: Row) => boolean }
export interface Sub { id: string; label: string; type: 'text' | 'num' | 'date' | 'datetime' | 'pick'; options?: Option[]; show?: (a: Row) => boolean; list?: string }
export interface Field {
  id: string;
  ask: string;
  help?: string;
  mark?: string;
  kind: 'text' | 'long' | 'pick' | 'many' | 'group' | 'personal' | 'duties' | 'idea' | 'story' | 'facts' | 'crowd' | 'ladder' | 'worth' | 'problems' | 'ideas' | 'mix' | 'bonus' | 'names';
  options?: Option[];
  /** Choices that clear all the others. */
  alone?: string[];
  parts?: Sub[];
  max?: number;
  show?: (a: Row) => boolean;
  /** What a great answer looks like. Shown while they fill in their own. */
  great?: string[];
  /** What we say back as soon as they choose. */
  says?: Record<string, string>;
  /** Tap one to start from it. */
  suggest?: (a: Row) => readonly string[];
  /** For an explanation: two pictures in words, side by side, then what to take from it. */
  versus?: [string, string[]][];
  moral?: string;
  /** May appear on the customer's page. Everything else is private. */
  open?: boolean;
}
const o = (value: string, label: string, note?: string): Option => ({ value, label, note });
const pick = (id: string, mark: string, ask: string, options: Option[], more: Partial<Field> = {}): Field => ({ id, mark, ask, kind: 'pick', options, ...more });
const many = (id: string, mark: string, ask: string, options: Option[], more: Partial<Field> = {}): Field => ({ id, mark, ask, kind: 'many', options, ...more });
const text = (id: string, ask: string, help = '', more: Partial<Field> = {}): Field => ({ id, ask, help, kind: 'text', max: 160, ...more });
const long = (id: string, ask: string, help = '', more: Partial<Field> = {}): Field => ({ id, ask, help, kind: 'long', max: 600, ...more });
const group = (id: string, mark: string, ask: string, parts: Sub[], more: Partial<Field> = {}): Field => ({ id, mark, ask, kind: 'group', parts, ...more });
const num = (id: string, label: string, show?: Sub['show']): Sub => ({ id, label, type: 'num', show });
const word = (id: string, label: string, show?: Sub['show']): Sub => ({ id, label, type: 'text', show });
const story = (id: string, mark: string, ask: string, versus: [string, string[]][], moral: string, more: Partial<Field> = {}): Field => ({ id, mark, ask, kind: 'story', versus, moral, ...more });
const YES_NO = [o('yes', 'Yes'), o('no', 'No'), o('unsure', 'I’m not sure')];
const is = (id: string, ...values: string[]) => (a: Row) => values.includes(String(a[id] ?? ''));
export const has = (a: Row, id: string, ...values: string[]) => Array.isArray(a[id]) && (a[id] as string[]).some((v) => values.includes(v));

export const TIME_UNITS = [o('hours', 'hours'), o('working days', 'working days', 'Monday to Friday'), o('calendar days', 'days', 'weekends count too'), o('weeks', 'weeks')];
const when = (key: string): Sub[] => [num(`${key}N`, 'How many?'), { id: `${key}U`, label: 'Hours, days or weeks?', type: 'pick', options: TIME_UNITS }];
export const PRICE_UNITS = [o('project', 'project'), o('job', 'job'), o('event', 'event'), o('item', 'item'), o('session', 'session'), o('hour', 'hour'), o('person', 'person'), o('setup', 'setup'), o('week', 'week'), o('month', 'month'), o('year', 'year')];
export const START = [o('ready', 'When you have everything you need from them'), o('agreed', 'On a start date you both agree'), o('paid', 'When they pay'), o('order', 'When they order')];
export const START_WORDS: Record<string, string> = { ready: 'getting everything we need from you', agreed: 'the agreed start date', paid: 'your payment', order: 'your order' };

export const STALLS = [
  o('few', 'Not enough of the right people ask'), o('late', 'We reply too late'), o('hesitate', 'People go quiet after they hear the price'),
  o('discount', 'People always want a discount'), o('disappointed', 'Some customers are not happy after buying'), o('unsure', 'I’m not sure'),
];
/** What to check first for each place sales get stuck. An offer may not be the problem. */
export const STALL_ADVICE: Record<string, { ask: string; test: string }> = {
  few: { ask: 'Can the right people find you, and see that this is for them?', test: 'Put the same clear promise in one place your customers already look. Count the good replies.' },
  late: { ask: 'How many people waited longer than you promised?', test: 'Put one person in charge of replies, with a reminder, before you pay for more adverts.' },
  hesitate: { ask: 'Can people explain what changes for them, and why they trust you?', test: 'Use the new offer with similar customers, and see what they ask.' },
  discount: { ask: 'Are they comparing you with something smaller or slower?', test: 'Show what’s included next to a smaller option.' },
  disappointed: { ask: 'Which promise do you miss most often?', test: 'Promise less, or fix that step, before you look for more customers.' },
  unsure: { ask: 'At which point do you lose the most good customers?', test: 'Write down what happened with your next ten, including the ones who went quiet.' },
};

export const TRIGGERS = [
  o('busy', 'They had too much work'), o('deadline', 'A deadline was coming'), o('mistake', 'Something went wrong'), o('team', 'Someone joined or left'),
  o('missed', 'They missed a chance'), o('other', 'Something else'), o('unsure', 'I’m not sure'),
];
export const TRIGGER_WORDS: Record<string, string> = { busy: 'who have too much on', deadline: 'with a deadline coming up', mistake: 'who want to stop the same mistake happening again', team: 'whose team has just changed', missed: 'who don’t want to miss another chance' };
export const FEELINGS = [
  o('control', 'They feel in control'), o('respect', 'They feel respected'), o('worry', 'They stop worrying'), o('time', 'They get their own time back'),
  o('sure', 'They feel sure about a decision'), o('proud', 'They feel proud of the work'), o('letdown', 'They stop letting people down'), o('other', 'Something else'), o('unsure', 'I’m not sure'),
];
/** A first idea for one human moment. The visitor keeps it, changes it or leaves it out. */
export const MOMENTS: Record<string, string> = {
  control: 'Finish the day knowing where everything stands.', respect: 'Walk into the room knowing people take you seriously.', worry: 'Go to bed without going over it again in your head.',
  time: 'Close the laptop and have your evening back.', sure: 'Make the decision once, and feel sure about it.', proud: 'Show people the work and feel proud of it.', letdown: 'Look people in the eye, knowing you did what you said.',
};
export const HESITATIONS = [
  o('trust', 'Will it really work?'), o('price', 'It costs too much'), o('time', 'It takes too long'), o('effort', 'It’s too much work for them'),
  o('risk', 'What if it goes wrong?'), o('comparison', 'They can’t tell you apart from others'), o('other', 'Something else'), o('unsure', 'I’m not sure'),
];
export const DUTIES = [
  o('nothing', 'Nothing. They just buy it'), o('answer', 'Answer a few questions'), o('send', 'Send you things', 'files, photos, a list'), o('access', 'Give you a login, a key or a way in'),
  o('approve', 'Say yes to the work'), o('attend', 'Come to a meeting or session'), o('ongoing', 'Keep doing some work themselves'), o('unsure', 'I’m not sure'),
];
export const DUTY_WORDS: Record<string, string> = { answer: 'answers to a few questions', send: 'the files or details we ask for', access: 'the access we need', approve: 'one person to approve the work', attend: 'time for a session with us', ongoing: 'some work of your own along the way' };
/** Only the buyer can do these, so nobody else can take them over. */
export const MUST_KEEP = ['access', 'approve'];
export const EXCLUDES = [
  o('rounds', 'Extra rounds of changes'), o('support', 'Ongoing support'), o('materials', 'Materials'), o('users', 'More people or users'), o('custom', 'Special one-off work'),
  o('other', 'Something else'), o('none', 'Nothing. It’s all included'), o('unsure', 'I’m not sure'),
];
export const EXCLUDE_WORDS: Record<string, string> = { rounds: 'extra rounds of changes', support: 'ongoing support', materials: 'materials', users: 'extra people or users', custom: 'special one-off work' };
export const NEXT = [o('quote', 'Ask for a price'), o('demo', 'See how it works first'), o('discuss', 'Send you a message'), o('call', 'Arrange a call'), o('order', 'Place an order')];
export const NEXT_WORDS: Record<string, string> = { quote: 'ask for your price', demo: 'see how it works', discuss: 'talk it through', call: 'arrange a call', order: 'place your order' };
export const PAY = [o('before', 'All of it before you start'), o('half', 'Half at the start, half at the end'), o('after', 'All of it at the end'), o('period', 'At the start of each month or period'), o('agreed', 'We agree it before starting')];
export const PAY_WORDS: Record<string, string> = { before: 'Payment is due before we start.', half: 'Half is due at the start and half at the end.', after: 'Payment is due when the work is finished.', period: 'Payment is due at the start of each period.', agreed: 'We agree when you pay before any work starts.' };

/** What the owner does if something goes wrong. Each one says when it fits. */
const sells = (a: Row) => a.kindOf === 'product' || a.kindOf === 'both';
export const PLEDGES: Option[] = [
  o('fix', 'Put it right for free', 'good for most services'), o('repeat', 'Do it again for free', 'good for work you can repeat'), { ...o('swap', 'Swap it for another one', 'good for things people buy'), only: sells },
  o('more', 'Give them something extra for free', 'good when results take time'), o('credit', 'Give some money back'), o('timing', 'Give money back if it’s late', 'good when speed matters'),
  o('full', 'Give all their money back', 'only if things rarely go wrong'), o('double', 'Give back twice what they paid', 'very bold. Only if it almost never happens'),
];
/** Promises that don't wait for something to go wrong. */
export const SAFETY: Option[] = [
  o('try', 'They try it first, and pay only if they want to carry on', 'good for things people use every week'), { ...o('lock', 'Their price stays the same for as long as they stay', 'good if they pay you every month'), only: (a) => a.q16 === 'recurring' },
  { ...o('life', 'If it ever breaks in normal use, you repair or replace it', 'good for things that are made to last'), only: sells },
];
export const LIMITS = [o('starts', 'New customers each week or month'), o('total', 'How many customers we can look after at once'), o('class', 'Places in a group or class'), o('stock', 'How many we have'), o('extra', 'One of the bonuses')];
export const DATES = [o('group', 'A group or class starts'), o('season', 'A season or event is coming'), o('bonus', 'A bonus goes away'), o('fee', 'The price really changes'), o('shrink', 'The longer they wait, the less they get', 'like joining a course late'), o('window', 'Someone else’s deadline')];

/** How many say yes is the best clue to whether the price is right. */
export const YES_RATE = [o('8', 'Eight or more'), o('5', 'Five to seven'), o('3', 'Three or four'), o('0', 'Two or fewer'), o('unsure', 'I’m not sure')];
export const YES_SAYS: Record<string, string> = {
  8: 'Nearly everyone says yes. That feels good, and it often means your price is low. Try about a tenth more with your next five customers. If they still say yes, stay there.',
  5: 'That’s healthy. Leave the price for now. Add something they’d love, then try a little more.',
  3: 'Your price is probably about right. Keep it, and make it clearer what they get.',
  0: 'Price may not be the real problem, so don’t cut it yet. Check who’s asking, and whether they can tell what makes you different.',
  unsure: 'Count your next ten. Write down yes or no, and the reason they gave. It takes a minute, and it’s worth more than a guess.',
};

/** One idea for each worry, and the line it could add to the offer. */
export const IDEAS: Record<string, { idea: string; line: string }> = {
  trust: { idea: 'Show them a sample before they buy, such as photos of your last job.', line: 'A sample to look at before you decide' },
  price: { idea: 'Give them a clear list of what is and isn’t included.', line: 'A clear list of what is and isn’t included' },
  time: { idea: 'Give them a simple schedule, so they see each step coming.', line: 'A simple schedule showing each step' },
  effort: { idea: 'Ask for everything at once, on a short checklist.', line: 'A short checklist at the start, so you’re not asked twice' },
  risk: { idea: 'Write down what you check before you hand over.', line: 'A written list of what we check before handover' },
  comparison: { idea: 'Draw how things work before and after you.', line: 'A simple picture of how things work before and after' },
  other: { idea: 'Ask one past customer what nearly stopped them buying.', line: '' },
  unsure: { idea: 'Ask one past customer what nearly stopped them buying.', line: '' },
};
/** Honest ways to build trust when there are no customer stories yet. */
export const LADDER = [
  o('sample', 'A sample made with made-up details'), o('process', 'A short walk through how you work'), o('paidstep', 'A small first step they pay for'),
  o('checks', 'A list of what you check before you hand over'), o('qualification', 'Your training, or your years doing this exact work'), o('none', 'None of these'),
];

export interface Screen { id: string; tab: string; title: string; intro: string; scene: string; fields: Field[] }
const service = (a: Row) => a.kindOf !== 'product', product = (a: Row) => a.kindOf === 'product' || a.kindOf === 'both';
const trade = (a: Row) => packOf(a) ?? findTrade('other')!;
const priceKnown = (a: Row) => ['fixed', 'from', 'range', 'recurring'].includes(String(a.q16 ?? ''));
export const SCREENS: Screen[] = [
  { id: 'sell', tab: 'What you sell', title: 'What do you sell today?', intro: 'Paste the words you send to customers. One sentence is enough.', scene: 'paste', fields: [
    long('q01', 'Paste the offer you send to customers', 'For example, “We clean homes in Leeds, from £60 a visit.” One line is fine, even if it’s vague. Leave out names and private details.', { mark: 'M1', max: 2000 }),
    text('label', 'What do you call it, in a few words?', 'Plain words are best here. We’ll work on the name later. For example, “Weekly home cleaning”.', { mark: 'S4', max: 80, open: true, great: ['“Weekly home cleaning”, not “cleaning solutions”', '“Birthday cakes”, not “bakery services”', '“Driving lessons”, not “driver education”'] }),
    pick('kindOf', 'O1', 'Is it a service or a product?', [o('service', 'A service', 'you do something for them, like a haircut'), o('product', 'A product', 'they get a thing, like a pair of shoes'), o('both', 'Both', 'like a birthday cake you also deliver and set up')]),
    pick('trade', 'M3', 'Which one is closest to what you do?', TRADES.map((t) => o(t.id, t.label, t.note)), { help: 'We use this to show you examples and ideas that fit your kind of business.' }),
    pick('where', 'M2', 'Where does it happen?', [o('theirs', 'We go to them'), o('ours', 'They come to us'), o('online', 'Online or by phone'), o('mix', 'It depends')], { show: (a) => a.kindOf === 'service' || a.kindOf === 'both', open: true }),
    pick('made', 'O1', 'Is it ready to go, or do you make it when they order?', [o('ready', 'Ready to go'), o('order', 'Made when they order')], { show: product, open: true }),
    pick('gets', 'D2', 'How do they get it?', [o('door', 'We bring or send it to them'), o('collect', 'They pick it up'), o('download', 'They get it on their phone or computer')], { show: product, open: true }),
    group('deliv', 'D4', 'How long until it’s in their hands?', when('deliv'), { show: (a) => product(a) && a.gets === 'door', help: 'Count from the moment they order. Use a time you can keep even in a bad week.', open: true }),
    pick('q02', 'O3', 'Where do sales usually get stuck?', STALLS),
  ] },
  { id: 'buyer', tab: 'Who it’s for', title: 'Who needs this most?', intro: 'When you speak to one kind of person, that person listens.', scene: 'who', fields: [
    text('q03', 'Think of a customer you’d happily serve again. What kind of person or team were they?', 'No names. Think of who they are, and what they’re going through.', { mark: 'D2', max: 100, open: true, suggest: (a) => trade(a).parts, great: ['“Working parents who spend their weekend cleaning”, not “families”', '“Brides who want to look like themselves on the day”, not “women”', '“Shop owners who are behind on their books”, not “businesses”'] }),
    pick('q04', 'S3', 'What had just happened that made them look for help?', TRIGGERS),
    text('q04x', 'What happened, in your own words?', 'You can skip this. Only you see it. For example, “The last cleaner didn’t turn up, and guests were coming.”', { mark: 'M1', show: (a) => !!a.q04 && a.q04 !== 'unsure' }),
    pick('q05', 'M4', 'Has someone like this paid you before?', [o('several', 'Yes, more than once'), o('once', 'Yes, once'), o('enquiries', 'They asked, but didn’t buy'), o('none', 'Not yet')]),
  ] },
  { id: 'change', tab: 'What gets better', title: 'What gets better for them?', intro: 'People don’t buy the work. They buy what their life looks like after it.', scene: 'after', fields: [
    text('q06', 'After you help them, what can they see, do or stop doing?', 'Finish this sentence: “Now they can…” Say something you could film with a phone.', { mark: 'D1', max: 200, open: true, suggest: (a) => trade(a).outcomes, great: ['A cleaner: “come home on Friday to a clean house, and keep the whole weekend”', 'A caterer: “enjoy their own party, instead of hiding in the kitchen”', 'A shoe shop: “open the box, put them on, and they just fit”'] }),
    pick('q07', 'C4', 'Why does that matter to them as a person?', FEELINGS),
    { id: 'personal', kind: 'personal', mark: 'C1', ask: 'Would your customer say it this way?', help: 'One small moment from their day makes your offer feel real. Change the words, or leave it out.', max: 160, open: true },
    pick('q08', 'D4', 'What would show them it worked?', [o('item', 'A finished thing they can see'), o('task', 'Something they can now do'), o('errors', 'Fewer mistakes'), o('time', 'Less time spent'), o('measured', 'A number that changed'), o('unsure', 'I’m not sure')]),
    text('q08x', 'What exactly would they check?', 'You can skip this. Customers will see it. For example, “Every room on the list is clean.”', { mark: 'O1', open: true, show: (a) => !!a.q08 && a.q08 !== 'unsure' }),
  ] },
  { id: 'price', tab: 'What’s included', title: 'What do they get, and what do you charge?', intro: 'After this, you see your first draft.', scene: 'clear', fields: [
    group('q14', 'O1', 'What’s included in your price today?', [word('item1', 'First thing they get'), word('item2', 'Second thing'), word('item3', 'Third thing')], { help: 'Up to three things. You only need one. We’ll add stronger ones together later.', open: true, great: ['A cleaner: “A full clean of up to four rooms, every Friday”', 'A caterer: “Hot food for thirty guests, with plates and serving”', 'A driving teacher: “Ten one-hour lessons, picked up from your home”'] }),
    pick('q16', 'S4', 'How do you charge?', [o('fixed', 'One set price'), o('from', 'A “from” price', 'your lowest'), o('range', 'Between two prices'), o('recurring', 'A price every week, month or year'), o('quote', 'I look at the job first, then give a price'), o('undecided', 'I haven’t decided')]),
    group('money', 'M4', 'How much?', [
      { id: 'currency', label: 'Which money?', type: 'text', list: 'NGN,USD,GBP,EUR,GHS,KES,ZAR,INR,CAD,AUD' }, num('price', 'Price'), num('priceTo', 'Up to', is('q16', 'range')),
      { id: 'unit', label: 'For each…', type: 'pick', options: PRICE_UNITS },
    ], { help: 'Use three letters for the money, such as NGN, GBP or USD.', show: priceKnown, open: true }),
    pick('q16from', 'S4', 'Does everyone pay that same price?', [o('same', 'Yes, everyone pays the same'), o('yes', 'No, it’s my lowest price')], { show: is('q16', 'recurring'), open: true }),
    text('base', 'What does your lowest price cover?', 'For example, “a home with up to 3 bedrooms”.', { mark: 'O1', show: (a) => a.q16 === 'from' || (a.q16 === 'recurring' && a.q16from === 'yes'), open: true }),
    group('term', 'D4', 'What do they sign up to?', [num('minTerm', 'Fewest months, weeks or years they must stay (0 if none)')], { show: is('q16', 'recurring'), open: true }),
    group('setupFee', 'S4', 'Do they pay anything extra to get set up?', [{ id: 'setup', label: 'Set-up charge', type: 'pick', options: YES_NO }, num('setupPrice', 'How much?', is('setup', 'yes'))], { show: (a) => is('q16', 'recurring')(a) || is('setup', 'yes')(a), open: true }),
    pick('quoteOk', 'A3', 'May we say this on your offer: “We look at what you need, then send you a written price before any work starts”?', [o('yes', 'Yes, that’s what we do'), o('no', 'No, leave it out')], { show: is('q16', 'quote', 'undecided'), open: true }),
  ] },
  { id: 'market', tab: 'Your crowd', title: 'Is your crowd hungry?', intro: 'A plain sandwich sells out next to a hungry crowd. A perfect one sits there if nobody’s hungry. So look at the crowd first.', scene: 'crowd', fields: [
    { id: 'facts', kind: 'facts', mark: 'M3', ask: 'What’s happening in your market' },
    { id: 'crowd', kind: 'crowd', mark: 'O4', ask: 'Four quick checks on your crowd' },
    pick('core', 'C4', 'Which of these does your work help most?', [o('health', 'Their health', 'their body, looks or peace of mind'), o('wealth', 'Their money or work'), o('relationships', 'Their love or family life'), o('none', 'None of these')], { help: 'People have always paid the most for these three.' }),
    { id: 'niche', kind: 'ladder', mark: 'D2', ask: 'Could you help a clearer kind of person?', help: 'You can skip this. Add one more detail about them, such as a place, a time or a problem.', max: 120, open: true },
    story('roads', 'S4', 'Two ways to win customers', [['The cheapest', ['You cut your price to win. So does the shop next door.', 'Now you rush, because each job pays so little.', 'Customers don’t value it much, and leave for someone cheaper.']], ['The one worth paying for', ['You add what people love, and charge a fair price for it.', 'Now you have the time and money to do it really well.', 'Customers take it seriously, get more from it, and tell friends.']]], 'Being cheap is easy to copy. Being the obvious choice isn’t. So before you lower your price, ask, “What could I add that they’d love, and that costs me little?”'),
    story('stay', 'D4', 'Why people stop paying each month', [['It goes quiet', ['Month one is exciting. By month four, nothing is new.', 'They look at the bill and think, “Do I still need this?”']], ['It stays alive', ['Every month, there’s one small new thing to enjoy.', 'You show them what got done, so they see what they’re paying for.']]], 'People stay while it feels worth more than it costs. So plan one small, new, good thing for every month.', { show: is('q16', 'recurring') }),
    pick('yesRate', 'O4', 'Of the last ten people who heard your price, how many said yes?', YES_RATE, { help: 'A rough guess is fine. Only you see it.', says: YES_SAYS, show: priceKnown }),
    { id: 'worth', kind: 'worth', mark: 'S4', ask: 'Are you charging what it’s worth?', parts: [num('worthCost', 'If they did nothing for a year, what would it cost them?'), num('worthPaid', 'How much does one customer pay you in a year?')], show: priceKnown },
  ] },
  { id: 'problems', tab: 'What stops them', title: 'What are they tired of?', intro: 'People don’t buy because they like you. They buy because something hurts, and you make it stop. Every worry you find here becomes part of your offer.', scene: 'deep', fields: [
    { id: 'problems', kind: 'problems', mark: 'C2', ask: 'Which of these do your customers say, or think?', help: 'Tick every one you’ve really seen or heard. The more worries you find, the more you can solve.', open: true },
    text('myPain', 'What else are they tired of?', 'You can skip this. Finish the sentence “They’re tired of…”. For example, “a cleaner who doesn’t turn up”. Customers may see it.', { mark: 'M1', max: 90, open: true }),
    text('evenIf', 'Why might they think, “This won’t work for me”?', 'You can skip this. Finish the sentence “…even if”. We’ll add it to your main promise, so write it only if you can really help them. For example, “even if you’ve been let down before”.', { mark: 'C2', max: 90, open: true, suggest: (a) => trade(a).evens, great: ['A cleaner: “…even if the house is a mess right now”', 'A driving teacher: “…even if you’ve failed before”', 'A shoe shop: “…even if you’re between sizes”'] }),
  ] },
  { id: 'ideas', tab: 'How you solve it', title: 'How many ways could you help?', intro: 'One worry can be solved in many ways. First we find lots of ideas. Then we keep only the ones they’d love.', scene: 'bricks', fields: [
    story('feelings', 'C1', 'Two ways to fix the same problem', [['The usual fix', ['A restaurant is slow, so it hires another cook.', 'It costs a lot, and dinner comes five minutes sooner.']], ['The feeling fix', ['It brings warm bread at once, and says when dinner is coming.', 'It costs very little, and nobody minds the wait.']]], 'Ask “How could this feel better?” before you ask “How could I do more work?” The feeling fix is often cheaper, and people love it more.'),
    { id: 'ideas', kind: 'ideas', mark: 'S3', ask: 'Tick every fix you could really do', open: true },
    { id: 'mix', kind: 'mix', mark: 'O2', ask: 'Now stretch your mind', open: true },
  ] },
  { id: 'trust', tab: 'Why believe you', title: 'Why would they believe you?', intro: 'People have been let down before. Give them something they can check.', scene: 'proof', fields: [
    many('q09', 'A3', 'What could a customer look at before they buy?', [o('sample', 'A sample'), o('demo', 'A demonstration', 'you show it working'), o('review', 'A customer’s kind words'), o('result', 'A real result you wrote down'), o('process', 'How you do the work, step by step'), o('qualification', 'Your training or experience'), o('nothing', 'Nothing yet')], { alone: ['nothing'] }),
    text('unseen', 'What do you do that customers never see?', 'You can skip this, but it’s often the best line on the whole offer. Start with “We…”. Customers will see it.', { mark: 'C4', max: 160, open: true, great: ['A cleaner: “We change our cloths between the bathroom and the kitchen.”', 'A baker: “We start your bread at four in the morning, so it’s still warm at eight.”', 'A shoe shop: “We walk up and down in every new style before we sell it.”'] }),
    pick('q10', 'C2', 'What worries them most before they say yes?', HESITATIONS),
    many('belief', 'A3', 'Ten ways to make them more sure. Which are true for you today?', BELIEFS.map((b) => o(b.id, b.label, b.why)), { open: true, help: 'You can skip this. Two people can sell the same thing, and the one who seems surer to work can charge more. Tick only what you really do. We’ll add it to your offer.' }),
    text('honest', 'When should somebody not buy this from you?', 'You can skip this. Telling people what they don’t need makes them believe the rest. Write it the way you’d say it to a customer. They will see it.', { mark: 'A1', max: 180, open: true, great: ['A cleaner: “If you had a deep clean this spring, you only need the regular one.”', 'A tutor: “If your child only needs help with one topic, book one lesson, and save the rest.”', 'A shoe shop: “If you walk to work in the rain, don’t buy the suede.”'] }),
    many('q21', 'O1', 'Which of these could you get ready before your next sales chat?', LADDER, { alone: ['none'], help: 'No customer stories yet? That’s fine. These are honest, and they work too.', show: (a) => has(a, 'q09', 'nothing') }),
    group('steps', 'S1', 'How do you do it, in three simple steps?', [word('step1', 'First, we…'), word('step2', 'Then we…'), word('step3', 'Last, we…')], { help: 'You can skip this. If you fill it in, customers will see it.', open: true, great: ['A cleaner: “ask what matters most to you”, “clean room by room”, “send you photos”', 'A hairdresser: “look at your photo together”, “do a small trial”, “finish the full style”', 'A baker: “bring you a tasting”, “agree the design”, “deliver it on the day”'] }),
  ] },
  { id: 'speed', tab: 'How soon, how easy', title: 'How soon, and how much work is it for them?', intro: 'An early win keeps people calm. Less work for them makes it easier to say yes.', scene: 'soon', fields: [
    story('waiting', 'S3', 'What waiting feels like', [['Slow, and silent', ['You order a sofa. They say “six to eight weeks”.', 'You hear nothing. You start to worry, and you call them.']], ['Quick, and calm', ['The colour samples come tomorrow.', 'Every Friday, a short message tells you where the sofa is.']]], 'Go as fast as you can without doing worse work. Then give them something good early, so the wait feels short.'),
    many('faster', 'D4', 'How could they wait less?', FASTER.map((x) => o(x.id, x.label)), { open: true, help: 'You can skip this. Tick only what you can do every time, without rushing the work.' }),
    pick('start', 'D4', 'When does the clock start?', START, { help: 'So “10 days” means the same thing to both of you.', open: true, show: service }),
    pick('q19', 'S3', 'What could they have in their hands in the first 72 hours?', [o('part', 'The first part of the work, ready to use'), o('review', 'A look at their own situation, or a plan'), o('setup', 'Something you set up for them'), o('sample', 'A sample made with their details'), o('resource', 'Something ready-made that helps them'), o('use', 'The product itself, ready to use'), o('nothing', 'Nothing that early'), o('unsure', 'I’m not sure')],
      { help: 'A welcome email, a bill or a login doesn’t count. It has to be useful.', show: service, great: ['A cleaner: the kitchen, done the day after they call', 'A photographer: three favourite photos, the next morning', 'A driving teacher: their first drive on a quiet road, in lesson one'] }),
    group('quick', 'S3', 'What is that first thing?', [word('q19x', 'In a few words'), ...when('q19'), { id: 'q19have', label: 'Do you do this today, at this price?', type: 'pick', options: [o('yes', 'Yes, already'), o('could', 'Not yet, but I could')] }], { help: 'For example, “a clean kitchen” or “three favourite photos”.', show: (a) => service(a) && is('q19', 'part', 'review', 'setup', 'sample', 'resource', 'use')(a), open: true }),
    group('first', 'S2', 'What is the first useful thing they get, and when?', [word('q11', 'In a few words'), ...when('q11')], { show: (a) => service(a) && (is('q19', 'nothing', 'unsure')(a) || is('q19have', 'could')(a)), open: true }),
    pick('q12', 'D4', 'When is your work finished?', [o('time', 'After a set time'), o('agreed', 'We agree a date for each job'), o('ongoing', 'It carries on until they stop'), o('unsure', 'I’m not sure')], { open: true, show: service }),
    group('done', 'D4', 'How long until it’s finished?', when('q12'), { show: (a) => service(a) && is('q12', 'time')(a), open: true }),
    story('sweat', 'O2', 'The gym and the clinic', [['The gym', ['Up at five, every day, for a year.', 'Sore legs, no cake, and no promise it’ll work.']], ['The clinic', ['You lie down one afternoon. Someone else does the work.', 'People pay many times more for it.']]], 'We’re not saying which one is right for anyone. But see what people pay for: the same dream, with far less work. So ask, “What do my customers hate doing, and could I do it for them?”'),
    many('easier', 'O2', 'What work could you take off their hands?', EASIER.map((x) => o(x.id, x.label)), { open: true, help: 'You can skip this. Tick only what’s already in your price, or what you can afford to add.' }),
    many('q13', 'O2', 'What must they do or give you?', DUTIES, { alone: ['nothing', 'unsure'], open: true }),
    { id: 'duties', kind: 'duties', mark: 'D2', ask: 'Which of these could you do for them?', help: 'Say exactly what you need. Then choose who does it.', show: (a) => has(a, 'q13', ...Object.keys(DUTY_WORDS)), open: true },
  ] },
  { id: 'limits', tab: 'What’s not included', title: 'What’s not included, and how do they buy?', intro: 'Clear edges stop arguments later. One clear next step gets you more replies.', scene: 'next', fields: [
    many('q15', 'A2', 'What would they need to pay extra for?', EXCLUDES, { alone: ['none', 'unsure'], open: true }),
    text('q15x', 'What exactly is not included?', 'For example, “cleaning the garage”.', { mark: 'A2', show: (a) => has(a, 'q15', 'other'), open: true }),
    text('leaveOut', 'If somebody can’t pay the full price, what could you leave out?', 'You can skip this. Only you see it. Never sell the same thing for less, or people stop trusting your price. Make it smaller for less. For example, “the bedrooms”.', { mark: 'O1', max: 90 }),
    pick('extraPay', 'S4', 'Is there anything else they must pay, such as tax or delivery?', [o('no', 'No. The price is the full price'), o('yes', 'Yes'), o('unsure', 'I’m not sure')], { open: true }),
    text('extraPayX', 'What is it, and how much?', 'For example, “delivery, NGN 3,000”.', { mark: 'S4', show: is('extraPay', 'yes'), open: true }),
    pick('pay', 'M4', 'When do they pay?', PAY, { open: true }),
    { id: 'idea', kind: 'idea', mark: 'S3', ask: 'Here’s one idea to calm their biggest worry', open: true },
    pick('q17', 'M2', 'What should they do if they want it?', NEXT, { help: 'Pick something you can really do for them. One small step is easier to say yes to.', open: true }),
    text('contact', 'Where should they reply?', 'You can skip this. For example, your business phone, email or web page. Customers will see it.', { mark: 'M1', max: 120, open: true }),
  ] },
  { id: 'boost', tab: 'Bonuses and promise', title: 'Now make it hard to refuse', intro: 'Four small things tip people over: a bonus, a fair promise, a real limit and a real date. Use only what’s true.', scene: 'boost', fields: [
    story('gift', 'S3', 'A discount or a gift?', [['The discount', ['“It’s $100, but you can have it for $80.”', 'They wonder why it wasn’t $80 before. Next time, they wait for a lower price.']], ['The gift', ['“It’s $100. And because you’re starting this week, we’ll do the inside of your fridge too.”', 'Your price stays strong, and they feel looked after.']]], 'When someone isn’t sure, add a gift before you cut your price. Say the price first, then the gifts, one at a time.'),
    { id: 'bonus', kind: 'bonus', mark: 'S3', ask: 'Which of these could be a bonus?', help: 'Pick up to five. The same thing feels bigger when you give it as a gift, instead of hiding it in the list.', open: true, great: ['A cleaner: “The Fridge Refresh. We do the inside of your fridge, so you open the door and smile.”', 'A bride’s hairdresser: “The Handbag Kit. A small touch-up kit, so you look the same at midnight.”', 'A shoe shop: “The Stay-New Kit. Everything you need to look after them.”'] },
    group('moreGifts', 'D2', 'Two more gifts people forget about', [word('giftNext', 'What will they need right after this? Give them a head start.'), word('giftPal', 'What could another business give your customers?'), { id: 'palOk', label: 'Has that business said yes?', type: 'pick', options: [o('yes', 'Yes'), o('no', 'Not yet')], show: (a) => !!a.giftPal }], { help: 'You can skip this. After a house move, people need to find a plumber, so give them a list. And a cake shop could give your bride a free tasting. You send them customers, and they give you a gift. A list or a tool is better than a long video, because it’s quick to use.', open: true }),
    pick('kind', 'O4', 'What will you do if something goes wrong?', [...PLEDGES, o('none', 'No promise for now')], { open: true, help: 'This is your guarantee. It moves the worry from their shoulders to yours, so they can relax and say yes.', great: ['A cleaner: “If a room isn’t clean, tell us within one day and we’ll come back and do it again.”', 'A shoe shop: “If they don’t fit, send them back within two weeks and we’ll swap them.”', 'A caterer: “If your food is late, you get the delivery money back.”'] }),
    text('amount', 'How much money would you give back?', 'For example, “the delivery money”.', { mark: 'S4', show: is('kind', 'credit', 'timing'), open: true }),
    text('moreWhat', 'What would you give them?', 'For example, “two more lessons” or “another month of help”.', { mark: 'S3', max: 90, show: is('kind', 'more'), open: true }),
    text('trigger', 'What has to happen first?', 'Finish the sentence “If…”. Choose something you can both check, not “if you’re not happy”.', { mark: 'O1', show: (a) => !!a.kind && a.kind !== 'none', suggest: (a) => trade(a).triggers, open: true }),
    group('window', 'D4', 'How long do they have to tell you?', when('window'), { show: (a) => !!a.kind && a.kind !== 'none', open: true }),
    group('reply', 'D3', 'How fast will you put it right?', when('reply'), { show: (a) => !!a.kind && a.kind !== 'none', open: true }),
    many('safety', 'O4', 'Could you take away even more of the risk?', SAFETY, { help: 'You can skip this. Tick only what you’d be happy to do for every customer.', open: true }),
    group('tryFor', 'D4', 'How long can they try it?', when('try'), { show: (a) => has(a, 'safety', 'try'), open: true }),
    pick('pledgeOk', 'M4', 'If every customer asked for this next month, could you afford it?', [o('yes', 'Yes, I could'), o('no', 'No'), o('unsure', 'I’m not sure')], { show: (a) => (!!a.kind && a.kind !== 'none') || has(a, 'safety', 'try', 'lock', 'life'), help: 'We only put it on your offer if you say yes.' }),
    pick('sc', 'O1', 'Is there something you really can’t do more of?', [...LIMITS, o('nothing', 'No, nothing')], { help: 'When something is rare, people stop putting it off. It only works if it’s true. If people catch one lie, they doubt everything else.', great: ['A cleaner: “We take on six new homes a month, so nobody gets rushed.”', 'A baker: “We make twelve wedding cakes a month, by hand.”', 'A shoe shop: “We have forty pairs in this colour.”'] }),
    group('scn2', 'S1', 'How many?', [num('scTotal', 'How many in all'), num('scBooked', 'How many are already taken'), word('scPeriod', 'For when? Such as “March 2027”', (a) => a.sc !== 'total')], { show: is('sc', ...LIMITS.map((x) => x.value)), help: 'Use today’s real numbers. We’ll note that you checked them today.', open: true }),
    pick('ur', 'D3', 'Is there a real reason to decide by a certain date?', [...DATES, o('nothing', 'No')], { help: 'A date helps people who keep saying “later”.', great: ['A cleaner: “Book by 10 December to have your home done before the holidays.”', 'A tutor: “The next group starts on 5 May. After that, the next one is in September.”', 'A caterer: “We order the food on Thursday, so that’s the last day for Saturday parties.”'] }),
    group('urn2', 'D4', 'When, and what changes?', [{ id: 'urAt', label: 'Closing date and time', type: 'datetime' }, word('urWhat', 'After that… (such as “the next group starts in September”)')], { show: is('ur', ...DATES.map((x) => x.value)), open: true }),
  ] },
  { id: 'name', tab: 'The name', title: 'Give it a name they’ll remember', intro: '“Cleaning service” sounds like everyone else. A good name says who it’s for or what changes, so people want to hear more.', scene: 'name', fields: [
    { id: 'title', kind: 'names', mark: 'M1', ask: 'Which name would you be proud to say out loud?', help: 'Tap one, or type your own. We built these from your answers.', max: 70, open: true, great: ['“House cleaning” became “The Weekend Back Clean”', '“Wedding catering” became “Guest at My Own Party”', '“Bookkeeping” became “Friday Off for Shop Owners”'] },
  ] },
];
export const EXPRESS = 4;
/** Shown on the last check before the offer is ready. */
export const FINAL_FIELDS: Field[] = [
  text('seller', 'What is your business called?', 'It goes at the top of the offer.', { mark: 'O1', max: 80, open: true }),
  group('validUntil', 'D4', 'Should this offer have a last day?', [{ id: 'until', label: 'Good until (you can leave this empty)', type: 'date' }], { help: 'Once you’ve sent a file, you can’t take it back. A date protects you if your price changes.', open: true }),
];

// ---------- the 16 checks ----------
export type Lever = 'O' | 'L' | 'T' | 'E';
export const LEVER_NAMES: Record<Lever, { name: string; means: string }> = {
  O: { name: 'Result', means: 'Is it clear what gets better?' }, L: { name: 'Confidence', means: 'Will they believe you?' },
  T: { name: 'Speed', means: 'Do they know how soon?' }, E: { name: 'Ease', means: 'Is it easy for them?' },
};
/** `go` is where the visitor can fix it. */
export const CHECKS: { id: string; ask: string; fix: string; go: string }[] = [
  { id: 'O1', ask: 'Does it name one kind of customer, and what they’re going through?', fix: 'Say what had just happened when they looked for help.', go: 'buyer' },
  { id: 'O2', ask: 'Does it say what they can do or see afterwards?', fix: 'Stop listing what you do. Say what they can now do.', go: 'change' },
  { id: 'O3', ask: 'Has a real customer told you why it matters to them?', fix: 'Ask your next customer what a good day looks like afterwards.', go: 'refine/day' },
  { id: 'O4', ask: 'Can both of you tell when the job is done?', fix: 'Pick one thing you can both check.', go: 'change' },
  { id: 'L1', ask: 'Do you explain how you do it?', fix: 'Show how you work in three short steps.', go: 'trust' },
  { id: 'L2', ask: 'Can they look at a sample, or see it working?', fix: 'Make a sample with made-up details, and say it’s made up.', go: 'refine/proof' },
  { id: 'L3', ask: 'Do you have a customer’s story you’re allowed to share?', fix: 'Ask one happy customer if you may share what changed.', go: 'refine/proof' },
  { id: 'L4', ask: 'Do you answer their biggest worry with something they can check?', fix: 'Match one piece of proof to their biggest worry.', go: 'refine/proof' },
  { id: 'T1', ask: 'Is it clear when the clock starts?', fix: 'Say what must happen before you can start.', go: 'speed' },
  { id: 'T2', ask: 'Do they get something useful early on?', fix: 'Find the first useful thing you could give them.', go: 'speed' },
  { id: 'T3', ask: 'Is it clear when your part is finished?', fix: 'Say what you hand over, and when.', go: 'speed' },
  { id: 'T4', ask: 'Do your last few jobs show that you can keep to that time?', fix: 'Look up how long your last three jobs really took.', go: 'refine/timing' },
  { id: 'E1', ask: 'Do they know what they have to do?', fix: 'List what you need from them.', go: 'speed' },
  { id: 'E2', ask: 'Do they know about any other costs or trouble?', fix: 'Tell them about other costs, time and changes before they buy.', go: 'refine/effort' },
  { id: 'E3', ask: 'Have you taken away work they don’t need to do?', fix: 'Remove one thing you ask for twice.', go: 'speed' },
  { id: 'E4', ask: 'Do they know what happens if something goes wrong?', fix: 'Say who they tell, and how you’ll put it right.', go: 'refine/remedy' },
];
/** Which open checks each of the last three question screens can settle. */
export const SCREEN_CHECKS: Record<string, string[]> = { trust: ['L1', 'L2', 'L3', 'L4'], speed: ['T1', 'T2', 'T3', 'T4', 'E1', 'E2', 'E3', 'E4'], limits: [] };

/** Ready moves for a weak part. `cost` means it needs money or time to be checked first. */
export const PLAYS: { lever: Lever; checks: string[]; title: string; how: string; first: string; go: string; cost?: boolean; questions: number }[] = [
  { lever: 'O', checks: ['O1'], title: 'Name the moment they need you', how: 'Your offer says “When there’s already too much to do, the last thing you need is one more thing to worry about.”', first: 'Did a real customer tell you this?', go: 'buyer', questions: 1 },
  { lever: 'O', checks: ['O2'], title: 'Swap what you do for what they can do', how: 'Your offer starts with what changes for them.', first: 'Is it in words your customer would use?', go: 'change', questions: 1 },
  { lever: 'O', checks: ['O2', 'O4'], title: 'Swap a big word for something they can check', how: 'Say “every room on your list is clean” instead of “quality cleaning”.', first: 'Is it part of what you already do?', go: 'change', questions: 1 },
  { lever: 'O', checks: ['O4'], title: 'Agree what “finished” means', how: 'Your offer says how you both know it’s done.', first: 'Can you always do it at this price?', go: 'change', questions: 2 },
  { lever: 'L', checks: ['L2', 'L3', 'L4'], title: 'Show the best honest proof you have', how: 'Your offer shows one thing they can check.', first: 'Do you have permission, and is it recent?', go: 'refine/proof', questions: 4 },
  { lever: 'L', checks: ['L1'], title: 'Show how you work in three steps', how: 'Your offer gets a short “How it works” list.', first: 'Is this what really happens?', go: 'trust', questions: 1 },
  { lever: 'L', checks: ['L4'], title: 'Answer their biggest worry', how: 'Your proof sits right where the worry comes up.', first: 'Does the proof really answer that worry?', go: 'refine/proof', questions: 4 },
  { lever: 'L', checks: ['L4', 'E4'], title: 'Promise to put mistakes right', how: 'Your offer says what you’ll fix, and by when.', first: 'Can you afford it if everyone asks?', go: 'refine/remedy', cost: true, questions: 9 },
  { lever: 'T', checks: ['T2'], title: 'Give them a win in 72 hours', how: 'Your offer starts with something they get in the first few days.', first: 'Do you already do this, or can you afford to?', go: 'speed', questions: 2 },
  { lever: 'T', checks: ['T2', 'T3'], title: 'Give them the first part early', how: 'Your offer shows the first part, then the finish.', first: 'Can you do it without finishing later?', go: 'speed', cost: true, questions: 2 },
  { lever: 'T', checks: ['T1', 'T4'], title: 'Get ready before you meet', how: 'Your offer starts sooner.', first: 'Do your last few jobs show it’s possible?', go: 'refine/timing', cost: true, questions: 5 },
  { lever: 'T', checks: ['T1'], title: 'Can’t go faster? Show them where things are', how: 'They get a short update on a set day.', first: 'Can you keep doing it?', go: 'refine/timing', questions: 5 },
  { lever: 'E', checks: ['E1', 'E3'], title: 'Take one job off their hands', how: 'The “You give us” list gets shorter.', first: 'Is it already in your price?', go: 'speed', cost: true, questions: 1 },
  { lever: 'E', checks: ['E3'], title: 'Ask for everything once', how: 'They get one short checklist at the start.', first: 'Is the checklist ready?', go: 'limits', questions: 1 },
  { lever: 'E', checks: ['E1'], title: 'Ask one person to say yes', how: 'One named person approves the work.', first: 'Will your customer agree to that?', go: 'speed', questions: 1 },
  { lever: 'E', checks: ['E2'], title: 'Tell them about other costs early', how: 'Your offer lists what else they pay for.', first: 'Have you added everything they must pay?', go: 'refine/effort', questions: 5 },
];

// ---------- deeper questions, one short topic at a time ----------
export interface Module { id: string; title: string; gives: string; mark: string; fields: Field[]; list?: { max: number; one: string; name: string } }
const t = text;
export const MODULES: Module[] = [
  { id: 'buyers', title: 'Which customers should you go after?', gives: 'Compare up to three groups you already sell to.', mark: 'M3', list: { max: 3, one: 'group', name: 'm01' }, fields: [
    t('m01', 'Who are they?', 'A group that already buys from you. No names.'),
    long('m02', 'What were they trying to fix when they bought?', 'What happened, when, and what trouble did it cause?'),
    pick('m03', 'C2', 'How bad is it for them to wait?', [o('0', 'Not bad. It’s nice to have'), o('1', 'A small problem now and then'), o('2', 'It keeps costing them time or money'), o('3', 'It’s urgent, and customers told you so')]),
    pick('m04', 'M4', 'What shows they can pay for this?', [o('0', 'They can’t'), o('1', 'They’re interested, but that’s all'), o('2', 'One of them paid for something like it'), o('3', 'Several of them paid for something like it')]),
    pick('m05', 'M3', 'Can you reach the person who decides?', [o('0', 'No'), o('1', 'Maybe'), o('2', 'Yes, I’ve tried it'), o('3', 'Yes, and it works again and again')]),
    t('m05x', 'Where do you reach them, and when did you last try?', 'For example, “a business group on WhatsApp, in March”.'),
    pick('m06', 'O4', 'Are more of them asking than before?', [o('0', 'Fewer'), o('1', 'About the same'), o('2', 'More'), o('3', 'More, again and again')], { help: 'Compare two periods of the same length.' }),
    group('m06n', 'S1', 'How many asked?', [num('m06a', 'In the earlier period'), num('m06b', 'In the latest period')]),
    group('m07', 'S4', 'How many got a price from you, and how many bought?', [num('m07a', 'Got a price'), num('m07b', 'Bought'), num('m07c', 'Usual price they paid')]),
    pick('m08', 'C4', 'Would you do another job like this, for the same price?', [o('yes', 'Yes'), o('changes', 'Only if something changed'), o('no', 'No')]),
    t('m08x', 'What would have to change?', 'Skip this if you said yes.'),
    pick('m09', 'O2', 'What would they do without you?', [o('nothing', 'Nothing'), o('self', 'Do it themselves'), o('employee', 'Ask someone who works for them'), o('other', 'Use another business'), o('else', 'Something else')]),
    t('m09x', 'When is that a better choice than you?', 'Be honest. It helps you say who you’re for.'),
    long('m10', 'What do they get from you that they can’t get there?', 'One real difference, such as how you hand over or how fast you reply.'),
    pick('m10x', 'A3', 'Could a customer check that for themselves?', YES_NO),
  ] },
  { id: 'day', title: 'What does it feel like for them?', gives: 'Find the words your customers would use.', mark: 'C1', fields: [
    long('v01', 'What was their last bad day like, before they bought?', 'Tell it like a short story.'), long('v02', 'What did they say they wanted?', 'Use your own words, unless they said you may quote them.'),
    long('v03', 'Once you deliver that, what can they do at last?'), long('v04', 'What worry or boring task could go away?'),
    long('v05', 'Would anyone else notice? What would they see?', 'You can skip this.'), long('v06', 'If the numbers got better but their day felt the same, what would still be missing?'),
    long('v07', 'What does a good, normal day look like afterwards?', 'One ordinary moment. Nothing fancy.'),
    pick('v08', 'M1', 'How do you know this matters to them?', [o('told', 'A customer told me'), o('seen', 'I’ve seen it happen again and again'), o('guess', 'It’s my guess')]),
    long('v09', 'What shows that your part is finished?'), long('v09x', 'What result depends on them, not you?', 'Don’t promise this part.'),
    pick('v10', 'D1', 'What should your offer say first?', [o('moment', 'The moment from their day'), o('practical', 'What they can now do')], { open: true }),
  ] },
  { id: 'proof', title: 'What can you show them?', gives: 'Add real proof, with permission.', mark: 'A3', list: { max: 4, one: 'piece of proof', name: 'words' }, fields: [
    pick('p02', 'O1', 'What kind of proof is it?', [o('result', 'A customer’s result'), o('testimonial', 'A customer’s kind words'), o('demo', 'A demonstration'), o('sample', 'A sample'), o('process', 'A walk through how you work'), o('checks', 'What you check before you hand over'), o('qualification', 'Your training or experience'), o('paidstep', 'A small first step they pay for'), o('firstterms', 'A lower price for your first customers, with an honest reason')]),
    pick('p01', 'C2', 'Which worry does it answer?', HESITATIONS.filter((x) => !['other', 'unsure'].includes(x.value))),
    long('words', 'What should the offer say about it?', 'Your exact words for customers. If it’s made up, say so. For example, “Look at photos of three real kitchens before you decide.”', { max: 240, open: true }),
    group('p03', 'S1', 'For a result: what happened?', [word('before', 'How things were before'), word('did', 'What you did'), word('after', 'What changed'), word('period', 'Over how long')], { show: is('p02', 'result') }),
    long('p03x', 'What else could have caused the change?', 'Only you see this.', { show: is('p02', 'result') }),
    group('p02x', 'D4', 'Where is it from?', [word('ref', 'Where you keep it (only you see this)'), { id: 'date', label: 'Date', type: 'date' }]),
    pick('p04', 'A1', 'Are you allowed to show this to customers?', [o('own', 'Yes, it’s my own'), o('yes', 'Yes, the customer agreed to these exact words'), o('anon', 'Yes, but without their name'), o('no', 'No'), o('unsure', 'I’m not sure')]),
    pick('p05', 'D4', 'Is it ready to show today?', [o('yes', 'Yes'), o('no', 'Not yet')]),
    pick('priced', 'S4', 'Have you agreed the price, and can you afford it?', [o('yes', 'Yes'), o('no', 'Not yet')], { show: is('p02', 'paidstep', 'firstterms') }),
    pick('revoked', 'A2', 'Has the customer changed their mind?', [o('no', 'No'), o('yes', 'Yes, take it down')], { show: is('p02', 'result', 'testimonial') }),
  ] },
  { id: 'timing', title: 'Can you really do it that fast?', gives: 'Check your promise against your last few jobs.', mark: 'D3', fields: [
    long('t01', 'How long do they wait before you start? What can slow that down?'), long('t02', 'What can they look at before you finish?', 'A welcome email doesn’t count.'),
    group('t03', 'D3', 'How long did your last three jobs like this take?', [num('t03a', 'Last job'), num('t03b', 'The one before'), num('t03c', 'The one before that'), { id: 't03U', label: 'Hours, days or weeks?', type: 'pick', options: TIME_UNITS }]),
    long('t03x', 'What changed, so that you can be faster now?', 'Only answer if your promise is faster than all three jobs.'),
    long('t04', 'What could you do at the same time, or before you first meet?', 'Who would do it, and what would it cost you?'), long('t05', 'When do they feel the benefit, after you’ve finished?', 'If it depends on them, don’t promise it.'),
  ] },
  { id: 'effort', title: 'What else does it cost them?', gives: 'Find the hidden time, money and worry.', mark: 'O2', fields: [
    many('e01', 'O2', 'What must they do, apart from paying you?', [o('learn', 'Learn something'), o('prepare', 'Get things ready'), o('attend', 'Come to meetings'), o('move', 'Move things over'), o('stop', 'Stop using something'), o('buy', 'Pay for something else'), o('none', 'None of these')], { alone: ['none'] }),
    group('e01n', 'D3', 'How much of their time?', [num('e01steps', 'How many steps?'), num('e01hours', 'How many hours in all?')]),
    text('e01cash', 'What else will they need to buy from someone else?', 'Customers will see this. For example, “a phone line, about NGN 5,000 a month”.', { show: (a) => has(a, 'e01', 'buy'), open: true }),
    pick('e02', 'A2', 'What are they afraid of losing?', [o('money', 'Money'), o('time', 'Time'), o('control', 'Control'), o('trust', 'Trust'), o('privacy', 'Privacy'), o('steady', 'Things running smoothly'), o('other', 'Something else')]),
    t('e02x', 'If it goes wrong today, who pays for it?'), long('e03', 'Which step could you remove, fill in for them, or do yourself?', 'What would it cost you?'),
    long('e04', 'What happens if they do nothing?', 'Only you see this. Don’t use it to scare people.'), long('e04x', 'What happens if they buy and it doesn’t work?'),
    long('e05', 'What could you fairly put right? What is out of your hands?'),
  ] },
  { id: 'fixes', title: 'What gets in their way, and how could you fix it?', gives: 'Think up fixes, then keep only the useful ones.', mark: 'O3', list: { max: 6, one: 'idea', name: 'idea' }, fields: [
    t('phrase', 'What stops them, in their words?', 'For example, “I have to tidy up before the cleaner comes.”'),
    pick('stage', 'S1', 'When does it happen?', [o('before', 'Before they buy'), o('start', 'Getting started'), o('during', 'While you do the work'), o('after', 'Afterwards')]),
    pick('lever', 'D1', 'What must get better?', [o('O', 'A clearer result'), o('L', 'More trust'), o('T', 'Faster'), o('E', 'Easier')]),
    pick('often', 'O4', 'How often does it happen?', [o('0', 'Hardly ever'), o('1', 'Sometimes'), o('2', 'Often')]),
    pick('hurts', 'C2', 'What does it do?', [o('minor', 'Not much'), o('delay', 'It slows them down'), o('stop', 'It stops them buying')]),
    t('fix', 'What do you do about it today?'),
    t('idea', 'What’s your idea?', 'For example, “We tidy up first, so they don’t have to.”'),
    pick('needed', 'O1', 'Would the main result fail without it?', [o('yes', 'Yes, it’s needed'), o('no', 'No, it’s extra')]),
    pick('relevance', 'S3', 'How much does it help?', [o('0', 'It doesn’t'), o('1', 'A bit'), o('2', 'It makes things easier'), o('3', 'It removes a big block')]),
    pick('can', 'C4', 'Can you really do it?', YES_NO),
    group('ideaCost', 'S4', 'What would it cost you for each customer?', [num('cost', 'Money'), num('minutes', 'Minutes')]),
    pick('fits', 'M4', 'Would you still make enough after adding it?', YES_NO),
    pick('reuse', 'O4', 'Can you make it once and use it again?', YES_NO),
    pick('g1', 'D2', 'Who gets it together?', [o('one', 'One person'), o('small', 'A small group'), o('many', 'Many people'), o('alone', 'They use it alone')]),
    pick('g2', 'D2', 'Who does the work?', [o('them', 'They do, with your steps'), o('shared', 'You both do'), o('you', 'You do')]),
    pick('g3', 'M1', 'How can they ask for help?', [o('none', 'They can’t'), o('message', 'By message'), o('email', 'By email'), o('call', 'By phone'), o('meeting', 'In a meeting'), o('named', 'From one named person')]),
    pick('g4', 'O1', 'What will they use?', [o('thing', 'A real object'), o('document', 'A document'), o('recording', 'A recording'), o('live', 'A live session'), o('screen', 'A page on screen'), o('auto', 'A step that runs by itself')]),
    t('g5', 'When are you there, and how fast will you reply?', 'For example, “weekdays 9 to 5, within one day”.'),
    long('g6', 'If it cost ten times more, what else would you do for them? And if you had a tenth of the money?', 'Just to get ideas. We never put these prices on your offer.'),
    t('support', 'Who looks after it, and when does the help stop?'),
  ] },
  { id: 'work', title: 'Who does the work on one sale?', gives: 'The first half of your price check.', mark: 'D2', list: { max: 5, one: 'person', name: 'f02' }, fields: [
    t('f02', 'What do they do?', 'No names. For example, “me”, “cleaner” or “driver”.'),
    group('f02n', 'D3', 'For one sale', [num('minutes', 'Minutes they spend, with getting ready and checking'), num('hourly', 'What one hour of their time costs you')]),
    group('f07', 'D4', 'For one month', [num('free', 'Minutes they have free, after the work you already have')]),
  ] },
  { id: 'costs', title: 'Is your price high enough?', gives: 'See the lowest price that still pays you.', mark: 'S4', fields: [
    t('f01', 'Which package are we checking? What does one sale cover?', 'For example, “One visit to a home with 3 bedrooms”.'),
    group('f03', 'S4', 'What else does one sale cost you?', [num('f03', 'Materials, delivery, helpers and other costs (0 if none)')]),
    group('f04', 'O1', 'Do you give anything that only some customers use?', [num('f04cost', 'What it costs each time'), num('f04use', 'Out of 100 customers, how many use it?')]),
    group('f05', 'S4', 'Out of every 100 you’re paid, how much goes on card fees or commission?', [num('f05', 'Out of 100 (0 if none)')]),
    group('f06', 'M4', 'Out of every 100 you’re paid, how much do you want left?', [num('f06', 'Out of 100')], { help: 'This still has to cover rent, adverts and your other bills.' }),
    group('f07s', 'O1', 'Is there a limit on how many you can sell in a month?', [num('f07cap', 'Most you could sell, such as stock (leave empty if none)')]),
    group('f08', 'S4', 'What monthly bills must this help to pay?', [num('f08', 'Rent, adverts and other bills'), num('f08n', 'How many sales do you expect in a month?')]),
    t('f10', 'What would they do instead, and what would that cost them?', 'Count their time too. Only you see this.'),
    group('f11', 'M4', 'If it saves or earns them money, how much?', [num('f11', 'Money they gain in one month'), num('f11cost', 'What it costs them in one month, including your price')], { help: 'Use a careful number a customer could check. Leave it empty if you’re not sure.' }),
    group('f12', 'S4', 'Is there another price you’d like to try?', [num('f12', 'New price')], { help: 'We only test it here. It never changes your offer by itself.' }),
    t('f12x', 'Why that price?'),
    group('f13', 'A2', 'How much could you afford to lose in a month, putting things right?', [num('f13', 'Most you could afford')]),
    pick('zero', 'C2', 'Does one sale really cost you nothing?', [o('yes', 'Yes'), o('no', 'No')], { help: 'Only matters if all your costs are 0.' }),
  ] },
  { id: 'paid', title: 'What have people really paid you?', gives: 'Real prices beat guesses.', mark: 'M4', list: { max: 8, one: 'past sale', name: 'f09x' }, fields: [
    t('f09x', 'What was it for?', 'No names.'), group('f09', 'S4', 'What did they pay?', [num('f09', 'Amount after any discount'), { id: 'date', label: 'Date', type: 'date' }]),
    pick('same', 'O2', 'Was it the same work, the same money and the same kind of customer?', [o('yes', 'Yes'), o('no', 'No')]),
  ] },
  { id: 'nos', title: 'Why did people say no?', gives: 'What they really said, not what you think.', mark: 'M1', list: { max: 6, one: 'person who said no', name: 'f14' }, fields: [
    long('f14', 'What did they say?', 'No names.'), pick('f14w', 'C2', 'What was it about?', [o('price', 'The price'), o('scope', 'What was included'), o('time', 'How long it takes'), o('trust', 'Trust'), o('afford', 'They don’t have the money'), o('unknown', 'They never said')]),
  ] },
  { id: 'levels', title: 'Could you offer something smaller or bigger?', gives: 'A choice for people who aren’t ready, or want more.', mark: 'S1', list: { max: 2, one: 'option', name: 'name' }, fields: [
    pick('level', 'S1', 'Which one is this?', [o('small', 'Smaller', 'a job worth buying on its own'), o('big', 'Bigger', 'extra work they’d pay to avoid')]),
    t('name', 'What do you call it?', 'For example, “Plan only”.', { open: true, max: 60 }), t('gets', 'What do they get?', 'For a smaller one, take work out. Never sell the same thing for less.', { open: true }),
    t('not', 'What’s left out?', '', { open: true }),
    group('levelPrice', 'S4', 'Price and cost', [num('price', 'Price'), num('cost', 'What one sale costs you')], { open: true }),
    group('levelRows', 'S1', 'Numbers they can compare', [num('items', 'Things included'), num('days', 'Working days to finish'), num('rounds', 'Rounds of changes'), num('help', 'Weeks of help afterwards'), num('hours', 'Hours of their own time')], { open: true }),
    pick('how', 'O2', 'If it’s bigger, does it replace your main offer or add to it?', [o('replace', 'It replaces it'), o('add', 'It’s added on top')]),
    pick('shown', 'A3', 'Show it on your offer?', [o('yes', 'Yes'), o('no', 'No, keep it private')]),
  ] },
  { id: 'deadline', title: 'Is there a real limit or closing date?', gives: 'Only true ones. Most offers don’t need this.', mark: 'D4', fields: [
    pick('sc', 'O1', 'What can really run out?', [o('nothing', 'Nothing'), ...LIMITS]),
    group('scn', 'S1', 'How many?', [num('scTotal', 'How many in all'), num('scBooked', 'How many are taken'), word('scPeriod', 'For which period, such as “March 2027”', (a) => a.sc !== 'total'), word('scBy', 'Who checked?'), { id: 'scDate', label: 'Date checked', type: 'date' }], { show: is('sc', ...LIMITS.map((x) => x.value)), open: true }),
    pick('ur', 'D3', 'What really changes after a certain date?', [o('nothing', 'Nothing'), ...DATES]),
    group('urn', 'D4', 'When, and what changes?', [{ id: 'urAt', label: 'Closing date and time', type: 'datetime' }, word('urZone', 'Time zone, such as Africa/Lagos'), word('urWhat', 'What happens after that'), word('urBy', 'Who can confirm it?')], { show: is('ur', ...DATES.map((x) => x.value)), open: true }),
  ] },
  { id: 'extras', title: 'What small extra would help them use it?', gives: 'One useful extra beats a pile of gifts.', mark: 'O1', list: { max: 2, one: 'extra', name: 'name' }, fields: [
    t('barrier', 'What might stop them using what they bought?'), t('name', 'What small thing would help?', 'For example, “a card on how to care for it”.', { open: true, max: 80 }), t('benefit', 'So they can…', 'For example, “keep it looking new”.', { open: true, max: 100 }),
    t('moment', 'When will they use it?'), t('format', 'How will they get it, and for how long?'),
    pick('exists', 'C4', 'Is it ready today?', [o('yes', 'Yes'), o('no', 'Not yet')]), pick('core', 'O1', 'Would the main offer fail without it?', [o('no', 'No, it’s extra'), o('yes', 'Yes')]),
    pick('supplier', 'D2', 'Does someone else supply it?', [o('no', 'No'), o('yes', 'Yes, and they’ve agreed'), o('maybe', 'Yes, but they haven’t agreed yet')]),
    group('extraCost', 'S4', 'What does it cost you?', [num('cost', 'Each time'), num('use', 'Out of 100 customers, how many use it?')]),
    t('sold', 'Have you sold it on its own? For how much?', 'We’ll still just say “Included”. Big “total values” put people off.'),
  ] },
  { id: 'remedy', title: 'What will you do if something goes wrong?', gives: 'A fair promise you can afford to keep.', mark: 'O4', fields: [
    t('r1', 'What are they afraid of?'), t('r2', 'Which part of that can you control?'),
    pick('kind', 'O4', 'What will you do?', [...PLEDGES, o('assist', 'Give them extra help to set up'), o('none', 'Nothing extra')], { open: true }),
    t('amount', 'How much money would you give back?', 'For example, “half the fee”.', { show: is('kind', 'credit', 'timing'), open: true }),
    t('moreWhat', 'What would you give them?', 'For example, “two more lessons”.', { max: 90, show: is('kind', 'more'), open: true }),
    t('trigger', 'What has to happen first? Make it something you can both check.', 'For example, “a room on your list isn’t clean”.', { open: true }),
    t('duty', 'What must they do?', 'Keep it small. For example, “send us a photo”.', { open: true }),
    group('window', 'D4', 'How long do they have to tell you?', when('window'), { open: true }), group('reply', 'D3', 'How fast will you put it right?', when('reply'), { open: true }),
    group('remedyCost', 'S4', 'What would it cost you?', [num('claim', 'Each time'), num('claimUse', 'Out of 100 customers, how many might ask?')], { help: 'We compare this with what you said you could afford in “Is your price high enough?”' }),
    pick('order', 'S1', 'Do you make more than one promise like this?', [o('one', 'No, just this one'), o('more', 'Yes. I’ll write down which comes first, and the most I’d pay')]),
  ] },
  { id: 'name', title: 'What should you call it?', gives: 'Five name ideas from your own answers.', mark: 'M1', fields: [
    t('n1', 'What do people call it in everyday words?', '', { max: 60 }), t('n2', 'What change should the name suggest?', 'For example, “Weekend back”.', { max: 40 }), t('n3', 'Is there a real reason it’s available now?', 'For example, “New term”. Leave it empty if not.', { max: 30 }),
    pick('n4', 'O1', 'What shape does it take?', [o('Setup', 'Setup'), o('Session', 'Session'), o('Plan', 'Plan'), o('Service', 'Service'), o('Kit', 'Kit'), o('Review', 'Review')]),
    t('title', 'Which name do you want?', 'Tap an idea below, or type your own. Then ask someone new what they think you sell.', { max: 70, open: true }),
  ] },
  { id: 'gift', title: 'What could you give away for free?', gives: 'One useful check, even for people who never buy.', mark: 'C4', fields: [
    long('gift', 'What useful check could someone do today, even if they never buy?', 'For example, “Wipe a white cloth along the top of your fridge. That tells you when it was last cleaned.”'),
  ] },
  { id: 'funnel', title: 'Where do you lose people?', gives: 'See where to look first.', mark: 'O3', fields: [
    group('funnel', 'S1', 'In one finished month, how many…', [num('fu1', 'right people asked?'), num('fu2', 'had a real chat with you?'), num('fu3', 'got a price like this one?'), num('fu4', 'bought?')]),
    group('funnelOld', 'S1', 'And in a month like it before that?', [num('fo1', 'right people asked?'), num('fo2', 'had a real chat?'), num('fo3', 'got a price?'), num('fo4', 'bought?')], { help: 'You can skip this. Only compare yourself with yourself.' }),
  ] },
  { id: 'readers', title: 'Do people understand it?', gives: 'Show it to five people. Don’t explain it.', mark: 'M1', list: { max: 5, one: 'reader', name: 'doubt' }, fields: [
    many('got', 'C4', 'What could they tell you, without help?', [o('who', 'Who it’s for'), o('change', 'What changes'), o('do', 'What they have to do'), o('cost', 'What it costs'), o('next', 'What happens next'), o('none', 'None of these')], { alone: ['none'] }),
    long('doubt', 'What did they still doubt?', 'No names.'),
  ] },
  { id: 'tests', title: 'Which version works better?', gives: 'Change one thing. Then count.', mark: 'O2', list: { max: 4, one: 'version', name: 'what' }, fields: [
    t('what', 'Which version is this? What one thing did you change?', 'For example, “A: starts with the evening moment”.'),
    group('testn', 'S1', 'What happened?', [num('offers', 'Offers you sent'), num('wins', 'Sales'), num('cash', 'Money you were paid'), num('refunds', 'Money you gave back'), num('spent', 'What the work cost you'), num('hours', 'Hours of work'), num('days', 'Usual days from offer to yes')]),
    t('note', 'Any late work or complaints?'),
  ] },
];
export const findModule = (id: string) => MODULES.find((m) => m.id === id);

/** Three private ideas for each worry, from light to more hands-on. */
export const THREE_WAYS: Record<string, [string, string, string]> = {
  trust: ['A sample anyone can look at', 'A short demonstration', 'A small first try with their own details'],
  price: ['A list showing what’s in each option', 'A smaller first step they pay for', 'A chat to agree only the parts they need'],
  time: ['A simple schedule they can see', 'One useful part delivered first', 'A start with the getting-ready work already done'],
  effort: ['One short checklist', 'Help filling it in', 'You set it all up for them'],
  risk: ['A written list of what you check', 'A short time to report problems, which you fix', 'One named person who sorts things out'],
  comparison: ['A before-and-after picture', 'A side-by-side list', 'A walk through using their own situation'],
  other: ['Ask one past customer what nearly stopped them', 'Look back at one lost sale', 'Sit with one customer while they decide'],
};

/** What Ismail can help with, matched to the weakest spot. */
export const HELP: Record<string, { heading: string; body: string; paid: string }> = {
  buyers: { heading: 'Not sure who to sell to first?', body: 'In 20 minutes, you and Ismail look at your last five sales and what made people say yes or no.', paid: 'We can run a session on who your best customers are and how to talk to them.' },
  promise: { heading: 'Want a second pair of eyes on this offer?', body: 'Sometimes you’re too close to your own work to see what’s missing. In 20 minutes, you and Ismail compare your old and new offers side by side.', paid: 'We can write your offer with you and build the page that sells it.' },
  trust: { heading: 'Need people to trust you faster?', body: 'In 20 minutes, you and Ismail plan one honest thing you could show people.', paid: 'We can collect your customer stories and build your demonstration.' },
  cost: { heading: 'Worried this isn’t paying you enough?', body: 'In 20 minutes, you and Ismail look at one sale, from start to finish.', paid: 'We can redesign how you deliver, so each sale pays you properly.' },
  reply: { heading: 'Losing people after they ask?', body: 'In 20 minutes, you and Ismail trace what happens after someone asks you for a price.', paid: 'We can build a simple system that reminds you to follow up, with a person still in charge.' },
  test: { heading: 'Ready to try it on real customers?', body: 'In 20 minutes, you and Ismail pick one thing to test, and how to count it.', paid: 'We can help you measure and improve it over time.' },
};
export const inviteRequest = 'Hi Ismail, I’ve just used your offer builder. Could we spend 20 minutes looking at one offer together? I’ll leave out customer names and private prices.';

/** The example visitors see: an everyday business that brings one vague line. */
export function showcase() {
  const q01 = 'We offer quality cleaning services at affordable prices. Contact us today.';
  return {
    original: q01,
    a: {
      q01, label: 'weekly home cleaning', kindOf: 'service', trade: 'clean', where: 'theirs', q02: 'discount', q03: 'working parents who spend their weekend cleaning', q04: 'busy', q05: 'several', yesRate: '8', unseen: 'We change our cloths between the bathroom and the kitchen', honest: 'If your home takes less than an hour to clean, you don’t need us every week', leaveOut: 'the beds and the washing up',
      q06: 'come home on Friday to a clean house', q07: 'time', personalUse: 'keep', personal: 'Kick off your shoes, put the kettle on, and start the weekend.', q08: 'item', q08x: 'Every room on your checklist is clean.', v08: 'told',
      item1: 'A full clean of up to 3 bedrooms, every Friday', q16: 'fixed', currency: 'USD', price: '95', unit: 'session',
      cr1: '3', cr2: '3', cr3: '3', cr4: '2', core: 'relationships', niche: 'working parents near Hill Road School who both work full time', worthCost: '15000', worthPaid: '4900',
      problems: ['clean-0', 'clean-1', 'clean-3'], big: 'clean-0', evenIf: 'you’ve been let down before', ideas: ['clean-0.0', 'clean-0.1', 'clean-0.2', 'clean-1.0', 'clean-1.1', 'clean-3.0', 'clean-3.2'], 'love-clean-0.2': 'bit', 'cost-clean-3.2': 'little', own1: 'A branded pen and a newsletter', 'love-own1': 'bit',
      q09: ['sample', 'process'], belief: ['before', 'person', 'story'], q10: 'trust', step1: 'walk round your home with you and write your checklist', step2: 'clean room by room, and send you a photo of each', step3: 'lock up and message you',
      faster: ['reply'], easier: ['bring'], start: 'agreed', q19: 'part', q19x: 'a spotless kitchen', q19N: '2', q19U: 'working days', q19have: 'yes', q12: 'ongoing', q13: ['access'], 'dutyText-access': 'a key, or someone to open the door', 'duty-access': 'keep',
      q15: ['other'], q15x: 'cleaning the garage or the outside of windows', extraPay: 'no', pay: 'after', ideaUse: 'later', q17: 'discuss',
      bonus: ['x-clean-0'], kind: 'repeat', trigger: 'a room on your checklist isn’t clean', windowN: '1', windowU: 'calendar days', replyN: '2', replyU: 'working days', pledgeOk: 'yes', sc: 'nothing', ur: 'nothing',
      title: 'The Weekend Back Clean', gift: 'Wipe a white cloth along the top of your fridge. That tells you when it was last cleaned.', seller: 'Example Home Cleaning',
      f01: 'One visit to a home with 3 bedrooms', f03: '6', f05: '3', f06: '30', f08: '600', f08n: '30',
    },
    lists: { proof: [] as Row[], work: [{ f02: 'cleaner', minutes: '150', hourly: '16', free: '9000' }] as Row[] },
    own: { E2: 'yes' as const }, before: { O1: 'no' as const, O2: 'no' as const, O4: 'no' as const, T1: 'no' as const },
    done: ['sell', 'buyer', 'change', 'price', 'market', 'problems', 'ideas', 'trust', 'speed', 'limits', 'boost', 'name', 'costs', 'work', 'gift'],
  };
}

/** The brief's made-up business, kept as the test fixture. */
export function samplePieces(): { original: string; a: Row; lists: Record<string, Row[]>; own: Record<string, 'yes' | 'no'>; before: Record<string, 'yes' | 'no'>; done: string[] } {
  const q01 = 'We offer custom CRM optimisation and business automation for $1,200. Contact us to learn more.';
  return {
    original: q01,
    a: {
      q01, label: 'quote follow-up setup', q02: 'hesitate', q03: 'small teams sending quotes every week', q04: 'missed', q04x: 'Several enquiries had slipped through the cracks.', q05: 'several',
      q06: 'see every open quote, who follows it up and what happens next', q07: 'control', personalUse: 'keep', personal: 'Finish the day knowing which quotes still need attention.', q08: 'item', q08x: 'Every open quote has a name, a next step and a date.',
      item1: 'One shared list of up to 100 open quotes, set up in a system you already use', item2: 'A session showing your team how to keep it up to date', item3: 'A weekly review card to help you spot what’s late',
      q16: 'fixed', currency: 'USD', price: '1200', unit: 'setup', q09: ['demo', 'process'], q10: 'effort', step1: 'look at how you follow up today', step2: 'set up one shared list', step3: 'show your team how to use it',
      start: 'agreed', q19: 'setup', q19x: 'a first working view of your own open quotes', q19N: '2', q19U: 'working days', q19have: 'yes', q12: 'time', q12N: '10', q12U: 'working days',
      q13: ['send', 'access', 'approve'], 'dutyText-send': 'a clean list of your quotes', 'dutyText-access': 'access to the system you use', 'dutyText-approve': 'one person to approve the layout', 'duty-send': 'prefill', 'dutyIn-send': 'no', 'duty-access': 'keep', 'duty-approve': 'keep',
      q15: ['support', 'other'], q15x: 'moving to another system or sending messages', extraPay: 'no', pay: 'half', ideaUse: 'later', q17: 'demo', v08: 'told', v07: 'Closing the laptop on Friday, knowing who follows up each quote.', v10: 'moment',
      t03a: '9', t03b: '10', t03c: '8', t03U: 'working days', e01: ['prepare'], e01hours: '2',
      f01: 'One setup for one team', f03: '60', f05: '3', f06: '50', f08: '2000', f08n: '4', f12: '1350', f12x: 'To see if people still say yes.', f13: '500',
      r1: 'It’s missing something we agreed.', r2: 'The layout and the fields.', kind: 'fix', trigger: 'the shared list is missing something we agreed', duty: 'send us the details', windowN: '7', windowU: 'calendar days', replyN: '5', replyU: 'working days', claim: '80', claimUse: '25', order: 'one',
      n1: 'quote follow-up', n2: 'On-time replies', n4: 'Setup', title: 'Quote Follow-Up Setup', gift: 'Open your last five quotes. For each one, can you see who follows it up, what happens next and when?',
      fu1: '40', fu2: '25', fu3: '10', fu4: '4', seller: 'Example Office Systems',
    },
    lists: {
      buyers: [
        { m01: 'small teams sending quotes every week', m03: '3', m04: '3', m05: '2', m06: '1', m06a: '20', m06b: '21', m07a: '10', m07b: '4', m07c: '1200', m08: 'yes', m09: 'self', m10: 'We set it up inside the system they already use.', m10x: 'yes' },
        { m01: 'teams that send a few quotes a year', m03: '1', m04: '2', m05: '3', m06: '2', m08: 'yes' }, { m01: 'teams changing to a new system', m03: '3', m05: '2', m06: '2', m08: 'changes', m08x: 'We don’t move old records.' },
      ],
      proof: [{ p02: 'demo', p01: 'effort', words: 'See it working with made-up records before you decide.', p04: 'own', p05: 'yes' }],
      fixes: [
        { phrase: 'I don’t want to move everything.', stage: 'before', lever: 'E', often: '2', hurts: 'stop', idea: 'Show it working in the system they already use', needed: 'yes', relevance: '3', can: 'yes', cost: '0', minutes: '20', fits: 'yes', reuse: 'yes' },
        { phrase: 'We forget to look at it.', stage: 'after', lever: 'E', often: '1', hurts: 'delay', idea: 'A weekly review card', needed: 'no', relevance: '2', can: 'yes', cost: '0', minutes: '0', fits: 'yes', reuse: 'yes' },
        { phrase: 'What if we need more help?', stage: 'after', lever: 'E', often: '0', hurts: 'minor', idea: 'Help at any time, for ever', needed: 'no', relevance: '1', can: 'no', cost: '200', minutes: '300', fits: 'no', reuse: 'no' },
      ],
      work: [{ f02: 'person who sets it up', minutes: '600', hourly: '30', free: '3600' }, { f02: 'person who checks it', minutes: '120', hourly: '50', free: '960' }],
      paid: [{ f09x: 'One setup', f09: '1100', same: 'yes' }, { f09x: 'One setup', f09: '1200', same: 'yes' }, { f09x: 'One setup', f09: '1300', same: 'yes' }],
      levels: [{ level: 'small', name: 'Plan only', gets: 'a session and a written plan you carry out yourself', not: 'the setup', price: '300', cost: '120', shown: 'no' }, { level: 'big', name: 'Setup and first month', gets: 'the setup, plus help while your team starts using it', price: '1600', cost: '650', how: 'replace', shown: 'no' }],
    },
    own: { E2: 'yes' },
    before: { O1: 'no', O2: 'no', O4: 'no' },
    done: ['sell', 'buyer', 'change', 'price', 'trust', 'speed', 'limits', 'buyers', 'proof', 'timing', 'fixes', 'work', 'costs', 'paid', 'levels', 'remedy', 'name', 'gift', 'funnel'],
  };
}
