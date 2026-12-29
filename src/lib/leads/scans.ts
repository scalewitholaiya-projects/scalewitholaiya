// The scan or photos of a paper someone signed by hand. They go up in pieces, are checked, and are kept beside the paper in the private database.
import { createHash, randomUUID } from 'node:crypto';
import { SCAN, scanPieces } from './scan-rules.ts';
import { Refused } from './deal.ts';
import { iso, log } from './card.ts';
import { findRef, paperState, scanCame } from './papers.ts';
import { changeLead, dropPiece, getPaper, getPiece, numberLead, putPiece } from './store.ts';
import type { Lead, Paper, PaperRef, ScanFile } from './types.ts';

type By = 'them' | 'you';
const name = (paper: string, set: string, file: number, n: number) => `${paper}_${set}_${file}_${n}`;
/** What a file really is, by its first bytes. The name and type that came with it count for nothing. */
const kindOf = (b: Buffer) => (b.subarray(0, 5).toString('latin1') === '%PDF-' ? 'application/pdf' : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg' : b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'image/png' : '');
const waiting = (lead: Lead, id: string, by: By): PaperRef => {
  const ref = findRef(lead, (r) => r.id === id)?.ref, state = ref && paperState(lead, ref);
  if (!ref || ref.kind === 'proposal' || !(state === 'open' || (by === 'you' && state === 'late'))) throw new Refused('This paper isn’t waiting for a signature any more.');
  return ref;
};
const all = (paper: string, set: string, files: { size: number }[]) => files.flatMap((f, i) => Array.from({ length: scanPieces(f.size) }, (_, n) => name(paper, set, i, n)));
const drop = async (names: string[]) => { for (let i = 0; i < names.length; i += 8) await Promise.all(names.slice(i, i + 8).map((n) => dropPiece(n).catch(() => undefined))); };

export async function scanStart(card: string, id: string, given: unknown, by: By): Promise<{ set: string }> {
  const files = (Array.isArray(given) ? given : []).map((f) => ({ name: String(f?.name ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 80), type: '', size: Number(f?.size) }));
  if (!files.length) throw new Refused('Choose the scan or the photos first.');
  if (files.length > SCAN.files) throw new Refused(`That’s more than ${SCAN.files} files. A scan of all the pages in one PDF works best.`);
  if (files.some((f) => !Number.isInteger(f.size) || f.size < 100)) throw new Refused('One of those files is empty. Please choose them again.');
  if (files.reduce((n, f) => n + f.size, 0) > SCAN.most) throw new Refused('Those files are too big together. Scan the pages in black and white, or email them to Ismail.');
  const set = randomUUID().slice(0, 8);
  let old: string[] = [];
  await numberLead(card, (lead, _take, papers) => {
    waiting(lead, id, by);
    const p = papers[id];
    if ((p.scans ?? 0) >= SCAN.tries) throw new Refused('You’ve sent this a few times already. Please email the signed copy to Ismail instead.');
    old = p.adding ? all(id, p.adding.id, p.adding.files) : [];
    p.scans = (p.scans ?? 0) + 1; p.adding = { id: set, files };
  }, [id]);
  await drop(old);
  return { set };
}
export async function scanPiece(paper: Paper, b: { set?: unknown; file?: unknown; n?: unknown; data?: unknown }): Promise<void> {
  const a = paper.adding, i = Number(b.file), n = Number(b.n), f = a?.files[i];
  if (!a || a.id !== b.set || !f || !Number.isInteger(n) || n < 0 || n >= scanPieces(f.size) || typeof b.data !== 'string') throw new Refused('Something went wrong with that file. Please choose it again.');
  const bytes = Buffer.from(b.data, 'base64');
  if (bytes.length !== Math.min(SCAN.piece, f.size - n * SCAN.piece)) throw new Refused('Part of a file went missing on the way. Please send it again.');
  await putPiece(name(paper.id, a.id, i, n), bytes.toString('base64'));
}
async function gather(paper: string, set: string, files: { size: number }[]): Promise<Buffer[]> {
  const got = new Map<string, Buffer>(), names = all(paper, set, files);
  for (let i = 0; i < names.length; i += 8) await Promise.all(names.slice(i, i + 8).map(async (n) => { const data = await getPiece(n); if (data) got.set(n, Buffer.from(data, 'base64')); }));
  return files.map((f, i) => {
    const whole = Buffer.concat(Array.from({ length: scanPieces(f.size) }, (_, n) => got.get(name(paper, set, i, n)) ?? Buffer.alloc(0)));
    if (whole.length !== f.size) throw new Refused('Part of a file didn’t arrive. Please send it again.');
    return whole;
  });
}
/** Everything has come up. Checks every file, and only then lets the new copy take the old one's place. */
export async function scanDone(card: string, id: string, set: unknown, by: By): Promise<{ first: boolean }> {
  const paper = await getPaper(id), a = paper?.adding;
  if (!paper || !a || a.id !== set) throw new Refused('Something went wrong with those files. Please choose them again.');
  const files: ScanFile[] = (await gather(id, a.id, a.files)).map((b, i) => {
    const type = kindOf(b);
    if (!type) throw new Refused(`${a.files[i].name || 'One file'} isn’t a PDF, a JPG or a PNG. Please send it as one of those.`);
    return { name: a.files[i].name, type, size: b.length, hash: createHash('sha256').update(b).digest('hex') };
  });
  let old: Paper['scan'];
  await numberLead(card, (lead, _take, papers) => {
    const p = papers[id], ref = waiting(lead, id, by);
    if (p.adding?.id !== set) throw new Refused('A newer copy is on its way already.');
    old = p.scan; p.scan = { id: a.id, at: iso(), by, files }; delete p.adding;
    scanCame(lead, ref, by);
  }, [id]);
  if (old) await drop(all(id, old.id, old.files));
  return { first: !old };
}
/** The signed copy itself, for Ismail's screen and for the email to both sides. */
export const scanOf = async (paper: Paper): Promise<{ file: ScanFile; data: Buffer }[]> => (paper.scan ? (await gather(paper.id, paper.scan.id, paper.scan.files)).map((data, i) => ({ data, file: paper.scan!.files[i] })) : []);
export const scanRead = async (paper: Paper, file: number, n: number): Promise<string> => {
  const f = paper.scan?.files[file], data = f && n >= 0 && n < scanPieces(f.size) && await getPiece(name(paper.id, paper.scan!.id, file, n));
  if (!data) throw new Refused('That file could not be opened. Reload the page and try again.');
  return data;
};
/** When an unsigned paper goes, so does anything that was sent for it. */
export async function dropScans(id: string): Promise<void> {
  const p = await getPaper(id);
  if (p) await drop([p.scan, p.adding].flatMap((s) => (s ? all(id, s.id, s.files) : [])));
}
/** A note on the card when a file could not be read for the email. */
export const scanLost = (card: string, no: string) => changeLead(card, (lead) => { log(lead, 'note', `The scan of ${no} could not be added to the email. It is still kept here`); });
