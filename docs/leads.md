# Leads (Module 4) and sales (Module 5)

Lead cards, the score, follow-up emails and call reminders. Ismail works from `/admin-olaiya/leads`.

- **Off by default.** Without `FIREBASE_SERVICE_ACCOUNT` and `CRON_SECRET` nothing here runs, and the site behaves as before. Then `Sending` starts at off, and the seven questions start hidden.
- **Look at it first.** On a Vercel preview, `/practice/leads` shows the desk with made-up people, and the free tools show the questions. Nothing typed into a preview's tools is saved or emailed. Locally, start with `LEADS_PRACTICE=1`.
- **Where things are.** Words: `src/content/lead-emails.ts`, `src/content/lead-messages.ts`, `tools/free-tools/src/questions/data.v1.ts`. Points: `src/lib/leads/score.ts`. Who gets which email: `src/lib/leads/sequences.ts`. What happens when: `src/lib/leads/run.ts`.
- **Data.** Two Firebase collections, `crmLeads` and `crmSettings`. Only the server reads or writes them. Do not add a rule that opens them to browsers.
- **When it runs.** `vercel.json` calls `/api/leads/daily` once a day, between 7 and 8 AM in Lagos. Vercel's free plan refuses anything more often. Call reminders are handed to Resend with their exact time, so they don't wait for it.
- **Tests.** `npm run test:leads` uses stand-ins for Google, Resend and Calendly. No real person, key or service is touched.
- **Changing a question's meaning?** Give the answer a new value, and raise `WORDING_VERSION` when any permission wording changes.
- **Not built.** Replies are recorded by hand, because the site can't see the inbox. Nothing deletes old cards by itself: the Privacy Policy says 24 months, so the first ones are due at the end of 2028.

## The two pathways
Every lead is on one of two pathways: a dental practice, or every other business (`src/content/pathways.ts`). `lead.pathway` holds it. A card without one asks; the code never guesses it from someone's words.

The whole admin is split the same way. One switch, Dental practices or Every other business, stands in the menu and on top of every page that belongs to one side: Prospects, Leads, Proposals, Invoices, Projects, Monthly Care, After the Work, Income, Links and Views, and Free Tools. The browser remembers it (`src/components/side/useSide.ts`), and `?side=dental` or `?side=general` in an address sets it. `?open=<card>` opens one client and goes to their side. Numbers, Hours and Costs, Second Check, How We Work, Full Copy and Content are for the whole business.

- A tool or form written for one side sends `pathway: 'dental'` or `pathway: 'general'` with the name and email (`/api/tool-lead`) and with the seven questions. It fills an empty side only (`takeSide` in `src/lib/leads/pathway.ts`), and never changes one that is set.
- People and prospects with no side wait under To Sort (`SortDesk.tsx`). Every page that leaves them out says how many there are.
- Where each side's people come from is `SIDE_PLACES` in `src/content/business.ts`: paid adverts and cold outreach for dentists, warm outreach and content for everyone else. First messages for each are in `src/content/prospects.ts`.
- Who to contact today is worked out once, in `src/lib/leads/today.ts`, for the Numbers page and the morning email.
- Invoice and paper numbers run in one line across both sides.

- The names of every service on both pathways are in `src/content/names.ts` and `src/content/sales.ts` (`nameFor`). The prices are the same.
- A sale follows the card until its first price goes out (`src/lib/leads/pathway.ts`). From then on it keeps the pathway it went out with, in `deal.path`. Nothing goes out while the pathway is not set.
- Every paper is written once, in `src/content/papers.ts`. `src/content/paper-words.ts` turns our own words into a dental practice's, or the audit's words into any business's. What a client told us is never changed.
- The agreements are in `src/content/agreements.ts`. The dental one is always the same. The general one is a template: each part without a reason to stay can be switched off on the card (`deal.plan.cut`), the numbers and cross-references follow by themselves, and `deal.plan.extra` adds his own words. All of them can be read under Proposals, Agreements.
- The Free Lost Patient Audit (`audit-free`) is for dental practices only. It has a short signed agreement, no price and never an invoice. `settings.freeAudits` is how many he gives in all (10 to begin with), and the server checks it each time.
- The questions for the call and the bar for a good fit are in `src/content/growth-call.ts`, the messages in `src/content/lead-messages.ts` and `src/content/lead-emails.ts`.
- A project, its tests and its questions follow the sale's pathway (`work.path`), and so do the Monthly Care check and the messages under After the Work. What a client told us is never changed.
- The review of a free audit always says that the audit was free, on the website, in the client's yes and in a story (`WAS_FREE`).
- The numbers page, the Income page and the Friday email count the two apart (`src/lib/leads/sides.ts`). Money follows the sale it was paid for. Whatever has no pathway gets its own line, so the lines add up to the whole, and a last line shows them together. A free audit is never a sale.
- Ismail's own messages open with "Assalamu alaikum". The card has a choice for "Hello" instead.

## Sales (Module 5)

The call sheet, stages 7 to 11, the eight doubts, the sales messages, payments and the monthly count. All on the same lead card.

- **Two switches, both off.** `sales` shows the sales steps on the cards. `pay` opens the payment page, and needs `PAYSTACK_SECRET_KEY` in Vercel. Both are in Settings on the lead desk.
- **Look at it first.** `/practice/leads` works on made-up sales, and `/practice/pay` shows the payment page. Add `?show=paid`, `dollars`, `checking`, `stopped`, `error` or `gone`.
- **Nothing is sent by itself.** Ismail sends every sales message. The daily check only tells him what is due. Nobody in a sales stage gets a Module 4 email.
- **Where things are.** Words and prices: `src/content/sales.ts`. Every step: `src/lib/leads/deal.ts`, with no secrets, so the practice page runs the same code. Payments and the rate: `src/lib/leads/pay.ts`.
- **Won** happens by itself, when the agreement is signed (builds and Monthly Care) and money has arrived. Nobody can choose it.
- **One currency for each client.** The price list is in dollars. A client in Nigeria gets one fixed price in naira, worked out from it on the day of the proposal, and never sees dollars. The same amount goes in the agreement and every invoice.
- **The rate** is the Central Bank of Nigeria's official one, passed on by Frankfurter. Nobody types it. It must be from the last 7 days, and a move over 5% is pointed out on the card.
- **Payments.** Each has a fixed amount, saved on the card. Something counts as paid only when Paystack's own record shows the same reference, amount and currency. That is checked when the client comes back, once a day for two weeks, and when Ismail presses Check with Paystack. If Paystack can't say, the page shows "We're checking" and no Pay button. There is no webhook to set up.
- **Online papers** (Proposals in the admin, off until switched on). `src/content/papers.ts` holds the approved words, and the card fills them in. For a build, Ismail signs the agreement himself when he sends the proposal. The client's yes sends the agreement, and their signature sends the signed copies and the first invoice.
- **What was sent never changes.** Each paper is frozen in `crmPapers` with a SHA-256 fingerprint of its words, and saved in one step with the card. While papers are out, the price on the card is locked. A correction takes them back and makes new ones with new numbers.
- **A signature** is a private link, the typed name, a ticked box and a 6-digit code sent to the client's own email. The code is stored only as a sealed hash, for 15 minutes and five tries. The record is the last page of the signed PDF.
- **On paper instead.** Every client can choose paper for an agreement or a quotation, on their page or by asking Ismail. They get the same words as a PDF with empty boxes and lines. The signed copy comes back as a scan or photos (up to 12 MB, sent in pieces and kept in `crmFiles`, which fits the free plans: requests stay under 0.7 MB, and the 1 GiB of free storage holds about 80 scans of the biggest size), or as the paper itself. Nothing counts until Ismail has checked it and pressed "Record the signature". The copies and the first invoice then follow, the same as online.
- **A quotation** names every other cost: software, a web address and hosting, travel, the room, and bank charges. `yesNote` says what a yes means. It stands beside the button, in the email and on the paper copy, and is kept with the yes.
- **How long things are kept.** Nothing is deleted by itself. A card with a signature can't be deleted in the admin. An unsigned one takes its papers and scans with it.
- **More than one sale.** Payments, signatures and Won belong to one sale. "Start another sale" keeps the first one on the card.
- **Test key.** With `sk_test_`, everything works, no money moves, and nothing counts as a sale.
- **Not built.** AI doesn't write proposals: "Copy proposal words" fills in what the card knows, for the Word file. A one-press proposal can come after three real ones. Refunds are made in Paystack.

## Projects (Module 6)

One page for each signed build, from the signature to thirty days after handover: dates, access, approved answers, changes, tests and fixes. Ismail works from `/admin-olaiya/projects`.

- **Look at it first.** `/practice/projects` runs on made-up clients.
- **It follows a signature.** A project can only start on a sale with `signedAt`, for Starter, Accelerator or Transformation. It fills itself in from the papers: start date, who decides, the number to beat, and the tests word for word (`TESTS` in `src/content/papers.ts`).
- **The tests send the invoice.** "Passed their tests" is the same `reached` step the invoices use. Once a sale has a project, that step refuses until every test on its list has passed, whichever page it is pressed on. For a Transformation, the first department has its own payment.
- **It sends nothing else.** No client gets an email from this page. The morning email to Ismail names what waits for him.
- **Dates.** Counted in working days from the start, without weekends, the days off on the page and the days he waited for the client. Fixed Nigerian holidays and Easter are filled in. Eid is typed. After handover, everything counts from the day it really happened.
- **A stage counts as finished** only with a date in "told them in writing", because refunds go by finished stage.
- **Data.** `work` on the sale, inside the lead card in `crmLeads`. No new collection. A card with a project can't be deleted. Text that looks like a password or a key is refused.
- **Where things are.** Words and usual days: `src/content/project.ts`. Dates and what waits: `src/lib/leads/work-plan.ts`. Steps: `src/lib/leads/work.ts`. Tests: `tests/leads/projects.test.ts`.

## Monthly Care (Module 7)

`/admin-olaiya/care` shows every client on Monthly Care. It has no switch and no collection of its own: everything sits on the sale (`deal.care`), and `/practice/care` runs the same steps on made-up clients.

- `src/content/care.ts` holds the limits that are counted, the check list, the six signs, the closing list and the messages. The limits in the papers are in `CARE` in `src/content/papers.ts`. A test keeps the two the same.
- `src/lib/leads/care-plan.ts` works out months, states, what is due, how a client is doing and the monthly report. `src/lib/leads/care.ts` holds the steps.
- **An unpaid month** holds back the next invoice. Care reads Paused from the day after the month begins. Recording the payment carries it on, and “Start again” moves that month to a new day with a new invoice.
- **Ending care** offers only last days that make sense. Invoices for later months are cancelled and the client is emailed. Money for a month that won't happen stays on the list until it has been sent back. Care closes when the last day has passed and the closing list is done.
- **A new price** starts only with a month that begins at least 30 days after they were told, and that hasn't been billed.
- **Clients can stop it themselves.** The page of every invoice for care has “Stop Monthly Care” (`CarePanel.tsx`, `/api/care`, `stopCare` in `billing.ts`). It offers only days with nothing more to pay, records it with the same step, and emails the client and Ismail. Each invoice also names the day the month after it begins and its price (`payment.next`), which is normally about five weeks ahead. Nigeria's draft consumer rules of April 2026 ask for 30 days' notice before a renewal and a stop as easy as the start. They weren't final when this was written.
- **The daily look at a page.** Ismail can add a client's page to their care record. The daily run opens it (`watch.ts`) and checks that it answers, that its form is there, and any words he chose. It tries twice before it calls anything a problem, and never fills in or sends a form. He gets one email on the first morning, and a line in the morning list after that.
- Nothing on the page writes to a client by itself, except the email that says an invoice is cancelled. The report is saved as a PDF from the browser and sent from Ismail's own email.
- While care runs, the project no longer asks him to remove his access.

Offers added with it: Light Care (`CARE.light`, $100, only for a Starter), the Organised Front Desk, which is the Starter without the AI assistant (service `smaller`, $2,450) and the Starter in three parts (`deal.three`, 40, 30 and 30, the same total). The second part goes when stage 2 is finished and told in writing. An invoice for one of the three parts can't be changed to another sum (`samePart`), so they always add up to the price of paying at once.

## Small jobs, After the Work and Income (Module 7)

- **The draft offer.** Build My Brand also asks what an offer needs, in brand words (`OFFER_ASKS` in `src/content/brand-brief.ts`). `src/lib/brand/offer.ts` turns the answers into a first draft on the lead card, under Brands. It is private: nothing on the page or in an email to the client mentions it, and it never makes up proof, a guarantee, a limit or a price. The kind of business sets an empty side to dental or general. Some questions are two earlier ones joined (`from`): `src/lib/brand/parts.ts` reads the joined answer back into its parts, so the draft and the missing-questions message still know which half is empty. Brands sent before 1 January 2027, 6 PM keep their earlier answers and labels (`EARLIER`). Don’t reuse an old id for a new question.
- **Brands on show.** The gallery on `/build-my-brand` reads `src/content/brands-built.ts`, with pictures in `public/images/brands`. To take one off, delete its entry and its pictures.
- **Brand kits.** `brand-small` and `brand-full` are quotations paid in two halves, like the Full Website: the second half waits until the client has checked the kit (`checkedFirst` in `sales.ts`). Prices and days are in `src/content/brand-kits.ts`, and the words in `SMALL`. A kit sale never brings the free kit.
- **Small jobs.** The service `small` is a quotation for work beyond an agreement, with a price Ismail types. He names the job, how both sides know it's finished, and what isn't included. The hours box is only for him, at `HOUR` in `src/content/sales.ts`. The quotation names the agreement it follows.
- **After the Work** is `/admin-olaiya/results` (`/practice/results` for made-up clients). Its records sit on the lead card: `years`, `proofs` (reviews and client stories) and `sentBy`. It never sends anything. Ismail sends each message himself.
  - A **yes** covers the exact words, name, business, picture and places. Changing any of them clears it. Nothing goes on the website's review wall without one. The question promises in writing to take a review down within a week (`DOWN_PROMISE`, `DOWN_DAYS`), and the morning email counts the days.
  - **Who sent whom** is for a thank-you only. Paid partners are off.
  - The **year in review** is one page for clients on care and one message for the others, a year after handover.
  - Words are in `src/content/results.ts`, dates in `src/lib/leads/results-plan.ts`, steps in `src/lib/leads/results.ts`.
- **Income** is `/admin-olaiya/income`. It counts only money that arrived, keeps dollars and naira apart, and shows what repeats each month against the aim (`AIM` in `income.ts`).
- Tests for all of it: `tests/leads/after.test.ts` and `care.test.ts`.

## The numbers, hours, costs, links and the full copy (Module 8)

Four pages, with no switch: `/admin-olaiya` (Numbers, in place of the old dashboard), `/hours`, `/links` and `/copy`. `/practice/numbers`, `/practice/hours`, `/practice/links` and `/practice/copy` run the same code on a made-up business.

- **Data.** One new Firebase collection, `crmBusiness`: `hours-2027-03` for each month, `costs`, `jobs`, `views`, `copy`, and `taps-2027-03-15` for each week. Only the server reads or writes it. Do not add a rule that opens it to browsers.
- **Where things are.** Words, places, limits and his guesses for hours: `src/content/business.ts`. Every sum and every step: `src/lib/leads/business.ts`, with no secrets. Pages: `src/components/business`.
- **Money** comes from `incomeOf` in `income.ts`, so this page and Income always agree. Costs come off here only. Money he gave back, other than for Monthly Care, is typed on the costs page, and comes off the received line here but not on Income. Dollars and naira are never added together, except in lines that say “about”, at the official rate.
- **Hours a job takes** are his guess (`GUESS`) until three finished jobs of the same kind have real hours. A build is finished on its project’s handover day. Other work has an “It’s finished” button.
- **What needs him** (`needs` in `numbersOf`) shows only on the page. The Friday email isn’t built yet.
- **Links** such as `/from/tiktok/offer` count one press in that week, skip robots, and open the page with `?from=tiktok`. The place stays in the page’s memory during that visit (`src/lib/found.ts`), goes along to the tools, the brand page and Calendly (`utm_source`), and is saved only on a card that is new. **Don’t turn it into a cookie or browser storage:** Nigeria’s data rules (GAID 2025, article 19) ask for a yes or no first for that.
- **The full copy** (`src/lib/leads/copy.ts`) is one JSON file, one record on each line, with every value just as Firebase keeps it. It asks Firebase for the names of all lists, so a new one is never forgotten. The browser builds the file in pieces of at most 3.5 MB, reads it again and checks its fingerprint. The route is `/api/leads/copy`, for the admin sign-in only.
- **Putting records back:** `node tools/copy/put-back.ts "file.json"` checks a file, and `--go` puts back what is missing. It needs `FIREBASE_SERVICE_ACCOUNT`, checks the whole file first, and never replaces a record that is there.
- **Not in the copy:** records inside other records (this website has none), pictures on other services, the sign-in accounts in Firebase, and the keys in Vercel.
- Tests: `tests/leads/business.test.ts`.

### The Friday numbers, how each job is done, and the second check

Two more pages: `/admin-olaiya/ways` (jobs, Friday review, decisions) and `/admin-olaiya/check`. `/practice/ways` and `/practice/check` show them with made-up records.

- **The Friday email** is the daily morning email with the week's numbers on top (`src/lib/leads/friday.ts`). It goes only to the address in Settings, follows the same sending switch, and comes every Friday even when nothing else waits. On the first Friday of a month it shows the whole month before, and splits what was earned into the four pots.
- **Earned** means money received, less what is still for unfinished work under the refund rule. `earnedIn` works it out by month.
- **The words** of the seven jobs, the review and the seven questions: `src/content/ways.ts`. What he changes in the admin wins, and is kept in `crmBusiness`.
- **The second check** is plain rules in `src/lib/leads/second-check.ts`. It runs in his browser, sends nothing, uses no AI, and keeps only the name of what was checked. A red finding blocks "ready". The seven questions always stay with a person.
- Tests: `tests/leads/ways.test.ts`. The daily run is also tested as if today were a Friday.

## The content list (Module 2)

One page, `/admin-olaiya/content`, with no switch. `/practice/content` runs the same code on made-up records. Nothing here posts or sends: he posts in each app himself and marks it.

- **The plan** is in `src/content/calendar.ts`: thirteen weeks from Monday 4 January 2027, the words for each free tool, and one script each. What he changes in the admin wins, and is kept in `crmBusiness/content`. An emptied box goes back to the plan's own words.
- **The week's tool** also stands first on `/shop`, by the day in Lagos (`src/lib/this-week.ts`). Weeks 9, 11, 12 and 13 have no tool of their own until he chooses one. Without one, the Follow-Up Calculator is first.
- **Interviews:** `crmBusiness/filmed` keeps a name, a business, the day they signed and what they agreed to show. The signed form itself stays with him. An interview can be marked as posted only after they signed and saw the finished video. If someone wants theirs taken down, the Numbers page shows the last day of the week he promised.
- **Which tools are public** is one list, `src/content/tool-state.ts`. A tool on hold keeps all its code, and its address opens `/shop` instead. The Business Check opens only for people who have its address.
- **Short addresses:** `/plan` opens `/shop` while the 30-Day Growth Plan is on hold, and `/check` opens the Business Check (`next.config.ts`).
- Tests: `tests/leads/content.test.ts`.

## Module 3: prospects, first messages and what each tool brings

- **Prospects** (`/admin-olaiya/prospects`, practice at `/practice/prospects`) holds businesses he has found but not spoken to. They live in one record, `crmBusiness/prospects`, and never in `crmLeads`. The rules are in `src/lib/leads/prospects.ts` and the words in `src/content/prospects.ts`. Nothing on the page contacts anyone.
- Phone numbers, email addresses and WhatsApp links are refused there. They go on a lead card, once the person has given them.
- A step to contact someone is an introduction, a visit or an event. A first message on WhatsApp or by email is left out until the lawyer has answered.
- One reminder at most. A business with no answer is cleared by the daily run 90 days after it was last touched, and the counts by day stay. One that asked him to stop keeps only its name and page, and is never cleared.
- **They answered** (`prospectLead`) makes the lead card first and then takes the business off the list, so a failure between the two loses nothing.
- **Lead cards:** someone who hasn't told him a problem gets four first messages (`openers`) instead of the six follow-ups. A card he adds with no step of its own asks for one the next working day (`needsDate`).
- **Service to discuss** puts the $499 audit before a build, and follows each tool's own path when they skipped the questions (`AFTER` in `score.ts`). If a price changes, change it there too; a test compares them.
- **What each free tool brings** is on Links and Views (`toolsIn` in `business.ts`).
- The price link under each tool's result is in `tools/free-tools/src/ui.ts`. Run `npm run build:tools` after changing it.
