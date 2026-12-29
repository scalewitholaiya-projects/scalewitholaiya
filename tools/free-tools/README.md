# Free tools

Seven free tools on the website. They run in the visitor's browser. Answers given inside a tool stay there, except in the website check.

- Offer builder: scalewitholaiya.com/offer
- Business check: scalewitholaiya.com/assessment
- Follow-up calculator: scalewitholaiya.com/calculator
- Time back checklist: scalewitholaiya.com/checklist
- Ready-made prompts: scalewitholaiya.com/prompts
- 30-day growth plan: scalewitholaiya.com/diagnostic
- Website check: scalewitholaiya.com/website-check. The website opens the page a visitor types (`src/lib/website-check` in the main folder, tests: `npm run test:website-check`). The address and what was found go on their lead card.

How to work on them:

- `src` and the `.html` pages are the source. `public/free-tools` is made from them, so don't edit it by hand.
- After a change, run `npm run build:tools` from the main folder and commit both.
- To run the tests, open this folder and run `npm test`. This needs Node.js 22.18 or newer.
- Every tool asks for a name and email first (`src/details.ts`). They go to `/api/tool-lead` and show in the admin under Free Tools.
- When `RESEND_API_KEY` is set on the website, a finished result is emailed to the visitor through `/api/tool-result` (`src/mail.ts`). Without it, nothing about email is shown.
- When the lead system is connected and the questions are switched on in the admin, seven optional questions show after a result (`src/questions`). They also have a page of their own at /questions. Their answers go to `/api/lead`.
