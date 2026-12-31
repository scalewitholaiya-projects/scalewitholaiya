// Module 8: the second pair of eyes. Plain rules that read a piece before a client does. They run in his own browser:
// nothing is sent anywhere, no AI reads it, and it costs nothing. A rule can't tell whether a sentence is true, so seven questions stay his.
import { GIFT_FROM, KIT_DIFFERENCE, KIT_PRICES } from '../../content/brand-kits.ts';
import { CARE, STAGES_OF, type Block, type Build } from '../../content/papers.ts';
import { SERVICES, isBuild, partsOf } from '../../content/sales.ts';
import { SITE_OFF, SITE_PRICES, sitePrice, type Bought, type SiteKey } from '../../content/websites.ts';
import type { Piece } from '../../content/ways.ts';
import { weekdayOf } from './days.ts';
import { dateText, money, priceOf } from './deal.ts';
import { draw } from './papers.ts';
import { lagosDay } from './score.ts';
import type { Lead, Money } from './types.ts';

/** "fix": it can't go like this. "look": it may be right, so he decides. */
export interface Finding { level: 'fix' | 'look'; title: string; why: string; bits: string[] }
export interface CheckOn { piece: Piece; client?: Lead; leads?: Lead[]; now?: number }

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'], DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const M = `(${MONTHS.map((m) => `${m}|${m.slice(0, 3)}`).join('|')}|sept)`, W = `(${DAYS.map((d) => `${d}|${d.slice(0, 3)}`).join('|')}|tues|thur|thurs)`;
const uniq = (l: string[]) => [...new Set(l.map((x) => x.trim()).filter(Boolean))];
const around = (text: string, at: number, size: number) => { const a = Math.max(0, text.lastIndexOf(' ', Math.max(0, at - 28)) + 1), b = text.indexOf(' ', at + size + 24); return `${a ? '…' : ''}${text.slice(a, b < 0 ? undefined : b).replace(/\s+/g, ' ').trim()}${b < 0 ? '' : '…'}`; };
const all = (text: string, re: RegExp) => [...text.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`))];
const flat = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

interface Amount { cur: Money; value: number; at: number; end: number; raw: string }
const MONEY = /(US\$|\$|₦|\bUSD\s?|\bNGN\s?|\bN(?=\d))\s?(\d[\d,]*(?:\.\d{1,2})?)(\s?(?:million|thousand|[kKmM])\b)?/g;
export const amounts = (text: string): Amount[] => all(text, MONEY).map((m) => {
  const big = (m[3] ?? '').trim().toLowerCase(), times = big.startsWith('m') ? 1e6 : big ? 1e3 : 1;
  return { cur: /₦|NGN|^N$/.test(m[1].trim()) ? 'NGN' : 'USD', value: Math.round(Number(m[2].replace(/,/g, '')) * times * 100) / 100, at: m.index, end: m.index + m[0].length, raw: m[0].trim() };
});
const near = (a: number, b: number) => Math.abs(a - b) < 0.015;

/** One typing slip apart, or two in a longer name. */
function slip(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 2 || b.length < 6) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length] <= (b.length > 10 ? 2 : 1);
}

const PROMISES = /\b(guarantee[ds]?|100\s?%|risk[- ]free|no risk|unlimited|double your \w+|triple your \w+|never fails?|always works?|for ?ever|lifetime|instant results?|we promise|number one|no\.? ?1|the best in)\b/gi;
const NOT = /\b(no|not|never|don[’']t|doesn[’']t|can[’']t|cannot|won[’']t|isn[’']t|without|nobody|nothing)\b[^.!?\n]{0,45}$/i;
const HARD: Record<string, string> = { leverage: 'use', utilise: 'use', utilize: 'use', synergy: 'working together', stakeholder: 'people involved', deliverable: 'what you get', seamless: 'easy', 'cutting-edge': 'new', robust: 'strong', holistic: 'whole', optimise: 'improve', optimize: 'improve', 'end-to-end': 'from start to finish', KPI: 'the number you watch', ROI: 'what you get back', LLM: 'AI', API: 'connection', paradigm: 'way', streamline: 'make simpler', bandwidth: 'time', scalable: 'able to grow', onboarding: 'getting started' };

export function secondCheck(text: string, o: CheckOn): Finding[] {
  const out: Finding[] = [], now = o.now ?? Date.now(), today = lagosDay(now), c = o.client, put = (level: Finding['level'], title: string, why: string, bits: string[] = []) => { out.push({ level, title, why, bits: uniq(bits).slice(0, 8) }); };
  const hits = (re: RegExp, skip?: (m: RegExpMatchArray) => boolean) => all(text, re).filter((m) => !skip?.(m)).map((m) => around(text, m.index!, m[0].length));
  if (!text.trim()) return out;

  // ---------- left behind ----------
  const holes = [...all(text, /\[[^\]\n]{0,80}\](?!\()/g).filter((m) => !/^\[\s?[xX✓]?\s?\]$/.test(m[0])), ...all(text, /\{\{?[a-z_ ]{2,40}\}\}?|\b(TODO|TBC|TBD|XXX+)\b|lorem ipsum|_{4,}/gi)].map((m) => m[0]);
  if (holes.length) put('fix', 'Something still has to be filled in', 'These spaces were left empty.', holes);

  // ---------- days ----------
  const wrong: string[] = [], late: string[] = [], year = Number(today.slice(0, 4));
  for (const m of [...all(text, new RegExp(`(?:\\b${W}\\.?,?\\s+(?:the\\s+)?)?\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${M}\\b\\.?(?:,?\\s+(\\d{4}))?`, 'gi')).map((x) => ({ all: x[0], day: x[1], n: x[2], month: x[3], year: x[4] })), ...all(text, new RegExp(`(?:\\b${W}\\.?,?\\s+)?\\b${M}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*(?:${M}|%))(?:,?\\s+(\\d{4}))?`, 'gi')).map((x) => ({ all: x[0], day: x[1], n: x[3], month: x[2], year: x[5] }))]) {
    const mon = MONTHS.findIndex((x) => x.startsWith(m.month.toLowerCase().slice(0, 3))), n = Number(m.n), want = m.day ? DAYS.findIndex((d) => d.startsWith(m.day!.toLowerCase().slice(0, 3))) : -1;
    if (n < 1 || mon < 0) continue;
    const make = (y: number) => { const t = new Date(Date.UTC(y, mon, n)); return t.getUTCMonth() === mon ? t.toISOString().slice(0, 10) : undefined; }, years = m.year ? [Number(m.year)] : [year, year + 1, year - 1], days = years.map(make);
    if (n > 31 || days.every((d) => !d)) { if (n <= 39) wrong.push(`${m.all.trim()}: there’s no such day`); continue; }
    if (want >= 0 && !days.some((d) => d && weekdayOf(d) === want)) { const d = days.find(Boolean)!, real = DAYS[weekdayOf(d)]; wrong.push(`${m.all.trim()}: that day is a ${real[0].toUpperCase()}${real.slice(1)}${m.year ? '' : ` in ${d.slice(0, 4)}`}`); }
    if (m.year && days[0]! < today) late.push(m.all.trim());
  }
  if (wrong.length) put('fix', 'A day and its date don’t match', 'Check the calendar, then change the one that’s wrong.', wrong);
  if (late.length && ['paper', 'message'].includes(o.piece)) put('look', 'A date has already passed', 'It’s fine if you’re talking about something that happened.', late);

  // ---------- money ----------
  const sums: string[] = [], found = amounts(text), N = '(?:US\\$|\\$|₦|NGN\\s?|USD\\s?)\\s?\\d[\\d,]*(?:\\.\\d{1,2})?', val = (s: string) => amounts(s)[0]?.value ?? NaN;
  for (const m of all(text, new RegExp(`${N}(?:\\s*(?:\\+|plus)\\s*${N})+\\s*(?:=|is|makes|comes to)\\s*${N}`, 'g'))) { const a = amounts(m[0]), total = a.at(-1)!, add = a.slice(0, -1).reduce((n, x) => n + x.value, 0); if (!near(add, total.value)) sums.push(`${m[0]}: it comes to ${money(Math.round(add * 100) / 100, total.cur)}`); }
  for (const m of all(text, new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(?:×|x|\\*|times)\\s*(${N})\\s*(?:=|is|makes|comes to)\\s*(${N})`, 'gi'))) { const right = Number(m[1]) * val(m[2]); if (!near(right, val(m[3]))) sums.push(`${m[0]}: it comes to ${money(Math.round(right * 100) / 100, amounts(m[3])[0].cur)}`); }
  for (const m of all(text, new RegExp(`(\\d{1,3}(?:\\.\\d+)?)\\s?%\\s+of\\s+(${N})\\s*(?:=|is|makes|comes to)\\s*(${N})`, 'gi'))) { const right = (Number(m[1]) / 100) * val(m[2]); if (Math.abs(right - val(m[3])) > 0.6) sums.push(`${m[0]}: it comes to ${money(Math.round(right * 100) / 100, amounts(m[3])[0].cur)}`); }
  if (sums.length) put('fix', 'A sum doesn’t add up', 'Work it out again, then change the number that’s wrong.', sums);
  // A list of amounts with a total under it.
  const totals: string[] = []; let run: Amount[] = [];
  for (const line of text.split('\n')) {
    const a = amounts(line); if (!line.trim()) continue;
    if (/\btotal\b/i.test(line) && a.length) { const t = a.at(-1)!, same = run.filter((x) => x.cur === t.cur), add = same.reduce((n, x) => n + x.value, 0); if (same.length > 1 && !near(add, t.value)) totals.push(`${line.trim()}: the ${same.length} lines above it come to ${money(Math.round(add * 100) / 100, t.cur)}`); run = []; }
    else if (a.length === 1) run.push(a[0]); else run = [];
  }
  if (totals.length) put('look', 'A total is different from the lines above it', 'Add them again. It’s fine if one of the lines isn’t part of the total.', totals);

  const mine = new Map<string, true>(), know = (cur: Money, v: number) => mine.set(`${cur}${Math.round(v * 100)}`, true), sales = c?.deal ? [c.deal, ...c.deal.past] : [];
  for (const s of sales) { const p = priceOf(s), cur = s.currency ?? 'USD'; if (p) { know(cur, p); partsOf(s).forEach((x) => know(cur, (p * x) / 100)); } if (s.price) know('USD', s.price); if (p && isBuild(s.service)) STAGES_OF[s.service as Build].forEach((x) => know(cur, Math.round(p * x[3]) / 100)); }
  for (const p of c?.deal?.payments ?? []) { know(p.currency, p.amount); if (p.paid) know(p.currency, p.paid.amount); }
  for (const s of Object.values(SERVICES)) if (s.price) { know('USD', s.price); (s.parts ?? []).forEach((x) => know('USD', (s.price * x) / 100)); }
  for (const v of [KIT_PRICES.small, KIT_PRICES.full, KIT_DIFFERENCE, GIFT_FROM]) know('USD', v);
  for (const p of Object.values(CARE)) { know('USD', p.low); if (p.high) know('USD', p.high); }
  for (const site of Object.keys(SITE_PRICES) as SiteKey[]) for (const had of [undefined, ...(Object.keys(SITE_OFF[site]) as Bought[])]) { const p = sitePrice(site, had); know('USD', p); know('USD', p / 2); }
  const odd = o.piece === 'report' ? [] : found.filter((a) => (a.cur === 'USD' || c) && a.value && !mine.has(`${a.cur}${Math.round(a.value * 100)}`));
  if (odd.length) put('look', c ? 'Some amounts aren’t your prices, or this client’s' : 'Some amounts aren’t on your price list', 'They may be right, such as a customer’s own numbers. Check each one.', odd.map((a) => around(text, a.at, a.end - a.at)));
  if (new Set(found.map((a) => a.cur)).size > 1) put('look', 'It has both dollars and naira', 'A client should see one currency, unless you’re explaining a rate.', [found.find((a) => a.cur === 'USD')!.raw, found.find((a) => a.cur === 'NGN')!.raw]);
  const price = c?.deal && priceOf(c.deal);
  if (o.piece === 'paper' && price && found.length && !found.some((a) => near(a.value, price))) put('look', 'Their price isn’t in it', `Their card says ${money(price, c.deal!.currency ?? 'USD')}.`);
  const off = hits(/\b\d{1,3}\s?%\s+off\b|\bdiscount(?:s|ed)?\b/gi, (m) => NOT.test(text.slice(0, m.index)));
  if (off.length && o.piece !== 'answers') put('look', 'It mentions a discount', 'Only you decide that. Check that it’s the one you gave.', off);

  // ---------- promises ----------
  // The audit's own guarantee is agreed. “We guarantee” anything else is still pointed out.
  const ours = /at least \S+ a month slipping away, you get your money back/.test(text);
  const bold = hits(PROMISES, (m) => NOT.test(text.slice(0, m.index)) || (ours && /\b(?:the|this|our|money[- ]back)\s+$/i.test(text.slice(0, m.index)) && /^guarantee$/i.test(m[0])));
  if (bold.length) put('look', 'It may promise too much', 'Your agreement promises the work, and never a result. Say what you’ll do, or what you’ve seen.', bold);
  const fixes = all(text, /\b(\d{1,3}|thirty|fourteen|ten)[ -]days?\b[^.\n]{0,40}\b(?:free fixes|fix(?:es)? for free|free support)|\b(?:free fixes|free support|fix(?:es)? (?:it )?for free)\b[^.\n]{0,40}?\b(\d{1,3}|thirty|fourteen|ten)[ -]days?/gi).filter((m) => (m[1] ?? m[2]) !== '7');
  if (fixes.length) put('look', 'Free fixes last 7 days', 'That’s what your agreement says. This piece gives another number.', fixes.map((m) => around(text, m.index!, m[0].length)));

  // ---------- names ----------
  const words = ` ${flat(text)} `, has = (name?: string) => { const n = flat(name ?? ''); return n.length > 3 && words.includes(` ${n} `); }, own = [c?.name, c?.business.name, c?.deal?.client?.legal, c?.deal?.client?.signer, c?.deal?.billTo?.business].filter((x): x is string => Boolean(x)), ownFlat = own.map(flat);
  const others = uniq((o.leads ?? []).filter((l) => l.id !== c?.id).flatMap((l) => [l.business.name, l.deal?.client?.legal, l.name.trim().includes(' ') ? l.name : undefined]).filter((n): n is string => Boolean(n) && has(n) && !ownFlat.some((x) => x.includes(flat(n!)))));
  if (others.length) put(c ? 'fix' : 'look', c ? 'It names someone else on your lead list' : 'It names people on your lead list', c ? 'Take them out, unless they agreed to be named to this client.' : 'Choose who it’s for, or check that everyone named has agreed.', others);
  if (c) {
    const slips: string[] = [];
    for (const name of uniq([c.name, c.business.name ?? '', c.deal?.client?.legal ?? ''])) { const want = flat(name), size = want.split(' ').length, list = words.trim().split(' '); if (want.length < 6) continue; for (let i = 0; i + size <= list.length; i++) { const got = list.slice(i, i + size).join(' '); if (slip(got, want) && !ownFlat.includes(got)) slips.push(`“${got}”, and their card says “${name}”`); } }
    if (slips.length) put('fix', 'Their name is spelled another way', 'Use the same spelling as on their card, everywhere.', slips);
    else if (!own.some(has) && !has(c.name.split(' ')[0])) put('look', 'Their name isn’t in it', 'Check that this is for them, and not a copy of someone else’s.', [c.business.name || c.name]);
  }
  const brand = all(text, /\bscale\s*with\s*olaiya\b/gi).map((m) => m[0]).filter((x) => !['Scale with Olaiya', 'scalewitholaiya', 'SCALE WITH OLAIYA'].includes(x.replace(/\s+/g, ' ')));
  if (brand.length) put('look', 'Your own name is written another way', 'It’s “Scale with Olaiya”, with a small w.', brand);

  // ---------- private things ----------
  const secret = [...all(text, /\b(?:password|passcode|pin|otp|cvv)\s*(?:is|:|=)\s*\S{3,}/gi), ...all(text, /\b(?:BVN|NIN)\b\D{0,12}\d{11}\b/g), ...all(text, /\b(?:sk[-_](?:live|test|ant)?[\w-]{12,}|AIza[\w-]{20,}|gh[pousr]_\w{20,}|re_\w{16,})/g), ...all(text, /\S*\/api\/leads\/stop\?\S+/g), ...all(text, /\b(?:\d[ -]?){13,19}\b/g).filter((m) => card(m[0].replace(/\D/g, '')))].map((m) => hide(m[0]));
  if (secret.length) put('fix', 'It holds something secret', 'Take it out now. If it has already gone to anyone, change it.', secret);
  const mails = uniq(all(text, /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g).map((m) => m[0].toLowerCase().replace(/\.$/, ''))).filter((e) => !/@(?:scalewitholaiya\.com|example\.(?:com|org))$/.test(e) && ![c?.email, c?.deal?.client?.email, c?.deal?.billTo?.email].some((x) => x?.toLowerCase() === e));
  const digits = (s?: string) => (s ?? '').replace(/\D/g, '').replace(/^0/, '').replace(/^234/, ''), phones = uniq(all(text, /(?<![\d.,₦$])\+?\d[\d ()-]{8,17}\d(?![\d,.]\d)/g).map((m) => m[0])).filter((p) => { const d = p.replace(/\D/g, ''); return d.length >= 10 && d.length <= 14 && !/^20\d\d/.test(p) && digits(p) !== '8100985574' && (!c?.phone || digits(p) !== digits(c.phone)); });
  if (mails.length || phones.length) put('look', 'It shows an email address or a phone number', 'Check whose it is, and that they agreed to it being here.', [...mails, ...phones]);

  // ---------- links ----------
  const links = uniq(all(text, /\bhttps?:\/\/[^\s)>\]"”]+/gi).map((m) => m[0].replace(/[.,;:!?]+$/, ''))), bad = links.filter((l) => /localhost|127\.0\.0\.1|\.vercel\.app|\/practice\/|\/admin-olaiya|example\.(?:com|org)/i.test(l)), open = links.filter((l) => /^http:/i.test(l) && !bad.includes(l));
  if (bad.length) put('fix', 'A link won’t work for them', 'It opens a test page, or a page only you can see.', bad);
  if (open.length) put('look', 'A link isn’t a safe one', 'It begins with http and not https. Browsers may warn people.', open);

  // ---------- easy to read ----------
  const long = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length > 32);
  if (long.length) put('look', long.length === 1 ? 'One sentence is very long' : `${long.length} sentences are very long`, 'Cut each one in two. People read these on a phone.', long.slice(0, 4).map((s) => `${s.split(/\s+/).slice(0, 12).join(' ')}…`));
  const hard = Object.entries(HARD).filter(([w]) => new RegExp(`\\b${w}${/^[A-Z]+$/.test(w) ? 's?' : '(?:s|d|ly)?'}\\b`, /^[A-Z]+$/.test(w) ? '' : 'i').test(text)).map(([w, say]) => `${w}: try “${say}”`);
  if (hard.length) put('look', 'Some words are hard', 'Would the client’s newest employee know them?', hard);
  const twice = all(text, /\b(\p{L}{2,})[ \t]+\1\b/giu).filter((m) => !['that', 'had', 'very'].includes(m[1].toLowerCase())).map((m) => around(text, m.index!, m[0].length));
  if (twice.length) put('look', 'A word is written twice', 'Take one out.', twice);
  if (o.piece === 'answers' && !/\b(?:I[’']?m|I am|an|this is an?)\s+(?:an\s+)?AI\b|AI assistant/i.test(text)) put('look', 'It never says it’s an AI', 'Customers must know they’re not talking to a person. Add that line to the first answer.');
  return out.sort((a, b) => Number(a.level === 'look') - Number(b.level === 'look'));
}
/** The sum every real card number passes. */
function card(n: string): boolean { let sum = 0; for (let i = 0; i < n.length; i++) { let d = Number(n[n.length - 1 - i]); if (i % 2) { d *= 2; if (d > 9) d -= 9; } sum += d; } return sum % 10 === 0 && !/^0+$/.test(n); }
const hide = (s: string) => (s.length <= 8 ? s.slice(0, 2) : s.slice(0, 6)) + '…';

/** The words of a paper, the way a client would read them. */
export const wordsOf = (blocks: Block[]): string => blocks.map((b): string => {
  switch (b.t) {
    case 'table': return b.rows.map((r) => r.join(': ')).join('\n');
    case 'ul': case 'ol': return b.items.join('\n');
    case 'box': return [b.title, ...b.lines].join('\n');
    case 'ticks': return b.items.map((i) => i.text).join('\n');
    case 'cl': return `${b.n} ${b.text}`;
    case 'sign': return '';
    default: return b.text;
  }
}).filter(Boolean).join('\n').replace(/\*\*/g, '');
/** What a card's paper would say now, and what is still missing on the card. */
export function paperWords(lead: Lead, now = Date.now()): { name: string; text: string; missing: string[] } | undefined {
  if (!lead.deal?.service) return undefined;
  const d = draw(lead, undefined, now);
  return d.made.length ? { name: `${d.made[0].title} for ${lead.business.name || lead.name}`, text: d.made.map((m) => wordsOf(m.blocks)).join('\n\n'), missing: d.missing } : undefined;
}
