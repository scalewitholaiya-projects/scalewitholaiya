# Free tools

Five free tools on the website. They run in the visitor's browser, and send and store nothing.

- Offer builder: scalewitholaiya.com/offer
- Business check: scalewitholaiya.com/assessment
- Follow-up calculator: scalewitholaiya.com/calculator
- Time back checklist: scalewitholaiya.com/checklist
- Ready-made prompts: scalewitholaiya.com/prompts

How to work on them:

- `src` and the `.html` pages are the source. `public/free-tools` is made from them, so don't edit it by hand.
- After a change, run `npm run build:tools` from the main folder and commit both.
- To run the tests, open this folder and run `npm test`. This needs Node.js 22.18 or newer.
- The "Want a copy in your inbox?" form is left out until email sending is connected.
- Links to the 30-day growth plan (`/diagnostic`) are left out until that tool is on the website.
