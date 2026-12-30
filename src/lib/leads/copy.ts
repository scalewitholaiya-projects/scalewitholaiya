// The full copy of the records, Module 8: how the file is made, read and checked. No secrets and no internet here,
// so the browser, the tests and the tool that puts records back all read a copy the same way.
//
// A copy is one JSON file with one record on each line, exactly as Firebase keeps it, so nothing is lost on the way back.
// The last line holds how many records each list has, and a fingerprint that changes if a single letter does.

export type Raw = Record<string, unknown>;
/** One record: its list, its name in that list, and its fields the way Firebase writes them. */
export interface Rec { in: string; id: string; fields: Raw }
export interface About { what: 'scale-with-olaiya-copy'; version: 1; made: string; project: string }
export interface End { counts: Record<string, number>; check: string }
export interface Read { about: About; end: End; records: number }

/** What each list is, in words for the page. A list that isn't named here is copied all the same. */
export const LISTS: Record<string, string> = {
  crmLeads: 'Lead cards, with every sale, invoice, payment, project and care record', crmPapers: 'Proposals, quotations and agreements, with their signatures',
  crmFiles: 'Scans of papers signed by hand', crmSettings: 'Your settings, invoice numbers and bank details', crmBusiness: 'Your hours, costs, views, links, content list, filming yeses and ways of working',
  newsletterSubscriptions: 'Newsletter list', toolLeads: 'Free tools list', blogPosts: 'Blog posts', products: 'Products', podcasts: 'Past sessions', testimonials: 'Reviews', events: 'Events',
  analytics: 'Button counts', contactSubmissions: 'Old contact messages', waitlist: 'Old waitlist', smeGrantBootcampRegistrations: 'Old SME Grant sign-ups', pageToPurposeRegistrations: 'Old Page to Purpose sign-ups', revenueRoadmapRegistrations: 'Old 2x Revenue Roadmap sign-ups',
};

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
/** The fingerprint so far, with one more line in it. */
const mix = async (so: string, line: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${so}\n${line}`)));

/** Builds the file piece by piece, so a large copy never has to be one long text. */
export function copyWriter(about: About, piece: (text: string) => void) {
  let check = '', first = true;
  const counts: Record<string, number> = {};
  piece(`{"about":${JSON.stringify(about)},\n"records":[`);
  return {
    async add(list: Rec[]) {
      let text = '';
      for (const r of list) { const line = JSON.stringify(r); check = await mix(check, line); counts[r.in] = (counts[r.in] ?? 0) + 1; text += `${first ? '' : ','}\n${line}`; first = false; }
      if (text) piece(text);
    },
    end(): End { const end = { counts, check }; piece(`\n],\n"end":${JSON.stringify(end)}}\n`); return end; },
  };
}

async function* linesOf(from: AsyncIterable<string>): AsyncGenerator<string> {
  let rest = '';
  for await (const text of from) { const lines = (rest + text).split('\n'); rest = lines.pop()!; yield* lines; }
  if (rest) yield rest;
}
export class BadCopy extends Error {}
const parse = (text: string): any => { try { return JSON.parse(text); } catch { throw new BadCopy('This file is damaged. Part of it can’t be read.'); } };

/** Reads a copy line by line and checks it whole. "each" gets every record. It throws if anything is missing, added or changed. */
export async function readCopy(from: AsyncIterable<string>, each?: (r: Rec) => void | Promise<void>): Promise<Read> {
  let about: About | undefined, end: End | undefined, check = '', records = 0;
  const counts: Record<string, number> = {};
  for await (const line of linesOf(from)) {
    if (!about) { const got = line.startsWith('{"about":') && line.endsWith(',') ? parse(`${line.slice(0, -1)}}`).about : undefined; if (got?.what !== 'scale-with-olaiya-copy') throw new BadCopy('This isn’t a full copy from your admin.'); if (got.version !== 1) throw new BadCopy('This copy was made by a newer version of your admin.'); about = got; continue; }
    if (line === '"records":[' || line === '],' || !line) continue;
    if (line.startsWith('"end":')) { end = parse(`{${line}`).end; continue; }
    const text = line.endsWith(',') ? line.slice(0, -1) : line, r = parse(text) as Rec;
    if (end || typeof r.in !== 'string' || typeof r.id !== 'string' || !r.fields) throw new BadCopy('This file is damaged. A record in it can’t be read.');
    check = await mix(check, text); counts[r.in] = (counts[r.in] ?? 0) + 1; records++;
    await each?.(r);
  }
  if (!about) throw new BadCopy('This isn’t a full copy from your admin.');
  if (!end) throw new BadCopy('This copy is not complete. Its end is missing, so make a new one.');
  if (end.check !== check || JSON.stringify(Object.entries(end.counts).sort()) !== JSON.stringify(Object.entries(counts).sort())) throw new BadCopy('This copy was changed after it was made, or part of it is missing. Make a new one.');
  return { about, end, records };
}
/** A file that someone chose, as pieces of text. */
export async function* textOf(file: Blob): AsyncGenerator<string> {
  const reader = file.stream().getReader(), d = new TextDecoder();
  for (;;) { const { done, value } = await reader.read(); if (done) break; yield d.decode(value, { stream: true }); }
  yield d.decode();
}
export const copyName = (made: string) => `Scale with Olaiya full copy ${made.slice(0, 10)}.json`;
