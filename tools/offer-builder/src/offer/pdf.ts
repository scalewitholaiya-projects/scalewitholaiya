// Two real PDFs, made on this device: the customer's offer and the private report.
// The letters are embedded, so ₦, ẹ and ọ print properly. The offer is built only
// from the public page and carries no link to its private answers.
import { BOLD, RANGES, REGULAR } from './font.ts';
import type { PublicOffer } from './model.ts';
import type { Section } from './report.ts';

export type Paper = 'A4' | 'Letter';
const SIZES: Record<Paper, [number, number]> = { A4: [595.28, 841.89], Letter: [612, 792] };
const NAVY = '0.059 0.106 0.176', EMERALD = '0.055 0.486 0.4', SLATE = '0.27 0.33 0.4', SAND = '0.82 0.8 0.75', FAINT = '0.92 0.92 0.92';
const M = 50;

const glyphs = new Map<number, number>();
for (const [from, to] of RANGES) for (let c = from; c <= to; c++) glyphs.set(c, glyphs.size + 1);
const QUESTION = glyphs.get(63)!;
/** Characters to letter numbers. Pictures such as emoji are left out. */
function encode(text: string): number[] {
  return [...text.normalize('NFC').replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '').replace(/\s/g, ' ')].flatMap((c) => {
    const g = glyphs.get(c.codePointAt(0)!);
    return g ? [g] : [...c.normalize('NFD')].map((x) => glyphs.get(x.codePointAt(0)!) ?? QUESTION);
  });
}
/** False when some letters can't be shown, such as Arabic or Chinese. */
export const canPrint = (text: string) => encode(text).filter((g) => g === QUESTION).length === text.split('?').length - 1;
const width = (text: string, size: number, bold: boolean) => (encode(text).reduce((w, g) => w + (bold ? BOLD : REGULAR).widths[g], 0) * size) / 1000;

function wrap(text: string, size: number, room: number, bold: boolean): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean).flatMap((w) => {
    if (width(w, size, bold) <= room) return [w];
    const parts = [''];
    for (const c of w) { if (width(parts.at(-1)! + c, size, bold) > room) parts.push(''); parts[parts.length - 1] += c; }
    return parts;
  })) {
    const next = line ? `${line} ${word}` : word;
    if (line && width(next, size, bold) > room) { lines.push(line); line = word; } else line = next;
  }
  return line ? [...lines, line] : lines;
}

interface Style { size?: number; bold?: boolean; colour?: string; gap?: number; x?: number; mark?: string }
interface Pen { say: (text: string, style?: Style) => void; head: (text: string) => void; dots: (items: string[]) => void; rule: () => void; row: (name: string, value: string) => void; page: () => void; steps: (names: string[], at: number) => void }

interface Setup { paper: Paper; title: string; watermark: string; foot: string }
/** Sits closer together only when that saves a page. The letters never get smaller. */
function makePdf(o: Setup, draw: (pen: Pen) => void): Uint8Array<ArrayBuffer> {
  const loose = layOut(o, draw, 1.38, 1), tight = loose.pages.length > 1 ? layOut(o, draw, 1.25, 0.6) : loose;
  return write(o, (tight.pages.length < loose.pages.length ? tight : loose).pages);
}
function layOut(o: Setup, draw: (pen: Pen) => void, tall: number, air: number): { pages: string[][] } {
  const [W, H] = SIZES[o.paper];
  const pages: string[][] = [];
  let page: string[] = [], y = 0;
  const put = (text: string, x: number, top: number, size: number, colour: string, bold = false) =>
    page.push(`BT /${bold ? 'B' : 'R'} ${size} Tf ${colour} rg ${x.toFixed(1)} ${(H - top - size).toFixed(1)} Td <${encode(text).map((g) => g.toString(16).padStart(4, '0')).join('')}> Tj ET`);
  const newPage = () => {
    page = [];
    pages.push(page);
    y = M;
    if (o.watermark) {
      const size = 110, w = width(o.watermark, size, true), c = Math.SQRT1_2;
      const x = W / 2 - (w / 2) * c + 30, up = H / 2 - (w / 2) * c - 30;
      page.push(`/Artifact BMC BT /B ${size} Tf ${FAINT} rg ${c.toFixed(4)} ${c.toFixed(4)} ${(-c).toFixed(4)} ${c.toFixed(4)} ${x.toFixed(1)} ${up.toFixed(1)} Tm <${encode(o.watermark).map((g) => g.toString(16).padStart(4, '0')).join('')}> Tj ET EMC`);
    }
  };
  const room = (h: number) => { if (y + h > H - 60) newPage(); };
  const say: Pen['say'] = (text, s = {}) => {
    const { size = 11, bold = false, colour = SLATE, gap = 5, x = M, mark } = s;
    wrap(text, size, W - M - x, bold).forEach((line, i) => {
      room(size * tall);
      if (mark && !i) put(mark, x - 13, y, size, EMERALD, true);
      put(line, x, y, size, colour, bold);
      y += size * tall;
    });
    y += gap * air;
  };
  newPage();
  draw({
    say, head: (text) => { y += 6 * air; room(36); say(text, { size: 12.5, bold: true, colour: NAVY, gap: 3 }); },
    dots: (items) => items.forEach((t) => say(t, { x: M + 14, mark: '•', gap: 2 })),
    rule: () => { page.push(`${EMERALD} rg ${M} ${(H - y - 3).toFixed(1)} 46 3 re f`); y += 14; },
    page: newPage,
    // Five steps going up. The one they are on is filled in.
    steps: (names, at) => {
      const w = (W - 2 * M - 8 * (names.length - 1)) / names.length, base = y + 30 + names.length * 22;
      names.forEach((name, i) => {
        const tall = 26 + i * 22, x = M + i * (w + 8), on = i + 1 === at;
        page.push(`${on ? EMERALD : i + 1 < at ? NAVY : SAND} rg ${x.toFixed(1)} ${(H - base).toFixed(1)} ${w.toFixed(1)} ${tall} re f`);
        put(String(i + 1), x + 8, base - 22, 14, i + 1 <= at ? '1 1 1' : NAVY, true);
        wrap(name, 10, w, on).forEach((line, k) => put(line, x, base + 7 + k * 13, 10, on ? EMERALD : SLATE, on));
        if (on) put('You', x + 8, base - tall - 16, 11, EMERALD, true);
      });
      y = base + 46;
    },
    // A name and its value stay on the same line, and on the same page.
    row: (name, value) => {
      const left = wrap(name, 11, 190, true), right = wrap(value, 11, W - 2 * M - 205, false), all = Math.max(left.length, right.length);
      for (let i = 0; i < all; i++) {
        room(i || all > 12 ? 11 * tall : all * 11 * tall);
        if (left[i]) put(left[i], M, y, 11, NAVY, true);
        if (right[i]) put(right[i], M + 205, y, 11, SLATE);
        y += 11 * tall;
      }
      y += 4 * air;
    },
  });
  pages.forEach((p, i) => {
    page = p;
    page.push(`${SAND} rg ${M} 46 ${(W - 2 * M).toFixed(1)} 0.7 re f`);
    const n = `Page ${i + 1} of ${pages.length}`;
    put(wrap(o.foot, 9, W - 2 * M - 80, false)[0] ?? '', M, H - 38, 9, SLATE);
    put(n, W - M - width(n, 9, false), H - 38, 9, SLATE);
  });
  return { pages };
}
function write(o: Setup, pages: string[][]): Uint8Array<ArrayBuffer> {
  const [W, H] = SIZES[o.paper];
  const enc = new TextEncoder(), parts: Uint8Array[] = [], offsets: number[] = [];
  let length = 0;
  const add = (x: string | Uint8Array) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); length += b.length; };
  const object = (body: string, stream?: string | Uint8Array) => {
    offsets.push(length);
    add(`${offsets.length} 0 obj\n`);
    if (stream === undefined) add(body);
    else { const b = typeof stream === 'string' ? enc.encode(stream) : stream; add(body.replace('>>', `/Length ${b.length} >>`)); add('\nstream\n'); add(b); add('\nendstream'); }
    add('\nendobj\n');
  };
  const utf16 = (t: string) => `<FEFF${[...t].flatMap((c) => c.split('')).map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')}>`;
  const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  // 1 catalogue, 2 pages, 3 to 6 plain letters, 7 to 10 bold, 11 letter map, 12 title, then the pages.
  add('%PDF-1.7\n%\u00e2\u00e3\n');
  object('<< /Type /Catalog /Pages 2 0 R /Lang (en-GB) /ViewerPreferences << /DisplayDocTitle true >> >>');
  object(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${13 + i * 2} 0 R`).join(' ')}] >>`);
  [REGULAR, BOLD].forEach((font, i) => {
    const at = 3 + i * 4, name = `OFFERS+LiberationSans${i ? '-Bold' : ''}`, file = bytes(font.file);
    object(`<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${at + 1} 0 R] /ToUnicode 11 0 R >>`);
    object(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${at + 2} 0 R /CIDToGIDMap /Identity /DW 500 /W [0 [${font.widths.join(' ')}]] >>`);
    object(`<< /Type /FontDescriptor /FontName /${name} /Flags 32 /FontBBox [-544 -303 1302 980] /ItalicAngle 0 /Ascent 905 /Descent -212 /CapHeight 729 /StemV ${i ? 140 : 80} /FontFile2 ${at + 3} 0 R >>`);
    object(`<< /Length1 ${file.length} >>`, file);
  });
  const pairs = [...glyphs].map(([c, g]) => `<${g.toString(16).padStart(4, '0')}> <${c.toString(16).padStart(4, '0')}>`);
  const blocks = Array.from({ length: Math.ceil(pairs.length / 100) }, (_, i) => pairs.slice(i * 100, i * 100 + 100)).map((b) => `${b.length} beginbfchar\n${b.join('\n')}\nendbfchar`);
  object('<< >>', `/CIDInit /ProcSet findresource begin 12 dict begin begincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def /CMapType 2 def\n1 begincodespacerange <0000> <ffff> endcodespacerange\n${blocks.join('\n')}\nendcmap CMapName currentdict /CMap defineresource pop end end`);
  object(`<< /Title ${utf16(o.title)} >>`);
  pages.forEach((p, i) => {
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /R 3 0 R /B 7 0 R >> >> /Contents ${14 + i * 2} 0 R >>`);
    object('<< >>', p.join('\n'));
  });
  const xref = length;
  add(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${offsets.map((x) => `${String(x).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R /Info 12 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(length);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** The page for customers. Takes the public offer and nothing else. */
export function offerPdf(p: PublicOffer, o: { paper: Paper; clean: boolean; issued: string }): Uint8Array<ArrayBuffer> {
  return makePdf({ paper: o.paper, title: p.title || 'Offer', watermark: o.clean ? '' : 'DRAFT', foot: [p.sellerDisplayName, p.title, o.issued].filter(Boolean).join(' · ') }, ({ say, head, dots, rule }) => {
    if (p.sellerDisplayName) say(p.sellerDisplayName, { bold: true, colour: EMERALD, gap: 8 });
    say(p.title || 'Your offer', { size: 23, bold: true, colour: NAVY, gap: 2 });
    if (p.buyerLine) say(p.buyerLine, { size: 13, gap: 8 });
    rule();
    if (p.headline) say(p.headline, { size: 14, bold: true, colour: NAVY, gap: 4 });
    if (p.benefit) say(p.benefit, { gap: 4 });
    if (p.madeFor) say(p.madeFor, { gap: 4 });
    const part = (title: string, lines: (string | undefined)[]) => { const some = lines.filter((x): x is string => !!x); if (some.length) { head(title); some.forEach((t) => say(t, { gap: 3 })); } };
    if (p.included.length) { head('What you get'); dots(p.included); }
    part('How it works', p.howItWorks);
    if (p.ease?.length) { head('How we make it easy'); dots(p.ease); }
    part('When it happens', [p.firstMilestone, p.completion, p.acceptanceTest]);
    part('What we need from you', [p.buyerDuties]);
    part('See for yourself', [p.unseen, ...p.approvedProof, p.honest]);
    part('Price', [p.priceOrQuote, p.payment, p.excluded]);
    if (p.approvedExtras.length) { head('Bonuses'); dots(p.approvedExtras); }
    part('Our promise to you', [p.approvedRemedy]);
    part('Other options', p.levels);
    part('Good to know', [...p.approvedConstraint, p.validity]);
    if (p.nextStep) { head('What to do next'); say(p.nextStep, { bold: true, colour: NAVY }); }
  });
}

/** Only for the owner. Every page is marked PRIVATE. */
export const privatePdf = (sections: Section[], o: { paper: Paper; made: string }): Uint8Array<ArrayBuffer> =>
  makePdf({ paper: o.paper, title: 'Private strategy report', watermark: 'PRIVATE', foot: `Private strategy report · ${o.made} · Don’t send this to customers` }, ({ say, head, dots, rule, row }) => {
    say('Private strategy report', { size: 23, bold: true, colour: NAVY, gap: 2 });
    say(`Only for you. Made ${o.made}.`, { gap: 8 });
    rule();
    for (const s of sections) {
      say(s.title, { size: 17, bold: true, colour: NAVY, gap: 4 });
      for (const x of s.parts) {
        if (typeof x === 'string') say(x);
        else if ('head' in x) head(x.head);
        else if ('list' in x) dots(x.list);
        else x.rows.forEach(([k, v]) => row(k, v));
      }
      say(' ', { gap: 8 });
    }
  });

/** The offer roadmap. One section to a page, and only for the owner. */
export const roadmapPdf = (sections: Section[], levels: string[], at: number, o: { paper: Paper; made: string; seller: string }): Uint8Array<ArrayBuffer> =>
  makePdf({ paper: o.paper, title: 'My offer roadmap', watermark: '', foot: `Offer roadmap · ${o.made} · Scale with Olaiya` }, ({ say, head, dots, rule, row, page, steps }) => {
    sections.forEach((s, i) => {
      if (i) page();
      say(i ? `My offer roadmap · level ${at}` : `Scale with Olaiya · ${o.seller || 'My offer roadmap'}`, { size: 10, bold: true, colour: EMERALD, gap: 6 });
      say(s.title, { size: 23, bold: true, colour: NAVY, gap: 4 });
      rule();
      if (!i) steps(levels, at);
      for (const x of s.parts) {
        if (typeof x === 'string') say(x, { size: 12, gap: 8 });
        else if ('head' in x) head(x.head);
        else if ('list' in x) x.list.forEach((t) => dots([t]));
        else x.rows.forEach(([k, v]) => row(k, v));
      }
    });
  });

export const fileName = (title: string, date: string) => `offer-${title.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, ' ').trim().toLowerCase().replace(/ /g, '-').slice(0, 50) || 'draft'}-${date}.pdf`;
