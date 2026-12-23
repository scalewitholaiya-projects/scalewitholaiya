// The prompt library's rules, from 04_Prompts.md: matching, search, filling in and the pack.
// Pure functions, no screen code. Text is only ever joined, never run.
import { CARDS, FORMATS, SAFETY, categoryOf, findCard } from './data.v1.ts';
import type { Card } from './data.v1.ts';

export const RULES_VERSION = '1.0';
export const MAX_PACK = 5;

export type Side = 'prompt' | 'template';
export interface Entry {
  category: string; words: string; format: string; often: string; risky: string;
  /** What was typed in each space, by card and then by space. */
  values: Record<string, Record<string, string>>;
  /** Wording changed by hand in the pack. It replaces ours. */
  edits: Record<string, Partial<Record<Side, string>>>;
  /** Card ids in the order they were added. */
  picked: string[];
  task: string; next: string;
}
export const emptyEntry = (): Entry => ({ category: '', words: '', format: '', often: '', risky: '', values: {}, edits: {}, picked: [], task: '', next: '' });

// ---------- finding a card ----------

/** Lower case, with punctuation as spaces. */
const wordsIn = (text: string) => text.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** Little words say nothing about the task, so they earn no points. */
const FILLER = new Set('a an and are as at be by do for from how i in is it me my need of on or our that the their them this to want we what with write you your'.split(' '));
export const keywords = (text: string) => [...new Set(wordsIn(text))].filter((w) => !FILLER.has(w));

export interface Match { card: Card; points: number; reasons: string[] }
/** 4 for the category, 2 for each keyword up to 6, and 2 for the format. */
export function scoreCard(c: Card, e: Pick<Entry, 'category' | 'words' | 'format'>): Match {
  const reasons: string[] = [];
  let points = 0;
  if (c.category === e.category) { points += 4; reasons.push(`It’s about ${categoryOf(c.category).label.toLowerCase()}`); }
  const inCard = new Set(wordsIn(`${c.title} ${c.prompt} ${c.template}`));
  const found = keywords(e.words).filter((w) => inCard.has(w));
  if (found.length) { points += Math.min(6, found.length * 2); reasons.push(`It mentions ${found.map((w) => `“${w}”`).join(', ')}`); }
  const format = FORMATS.find((f) => f.id === e.format);
  if (format && (format.ids as readonly number[]).includes(c.n)) { points += 2; reasons.push(format.reason); }
  return { card: c, points, reasons };
}
/** Up to three, best first. Ties go to the lower number. */
export const bestMatches = (e: Pick<Entry, 'category' | 'words' | 'format'>): Match[] =>
  CARDS.map((c) => scoreCard(c, e)).filter((m) => m.points > 0).sort((a, b) => b.points - a.points || a.card.n - b.card.n).slice(0, 3);

export interface Filter { query: string; category: string; onlySaved: boolean }
/** Every word typed must appear somewhere in the card. */
export function search(f: Filter, saved: ReadonlySet<string>): Card[] {
  const plain = (t: string) => t.toLowerCase().normalize('NFC').replaceAll('’', "'");
  const tokens = plain(f.query).split(/\s+/).filter(Boolean);
  return CARDS.filter((c) => {
    if (f.category && c.category !== f.category) return false;
    if (f.onlySaved && !saved.has(c.id)) return false;
    const { label, also } = categoryOf(c.category);
    const all = plain(`${c.title} ${label} ${also} ${c.prompt} ${c.template}`);
    return tokens.every((t) => all.includes(t));
  });
}

// ---------- filling in ----------

export interface Space { key: string; label: string; example: string; side: Side; marker: string }
type Token = { text: string } | { key: string; label: string; marker: string };

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
function tokens(text: string): Token[] {
  let blank = 0;
  let before = '';
  return text.split(/(\[[^\]]*\])/).filter(Boolean).map((part) => {
    if (!part.startsWith('[')) { before = part; return { text: part }; }
    const name = part.slice(1, -1).trim();
    // A blank takes its label from the words just before it.
    return name ? { key: name, label: capital(name), marker: part } : { key: `blank-${++blank}`, label: capital(before.split('·').pop()!.trim()), marker: part };
  });
}

/** The spaces in a card. A name used twice is one space, listed where it first appears. */
export function spaces(c: Card): Space[] {
  const out: Space[] = [];
  for (const side of ['prompt', 'template'] as const) {
    for (const t of tokens(c[side])) {
      if ('key' in t && !out.some((s) => s.key === t.key)) out.push({ key: t.key, label: t.label, marker: t.marker, side, example: c.examples[out.length] ?? '' });
    }
  }
  return out;
}

export interface Piece { text: string; kind: 'fixed' | 'filled' | 'empty' }
/** The card's words with the visitor's own put in. Empty spaces keep their brackets. */
export function fill(c: Card, side: Side, values: Record<string, string> = {}): Piece[] {
  return tokens(c[side]).map((t) => {
    if ('text' in t) return { text: t.text, kind: 'fixed' };
    const value = (Object.hasOwn(values, t.key) ? values[t.key] : '').trim();
    if (!value) return { text: t.marker, kind: 'empty' };
    // Quote marks show the AI tool where pasted words begin and end.
    return { text: side === 'prompt' ? `“${value}”` : value, kind: 'filled' };
  });
}
const join = (pieces: Piece[]) => pieces.map((p) => p.text).join('');
export const exampleValues = (c: Card) => Object.fromEntries(spaces(c).map((s) => [s.key, s.example]));
export const exampleText = (c: Card, side: Side) => join(fill(c, side, exampleValues(c)));

export const ourWords = (e: Entry, id: string, side: Side) => join(fill(findCard(id)!, side, e.values[id]));
/** What will be copied, without the safety words. */
export const wordsOf = (e: Entry, id: string, side: Side) => e.edits[id]?.[side] ?? ourWords(e, id, side);
/** Puts the safety words in front, once, however the text was edited. */
export const withSafety = (prompt: string) => `${SAFETY}\n\n${prompt.replaceAll(SAFETY, '').trim()}`;

/** Labels of the spaces still to fill in. */
export function openSpaces(e: Entry, id: string, side: Side): string[] {
  const c = findCard(id)!;
  const edited = e.edits[id]?.[side];
  const seen = new Set<string>();
  if (edited === undefined) {
    const values = e.values[id] ?? {};
    return tokens(c[side]).flatMap((t) => ('key' in t && !values[t.key]?.trim() && !seen.has(t.key) && seen.add(t.key) ? [t.label] : []));
  }
  const names = tokens(c[side]).flatMap((t) => ('key' in t && t.marker !== '[ ]' && edited.includes(t.marker) && !seen.has(t.key) && seen.add(t.key) ? [t.label] : []));
  return [...names, ...Array.from({ length: edited.split('[ ]').length - 1 }, () => 'An empty space')];
}

// ---------- the pack ----------

export type Added = 'added' | 'already' | 'full';
export function addToPack(e: Entry, id: string): Added {
  if (e.picked.includes(id)) return 'already';
  if (e.picked.length >= MAX_PACK) return 'full';
  e.picked = [...e.picked, id];
  return 'added';
}

export interface PackItem { id: string; title: string; category: string; prompt: string; template: string; open: { prompt: string[]; template: string[] } }
export type ActionId = 'fill' | 'try' | 'system' | 'keep' | 'count';
export interface Result {
  assetId: '04'; rulesVersion: string; completedAt: string; sample: boolean;
  entry: Entry;
  items: PackItem[];
  /** Empty spaces across the whole pack. */
  open: number;
  /** True unless the visitor said nothing is private or risky. */
  careful: boolean;
  actions: ActionId[];
  exclusions: string[];
}

export function buildPack(entry: Entry, completedAt: string, sample = false): Result {
  const e = structuredClone(entry);
  if (!e.picked.length || e.picked.length > MAX_PACK || new Set(e.picked).size !== e.picked.length || !e.picked.every(findCard)) throw new Error('A pack needs one to five different cards');
  const items = e.picked.map((id): PackItem => {
    const c = findCard(id)!;
    return {
      id, title: c.title, category: categoryOf(c.category).label, prompt: withSafety(wordsOf(e, id, 'prompt')), template: wordsOf(e, id, 'template'),
      open: { prompt: openSpaces(e, id, 'prompt'), template: openSpaces(e, id, 'template') },
    };
  });
  const open = items.reduce((n, i) => n + i.open.prompt.length + i.open.template.length, 0);
  const repeat = e.often === 'weekly' || e.often === 'daily';
  return {
    assetId: '04', rulesVersion: RULES_VERSION, completedAt, sample, entry: e, items, open, careful: e.risky !== 'no',
    actions: [...(open ? ['fill' as const] : []), 'try', repeat ? 'system' : e.often === 'once' ? 'keep' : 'count'],
    exclusions: ['answers from an AI tool', 'sending anything'],
  };
}
