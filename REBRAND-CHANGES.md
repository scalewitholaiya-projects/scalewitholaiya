# Scale with Olaiya: cleaned and rebranded copy (22 Dec 2026)

## 1. Hidden code removed (security)
- `init` deleted. It held scrambled JavaScript after a long run of blank space, and `npm run dev`, `build` and `start` ran it first.
- `postcss.config.mjs` restored to the standard Tailwind config. It held the same kind of hidden code.
- `.gitignore` now ignores `.env`, so your keys stay off GitHub.
- `package.json` scripts restored: `next dev --turbopack -p 4000`, `next build`, `next start`.
- Before deploying: change the keys in your `.env` (it was not included or opened), your admin password, and any Firebase or Google keys; check your GitHub history for who added these files.

## 2. Brand
- Colours: Ink Navy #0F1B2D, Growth Emerald #0E7C66, Ihsan Gold #C9A227, Clarity Ivory #FAF8F3 (globals.css theme variables, plus `brand-*` colours in tailwind.config.ts). Dark mode uses gold as the primary colour, light mode emerald.
- Fonts: Bricolage Grotesque (headings), Fraunces Italic (accent, `font-accent`), Inter (body).
- Logo: new `src/components/brand/BrandMark.tsx` (the refined S-and-arrow mark) in the header and footer; favicon `public/icon.svg`; logo files in `public/brand/`.

## 3. Copy
- Tagline: Practical AI. Principled growth.
- Rewritten for general businesses, with Islamic values as how you work: site metadata and search descriptions, hero, about section, "How We Work" (was the Ummah vision), stats, FAQ, booking, contact, blog intro, About page, Services (was Pricing; same prices), Speaking (was Keynote), Events, Free Resources (was Shop), Journal intro.
- Navigation: Services, Free Resources, Speaking, Events; button "Book a Growth Call". Page addresses are unchanged.

## 4. Removed
- The Halal Grant-Readiness Community: its public page (/SMEgrant-readinessbootcamp) and its menu links. Old links to it now redirect to the homepage (next.config.ts). The admin "SME Grant" pages were removed later; past registrations are still saved in Firebase.

## 5. Left as they were (your call)
- Client testimonials and reviews (real words, not edited).
- Fun facts, the Companions book and "Strategies from the Hearts of the Companions".
- Admin pages, the 2x Revenue Roadmap and bootcamp pages.
- Privacy Policy and Terms links still point to "#".
- New implementation packages (AI Growth Starter, Accelerator) were not added to Services, since their prices are still to be validated.

## 6. Not tested
Nothing was installed, built or run. Every changed file was checked to parse as TypeScript/JSX. Run `npm install` and `npm run build` on a clean machine and check each page before deploying.
