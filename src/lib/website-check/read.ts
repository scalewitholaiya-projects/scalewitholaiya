// Looks at one page the way a new customer would. Fixed rules, no AI, so every answer can be checked by hand.
// "unsure" means we couldn't tell. It is never counted against anyone.

export const CHECKS = ['says', 'whatsapp', 'next', 'proof', 'reach', 'phone', 'speed', 'safe', 'google', 'share'] as const;
export type CheckId = (typeof CHECKS)[number];
export type Answer = 'yes' | 'no' | 'unsure';
export interface Seen { headline?: string; action?: string; title?: string; seconds: number }
export interface Reading { checks: Record<CheckId, Answer>; seen: Seen; readable: boolean }

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’', nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: ', ', hellip: '…', copy: '©', reg: '®', trade: '™' };
const letters = (text: string) => text.replace(/&(#x?[0-9a-f]{1,6}|[a-z]{2,8});/gi, (whole, code: string) => {
  if (code[0] !== '#') return NAMED[code.toLowerCase()] ?? whole;
  const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
  return n > 31 && n < 0x10ffff && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : ' ';
});
const tidy = (text: string) => letters(text).replace(/[\s\u200b\ufeff]+/g, ' ').replace(/ ([.,!?])/g, '$1').trim();
const short = (text: string, most = 120) => (text.length > most ? `${text.slice(0, most).replace(/\s\S{0,40}$/, '')}…` : text);
const attribute = (tag: string, name: string) => {
  const found = new RegExp(`\\s${name}\\s{0,9}=\\s{0,9}(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return found ? letters(found[1] ?? found[2] ?? found[3] ?? '').trim() : '';
};

interface Page { title: string; text: string; metas: string[]; headings: { level: string; text: string }[]; links: { href: string; text: string }[]; writeUs: boolean }
const HIDDEN = ['script', 'style', 'noscript', 'template', 'svg', 'textarea', 'select'];

/** Goes through the page once, from top to bottom, so a broken or enormous page can't hold it up. */
function walk(html: string): Page {
  const low = html.replace(/[A-Z]+/g, (x) => x.toLowerCase());
  const page: Page = { title: '', text: '', metas: [], headings: [], links: [], writeUs: false };
  const text: string[] = [];
  let heading: { level: string; parts: string[] } | null = null;
  let link: { href: string; label: string; parts: string[] } | null = null;
  let form = false;
  const endHeading = () => { if (heading) { const t = tidy(heading.parts.join('')); if (t) page.headings.push({ level: heading.level, text: t }); heading = null; } };
  const endLink = () => { if (link) { page.links.push({ href: link.href, text: tidy(link.parts.join('')) || link.label }); link = null; } };
  const say = (words: string) => { text.push(words); heading?.parts.push(words); link?.parts.push(words); };
  let at = 0;
  while (at < html.length) {
    const open = html.indexOf('<', at);
    if (open < 0) { say(html.slice(at)); break; }
    if (open > at) say(html.slice(at, open));
    if (low.startsWith('<!--', open)) { const end = html.indexOf('-->', open + 4); if (end < 0) break; at = end + 3; continue; }
    const end = html.indexOf('>', open);
    if (end < 0) break;
    at = end + 1;
    const [, slash, name] = /^<(\/?)([a-z][a-z0-9]*)/.exec(low.slice(open, open + 30)) ?? [];
    if (!name) continue;
    const tag = html.slice(open, Math.min(end + 1, open + 4000));
    if (!slash && (HIDDEN.includes(name) || name === 'title')) {
      if (name === 'textarea' && form) page.writeUs = true;
      const close = low.indexOf(`</${name}`, at);
      // Never closed: the rest of the page is inside it, as a browser would see it.
      const stop = close < 0 ? html.length : close;
      if (name === 'title' && !page.title) page.title = tidy(html.slice(at, Math.min(stop, at + 1000)));
      const past = html.indexOf('>', stop);
      if (close < 0 || past < 0) break;
      at = past + 1;
      continue;
    }
    if (name === 'meta' && page.metas.length < 300) page.metas.push(tag);
    else if (name === 'form') form = !slash;
    else if (name === 'h1' || name === 'h2') { endHeading(); if (!slash) heading = { level: name[1], parts: [] }; }
    else if (name === 'a' || name === 'button') { endLink(); if (!slash) link = { href: attribute(tag, 'href'), label: attribute(tag, 'aria-label') || attribute(tag, 'title'), parts: [] }; }
    else if (name === 'input' && /^(submit|button)$/i.test(attribute(tag, 'type'))) page.links.push({ href: '', text: attribute(tag, 'value') });
    // Words either side of a tag stay apart, except for tags used inside a word or sentence.
    if (!/^(b|i|em|strong|u|mark|small|sup|sub)$/.test(name)) say(' ');
  }
  endHeading(); endLink();
  page.text = tidy(text.join(''));
  return page;
}

const EMPTY = /^(home( ?page)?|welcome( to( our| my)?( website| site| page| home ?page)?)?|untitled.*|index|page|site|website|my (site|website|blog)|hello( world)?!?|just another wordpress site|coming soon)[.!]*$/i;
const ACTION = /\b(book|buy|order|shop|add to (cart|basket|bag)|call|message|chat|whatsapp|quote|enquir\w*|inquir\w*|contact|apply|register|enrol\w*|join|start|get|try|request|schedule|reserve|donate|subscribe|sign up|talk to|speak to|hire|visit us)\b/i;
const PROOF = /\b(testimonials?|reviews?|what (our|my|people|clients|customers|they)\b[^.]{0,30}\bsay(ing)?|(happy|our|satisfied) (clients|customers)|trusted by|case stud(y|ies)|success stories|rated \d|\d(\.\d)? (stars?|out of 5)|as seen (in|on)|clients (we|i)[’' ]?(ve)? ?(worked|served|helped))\b/i;
const WHATSAPP = /(wa\.me\/|(api|web|chat)\.whatsapp\.com|whatsapp:\/\/|wa\.link\/)/i;

export function readPage(html: string, url: string, ms: number): Reading {
  const { title, text, metas, headings, links, writeUs } = walk(html);
  // Some websites build themselves in the browser and send almost nothing first. We can't judge those words.
  const readable = text.length >= 150;
  const meta = (name: string) => metas.filter((m) => (attribute(m, 'name') || attribute(m, 'property')).toLowerCase() === name).map((m) => attribute(m, 'content')).find(Boolean) ?? '';
  const headline = (headings.find((x) => x.level === '1') ?? headings[0])?.text;
  const action = links.map((l) => l.text).find((t) => t && t.length <= 45 && ACTION.test(t));
  const viewport = meta('viewport');
  const seen = (yes: boolean): Answer => (yes ? 'yes' : readable ? 'no' : 'unsure');

  const checks: Record<CheckId, Answer> = {
    says: headline ? (EMPTY.test(headline) || headline.split(' ').length < 3 ? 'no' : 'yes') : readable ? 'no' : 'unsure',
    whatsapp: seen(WHATSAPP.test(html) || links.some((l) => /whatsapp/i.test(l.text) && Boolean(l.href))),
    next: seen(Boolean(action)),
    proof: seen(PROOF.test(text) || /"@type"\s{0,5}:\s{0,5}"(Aggregate)?(Rating|Review)"/i.test(html)),
    reach: seen(links.some((l) => /^(tel|mailto):/i.test(l.href) || /contact/i.test(l.href) || /\bcontact\b/i.test(l.text)) || writeUs),
    phone: /width\s*=\s*device-width/i.test(viewport) ? 'yes' : 'no',
    // Measured from our side, so a middling time is left as "unsure".
    speed: ms <= 1500 ? 'yes' : ms >= 3500 ? 'no' : 'unsure',
    safe: url.startsWith('https:') ? 'yes' : 'no',
    google: title && !EMPTY.test(title) && meta('description').length >= 30 ? 'yes' : 'no',
    share: meta('og:image') || meta('twitter:image') ? 'yes' : 'no',
  };
  return { checks, readable, seen: { ...(headline && { headline: short(headline) }), ...(action && { action: short(action, 45) }), ...(title && { title: short(title) }), seconds: Math.max(0.1, Math.round(ms / 100) / 10) } };
}
