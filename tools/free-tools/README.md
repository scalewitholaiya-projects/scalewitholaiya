# Free tools

Two free tools on the website. They run in the visitor's browser, and send and store nothing.

- Offer builder: scalewitholaiya.com/offer
- Business check: scalewitholaiya.com/assessment

How to work on them:

- `src`, `offer.html` and `assessment.html` are the source. `public/free-tools` is made from them, so don't edit it by hand.
- After a change, run `npm run build:tools` from the main folder and commit both.
- To run the tests, open this folder and run `npm test`. This needs Node.js 22.18 or newer.
- The "Want a copy in your inbox?" form is left out until email sending is connected.
- The business check can link to a calculator, checklist and prompts. Those links stay off until `TOOLS` in `src/assessment/data.v1.ts` has their addresses.
