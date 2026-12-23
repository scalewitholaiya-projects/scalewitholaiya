// Reads a pasted offer on this device and suggests answers. No AI, nothing sent.
// Everything it finds is only a suggestion until the visitor taps it.
export interface Found {
  id: string;
  /** Which screen shows it. */
  screen: 1 | 2 | 3 | 4 | 9 | 10;
  label: string;
  /** Answers this fills in when tapped. */
  set: Record<string, string>;
  /** Part of the pasted words it came from. */
  at: [number, number];
  /** Only one of these can be chosen. */
  group?: string;
}

const SYMBOL: Record<string, string> = { $: 'USD', '£': 'GBP', '€': 'EUR', '₦': 'NGN', '₵': 'GHS', '₹': 'INR', naira: 'NGN', dollars: 'USD', pounds: 'GBP', euros: 'EUR' };
const CODES = 'USD|GBP|EUR|NGN|GHS|KES|ZAR|INR|CAD|AUD|NZD|JPY|AED';
const NUM = String.raw`\d[\d,]*(?:\.\d{1,2})?\s?k?\b`;
const AMOUNT = String.raw`(?:(?<sym>[$£€₦₵₹])\s?|(?<code>\b(?:${CODES}))\s?)(?<n>${NUM})|(?<n2>\b${NUM})\s?(?<word>naira|dollars|pounds|euros|${CODES})\b`;
const COUNT: Record<string, string> = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10' };
const amount = (raw: string) => { const v = raw.replace(/[,\s]/g, ''); return /k$/i.test(v) ? String(Math.round(Number(v.slice(0, -1)) * 1000)) : v; };
const tidy = (t: string) => t.replace(/\s+/g, ' ').replace(/^[\s\-–—•*:]+|[\s.,;:!?\-–—]+$/g, '').trim();
const UNIT: Record<string, string> = { month: 'month', monthly: 'month', mo: 'month', session: 'session', hour: 'hour', project: 'project', job: 'job', event: 'event', item: 'item', piece: 'item', week: 'week', year: 'year', yearly: 'year', person: 'person' };

export function extract(text: string): Found[] {
  const out: Found[] = [];
  const add = (f: Omit<Found, 'at'>, start: number, length: number) => out.push({ ...f, at: [start, start + length] });

  // Prices: one amount, "from", a range, a repeating price, and a set-up charge.
  const prices = [...text.matchAll(new RegExp(AMOUNT, 'giu'))].map((m) => {
    const g = m.groups!;
    return { start: m.index, end: m.index + m[0].length, cur: SYMBOL[(g.sym ?? g.word ?? '').toLowerCase()] ?? (g.code ?? g.word ?? '').toUpperCase(), value: amount(g.n ?? g.n2) };
  });
  const isSetup = (p: { start: number; end: number }) => /^\s*(one[- ]time |one[- ]off )?set[- ]?up/i.test(text.slice(p.end)) || /set[- ]?up( fee| cost| charge)?( of| is|:)?\s*$/i.test(text.slice(0, p.start));
  const main = prices.find((p) => !isSetup(p));
  if (main) {
    const after = text.slice(main.end);
    const second = prices[prices.indexOf(main) + 1];
    const range = second && /^\s*(-|–|to)\s*$/.test(text.slice(main.end, second.start)) ? second : null;
    const tail = /^\s*(?:\/|per|a|an|each|every)?\s*(month|monthly|mo|session|hour|project|job|event|item|piece|week|yearly|year|person)\b/i.exec(range ? text.slice(range.end) : after);
    const unit = tail ? UNIT[tail[1].toLowerCase()] : '';
    const from = /\b(from|starting (at|from)|starts (at|from))\s*$/i.exec(text.slice(0, main.start));
    const repeats = ['month', 'week', 'year'].includes(unit);
    const shown = `${main.cur} ${main.value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
    const base = { currency: main.cur, price: main.value, ...(unit ? { unit } : {}) };
    const span: [number, number] = [main.start, (range ?? main).end - main.start + (tail ? tail[0].length : 0)];
    if (range) add({ id: 'price', screen: 4, label: `Price: ${shown} to ${range.value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${unit ? ` for each ${unit}` : ''}`, set: { ...base, priceTo: range.value, q16: 'range' } }, ...span);
    else add({ id: 'price', screen: 4, label: `Price: ${shown}${repeats ? ` every ${unit}` : unit ? ` for each ${unit}` : ' (you choose what it covers)'}`, set: { ...base, q16: repeats ? 'recurring' : from ? 'from' : 'fixed' } }, ...span);
    if (from) add({ id: 'from', screen: 4, label: `It says “${from[1]}”, so this is your lowest price`, set: { q16from: 'yes' } }, from.index, from[0].trimEnd().length);
  }
  const setupPrice = prices.find(isSetup);
  const setup = /(\+|plus|and)\s*(an?\s)?(one[- ](time|off) )?set[- ]?up( fee| charge| cost)?/i.exec(text);
  if (setupPrice) add({ id: 'setup', screen: 4, label: `Set-up charge: ${setupPrice.cur} ${setupPrice.value}`, set: { setup: 'yes', setupPrice: setupPrice.value } }, setupPrice.start, setupPrice.end - setupPrice.start);
  else if (setup) add({ id: 'setup', screen: 4, label: 'There’s a set-up charge (add how much)', set: { setup: 'yes' } }, setup.index, setup[0].length);

  // What it is.
  const what = /\b(?:we|i)\s+(?:also\s+)?(?:offer|provide|sell|make|build|create|run|deliver|design|do)\s+(.{3,90}?)(?=\s+(?:for|to help|so that|so you|from|at|starting|with a|within|in \d)\b|[.,;!?\n]|$)/i.exec(text);
  const verb = /\bwe\s+((?!also\b|help\b|do\b|are\b|have\b|can\b|will\b|offer\b|provide\b|sell\b)[a-z]{3,}\s[a-z][^.,;!?\n$£€₦\d]{2,60}?)(?=\s+(?:for|from|at|so|within)\b|[.,;!?\n]|$)/iu.exec(text);
  if (!what && verb) add({ id: 'label', screen: 1, label: `What you sell: ${tidy(verb[1])}`, set: { label: tidy(verb[1]).slice(0, 80) } }, verb.index + verb[0].length - verb[1].length, verb[1].length);
  if (what && !/^(everything|anything|it all|all)\b/i.test(what[1])) add({ id: 'label', screen: 1, label: `What you sell: ${tidy(what[1])}`, set: { label: tidy(what[1]).slice(0, 80) } }, what.index + what[0].length - what[1].length, what[1].length);

  // Who it's for.
  const buyer = [...text.matchAll(/\b(?:for|helping|we help)\s+((?!more\b|free\b|just\b|only\b|one\b|as\b|each\b|every\b|your?\b|a\s+(?:month|week|day|year)|the (?:price|cost)|example|\d|[$£€₦])[a-z][^.,;:!?\n$£€₦\d]{2,70}?)(?=\s+(?:so|by|with|to|from|at|starting)\b|\s*[.,;:!?\n$£€₦\d]|$)/giu)][0];
  if (buyer) add({ id: 'buyer', screen: 2, label: `Who it’s for: ${tidy(buyer[1])}`, set: { q03: tidy(buyer[1]) } }, buyer.index + buyer[0].length - buyer[1].length, buyer[1].length);

  // What they can do afterwards.
  const can = /\b(?:so (?:that )?you can|you[’']ll be able to|you will be able to|lets you|helps you(?: to)?)\s+([^.;!?\n]{4,120})/i.exec(text);
  if (can) add({ id: 'change', screen: 3, label: `What gets better: ${tidy(can[1])}`, set: { q06: tidy(can[1]) } }, can.index + can[0].length - can[1].length, can[1].length);

  // What's included: a list after "includes", or bullet lines.
  const list = /\b(?:includes?|including|you get|you[’']ll get|you receive|comes with)\s*:?[ \t]*([^.!?\n]{3,300})/i.exec(text);
  const items: [string, number][] = [];
  if (list) {
    let at = list.index + list[0].length - list[1].length;
    for (const part of list[1].split(/(,\s*(?:and\s+)?|;\s*|\s+and\s+)/)) { if (!/^(,|;|\s+and\s)/.test(part) && tidy(part).length > 2) items.push([part, at]); at += part.length; }
  }
  for (const m of text.matchAll(/^[ \t]*[-•*✓✔][ \t]*(.{3,120})$/gmu)) items.push([m[1], m.index + m[0].length - m[1].length]);
  items.slice(0, 3).forEach(([t, at], i) => add({ id: `item${i + 1}`, screen: 4, label: `Included: ${tidy(t)}`, set: { [`item${i + 1}`]: tidy(t) } }, at, t.length));

  // How long. "3 days" could mean two things, so the visitor picks.
  for (const m of text.matchAll(/\b(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten)[ -](?:(working|business|calendar)[ -])?(hours?|days?|weeks?)\b/gi)) {
    const start = Math.max(text.lastIndexOf('.', m.index), text.lastIndexOf('\n', m.index)) + 1;
    const stop = text.slice(m.index).search(/[.\n!?]/);
    const sentence = text.slice(start, stop < 0 ? undefined : m.index + stop);
    if (/\b(support|trial|refund|guarantee|experience|warranty|every|per|a week|access)\b/i.test(sentence)) continue;
    const first = /\b(first|draft|sample|preview)\b/i.test(sentence);
    const key = first ? 'q11' : 'q12';
    if (out.some((f) => f.group === key || f.id === key)) continue;
    const n = COUNT[m[1].toLowerCase()] ?? m[1];
    const plural = (u: string) => (n === '1' ? u.replace(/s$/, '') : u);
    const title = first ? 'First useful thing in' : 'Finished in';
    const set = (u: string): Record<string, string> => ({ [`${key}N`]: n, [`${key}U`]: u, ...(first ? {} : { q12: 'time' }) });
    const kind = m[2]?.toLowerCase(), unit = m[3].toLowerCase();
    if (unit.startsWith('day') && !kind) {
      add({ id: `${key}w`, group: key, screen: 9, label: `${title} ${n} ${plural('working days')}`, set: set('working days') }, m.index, m[0].length);
      add({ id: `${key}c`, group: key, screen: 9, label: `${title} ${n} ${plural('days')}, weekends included`, set: set('calendar days') }, m.index, m[0].length);
    } else {
      const u = unit.startsWith('hour') ? 'hours' : unit.startsWith('week') ? 'weeks' : kind === 'calendar' ? 'calendar days' : 'working days';
      add({ id: key, screen: 9, label: `${title} ${n} ${plural(u)}`, set: set(u) }, m.index, m[0].length);
    }
  }

  // What to do next.
  const next = ([[/\b(book|arrange|schedule) (a |your )?(free )?(call|chat|consultation)\b/i, 'call', 'arrange a call'], [/\b(request|ask for|get) (a |your )?(free )?quote\b/i, 'quote', 'ask for a quote'], [/\b(see|watch|book|request) (a |the )?demo\w*\b/i, 'demo', 'see a demonstration'], [/\b(order|buy) (now|today|here|online)\b|\bplace (an|your) order\b/i, 'order', 'place an order'], [/\b(contact|message|dm|email|call) (us|me)\b/i, 'discuss', 'get in touch']] as const)
    .map(([re, value, label]) => ({ m: re.exec(text), value, label })).find((x) => x.m);
  if (next) add({ id: 'next', screen: 10, label: `Next step: ${next.label}`, set: { q17: next.value } }, next.m!.index, next.m![0].length);
  return out;
}

const PRIVATE = /[\w.+-]+@[\w-]+\.[\w.]{2,}|\+?\d[\d ()-]{8,}\d|\b(?:password|passcode|pin|api key|token)\s*[:=]\s*\S+/gi;
/** True when the words may hold contact details or a password. */
export const hasPrivate = (text: string) => { PRIVATE.lastIndex = 0; return PRIVATE.test(text); };
export const removePrivate = (text: string) => text.replace(PRIVATE, '').replace(/[ \t]{2,}/g, ' ').trim();
