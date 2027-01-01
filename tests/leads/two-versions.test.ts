// Two whole pathways on the website: every page, tool and email a dental practice meets is about dental, and nothing another business meets is.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { PAGES } from '../../src/content/business.ts';
import { OWN, SERVICES_WORDS, WEBSITES_WORDS } from '../../src/content/for-general.ts';
import { publicTools, toolsFor } from '../../src/content/free-tools.ts';
import { lookOf } from '../../src/content/general-pages.ts';
import { DAY_1, DAY_10, DAY_3, DAY_5, DAY_7, DAY_7_ANSWERED, day14, forSide, invite, unfinished, type Mail } from '../../src/content/lead-emails.ts';
import { doubtsFor } from '../../src/content/lead-messages.ts';
import { ON_HOLD, TOOLS_PAGE, toolPage } from '../../src/content/tool-state.ts';
import { TOOL_NAMES, type Tool } from '../../src/lib/leads/types.ts';
import { buildEmail } from '../../src/lib/results-email.ts';

/** The website's own settings, read the way Next.js reads them. */
const settings = await build({ entryPoints: [fileURLToPath(new URL('../../next.config.ts', import.meta.url))], bundle: true, write: false, format: 'esm', platform: 'node' });
const nextConfig = (await import(`data:text/javascript;base64,${Buffer.from(settings.outputFiles[0].text).toString('base64')}`)).default as { rewrites(): Promise<{ source: string; destination: string }[]>; redirects(): Promise<{ source: string; destination: string }[]> };

const DENTAL = /dentist|dental|orthodont|patient|braces|aligner|implant|tooth|teeth|clinic|front desk|\bpractices?\b/i;
const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);

describe('the Services and Websites pages of each side', () => {
  const general = [SERVICES_WORDS.general, WEBSITES_WORDS.general], dental = [SERVICES_WORDS.dental, WEBSITES_WORDS.dental];
  test('no dental word is left on the general ones, and the dental ones keep theirs', () => { for (const line of strings(general)) assert.doesNotMatch(line, DENTAL, line); assert.match(strings(dental).join(' '), /braces/); });
  test('our own website is shown there without a picture of braces', () => { const [site] = WEBSITES_WORDS.general.websites; assert.match(site.computer, /-any-/); assert.match(site.phone, /-any-/); for (const f of [site.computer, site.phone]) assert.ok(existsSync(new URL(`../../public${f}`, import.meta.url))); });
  test('the same prices, limits and numbers on both', () => { const n = (v: unknown) => strings(v).map((x) => (x.match(/\$?[\d,.]*\d%?/g) ?? []).join(' ')); assert.deepEqual(n(general), n(dental)); });
  test('every line written for other businesses still stands in for a dental line', () => { const all = new Set(strings(dental)); for (const line of Object.keys(OWN)) assert.ok(all.has(line), line); });
});

describe('the addresses', () => {
  test('the dental versions are answered before the general ones, and the tools on hold open nothing', async () => {
    const list = await nextConfig.rewrites(), at = (s: string) => list.findIndex((x) => x.source === s);
    for (const t of ['website-check', 'prompts', 'assessment']) { assert.ok(at(`/${t}/dental`) >= 0 && at(`/${t}/dental/:path*`) < at(`/${t}/:path*`), t); assert.equal(list[at(`/${t}/dental`)].destination, `/free-tools/${t}-dental.html`); assert.ok(existsSync(new URL(`../../public/free-tools/${t}-dental.html`, import.meta.url))); }
    const goes = await nextConfig.redirects(), to = (s: string) => goes.find((x) => x.source === s)?.destination;
    for (const t of ON_HOLD) { assert.equal(at(`/${t}`), -1, t); for (const s of [`/${t}`, `/${t}/:path*`, `/free-tools/${t}.html`]) assert.equal(to(s), t === 'calculator' ? '/start' : '/shop', s); }
    assert.equal(to('/plan'), '/shop'); assert.equal(to('/check'), '/start');
  });
  test('a shared link never opens a page of the other side, or a tool that waits', () => { for (const [path, name, side] of PAGES) { assert.ok(!ON_HOLD.some((t) => path.startsWith(t)), path); if (side === 'dental') assert.doesNotMatch(path, /lost-customer|^services/); if (side === 'general') { assert.doesNotMatch(path, /dental|patient/); assert.equal(lookOf(`/${path}`), 'general', name); } } });
  test('each side sees three tools, its own check first', () => {
    assert.deepEqual(toolsFor('general').map((t) => t.id), ['lost-customer-check', 'website-check', 'prompts']); assert.deepEqual(toolsFor('dental', 'prompts').map((t) => t.id), ['lost-patient-check', 'prompts', 'website-check']); assert.equal(publicTools.length, 4);
    for (const t of toolsFor('general')) assert.doesNotMatch(strings(t).join(' '), DENTAL); assert.equal(toolPage('prompts', 'dental'), '/prompts/dental'); assert.equal(toolPage('prompts', 'general'), '/prompts'); assert.equal(toolPage('lost-patient-check', 'dental'), '/lost-patient-check');
  });
});

describe('the emails of each side', () => {
  const tools: Tool[] = ['website-check', 'prompts', 'assessment', 'calculator'], all: Mail[] = [...tools.map((t) => DAY_1[t]), ...[DAY_3, DAY_5, DAY_10].flatMap((d) => Object.values(d)), DAY_7, DAY_7_ANSWERED, day14('followup'), invite('replies'), ...tools.map((t) => unfinished(t, TOOL_NAMES[t]))];
  test('a general owner reads nothing about dentists', () => { for (const m of all) { const got = forSide(m, 'general'); assert.doesNotMatch(`${got.subject} ${got.body}`, DENTAL, got.subject); assert.doesNotMatch(got.body, /\/(dental|pricing|websites|lost-patient-check)/); } });
  test('a dentist reads about patients, and every link opens the dental page', () => { for (const m of all) { const got = forSide(m, 'dental'); assert.doesNotMatch(`${got.subject} ${got.body}`, /customer|(?<!WhatsApp )business(?! check)/i, got.subject); assert.doesNotMatch(got.body, /\/(prompts|website-check|assessment|shop)\)/, got.subject); } });
  test('nobody is sent to the calculator', () => { for (const m of all.slice(0, -1)) assert.doesNotMatch(m.body, /\/calculator/); for (const side of ['dental', 'general', undefined] as const) assert.doesNotMatch(strings(doubtsFor(side)).join(' '), /\/calculator/); });
  test('the email with a result leads back to that side’s free tools', () => {
    const r = 'YOUR RESULT\n\nSomething long enough to be a real result here.'; assert.match(buildEmail('prompts', 'Layla', r, 'dental').html, /\/shop\/dental"/); assert.match(buildEmail('prompts', 'Layla', r, 'general').html, /\/shop"/); assert.match(buildEmail('lost-patient-check', 'Layla', r).text, /\/shop\/dental/); assert.equal(TOOLS_PAGE.general, '/shop');
  });
  test('the public pages that fit both stay neutral', () => { const words = readFileSync(new URL('../../src/app/shop/page.tsx', import.meta.url), 'utf8'); assert.doesNotMatch(words, DENTAL); });
});
