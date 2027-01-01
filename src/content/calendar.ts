// Module 2: thirteen weeks of content, one free tool at a time. Ismail can change every title, day and word in his admin, and his words win.
import type { ToolId } from './tool-state.ts';

/** The five tools that aren't public keep their weeks and ideas. Their words lead to the tool in INSTEAD (tool-state.ts), so nobody is sent to a page that isn't there. */
/** The words that go out with a tool's picture post, its short videos and its WhatsApp status, and what each tool gives someone. */
export const TOOL_WORDS: Record<ToolId, { name: string; post: string; video: string; status: string; /** What to say in the desk video, about 45 seconds. */ script: string; gives: [string, string, string] }> = {
  'lost-patient-check': {
    name: 'Lost Patient Check', gives: ['What last month cost you, from your own numbers', 'Which of three mistakes to fix first', 'Five messages for the patients who went quiet'],
    post: 'They asked about braces. You answered. Then nothing.\n\nThat isn’t always a no. Sometimes they’re comparing prices, asking at home, or having a busy week.\n\nHow many people asked you last month and never heard from you a second time?\n\nThe free 2-Minute Lost Patient Check shows what that cost you. It’s at the link in my profile.\n\n#DentalPractice #Orthodontics #DubaiDentist #ScaleWithOlaiya',
    video: 'They asked about aligners, then disappeared. See what last month cost your practice. The free Lost Patient Check takes two minutes. Link in my profile.',
    status: 'Patients ask, then go quiet? See what last month cost your practice:',
    script: 'Someone asked you about braces last month. You answered. Then they went quiet, and so did you.\n\nThat wasn’t always a no. They were comparing prices, or asking at home, and another dentist wrote to them again.\n\nSo I made a check for dental practices. It asks seven quick questions about last month. How many people asked, how many booked, and how many never heard from you a second time. Then it shows you what that cost, from your own numbers.\n\nYou see the number before it asks who you are. It’s free, and it takes two minutes. It’s on scalewitholaiya.com/check.',
  },
  'lost-customer-check': {
    name: 'Lost Customer Check', gives: ['What last month cost you, from your own numbers', 'Which of three mistakes to fix first', 'Five messages for the customers who went quiet'],
    post: 'They asked for your price. You answered. Then nothing.\n\nThat isn’t always a no. Sometimes they’re comparing prices, asking at home, or having a busy week.\n\nHow many people asked you last month and never heard from you a second time?\n\nThe free 2-Minute Lost Customer Check shows what that cost you. It’s at the link in my profile.\n\n#SmallBusinessOwner #CustomerService #ScaleWithOlaiya',
    video: 'They asked your price, then disappeared. See what last month cost you. The free Lost Customer Check takes two minutes. Link in my profile.',
    status: 'People ask the price, then go quiet? See what last month cost you:',
    script: 'Someone asked for your price last month. You answered. Then they went quiet, and so did you.\n\nThat wasn’t always a no. They were comparing prices, or asking at home, and someone else wrote to them again.\n\nSo I made a check for business owners. It asks seven quick questions about last month. How many people asked, how many bought, and how many never heard from you a second time. Then it shows you what that cost, from your own numbers.\n\nYou see the number before it asks who you are. It’s free, and it takes two minutes. It’s on scalewitholaiya.com/start.',
  },
  diagnostic: {
    name: '30-Day Growth Plan', gives: ['One thing to do first', 'A simple plan for 30 days', 'A number that shows if it worked'],
    post: 'You don’t need ten goals for January. You need one that you finish.\n\nSwipe for a simple way to choose it. If you’re stuck between two, start with the place where customers slip away.\n\nWhat’s your one thing this month? Tell me below.\n\nThe free 2-Minute Lost Customer Check can help you choose. It’s at the link in my profile.\n\n#SmallBusinessOwner #BusinessGrowth #ScaleWithOlaiya',
    video: 'Pick one thing and give it 30 days. The free Lost Customer Check shows what one of them may be costing you. Link in my profile.',
    status: 'Trying to fix everything this January? Pick one thing. See what the quiet ones cost you last month:',
    script: 'Don’t try to fix your whole business this January.\n\nIf you write down ten goals, you’ll start ten things. Pick one.\n\nAsk yourself where customers slip away first. Do too few people ask? Do you reply late? Or do they ask the price, then go quiet?\n\nFix that one for 30 days. Write down one number to watch, such as how many people got a reply the same day.\n\nIf you can’t choose, begin with the people who already asked. I made a free check for that. Seven quick questions, and the Lost Customer Check shows what the quiet ones cost you last month. It’s on scalewitholaiya.com.',
  },
  assessment: {
    name: 'Business Check', gives: ['Where customers may be slipping away', 'The first thing to fix', 'What to do for the next 30 days'],
    post: 'Before you pay for an advert, look at your last five enquiries.\n\nDid you answer the same day? Did you write a second time? The empty box tells you what to fix first.\n\nTry it now and tell me which box was empty.\n\nThe free 2-Minute Lost Customer Check goes further. It shows what the quiet ones cost you last month, at the link in my profile.\n\n#SmallBusinessOwner #CustomerService #ScaleWithOlaiya',
    video: 'How many customers are you losing without knowing it? The free Lost Customer Check shows what they cost you last month. Link in my profile.',
    status: 'Where did your last five enquiries go? See what the quiet ones cost you:',
    script: 'Where did your last five enquiries go?\n\nNot the ones who bought. The others.\n\nDid you answer them the same day? Did you write a second time? Or did you mean to, and forget?\n\nBefore you look for more customers, keep the people who already asked.\n\nSo look at your own numbers. The Lost Customer Check is free, and it shows what the quiet ones cost you last month. It’s on scalewitholaiya.com.',
  },
  calculator: {
    name: 'Follow-Up Calculator', gives: ['A picture of what slips away each month', 'What better follow-up could be worth', 'A sum you can test with your own numbers'],
    post: 'They asked for the price, then went quiet. That isn’t always a no.\n\nThe sum in these pictures is made up. Yours will be different, so work out your own.\n\nWhen did you last write to someone who went quiet?\n\nThe free 2-Minute Lost Customer Check is at the link in my profile.\n\n#SalesTips #SmallBusinessOwner #ScaleWithOlaiya',
    video: 'They asked the price, then disappeared. See what the quiet ones cost you last month. The free Lost Customer Check, link in my profile.',
    status: 'People ask your price, then go quiet? See what that cost you last month:',
    script: 'They asked for the price. Then they disappeared.\n\nHere’s a made-up example. Twenty people ask your price this month. Five buy, and fifteen go quiet.\n\nYou write to those fifteen once more, politely, and two of them buy. If each one spends $50, that’s $100 from one message.\n\nYour numbers will be different, so work out your own. The Lost Customer Check is free, on scalewitholaiya.com/lost-customer-check. Then go and write that second message today.',
  },
  'website-check': {
    name: 'Website Check', gives: ['What a new customer would notice', 'What to fix first on your website', 'A check that only needs your web address'],
    post: 'Give your website to someone who doesn’t know your business. Five seconds, then take the phone back.\n\nAsk what you sell, and what they’d press next. If they can’t say, start with your first line.\n\nThe examples here are made up.\n\nThe free Website Check shows you what to fix first. It’s at the link in my profile.\n\n#WebsiteTips #SmallBusinessNigeria #ScaleWithOlaiya',
    video: 'Can a stranger tell what you sell in five seconds? Check your website free. Link in my profile.',
    status: 'Does your website bring you messages? Check what a new customer would notice first:',
    script: 'Give your website to a stranger for five seconds. Then take the phone back.\n\nAsk two questions. What do I sell? What would you press next?\n\nIf they can’t say, the colours aren’t the problem. The words are.\n\nYour first line should say who you help and what they get. Then one clear button.\n\nI made a free Website Check. Type in your address, and it shows what a new customer would notice, and what to fix first. It’s on scalewitholaiya.com.',
  },
  prompts: {
    name: 'Ready-Made Prompts', gives: ['24 ready-made pieces of writing', 'Your own details added for you', 'Words ready to copy'],
    post: 'AI can help you write faster. It doesn’t need your customer’s name to do it.\n\nSave this for the next time you or your team are about to press paste.\n\nWhat would you add to the list?\n\nI’ve put 24 ready-made pieces of writing on my website, free. The link is in my profile. I also teach this to teams of 2 to 10.\n\n#AIForBusiness #SmallBusinessNigeria #ScaleWithOlaiya',
    video: 'Write the answer once, then use it every day. 24 ready-made pieces of writing, free. Link in my profile.',
    status: 'Typing the same answers every day? Here are 24 ready-made ones, free:',
    script: 'A customer messages you at 10pm. “How much is it? Do you deliver?”\n\nYou’ve typed that answer a hundred times. So write it once, properly.\n\nGive the price. Say where you deliver. Then ask one question back, like “Which area are you in?” Now the conversation moves.\n\nIf you’re stuck on the words, I’ve put 24 ready-made pieces of writing on my website. Pick one, add your details, and copy. They’re free, at scalewitholaiya.com/prompts.\n\nRead every word before you send it. That part stays with you.',
  },
  checklist: {
    name: 'Time Back Checklist', gives: ['The repeat job to hand over first', 'How much time you could get back', 'The parts a person should keep'],
    post: 'Before you buy a tool, write down the job.\n\nOne page is enough: when it starts, the steps, and what finished looks like. Put a star beside the parts that need you, and hand over the rest.\n\nWhich job would you hand over first?\n\nIf it’s typing the same answers, the free Ready-Made Prompts give you the words. They’re at the link in my profile.\n\n#Productivity #SmallBusinessNigeria #ScaleWithOlaiya',
    video: 'What job did you do five times today? If it’s typing the same answers, start with words that are already written. Free, link in my profile.',
    status: 'What job did you do five times today? If it’s typing the same answers, here are 24 ready-made ones, free:',
    script: 'What job did you do five times today?\n\nThe same answer. The same invoice. The same reminder.\n\nBefore you buy any AI tool, do that job once more and write down each step. If a step needs your judgement, put a star beside it. Keep the stars, and hand over the rest.\n\nIf your job is typing the same answers, I’ve put 24 ready-made pieces of writing on my website. Pick one, add your details, and copy. They’re free, at scalewitholaiya.com/prompts.',
  },
  offer: {
    name: 'Offer Builder', gives: ['A clear promise your customers understand', 'A name, extras and a fair guarantee', 'Words ready to send today'],
    post: '“Quality service at affordable prices” could be anybody’s business.\n\nSay who it’s for, what they get, and what to do next. The cleaner in these pictures is made up, but the idea works for any trade.\n\nWrite your new line below, and I’ll read it.\n\nThe free Website Check shows if your website says it clearly. It’s at the link in my profile.\n\n#Marketing #SmallBusinessNigeria #ScaleWithOlaiya',
    video: 'What makes you different? Say it so people can picture it. Check if your website does, free. Link in my profile.',
    status: 'When someone asks what you sell, what do you say? Check if your website says it too, free:',
    script: '“Quality service at affordable prices.” Whose business is that? It could be anybody’s.\n\nNow listen to this one. It’s made up. “We clean small offices in Lekki after closing time, so your team walks into a fresh office every morning.”\n\nIt could be the same cleaner doing the same work. But now you know who it’s for and what you get.\n\nTry it with your business. Then type your address into the free Website Check, and see if a new customer would understand it. It’s on scalewitholaiya.com.',
  },
};
export const START_HERE = 'New here? I’m Ismail. I help business owners use AI in simple ways, so fewer customers slip away.\n\nIf you’re not sure where yours are going, send me a message. The first call is free. It takes 20 minutes, and we look for the first thing to fix.\n\n#SmallBusinessNigeria #AIForBusiness #ScaleWithOlaiya';

export const KINDS = { picture: 'Picture post', short: 'Short video', street: 'Street interview', lesson: 'YouTube lesson', trailer: 'YouTube trailer', newsletter: 'Newsletter' } as const;
export type Kind = keyof typeof KINDS;
/** Where each kind goes. A street interview goes out like any other short video. */
export const GOES: Record<Kind, string> = {
  picture: 'Instagram, and TikTok if you like', short: 'Instagram, TikTok, YouTube and your WhatsApp status', street: 'Instagram, TikTok, YouTube and your WhatsApp status', lesson: 'YouTube', trailer: 'YouTube', newsletter: 'Everyone on your list, from Resend',
};
export const STAGES = { todo: 'To do', made: 'Ready', posted: 'Posted', skipped: 'Skipped' } as const;
export type Stage = keyof typeof STAGES;

/** 'day': 0 is Monday. 'words': which words come with it. */
export interface Planned { day: number; kind: Kind; title: string; words?: 'post' | 'video' | 'start' }
export interface Week { monday: string; tool?: ToolId; /** Shown when the week has no tool of its own. */ about?: string; film: string; min: number; posts: Planned[] }
const mail: Planned = { day: 6, kind: 'newsletter', title: 'One idea, one link' };
const pic = (title: string, words?: Planned['words']): Planned => ({ day: 0, kind: 'picture', title, ...(words && { words }) });
const short = (day: number, title: string, words?: Planned['words']): Planned => ({ day, kind: 'short', title, ...(words && { words }) });
const street = (day: number, title: string): Planned => ({ day, kind: 'street', title, words: 'video' });
const lesson = (title: string): Planned => ({ day: 3, kind: 'lesson', title });

export const WEEKS: Week[] = [
  { monday: '2027-01-04', tool: 'diagnostic', film: 'The three launch videos and one desk video, in one block of about two hours', min: 300,
    posts: [pic('Don’t try to fix your whole business this January', 'post'), { day: 1, kind: 'picture', title: 'Start here. Pin it to the top of your page', words: 'start' }, short(2, 'The intro video'), { day: 3, kind: 'trailer', title: 'The channel trailer' }, short(4, 'The WhatsApp demo'), short(5, 'Don’t fix everything this January', 'video'), mail] },
  { monday: '2027-01-11', tool: 'assessment', film: 'Two street interviews and one desk video', min: 300,
    posts: [pic('Where did your last five enquiries go?', 'post'), street(2, 'Interview 1'), street(4, 'Interview 2'), short(5, 'How many customers are you losing?', 'video'), mail] },
  { monday: '2027-01-18', tool: 'calculator', film: 'Lesson 1, and two clips from it', min: 300,
    posts: [pic('They asked for the price. Then they went quiet', 'post'), short(2, 'They asked the price, then went quiet', 'video'), lesson('Lesson 1: Follow up without forgetting anyone'), short(5, 'A second clip from lesson 1', 'video'), mail] },
  { monday: '2027-01-25', tool: 'website-check', film: 'Four street interviews and one desk video. Keep two interviews for February', min: 345,
    posts: [pic('Give your website to a stranger for five seconds', 'post'), street(2, 'Interview 3'), street(4, 'Interview 4'), short(5, 'Give your website five seconds', 'video'), mail] },
  { monday: '2027-02-01', tool: 'prompts', film: 'Lesson 2, and two clips from it', min: 300,
    posts: [pic('What I’d never paste into AI', 'post'), short(2, 'A customer writes at 10pm. Who replies?', 'video'), lesson('Lesson 2: Answer customer enquiries with help from AI'), short(5, 'A second clip from lesson 2', 'video'), mail] },
  { monday: '2027-02-08', tool: 'checklist', film: 'One desk video. Ramadan is expected to begin about now', min: 210,
    posts: [pic('What job did you do five times today?', 'post'), short(2, 'What job did you do five times today?', 'video'), street(5, 'Interview 5'), mail] },
  { monday: '2027-02-15', tool: 'offer', film: 'Lesson 3, a short one, and one clip from it', min: 210,
    posts: [pic('“Quality service at affordable prices.” Whose business is that?', 'post'), lesson('Lesson 3: Create an offer people want, using AI'), short(5, 'What makes you different?', 'video'), mail] },
  { monday: '2027-02-22', about: 'The free tools together', film: 'One desk video', min: 210,
    posts: [pic('What owners told me'), short(2, 'Which free tool fits you?'), street(5, 'Interview 6'), mail] },
  { monday: '2027-03-01', about: 'The best of the free tools', film: 'Two desk videos', min: 210,
    posts: [pic('The Lost Patient Audit: what you get for $499'), short(2, 'First desk video', 'video'), short(5, 'Second desk video', 'video'), mail] },
  { monday: '2027-03-08', about: 'A week off', film: 'Nothing. Eid is expected about 10 March', min: 90,
    posts: [{ day: 2, kind: 'picture', title: 'A greeting for Eid, on the day itself' }, mail] },
  { monday: '2027-03-15', about: 'The second best', film: 'Lesson 4, and two clips from it', min: 300,
    posts: [pic('AI is not only for big companies'), short(2, 'A clip from lesson 4', 'video'), lesson('Lesson 4: How small businesses can actually use AI'), short(5, 'A second clip from lesson 4', 'video'), mail] },
  { monday: '2027-03-22', about: 'The third best', film: 'Two street interviews and one desk video', min: 300,
    posts: [pic('A question for owners'), street(2, 'Interview 7'), street(4, 'Interview 8'), short(5, 'One desk video', 'video'), mail] },
  { monday: '2027-03-29', about: 'The tool you choose', film: 'Lesson 5, joined from the eight interviews', min: 300,
    posts: [pic('What 90 days taught me'), short(2, 'A clip from lesson 5', 'video'), lesson('Lesson 5: I asked business owners how they use AI'), short(5, 'A second clip from lesson 5', 'video'), mail] },
];

/** What someone may agree to show. */
export const SHOWS = { face: 'Their face', name: 'Their name', business: 'Their business name' } as const;
export type Shows = keyof typeof SHOWS;
/** The promise on the form, and the same one as for reviews. */
export const DOWN_DAYS = 7;
