// What the offer engine knows about everyday businesses. All examples are made up.
// Each problem has three fixes: one that changes how it feels, one that makes it easy,
// and one where the owner does it all. Fix lines are written to the customer.
import { NICHES_A } from './niches-a.v1.ts';
import type { Raw } from './niches-a.v1.ts';
import { NICHES_B } from './niches-b.v1.ts';
export type Core = 'health' | 'wealth' | 'relationships' | 'none';
export interface Fact { way: 'up' | 'flat' | 'down'; text: string; source: string; url: string }
/** What they say, what they're tired of, a short name for it, then the three fixes. */
export type Problem = [say: string, pain: string, tag: string, feel: string, easy: string, full: string];
/** A bonus: what it is, a name for it, and what it does for the customer. */
export type Extra = [what: string, name: string, so: string];
export interface Trade {
  id: string; label: string; note: string; words: RegExp; core: Core; facts: Fact[];
  /** Inside this market: who hurts most, who can pay, who is easy to find, and who there may be more of. */
  parts: [string, string, string, string];
  outcomes: [string, string, string]; triggers: [string, string]; problems: Problem[]; extras: [Extra, Extra]; evens: [string, string]; wow: [string, string]; boxes: [string, string];
}
export const CHECKED = 'December 2026';
const US = 'US Bureau of Labor Statistics', ooh = (path: string) => `https://www.bls.gov/ooh/${path}.htm`;
const jobs = (way: Fact['way'], who: string, change: string, path: string): Fact => ({ way, text: `In the US, jobs for ${who} are expected to ${change} between 2025 and 2035. The average for all jobs is 3% growth.`, source: US, url: ooh(path) });
const WELL: Fact = { way: 'up', text: 'People around the world spent about $7.5 trillion on feeling and looking well in 2025, up 8.9% in one year. It’s expected to grow about 7.7% a year until 2030.', source: 'Global Wellness Institute, 2026', url: 'https://globalwellnessinstitute.org/initiatives/global-wellness-economy/2026-global-wellness-economy-monitor/' };
export const NIGERIA: Fact = { way: 'up', text: 'In Nigeria, services grew 5.67% in the year to the third quarter of 2026, faster than the whole economy (4.99%).', source: 'National Bureau of Statistics, reported by Peoples Gazette', url: 'https://gazettengr.com/nigerias-gdp-grew-by-4-99-in-q3-2026-says-nbs/' };

export const TRADES: Trade[] = [
  { id: 'food', label: 'Food and drink', note: 'restaurant, catering, bakery', words: /\b(food|restaurant|cater\w*|cook\w*|chef|bak(e|ery|ing)|cakes?|meals?|cafe|coffee|kitchen|snacks?|drinks?)\b/i, core: 'none',
    facts: [{ way: 'flat', text: 'US restaurant sales are expected to grow only 1.3% in 2026 once you take out price rises. People still eat out, but a plain “good food” offer has to fight for them.', source: 'National Restaurant Association, February 2026', url: 'https://restaurant.org/research-and-media/research/research-reports/state-of-the-industry/' }, jobs('up', 'cooks', 'grow 7%', 'food-preparation-and-serving/cooks')],
    parts: ['working parents who are too tired to cook on weeknights', 'offices that feed their team every week', 'families planning a birthday', 'people who eat a special diet and struggle to find meals'],
    outcomes: ['sit down to a hot family dinner on a school night, with no cooking and no washing up', 'enjoy their own party, instead of hiding in the kitchen', 'put lunch on the table for the whole office, and hear people ask for more'],
    triggers: ['a dish we agreed is missing', 'the food arrives later than the time we agreed'],
    problems: [
      ['“It always comes late, or cold.”', 'cold food that turns up late', 'Cold Food', 'A message when your food leaves our kitchen, so you’re never left guessing', 'A delivery time you choose yourself, so dinner fits your evening', 'Our own driver brings it to your door in a heat-keeping bag, so it’s hot when you open it'],
      ['“What if my guests don’t like it?”', 'worrying that guests won’t like the food', 'Party Panic', 'A small tasting before the day, so you relax before anyone arrives', 'A ready-made menu for your kind of party, so you don’t have to plan one', 'We cook, serve and clear up, so you can sit down with your guests'],
      ['“I’m too tired to cook after work.”', 'cooking after a long day', 'Tired-Night Cooking', 'Tonight’s dinner sent to your phone each morning, so it’s one less thing on your mind', 'A weekly menu you tick once, so nobody has to ask what’s for dinner', 'Meals cooked and dropped off for the week, so you only warm them up'],
      ['“Someone in my family can’t eat that.”', 'cooking two different dinners', 'Separate Dinners', 'A card with every meal listing what’s in it, so you can eat without worry', 'Simple swaps for the things your family can’t eat', 'A menu built around your family’s needs, so everyone eats together'],
    ], extras: [['A recipe card for the dish everyone asks about', 'The Secret Dish Card', 'you can make it again at home'], ['A free dessert for the birthday person', 'The Birthday Surprise', 'they feel special at the table']], evens: ['you’ve never planned a party before', 'everyone in your house likes different food'], wow: ['Dinner’s Done', 'Sit-Down Party'], boxes: ['Plan', 'Menu'] },
  { id: 'beauty', label: 'Hair, beauty and skin', note: 'salon, barber, nails, make-up', words: /\b(hair\w*|salon|barber\w*|braid\w*|wigs?|nails?|make-?up|lash\w*|beauty|skin\w*|facials?|spa)\b/i, core: 'health',
    facts: [jobs('up', 'hairdressers, barbers and beauty workers', 'grow 7%', 'personal-care-and-service/barbers-hairstylists-and-cosmetologists'), WELL],
    parts: ['women whose hair was damaged by a rushed style', 'brides who want to look like themselves on the day', 'women with a big event this month', 'busy professionals who want a style that lasts for weeks'],
    outcomes: ['wake up with their hair already done, and walk out of the door ten minutes later', 'look in the mirror on their big day and smile', 'go four weeks without thinking about their hair'],
    triggers: ['the style comes loose in the first week', 'the colour isn’t the one we agreed'],
    problems: [
      ['“I wait for hours, even with an appointment.”', 'sitting for hours past your appointment', 'Salon Waiting', 'A message if we’re running late, so you wait at home and not in a chair', 'A chair kept only for you at your time', 'We come to your home with everything we need, so there’s no waiting room at all'],
      ['“It never looks like the picture.”', 'a style that looks nothing like the picture', 'Mirror Shock', 'A quick look at your photo together before we start, so we both see the same thing', 'A small trial first, so you see it on you', 'A full practice before your big day, with photos to compare'],
      ['“It’s ruined after a week.”', 'styles that fall apart in a week', 'One-Week Hair', 'A simple card that shows you how to keep it fresh', 'A small care kit to take home, so you have what you need', 'A free tidy-up visit in the second week, so it still looks new'],
      ['“They’re rough, and it hurts.”', 'sitting through pain to look good', 'Sore Heads', 'A stop word you can use any time, so you’re always in control', 'Your likes and dislikes written down, so you never explain twice', 'The same gentle stylist every visit'],
    ], extras: [['A satin scarf to protect your style at night', 'The Sleep-Safe Scarf', 'you wake up with it still in place'], ['A photo of your finished look, in good light', 'The Good-Light Photo', 'you have it to show, and to copy next time']], evens: ['you’ve had a bad salon visit before', 'your hair has been damaged before'], wow: ['Wake-Up Ready', 'Mirror Smile'], boxes: ['Hair Day', 'Promise'] },
  { id: 'fitness', label: 'Fitness and weight', note: 'trainer, gym, dance, yoga', words: /\b(fitness|gym|personal train\w*|work-?outs?|weight|yoga|pilates|dance|exercise)\b/i, core: 'health',
    facts: [jobs('up', 'fitness trainers', 'grow 7%', 'personal-care-and-service/fitness-trainers-and-instructors'), WELL],
    parts: ['new mums who don’t feel like themselves yet', 'busy managers whose doctor told them to move more', 'people who joined a gym and stopped going', 'people over fifty who want to stay strong'],
    outcomes: ['climb the stairs with the shopping and still have breath to talk', 'put on the jeans at the back of the wardrobe', 'play with their children without needing to sit down'],
    triggers: ['we miss a session we planned with you', 'your plan isn’t ready on the day we agreed'],
    problems: [
      ['“I always give up after two weeks.”', 'starting again every Monday', 'Monday Restarts', 'A short message on the hard days, so you don’t have to do it alone', 'Sessions already in your calendar, so you never have to decide', 'A coach who meets you at the door and does each session with you'],
      ['“Everyone at the gym will look at me.”', 'feeling watched in a room full of strangers', 'Gym Nerves', 'A first visit when it’s quiet, just to look around', 'A small group of people starting at the same level', 'Private sessions in your own home'],
      ['“I don’t have an hour a day.”', 'giving up your whole evening', 'Lost Evenings', 'A simple tracker, so you see the short sessions add up', 'Short sessions that fit in a lunch break', 'We come to your office or home, so there’s no travel time'],
      ['“The diet makes me miserable.”', 'eating food you hate', 'Sad Salads', 'A list of the foods you love that can stay', 'A shopping list for each week, ready to use', 'Meals planned around what your family already eats'],
    ], extras: [['A playlist made for short sessions', 'The No-Excuses Playlist', 'you start before you talk yourself out of it'], ['A one-page guide to eating out without stress', 'The Eat-Out Guide', 'you can still enjoy dinner with friends']], evens: ['you’ve given up before', 'you’re busy most evenings'], wow: ['Back in My Jeans', 'Strong Again'], boxes: ['Plan', 'Club'] },
  { id: 'health', label: 'Health and care', note: 'clinic, dentist, therapy, home care', words: /\b(health\w*|clinic|dentist|dental|doctor|therap\w*|nurs\w*|pharmac\w*|physio\w*|nutrition\w*|diet\w*|care home|elderly|massage)\b/i, core: 'health',
    facts: [WELL, jobs('up', 'marriage and family therapists', 'grow 14%', 'community-and-social-service/marriage-and-family-therapists')],
    parts: ['people who have put off a visit for months because they’re nervous', 'grown-up children looking after an ageing parent', 'families who live or work close by', 'people who want to stay well, before anything goes wrong'],
    outcomes: ['stop putting it off, and leave the first visit feeling calm', 'know exactly what happens next, in words they understand', 'go to work knowing Mum is looked after'],
    triggers: ['we start more than half an hour after your appointment time', 'you leave without the written plan we agreed'],
    problems: [
      ['“I’m scared it will hurt.”', 'dreading the visit for days', 'Visit Nerves', 'We tell you what comes next at every step, and stop when you lift your hand', 'A first visit that’s only a chat', 'One person who stays with you from the door to the end'],
      ['“They talk, and I don’t understand.”', 'going home more confused than before', 'Doctor Talk', 'Time kept at the end just for your questions', 'A one-page plan in plain words to take home', 'A follow-up call to go through it with you and your family'],
      ['“I sit there for hours.”', 'losing a whole day to a waiting room', 'Waiting Rooms', 'A message when we’re nearly ready for you', 'Your forms filled in before you arrive', 'A home visit, so you don’t travel or wait'],
      ['“I never know what it will cost.”', 'surprise bills', 'Surprise Bills', 'The price told to you before anything starts', 'A simple price list you can read at home', 'One price for the whole plan, agreed in writing'],
    ], extras: [['A one-page list of questions to ask at any appointment', 'The Ask-Anything List', 'you don’t go home wishing you had asked'], ['A reminder before every visit', 'The Never-Forget Reminder', 'it’s one less thing to keep in your head']], evens: ['you’ve put it off for years', 'you’re nervous about every visit'], wow: ['Calm Visit', 'Peace of Mind'], boxes: ['Plan', 'Care Plan'] },
  { id: 'clean', label: 'Cleaning and laundry', note: 'homes, offices, clothes', words: /\b(clean\w*|laundry|dry[- ]clean\w*|wash\w*|housekeep\w*|maid|janitor\w*|fumigat\w*)\b/i, core: 'none',
    facts: [jobs('flat', 'cleaners', 'grow 2%', 'building-and-grounds-cleaning/janitors-and-building-cleaners')],
    parts: ['working parents who spend their weekend cleaning', 'small offices that welcome clients every week', 'people who are moving house this month', 'landlords with short-stay flats to turn around fast'],
    outcomes: ['come home on Friday to a clean house, and keep the whole weekend', 'walk into a clean office every Monday', 'open the door to surprise guests without panicking'],
    triggers: ['a room on your checklist isn’t clean', 'we don’t turn up on the day we agreed'],
    problems: [
      ['“They don’t turn up, and don’t call.”', 'a cleaner who doesn’t turn up', 'No-Shows', 'A message when we’re on our way, and another when we’re done', 'The same day and time every week, so you never have to chase', 'A second cleaner ready to step in if yours is ill'],
      ['“I end up doing it again myself.”', 'cleaning up after the cleaner', 'Second Cleaning', 'A photo of each finished room, so you know before you get home', 'Your own checklist, room by room, that we follow every time', 'A supervisor who checks each room before we leave'],
      ['“I don’t want strangers in my home.”', 'strangers walking around your home', 'Stranger Worry', 'You meet your cleaner before the first visit', 'The same face every time', 'Keys kept in a locked box, and signed in and out'],
      ['“I have to tidy up before they come!”', 'tidying up before the cleaner comes', 'Pre-Cleaning', 'No need to tidy first. We’ve seen it all, and nobody will judge', 'A short note from you is all we need', 'We tidy, wash up and make the beds before we start cleaning'],
    ], extras: [['The inside of your fridge, done on the first visit', 'The Fridge Refresh', 'you open the door and smile'], ['Fresh flowers on the table after the first clean', 'The Welcome-Home Flowers', 'the house feels special when you walk in']], evens: ['you’ve been let down before', 'the house is a mess right now'], wow: ['Weekend Back', 'Fresh Monday'], boxes: ['Clean', 'Home Plan'] },
  { id: 'repair', label: 'Repairs and building', note: 'cars, phones, plumbing, painting', words: /\b(repair\w*|mechanic\w*|plumb\w*|electric\w*|paint\w*|build(er|ers|ing)|carpent\w*|roof\w*|fix\w*|garage|solar|air ?con\w*|install\w*)\b/i, core: 'none',
    facts: [jobs('up', 'car mechanics', 'grow 5%', 'installation-maintenance-and-repair/automotive-service-technicians-and-mechanics')],
    parts: ['families with one car who need it for work and school', 'landlords who look after several homes', 'homeowners on one street or estate', 'people with older cars who want to keep them going'],
    outcomes: ['turn the key every morning and just drive', 'have it fixed once, and forget about it', 'know what’s wrong and what it costs before anyone picks up a tool'],
    triggers: ['the same fault comes back', 'the bill is higher than the price we agreed'],
    problems: [
      ['“They find something new to charge me for.”', 'a bill that keeps growing', 'Growing Bills', 'A photo of the problem, so you see what we see', 'A written price before any work, and nothing extra without your yes', 'One agreed price for the whole job, parts and all'],
      ['“It broke again a week later.”', 'paying twice for the same problem', 'Comeback Faults', 'The old part handed back to you, so you know it was changed', 'A short list of what we tested before you leave', 'A free check-up after the first month'],
      ['“I took a day off, and no one came.”', 'waiting in all day for no one', 'All-Day Waiting', 'A message when we’re on our way', 'An arrival window you choose', 'We collect your car or phone, and bring it back fixed'],
      ['“I don’t understand what they’re saying.”', 'feeling foolish at the garage', 'Jargon', 'No question is silly, and we answer in plain words', 'A simple drawing of what’s wrong and why', 'A short video of the fault and the fix, sent to your phone'],
    ], extras: [['A one-page guide to small faults you can spot early', 'The Catch-It-Early Guide', 'a small fault stays small'], ['A reminder when your next check is due', 'The No-Surprise Reminder', 'you don’t have to remember the date']], evens: ['someone else couldn’t find the fault', 'you know nothing about tools'], wow: ['Fixed Once', 'Just Drive'], boxes: ['Repair', 'Promise'] },
  { id: 'teach', label: 'Lessons, courses and coaching', note: 'tutor, driving, music, life coach', words: /\b(tutor\w*|teach\w*|lessons?|class(es)?|courses?|coach\w*|training|workshops?|school|exam\w*|learn\w*|time management)\b/i, core: 'wealth',
    facts: [jobs('flat', 'tutors', 'stay about the same', 'education-training-and-library/tutors')],
    parts: ['parents whose child has an exam in the next few months', 'managers whose company pays for training', 'parents in one school or group chat', 'adults who are changing careers'],
    outcomes: ['open the exam paper and know where to start', 'do it by themselves, without looking at the notes', 'use it at work the very next morning'],
    triggers: ['we cancel a lesson and don’t replace it that week', 'the plan we agreed isn’t ready on time'],
    problems: [
      ['“I buy courses and never finish them.”', 'one more course you never finish', 'Unfinished Courses', 'A chart that shows how far you’ve come', 'Short lessons with one thing to do in each', 'A coach who checks your work each week and helps you when you’re stuck'],
      ['“It’s too fast, and I get lost.”', 'sitting in class feeling lost', 'Lost in Class', 'Questions are welcome at any time, by message', 'A recording of every lesson to watch again', 'One-to-one lessons that move at your speed'],
      ['“I learn it, then I can’t use it.”', 'learning things you can’t use', 'Boring Theory', 'A small win to show someone after the first lesson', 'Ready-made examples from your own kind of work', 'We do your first real one together, start to finish'],
      ['“My child hates studying.”', 'fighting about homework every night', 'Homework Fights', 'A short note to parents after each lesson, so you don’t have to ask', 'A weekly plan for the fridge door', 'We handle all the study planning, so home stays peaceful'],
    ], extras: [['A one-page cheat sheet for the night before', 'The Night-Before Sheet', 'you can go to bed calm'], ['A practice test with the answers explained', 'The Dress Rehearsal', 'the real one feels familiar']], evens: ['you’ve failed before', 'you haven’t studied for years'], wow: ['Finally Finished', 'Ready for the Day'], boxes: ['Programme', 'Plan'] },
  { id: 'events', label: 'Events and photos', note: 'weddings, parties, photographer, DJ', words: /\b(event\w*|wedding\w*|part(y|ies)|photo\w*|video\w*|dj|decor\w*|bride\w*|planner)\b/i, core: 'relationships',
    facts: [jobs('up', 'event planners', 'grow 6%', 'business-and-financial/meeting-convention-and-event-planners'), jobs('down', 'photographers', 'fall by 1%', 'media-and-communication/photographers')],
    parts: ['couples planning a wedding with no help from family', 'companies that hold an event every quarter', 'families with a big birthday this year', 'small businesses that need fresh photos every month'],
    outcomes: ['enjoy their own wedding, without looking at the clock once', 'look at the photos in twenty years and feel it all again', 'walk in as a guest at their own party'],
    triggers: ['a supplier we booked for you doesn’t turn up', 'your photos aren’t ready on the date we agreed'],
    problems: [
      ['“What if something goes wrong on the day?”', 'lying awake worrying about the day', 'Wedding Nerves', 'One calm person to call, day or night, in the last week', 'A plan for the day, minute by minute', 'We run the whole day, and you only hear about the good parts'],
      ['“I look stiff in photos.”', 'photos you don’t want to show anyone', 'Stiff Smiles', 'We chat and walk first, so you forget the camera', 'A short guide on what to wear', 'A practice shoot before the day'],
      ['“We waited months for the photos.”', 'waiting months for your photos', 'Photo Waiting', 'A few favourites sent the next morning', 'A set date for the full album, in writing', 'A printed album designed and delivered for you'],
      ['“I have twenty people to chase.”', 'chasing suppliers every evening', 'Supplier Chasing', 'A short update every Friday, so you can relax at the weekend', 'One shared list of who does what', 'We book, chase and pay every supplier for you'],
    ], extras: [['A thank-you card with your favourite photo', 'The Thank-You Card', 'your guests remember the day too'], ['A small emergency kit on the day, from safety pins to plasters', 'The Just-in-Case Kit', 'a loose button is fixed in a minute']], evens: ['you’re planning it on your own', 'you hate having your photo taken'], wow: ['Guest at My Own Party', 'Feel It Again'], boxes: ['Package', 'Day'] },
  { id: 'shop', label: 'Things people buy', note: 'clothes, shoes, gifts, furniture', words: /\b(cloth\w*|shoes?|bags?|jewel\w*|gifts?|furniture|store|shop|fabric\w*|perfume\w*|toys?|gadgets?|products?|fashion|candles?)\b/i, core: 'none',
    facts: [jobs('flat', 'shop workers', 'stay about the same', 'sales/retail-sales-workers')],
    parts: ['people who can’t find their size anywhere', 'people buying a gift for someone who has everything', 'customers who have bought once before', 'parents who buy the same things again every season'],
    outcomes: ['open the box, put it on, and it just fits', 'hand over a gift and watch someone’s face light up', 'wear it out of the door the same day'],
    triggers: ['it doesn’t fit', 'it arrives broken'],
    problems: [
      ['“What if it doesn’t fit?”', 'guessing your size', 'Wrong Sizes', 'Photos of real people wearing each size', 'A simple size chart you can check with a tape at home', 'We send two sizes, and you hand one back'],
      ['“It looked better online.”', 'a parcel that looks nothing like the photo', 'Parcel Regret', 'A short video of the real thing before you pay', 'Clear photos in daylight, from every side', 'A swap at your door if it isn’t what you saw'],
      ['“I don’t know which one to choose.”', 'staring at too many choices', 'Endless Choices', 'Tell us who it’s for, and we’ll name three', 'A ready-made set that goes together', 'We choose, wrap and write the card for you'],
      ['“It might not come in time.”', 'refreshing a tracking page all day', 'Late Parcels', 'A message at every step until it’s in your hands', 'A clear last order day for each date', 'Same-day delivery by our own rider'],
    ], extras: [['Gift wrapping and a handwritten card', 'The Ready-to-Give Wrap', 'you can hand it over straight away'], ['A small care kit to keep it looking new', 'The Stay-New Kit', 'you know just how to look after it']], evens: ['you’re between sizes', 'an online order let you down before'], wow: ['Perfect Fit', 'Big Smile'], boxes: ['Box', 'Set'] },
  { id: 'pro', label: 'Business and money help', note: 'accounts, legal, marketing, advice', words: /\b(account\w*|book-?keep\w*|tax\w*|legal|law\w*|consult\w*|market(ing|er)|financ\w*|insur\w*|recruit\w*|admin|virtual assistant|brand\w*|social media|adverts?|copywrit\w*|investment)\b/i, core: 'wealth',
    facts: [jobs('up', 'accountants', 'grow 5%', 'business-and-financial/accountants-and-auditors'), jobs('flat', 'personal money advisers', 'grow 1%', 'business-and-financial/personal-financial-advisors')],
    parts: ['shop owners who are behind on their books', 'growing companies that just hired their first five people', 'owners in one trade group or market', 'people who sell online and have never kept proper records'],
    outcomes: ['know how much money they really made, any day of the week', 'sleep the night before the tax deadline', 'take a Friday off without the business stopping'],
    triggers: ['we file later than the date we agreed', 'the report is missing something we agreed'],
    problems: [
      ['“I’m so behind, I’m embarrassed.”', 'a drawer full of receipts', 'Receipt Drawers', 'No judging. Send it messy, just as it is', 'A photo of each receipt from your phone is enough', 'We sort the whole backlog for you'],
      ['“They only call when something’s wrong.”', 'finding out about problems too late', 'Bad-News Calls', 'A two-line update every Friday, even when all is well', 'One named person who knows your business', 'A monthly call where we explain your numbers in plain words'],
      ['“I pay, and don’t know what I’m getting.”', 'paying for work you can’t see', 'Mystery Work', 'A short list of what we did, every month', 'A shared page where you see each job move', 'A plan for the year, agreed and reviewed with you'],
      ['“It takes me weeks to get them what they need.”', 'chasing paperwork at night', 'Paper Chasing', 'A reminder before each date, so nothing creeps up on you', 'One short checklist, asked for once', 'We collect it straight from your bank and your team, with your permission'],
    ], extras: [['A one-page calendar of the dates that matter', 'The No-Panic Calendar', 'no deadline sneaks up on you'], ['A simple sheet that shows what you can pay yourself', 'The Pay-Yourself Sheet', 'you know what’s yours to spend']], evens: ['your papers are in a mess', 'you’re months behind'], wow: ['Sleep-Well Numbers', 'Friday Off'], boxes: ['Plan', 'Service'] },
  { id: 'tech', label: 'Websites, apps and tech', note: 'web design, software, computer help', words: /\b(websites?|web ?design\w*|apps?|software|automation|crm|comput\w*|it support|data|online shop|ai)\b/i, core: 'wealth',
    facts: [jobs('up', 'people who make and test software', 'grow 10%', 'computer-and-information-technology/software-developers')],
    parts: ['owners whose website brings in no customers', 'clinics and agencies that lose bookings after hours', 'shops that still take every order by hand', 'small firms that want to use new tools but don’t know where to start'],
    outcomes: ['wake up to new bookings that came in overnight', 'update their own website in five minutes', 'find any customer’s details without asking anyone'],
    triggers: ['a page we agreed is missing', 'something we built stops working'],
    problems: [
      ['“My last developer disappeared.”', 'a developer who disappears', 'Vanishing Developers', 'A reply the same working day, even if it’s only “we’re on it”', 'All the logins in your name from day one', 'We look after it every month, so you never have to call around'],
      ['“I’m not good with computers.”', 'feeling lost in your own website', 'Tech Fear', 'You talk, we listen. No tech words', 'Short videos of your own site, showing where to click', 'We make the changes for you when you send a message'],
      ['“It dragged on for months.”', 'projects that never end', 'Endless Projects', 'A picture of your first page in the first days', 'One list of what we need, asked for once', 'We write the words and find the pictures, so nothing waits for you'],
      ['“It looks nice, but nobody contacts me.”', 'a pretty website that nobody uses', 'Quiet Websites', 'We look at it with one of your real customers', 'One clear button on every page', 'We connect it to your phone, so each new message gets an answer'],
    ], extras: [['A short video that shows you round your new site', 'The Show-Me-Round Video', 'you don’t feel lost in it'], ['A list of the first five things to post', 'The First-Posts List', 'you never stare at an empty box']], evens: ['you’re not good with computers', 'your last developer disappeared'], wow: ['Open All Night', 'New Bookings'], boxes: ['Website', 'Setup'] },
  { id: 'family', label: 'Family and relationships', note: 'childcare, dating, marriage, pets', words: /\b(child\w*|nursery|nanny|bab(y|ies)|kids?|parent\w*|dating|marriage|relationship\w*|couples?|pets?|dogs?)\b/i, core: 'relationships',
    facts: [jobs('up', 'marriage and family therapists', 'grow 14%', 'community-and-social-service/marriage-and-family-therapists'), jobs('down', 'childcare workers', 'fall by 2%', 'personal-care-and-service/childcare-workers')],
    parts: ['parents going back to work for the first time', 'two-income families who need late pick-up', 'parents at one school', 'couples who want help before things get bad'],
    outcomes: ['get through a work meeting without checking the phone once', 'have dinner together and really talk', 'pick up a happy child who doesn’t want to leave'],
    triggers: ['we’re not there at the time we agreed', 'you don’t get the daily update we agreed'],
    problems: [
      ['“I’ll worry about them all day.”', 'worrying all day at work', 'All-Day Worry', 'A photo and a short note in the middle of the day', 'The same carer every day', 'One carer for a small group, so your child always has someone close'],
      ['“It feels awkward to talk about it.”', 'having the same argument again', 'Same Old Arguments', 'A first chat with no notes and no pressure', 'Simple questions you can ask each other at home', 'A guide who sits with you both and keeps it fair'],
      ['“Pick-up time doesn’t work for us.”', 'racing the clock to pick-up', 'Pick-Up Panic', 'No cross faces if traffic is bad. Just message us', 'A later pick-up you can book by message', 'We bring your child home to you'],
      ['“How do I know I can trust you?”', 'leaving your family with a stranger', 'Stranger Worry', 'You meet us first, and stay as long as you like', 'Our rules and checks written down for you', 'A half-day trial with you in the next room'],
    ], extras: [['A small album at the end of each term', 'The Little Moments Album', 'you get to see what you missed'], ['A list of rainy-day games', 'The Rainy-Day List', 'wet weekends are fun too']], evens: ['you’ve never left your child with anyone', 'you’ve tried talking about it before'], wow: ['Happy Pick-Up', 'Really Talk'], boxes: ['Days', 'Plan'] },
  { id: 'property', label: 'Homes and property', note: 'renting, selling, interiors, moving', words: /\b(property|real estate|estate agent|rent\w*|landlord\w*|interior\w*|moving|movers?|mortgage\w*|houses?)\b/i, core: 'wealth',
    facts: [jobs('flat', 'people who sell homes', 'grow 2%', 'sales/real-estate-brokers-and-sales-agents')],
    parts: ['landlords with an empty flat right now', 'people abroad who own a home here', 'families who need more space', 'first-time buyers who feel lost'],
    outcomes: ['hold the keys, and know there are no surprises behind the door', 'see the rent arrive every month without making a call', 'walk into a home that feels like home'],
    triggers: ['we send you a home that doesn’t match your list', 'the report isn’t ready on the day we agreed'],
    problems: [
      ['“They show me homes I’d never want.”', 'wasted Saturdays at the wrong homes', 'Wasted Saturdays', 'We listen first, and tell you if we don’t have it', 'A short video of each home before you travel', 'We visit first, and only take you to the ones that fit'],
      ['“I’m scared of being cheated.”', 'fear of being cheated', 'Fake Agents', 'You see the papers before you pay anyone', 'A plain list of every check, ticked off with you', 'A lawyer you choose checks it all with us'],
      ['“My tenant doesn’t pay on time.”', 'chasing rent every month', 'Rent Chasing', 'A message the day the rent arrives', 'One simple report each month', 'We find, check and look after the tenant for you'],
      ['“Moving day was a nightmare.”', 'broken boxes and lost things', 'Moving Mess', 'One person in charge, with a phone number that gets answered', 'Labels and boxes dropped off a week early', 'We pack, move and unpack, down to the kettle'],
    ], extras: [['A checklist for the first week in your new home', 'The First-Week Checklist', 'nothing gets forgotten in the boxes'], ['A list of trusted people near you, from plumber to painter', 'The Trusted-People List', 'you know who to call when something breaks']], evens: ['you live in another country', 'you’ve never done this before'], wow: ['Keys and Calm', 'Rent-Day Quiet'], boxes: ['Service', 'Plan'] },
  { id: 'other', label: 'Something else', note: '', words: /$^/, core: 'none', facts: [],
    parts: ['people who tried to fix this themselves and gave up', 'companies that already pay someone for this', 'friends of a happy customer', 'people who are doing this for the first time'],
    outcomes: ['stop thinking about it, because it’s finally handled', 'show it to someone they respect and feel proud', 'get their Saturday back'],
    triggers: ['something we agreed is missing', 'we finish later than the date we agreed'],
    problems: [
      ['“I’ve been let down before.”', 'people who promise and disappear', 'Let-Downs', 'A short update on a set day, even when there’s no news', 'What we agreed, in writing, on one page', 'One person who looks after everything and answers your calls'],
      ['“I don’t have time for this.”', 'losing your weekends to it', 'Lost Weekends', 'We tell you how little we need from you, before you start', 'One short list, asked for once', 'We do it all, and you only say yes at the end'],
      ['“What if I choose wrong?”', 'worrying that you chose wrong', 'Wrong Choices', 'We tell you honestly if it isn’t right for you', 'A small first step before the big one', 'We look at your situation and choose with you'],
      ['“It always takes too long.”', 'waiting with no news', 'Endless Waiting', 'A simple line that shows how far along we are', 'The first useful part handed over early', 'A start with everything prepared before day one'],
    ], extras: [['A one-page guide to getting the most from it', 'The Get-More Guide', 'it goes on helping you after we finish'], ['A check-in a few weeks later', 'The How’s-It-Going Call', 'small problems get fixed early']], evens: ['you’ve been let down before', 'you’re starting from nothing'], wow: ['Finally Handled', 'Saturday Back'], boxes: ['Plan', 'Service'] },
];
/** A close-fit business has everything its wider group has, with its own words. */
export type Niche = Trade & Pick<Raw, 'plain' | 'offers' | 'gets' | 'sells' | 'where' | 'unit' | 'pledge'> & { parent: string };
export const NICHES: Niche[] = [...NICHES_A, ...NICHES_B].map((r) => {
  const up = TRADES.find((t) => t.id === r.in)!;
  return { ...up, id: r.id, parent: r.in, label: r.label, note: '', words: r.words, parts: r.who, outcomes: r.wins, triggers: r.triggers, problems: r.problems, extras: r.extras, evens: r.evens, wow: r.wow, boxes: r.boxes ?? up.boxes, plain: r.plain, offers: r.offers, gets: r.gets, sells: r.sells, where: r.where, unit: r.unit, pledge: r.pledge };
});
export const findTrade = (id: string): Trade | undefined => TRADES.find((t) => t.id === id) ?? NICHES.find((n) => n.id === id);
/** The closest business we know: the fine one when we have it, or its wider group. */
export const packOf = (a: Record<string, unknown>): Trade | undefined => findTrade(String(a.sub ?? '')) ?? findTrade(String(a.trade ?? ''));
/** The closest matches first. Longer matching words count for more, and so does what they say first. */
export function guessNiches(text: string): Niche[] {
  const hits = NICHES.map((n) => { const found = [...text.matchAll(n.words)]; return { n, at: found[0]?.index ?? -1, size: [...new Set(found.map((m) => m[0].trim().toLowerCase()))].reduce((sum, w) => sum + w.length, 0) }; }).filter((x) => x.at >= 0);
  const first = Math.min(...hits.map((x) => x.at));
  return hits.sort((x, y) => y.size + (y.at === first ? 8 : 0) - (x.size + (x.at === first ? 8 : 0)) || x.at - y.at).slice(0, 3).map((x) => x.n);
}
/** The kind of business the words sound like, as a suggestion only. */
/** People say what they do first, so the earliest match wins. */
export const guessTrade = (text: string) => TRADES.map((t) => ({ t, at: text.search(new RegExp(t.words.source, 'i')) })).filter((x) => x.at >= 0).sort((x, y) => x.at - y.at)[0]?.t;

/** Ten honest ways to make people more sure it will work. A line is added only if the owner ticks it. */
export const BELIEFS: { id: string; label: string; why: string; line: string }[] = [
  { id: 'before', label: 'Show a real before and after', why: 'Seeing is quicker than believing. A cleaner shows the same kitchen twice.', line: 'You can look at a real before and after before you decide.' },
  { id: 'try', label: 'Let them try a small piece first', why: 'A bakery gives a spoon of cake, and people stop wondering.', line: 'You can try a small part first, before you choose the whole thing.' },
  { id: 'story', label: 'Share a customer who was just like them', why: '“She has three children too” is stronger than any promise.', line: '' },
  { id: 'steps', label: 'Show each step before it happens', why: 'People trust what they can picture. A dentist who explains each step gets calmer patients.', line: 'You know each step before it happens.' },
  { id: 'person', label: 'Give them one named person', why: 'A name feels safer than “our team”.', line: 'You get one named person to talk to from start to finish.' },
  { id: 'list', label: 'Use the same written checklist every time', why: 'Pilots use a checklist, so nothing depends on luck.', line: 'We follow the same written checklist every time, and you can see it.' },
  { id: 'proof', label: 'Send proof as you go', why: 'A photo of each finished room beats “trust me, it’s clean”.', line: 'We send you proof as each part is done.' },
  { id: 'notfor', label: 'Say who it’s not for', why: 'When you turn some people away, the rest believe you more.', line: 'If we’re not right for you, we’ll tell you before you pay.' },
  { id: 'years', label: 'Show your training or years of doing this', why: 'Years of doing one thing well calm people down.', line: '' },
  { id: 'writing', label: 'Put what you agreed in writing', why: 'A written page says, “We’re not going anywhere.”', line: 'Everything we agree is written on one page, so nobody forgets.' },
];
/** Ways to cut the wait without cutting the quality. */
export const FASTER: { id: string; label: string; line: string }[] = [
  { id: 'reply', label: 'Reply the same day', line: 'We answer you the same day.' },
  { id: 'ready', label: 'Get everything ready before day one', line: 'We get everything ready before we start, so no day is wasted.' },
  { id: 'part', label: 'Hand over one finished part early', line: 'You get the first finished part early, and use it while we do the rest.' },
  { id: 'both', label: 'Do two jobs at the same time', line: 'We work on more than one part at once, so you wait less.' },
  { id: 'slot', label: 'Keep a time only for them', line: 'Your time is kept for you, so you don’t join a queue.' },
  { id: 'track', label: 'Can’t go faster? Show them where things are', line: 'You always know where things are, because we send a short update.' },
];
/** Ways to take the work off the customer. */
export const EASIER: { id: string; label: string; line: string }[] = [
  { id: 'bring', label: 'Bring everything that’s needed', line: 'We bring everything we need.' },
  { id: 'forms', label: 'Fill in the forms for them', line: 'We fill in the forms, and you only check them.' },
  { id: 'remind', label: 'Remember for them', line: 'We send you reminders, so you don’t have to remember.' },
  { id: 'one', label: 'Let one message start it', line: 'One message from you is enough to get started.' },
  { id: 'after', label: 'Clear up afterwards', line: 'We clear up afterwards and leave it ready to use.' },
  { id: 'show', label: 'Show them once how to use it', line: 'We show you how it works, so you never feel stuck.' },
];
/** Lenses for thinking of many ways to help with one problem. */
export const LENSES: { ask: string; options: string[] }[] = [
  { ask: 'Who gets it?', options: ['one person', 'a small group', 'hundreds of people at once'] },
  { ask: 'Who does the work?', options: ['they do it, and you show them how', 'you do it together', 'you do it all for them'] },
  { ask: 'Where?', options: ['at their door', 'at your place', 'by phone', 'on WhatsApp', 'as a short video', 'on one printed page'] },
  { ask: 'When?', options: ['the day before they start', 'on the first day', 'at the hardest moment', 'a month later'] },
  { ask: 'How do they reach you?', options: ['by message, any day', 'by phone, with one named person', 'on a short video call', 'in a group chat with others like them'] },
  { ask: 'What if?', options: ['they paid you ten times more', 'you had almost no money to do it', 'you had to help them in five minutes', 'they never had to speak to you'] },
];
export const BRICK = ['Build a wall.', 'Hold a door open.', 'Break it up and use it as gravel.', 'Heat it and keep a bed warm.', 'Stand on it to reach a shelf.', 'Put two under a plank and make a bench.', 'Use a tiny one as a paperweight.', 'Use a giant one as a stage.', 'Grind it down and make red paint.', 'Hollow it out and grow a plant in it.', 'Paint it and sell it as a bookend.', 'Lift it every morning as a weight.'];
/** Made-up ladders: the same skill, sold to a clearer and clearer person. */
export const LADDERS: { title: string; steps: [string, string][] }[] = [
  { title: 'A cooking class', steps: [['A cooking class for anyone', '$15'], ['Quick dinners for working parents', '$60'], ['Quick dinners for parents of fussy eaters', '$180'], ['Safe dinners for parents of a child with food allergies, taught in their own kitchen', '$900']] },
  { title: 'A haircut', steps: [['A haircut for anyone', '$20'], ['A haircut for curly hair', '$55'], ['Repair for curly hair damaged by heat', '$140'], ['Wedding-day curls for brides, with a practice day', '$650']] },
  { title: 'House cleaning', steps: [['We clean houses', '$40'], ['Weekly cleaning for working parents', '$75'], ['Move-out cleaning, so renters get their deposit back', '$190'], ['Same-day turnaround for owners of short-stay flats', '$700 a month']] },
];
export const CORE_WORDS: Record<Core, { name: string; say: string }> = {
  health: { name: 'Health', say: 'You’re in one of the three areas people have always paid for: health. When people feel better, look better or stop hurting, price matters less. So lead with the body and the feeling, not with your equipment.' },
  wealth: { name: 'Money and work', say: 'You’re in one of the three areas people have always paid for: money and work. When you help someone earn, keep or stop losing money, they can compare your price with what they get back. So show what the problem costs them today.' },
  relationships: { name: 'Love and family', say: 'You’re in one of the three areas people have always paid for: love and family. People spend with their heart here. So show the moment between two people, not the list of what you do.' },
  none: { name: 'None of these', say: 'You’re not directly in one of the big three (health, money, or love and family). That’s fine, but connect to one of them. A cleaner doesn’t only sell clean floors. They sell a whole Saturday with the family.' },
};
