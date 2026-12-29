# Leads (Module 4)

Lead cards, the score, follow-up emails and call reminders. Ismail works from `/admin-olaiya/leads`.

- **Off by default.** Without `FIREBASE_SERVICE_ACCOUNT` and `CRON_SECRET` nothing here runs, and the site behaves as before. Then `Sending` starts at off, and the seven questions start hidden.
- **Look at it first.** On a Vercel preview, `/practice/leads` shows the desk with made-up people, and the free tools show the questions. Nothing typed into a preview's tools is saved or emailed. Locally, start with `LEADS_PRACTICE=1`.
- **Where things are.** Words: `src/content/lead-emails.ts`, `src/content/lead-messages.ts`, `tools/free-tools/src/questions/data.v1.ts`. Points: `src/lib/leads/score.ts`. Who gets which email: `src/lib/leads/sequences.ts`. What happens when: `src/lib/leads/run.ts`.
- **Data.** Two Firebase collections, `crmLeads` and `crmSettings`. Only the server reads or writes them. Do not add a rule that opens them to browsers.
- **When it runs.** `vercel.json` calls `/api/leads/daily` once a day, between 7 and 8 AM in Lagos. Vercel's free plan refuses anything more often. Call reminders are handed to Resend with their exact time, so they don't wait for it.
- **Tests.** `npm run test:leads` uses stand-ins for Google, Resend and Calendly. No real person, key or service is touched.
- **Changing a question's meaning?** Give the answer a new value, and raise `WORDING_VERSION` when any permission wording changes.
- **Not built.** Replies are recorded by hand, because the site can't see the inbox. Nothing deletes old cards by itself: the Privacy Policy says 24 months, so the first ones are due at the end of 2028.
