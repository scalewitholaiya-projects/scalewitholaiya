// A paper as a PDF, in the brand's look. The same frozen words as the page, and for a signed agreement the record of both signatures.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { LOGO } from '../../../tools/free-tools/src/brand.ts';
import { PEN_YES, SIGNER, type Block } from '../../content/papers.ts';
import { dateText } from './deal.ts';
import { COMPANY } from './invoice.ts';
import { noteOf } from './papers.ts';
import { lagosDay } from './score.ts';
import type { Paper, Signature } from './types.ts';

const NAVY = '#0F1B2D', GOLD = '#C9A227', EMERALD = '#0E7C66', GREY = '#5B6B7C', LINE = '#E4DFD2', CREAM = '#FAF8F3';
const FONTS = ['Inter-Regular', 'Inter-SemiBold', 'Cormorant-Garamond-SemiBold', 'Cormorant-Garamond-Medium-Italic'] as const;
let fonts: Promise<Buffer[]> | undefined;
const load = () => (fonts ??= Promise.all(FONTS.map((f) => readFile(path.join(process.cwd(), 'src/lib/leads/fonts', `${f}.ttf`)))));

export const stamp = (at: string) => `${dateText(lagosDay(at))}, ${new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', timeZone: 'Africa/Lagos' }).format(new Date(at))}, Lagos time`;
const LEFT = 54, RIGHT = 541, WIDE = RIGHT - LEFT, BOTTOM = 772;

/** "pen": the copy to print and sign by hand. The words are the same, with empty boxes to tick and lines to write on. */
export async function paperPdf(paper: Paper, pen = false): Promise<Buffer> {
  const [regular, bold, serif, italic] = await load();
  const signedAt = paper.theirs?.at ?? paper.madeAt;
  const doc = new PDFDocument({ size: 'A4', margins: { top: 66, bottom: 70, left: LEFT, right: 54 }, bufferPages: true, font: null as unknown as string, lang: 'en', info: { Title: `${paper.title} ${paper.no}`, Author: COMPANY.name, CreationDate: new Date(signedAt) } });
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((yes, no) => { doc.on('data', (c: Buffer) => chunks.push(c)); doc.on('end', () => yes(Buffer.concat(chunks))); doc.on('error', no); });
  doc.registerFont('r', regular); doc.registerFont('b', bold); doc.registerFont('s', serif); doc.registerFont('i', italic);
  const SERIF = { features: ['lnum', 'kern'] as PDFKit.Mixins.OpenTypeFeatures[] };

  // ---------- small helpers ----------
  const room = (h: number) => { if (doc.y + h > BOTTOM) doc.addPage(); };
  /** Words with **bold** parts, on as many lines as they need. */
  const words = (text: string, x: number, y: number, width: number, o: { size?: number; color?: string; align?: 'left' | 'right'; bold?: boolean } = {}) => {
    const { size = 9.6, color = NAVY, align = 'left' } = o, bits = text.split(/\*\*(.+?)\*\*/g).map((t, i) => [t, i % 2 === 1] as const).filter(([t]) => t);
    doc.fontSize(size).fillColor(color);
    bits.forEach(([t, b], i) => { doc.font(b || o.bold ? 'b' : 'r'); const more = { width, align, lineGap: 2.6, continued: i < bits.length - 1 }; if (i) doc.text(t, more); else doc.text(t, x, y, more); });
    return doc.y;
  };
  const tall = (text: string, width: number, size = 9.6, b = false) => doc.font(b || text.includes('**') ? 'b' : 'r').fontSize(size).heightOfString(text.replace(/\*\*/g, ''), { width, lineGap: 2.6 });
  const box = (x: number, y: number, on: boolean) => { doc.lineWidth(0.9).strokeColor(NAVY).rect(x, y, 9, 9).stroke(); if (on) doc.lineWidth(1.5).strokeColor(EMERALD).moveTo(x + 1.8, y + 4.8).lineTo(x + 3.9, y + 7).lineTo(x + 7.5, y + 2).stroke(); };

  const table = (b: Extract<Block, { t: 'table' }>) => {
    const sum = b.cols.reduce((n, c) => n + c, 0), widths = b.cols.map((c) => (c / sum) * WIDE), P = 7;
    const row = (cells: string[], i: number) => {
      const head = b.head && i === 0, total = b.total && i === b.rows.length - 1, h = Math.max(...cells.map((c, n) => tall(c || ' ', widths[n] - 2 * P, 9, head || total || (n === 0 && !b.total))), 11) + 2 * P - 2;
      if (doc.y + h > BOTTOM) { doc.addPage(); if (b.head && i) row(b.rows[0], 0); }
      const y = doc.y; let x = LEFT;
      if (head) doc.rect(LEFT, y, WIDE, h).fill(NAVY); else if (total) doc.rect(LEFT, y, WIDE, h).fill('#F1ECDD');
      cells.forEach((c, n) => { words(c, x + P, y + P, widths[n] - 2 * P, { size: 9, color: head ? CREAM : NAVY, bold: head || total || (n === 0 && cells.length > 1 && !b.total), align: b.right === n ? 'right' : 'left' }); x += widths[n]; });
      if (!head) doc.lineWidth(0.6).strokeColor(LINE).moveTo(LEFT, y + h).lineTo(RIGHT, y + h).stroke();
      doc.x = LEFT; doc.y = y + h;
    };
    const firstTwo = b.rows.slice(0, 2).reduce((n, r) => n + Math.max(...r.map((c, i) => tall(c || ' ', widths[i] - 2 * P, 9))) + 2 * P, 0);
    room(firstTwo);
    b.rows.forEach(row); doc.y += 11;
  };
  const signature = (who: string, name: string, role: string, s?: Signature, ours = false) => (x: number, y: number, w: number) => {
    let at = words(who, x, y, w, { bold: true }) + 5;
    if (s?.pen && !ours) {
      // Their handwriting is on the paper copy, so this one only says where to look.
      at = words(`${name}, ${role}`, x, at + 6, w, { size: 9 });
      return words(`Signed by hand on the paper copy, dated ${dateText(s.pen.on)}. The record is on the last page`, x, at + 1, w - 18, { size: 8.2, color: GREY });
    }
    if (s) { doc.font('i').fontSize(25).fillColor(EMERALD).text(s.name, x, at, { width: w, lineBreak: false, features: ['kern'] }); at += 34; } else at += 34;
    doc.lineWidth(0.8).strokeColor(NAVY).moveTo(x, at).lineTo(x + w - 18, at).stroke(); at += 6;
    at = words(`${name}, ${role}`, x, at, w, { size: 9 });
    at = words(s ? `Signed electronically on ${stamp(s.at)}${s.pen ? `, and by hand on ${dateText(s.pen.on)}` : ''}` : pen ? 'Signature' : 'Not signed yet', x, at + 1, w - 18, { size: 8.2, color: GREY });
    return pen ? line(ours ? 'Signed by hand as well, if you ask us to' : 'Date', x, at, w) : at;
  };
  /** An empty line to write on, with what goes there under it. */
  const line = (what: string, x: number, y: number, w: number) => { doc.lineWidth(0.8).strokeColor(NAVY).moveTo(x, y + 32).lineTo(x + w - 18, y + 32).stroke(); return words(what, x, y + 38, w, { size: 8.2, color: GREY }); };
  const signs = () => {
    room(pen ? 190 : 130); const y = doc.y + 4, half = WIDE / 2;
    const a = signature('For Scale with Olaiya Limited', paper.ours?.name ?? SIGNER.name, paper.ours?.role ?? SIGNER.role, paper.ours, true)(LEFT, y, half);
    const b = signature(`For ${paper.to.legal}`, paper.theirs?.name ?? paper.to.name, paper.theirs?.role ?? paper.to.role, paper.theirs)(LEFT + half, y, half);
    doc.x = LEFT; doc.y = Math.max(a, b) + 14;
  };

  const draw = (b: Block) => {
    if (b.t === 'h1' || b.t === 'h2' || b.t === 'h3') {
      if (b.page) doc.addPage();
      if (b.t === 'h3') { room(46); doc.y += 5; words(b.text, LEFT, doc.y, WIDE, { size: 10.6, bold: true, color: EMERALD }); doc.y += 4; return; }
      const size = b.t === 'h1' ? 23 : 16.5;
      room(b.t === 'h1' ? 90 : 66); if (!b.page) doc.y += b.t === 'h1' ? 14 : 9;
      doc.font('s').fontSize(size).fillColor(NAVY).text(b.text, LEFT, doc.y, { width: WIDE, ...SERIF });
      doc.y += b.t === 'h1' ? 7 : 4;
    } else if (b.t === 'p') { room(Math.min(tall(b.text, WIDE), 40)); words(b.text, LEFT, doc.y, WIDE); doc.y += 7; }
    else if (b.t === 'cl') { const w = WIDE - 34; room(Math.min(tall(b.text, w), 40)); const y = doc.y; words(b.n, LEFT, y, 30, { bold: true, color: EMERALD }); words(b.text, LEFT + 34, y, w); doc.y += 6; }
    else if (b.t === 'ul' || b.t === 'ol') { b.items.forEach((item, i) => { const w = WIDE - 22; room(Math.min(tall(item, w), 30)); const y = doc.y; if (b.t === 'ol') words(`${i + 1}.`, LEFT, y, 20, { bold: true, color: EMERALD }); else doc.circle(LEFT + 6, y + 6, 1.7).fill(GOLD); words(item, LEFT + 22, y, w); doc.y += 3.5; }); doc.y += 5; }
    else if (b.t === 'table') table(b);
    else if (b.t === 'ticks') { for (const item of b.items) { room(20); const y = doc.y; box(LEFT + 34, y + 1, Boolean(paper.theirs?.ticks?.[item.key])); words(item.text, LEFT + 52, y, WIDE - 52); doc.y += 5; } doc.y += 4; }
    else if (b.t === 'box') { const w = WIDE - 40, h = b.lines.reduce((n, l) => n + tall(l, w) + 6, 0) + 46; room(h); const y = doc.y; doc.rect(LEFT, y, WIDE, h).fill(CREAM); doc.rect(LEFT, y, 3, h).fill(GOLD); doc.font('s').fontSize(15).fillColor(NAVY).text(b.title, LEFT + 20, y + 13, { width: w, ...SERIF }); doc.y += 4; for (const l of b.lines) { words(l, LEFT + 20, doc.y, w); doc.y += 6; } doc.x = LEFT; doc.y = y + h + 12; }
    else signs();
  };

  // ---------- the first page ----------
  doc.rect(0, 0, 595.28, 128).fill(NAVY); doc.rect(0, 128, 595.28, 2.6).fill(GOLD);
  const scale = 168 / LOGO.width;
  doc.save().translate(LEFT, 45).scale(scale); for (const d of LOGO.small) doc.path(d).fill(GOLD); doc.path(LOGO.word).fill(CREAM, 'even-odd'); doc.path(LOGO.arrow).fill(GOLD, 'even-odd'); doc.restore();
  doc.font('s').fontSize(29).fillColor(CREAM).text(paper.title, 260, 46, { width: RIGHT - 260, align: 'right', ...SERIF });
  doc.font('r').fontSize(9.4).fillColor('#E3C766').text(paper.no, 260, 84, { width: RIGHT - 260, align: 'right' });
  doc.y = 152;
  words(`**For ${paper.to.legal}**${paper.to.legal === paper.to.name ? '' : `, ${paper.to.name}`}`, LEFT, 152, 330, { size: 10.4 });
  words(dateText(paper.date), 380, 152, RIGHT - 380, { size: 10.4, align: 'right', color: GREY });
  doc.y = 178;
  for (const b of JSON.parse(paper.text).blocks as Block[]) draw(b);
  const note = noteOf(paper);
  if (note.length) draw({ t: 'box', title: pen ? 'What your signature means' : 'What your yes means', lines: note });
  if (pen) {
    if (paper.kind === 'quotation') {
      room(210); draw({ t: 'h2', text: 'Your yes, on paper' }); draw({ t: 'p', text: PEN_YES });
      const y = doc.y, half = WIDE / 2, at = line('Signature', LEFT, y, half); line('Full name', LEFT + half, y, half); line('Date', LEFT, at + 6, half); line('Your role, if you sign for a business', LEFT + half, at + 6, half); doc.x = LEFT;
    }
    doc.addPage();
    draw({ t: 'h1', text: 'How to sign on paper' });
    draw({ t: 'p', text: `This page isn’t part of the ${paper.kind}. It only helps you sign it.` });
    draw({ t: 'ol', items: ['Read it all first. If something isn’t clear or isn’t right, ask before you sign.', ...(paper.kind === 'agreement' ? ['Tick the boxes you choose. An empty box means no.', `Sign and write the date under Signatures, on the side for ${paper.to.legal}.`] : ['Sign, and write your name and the date under “Your yes, on paper”.']), 'Please don’t cross out or add any words by hand. If something should change, we’ll send you a new one.',
      'Send every page back. You can add a scan or photos on your private page, reply to our email with them, or give us the paper itself.', `We check it and record it, and you get ${paper.kind === 'agreement' ? `a copy for your files${paper.free ? '' : ' and then your first invoice'}` : 'your invoice by email'}.`] });
    draw({ t: 'p', text: `**Who signs:** ${paper.to.name}${paper.to.role ? `, ${paper.to.role}` : ''}. If someone else should sign, tell us first.` });
    draw({ t: 'p', text: `**Which words these are:** ${paper.no}, with the fingerprint (SHA-256) ${paper.hash}. The page online has the same one.` });
  }

  // ---------- the record ----------
  if (paper.yes || paper.theirs) {
    doc.addPage();
    draw({ t: 'h1', text: paper.theirs ? 'Signature record' : 'Record of the yes', page: false });
    draw({ t: 'p', text: `This page is made by the website when ${paper.theirs ? 'the agreement is signed' : 'someone says yes'}. It isn’t part of the words above, and it shows who ${paper.theirs ? 'signed' : 'said yes'}, when and how.` });
    const rows = (s: Signature, ours = false): string[][] => [['Name and role', `${s.name}${s.role ? `, ${s.role}` : ''}`], ['Email', s.email], ...(s.pen && !ours ? [['Signed by hand', dateText(s.pen.on)], ['Recorded', `${stamp(s.at)}\n${s.at} (UTC)`]] : [['When', `${stamp(s.at)}\n${s.at} (UTC)`], ...(s.pen ? [['By hand as well', dateText(s.pen.on)]] : [])]), ['How', s.how], ['What they agreed to', s.words], ...(s.ip ? [['Internet address', s.ip]] : []), ...(s.agent ? [['Browser', s.agent]] : []), ...(s.pen?.files ? [['The signed copy we keep', s.pen.files.map((f, i) => `File ${i + 1}, ${Math.max(1, Math.round(f.size / 1024)).toLocaleString('en-US')} KB. Fingerprint: ${f.hash}`).join('\n')]] : [])];
    if (paper.theirs) { draw({ t: 'h3', text: `For ${paper.to.legal}` }); table({ t: 'table', cols: [4, 12.8], rows: rows(paper.theirs) }); }
    if (paper.yes) { draw({ t: 'h3', text: `The yes, for ${paper.to.legal}` }); table({ t: 'table', cols: [4, 12.8], rows: rows(paper.yes) }); }
    if (paper.ours) { draw({ t: 'h3', text: 'For Scale with Olaiya Limited' }); table({ t: 'table', cols: [4, 12.8], rows: rows({ ...paper.ours, ip: undefined, agent: undefined }, true) }); }
    draw({ t: 'h3', text: 'The words' });
    draw({ t: 'p', text: `Fingerprint of the exact words (SHA-256): ${paper.hash}` });
    draw({ t: 'p', text: `If one letter of this paper changed, its fingerprint would be different.${!paper.theirs ? '' : paper.theirs.pen ? ' The paper copy they signed shows this same one.' : ' Both signatures carry this same one.'}` });
  }

  // ---------- on every page ----------
  const { count } = doc.bufferedPageRange();
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i); doc.page.margins.bottom = 0; doc.page.margins.top = 0;
    if (i) doc.font('r').fontSize(8).fillColor(GREY).text(`${paper.title} ${paper.no}`, LEFT, 34, { width: WIDE, align: 'right', lineBreak: false });
    doc.lineWidth(0.6).strokeColor(LINE).moveTo(LEFT, 794).lineTo(RIGHT, 794).stroke();
    doc.font('r').fontSize(8).fillColor(GREY).text(`${COMPANY.name}, ${COMPANY.rc}  ·  ${COMPANY.site}  ·  WhatsApp ${COMPANY.phone}`, LEFT, 803, { width: 400, lineBreak: false }).text(`Page ${i + 1} of ${count}`, RIGHT - 80, 803, { width: 80, align: 'right', lineBreak: false });
  }
  doc.end();
  return done;
}
