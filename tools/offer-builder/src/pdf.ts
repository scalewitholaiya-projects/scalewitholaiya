// Writes a real PDF inside the browser, with no library and no upload. Uses the
// standard Helvetica font and the master logo shapes. Every tool shares it.
import { LOGO } from './brand.ts';

const NAVY = '0.059 0.106 0.176';
const EMERALD = '0.055 0.486 0.4';
const GOLD = '0.788 0.635 0.153';
const IVORY = '0.98 0.973 0.953';
const SLATE = '0.357 0.42 0.486';
const SAND = '0.89 0.875 0.831';

const W = 595.28;
const H = 841.89;
const M = 48;
const BOTTOM = 62;

// Helvetica widths for characters 32 to 126, in thousandths of the font size.
const WIDTHS = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const SPECIAL: Record<string, number> = { '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '−': 0x96, '—': 0x97, '…': 0x85, '€': 0x80, '·': 0xb7 };
/** Signs the font lacks but prices need, written as letters. */
const WRITTEN: Record<string, string> = { '₦': 'NGN ', '₵': 'GHS ', '₹': 'INR ', '★': '*' };

const codeOf = (c: string): number | null => {
  const n = c.codePointAt(0)!;
  return SPECIAL[c] ?? ((n >= 32 && n < 127) || (n >= 160 && n < 256) ? n : null);
};
/** Characters to WinAnsi codes. A letter the font lacks loses its marks (ẹ becomes e). Anything else becomes a question mark. */
const codes = (text: string) => [...text.normalize('NFC').replace(/[₦₵₹★]/g, (c) => WRITTEN[c])].flatMap((c) => (/\p{M}/u.test(c) ? [] : [codeOf(c) ?? codeOf(c.normalize('NFD').charAt(0)) ?? 63]));
/** False when some of the text would turn into question marks. */
export const canPrint = (text: string) => codes(text.replace(/\s/g, ' ')).filter((c) => c === 63).length === text.split('?').length - 1;
// Bold is slightly wider, so allow 8% more when wrapping.
const widthOf = (text: string, size: number, bold: boolean) =>
  (codes(text).reduce((w, c) => w + (WIDTHS[c - 32] ?? 556), 0) * size * (bold ? 1.08 : 1)) / 1000;
const literal = (text: string) => codes(text).map((c) =>
  c === 40 || c === 41 || c === 92 ? `\\${String.fromCharCode(c)}` : c > 126 ? `\\${c.toString(8)}` : String.fromCharCode(c)).join('');

export function wrap(text: string, size: number, width: number, bold = false): string[] {
  const lines: string[] = [];
  let line = '';
  // A word wider than the page, such as a long link, is cut to fit.
  const words = text.split(/\s+/).flatMap((word) => {
    const parts = [''];
    if (widthOf(word, size, bold) <= width) return [word];
    for (const c of word) { if (widthOf(parts.at(-1)! + c, size, bold) > width) parts.push(''); parts[parts.length - 1] += c; }
    return parts;
  });
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && widthOf(next, size, bold) > width) { lines.push(line); line = word; } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** The master logo in the approved reverse colours, for navy backgrounds. */
function logo(x: number, top: number, height: number): string {
  const k = height / LOGO.height;
  const n = (v: number) => v.toFixed(2);
  const { cx, cy, r } = LOGO.circle;
  const c = r * 0.5523;
  const poly = (points: string) => `${points.split(' ').map((p, i) => `${p.replace(',', ' ')} ${i ? 'l' : 'm'}`).join(' ')} h f`;
  const words = LOGO.words.map((d) => {
    let px = 0;
    let py = 0;
    return `${[...d.matchAll(/([MLQZ])([^MLQZ]*)/g)].map(([, op, args]) => {
      const p = args.trim().split(' ').map(Number);
      if (op === 'Z') return 'h';
      if (op !== 'Q') { [px, py] = p; return `${px} ${py} ${op === 'M' ? 'm' : 'l'}`; }
      const [qx, qy, ex, ey] = p;
      const out = [px + (2 / 3) * (qx - px), py + (2 / 3) * (qy - py), ex + (2 / 3) * (qx - ex), ey + (2 / 3) * (qy - ey), ex, ey].map(n).join(' ');
      [px, py] = [ex, ey];
      return `${out} c`;
    }).join(' ')} f`;
  });
  return [
    `q ${n(k)} 0 0 ${n(-k)} ${n(x)} ${n(H - top)} cm`.replace(n(k), k.toFixed(5)).replace(n(-k), (-k).toFixed(5)),
    `${IVORY} rg ${cx - r} ${cy} m ${cx - r} ${cy - c} ${cx - c} ${cy - r} ${cx} ${cy - r} c ${cx + c} ${cy - r} ${cx + r} ${cy - c} ${cx + r} ${cy} c ${cx + r} ${cy + c} ${cx + c} ${cy + r} ${cx} ${cy + r} c ${cx - c} ${cy + r} ${cx - r} ${cy + c} ${cx - r} ${cy} c f`,
    `${NAVY} rg ${poly(LOGO.cut)}`,
    `${GOLD} rg ${poly(LOGO.arrow)}`,
    `${IVORY} rg ${words.join(' ')}`,
    'Q',
  ].join('\n');
}

interface Style { size?: number; colour?: string; bold?: boolean; x?: number; gap?: number; mark?: string }
export interface Pen {
  title: (text: string) => void;
  para: (text: string, style?: Style) => void;
  bullets: (items: string[]) => void;
  /** Starts a new page if there is less space than this left. */
  room: (height: number) => void;
  /** A label and value over a bar. No bar when percent is null. */
  bar: (label: string, value: string, detail: string, percent: number | null) => void;
}
export const INK = { navy: NAVY, emerald: EMERALD };

export function makePdf(cover: { tool: string; completed: string; headline: string; lead: string; sample: string | null }, draw: (pen: Pen) => void): Uint8Array<ArrayBuffer> {
  const pages: string[][] = [];
  let page: string[] = [];
  let y = 0;

  const rect = (x: number, top: number, w: number, h: number, colour: string) => page.push(`${colour} rg ${x.toFixed(1)} ${(H - top - h).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
  const put = (text: string, x: number, top: number, size: number, colour: string, bold = false) =>
    page.push(`BT /${bold ? 'B' : 'R'} ${size} Tf ${colour} rg ${x.toFixed(1)} ${(H - top - size).toFixed(1)} Td (${literal(text)}) Tj ET`);
  const newPage = () => { page = []; pages.push(page); y = M; };
  const room = (h: number) => { if (y + h > H - BOTTOM) newPage(); };
  const para = (text: string, o: { size?: number; colour?: string; bold?: boolean; x?: number; gap?: number; mark?: string } = {}) => {
    const { size = 10, colour = SLATE, bold = false, x = M, gap = 5, mark } = o;
    wrap(text, size, W - M - x, bold).forEach((line, i) => {
      room(size * 1.4);
      if (mark && i === 0) put(mark, x - 12, y, size, EMERALD, true);
      put(line, x, y, size, colour, bold);
      y += size * 1.4;
    });
    y += gap;
  };
  const title = (text: string) => { y += 10; room(80); para(text, { size: 15, colour: NAVY, bold: true, gap: 4 }); };
  const bullets = (items: string[]) => items.forEach((t) => para(t, { x: M + 12, mark: '•', gap: 3 }));

  const bar: Pen['bar'] = (label, value, detail, percent) => {
    room(34);
    put(label, M, y, 10, NAVY, true);
    put(value, W - M - widthOf(value, 10, true), y, 10, NAVY, true);
    if (percent !== null) {
      rect(M, y + 15, W - 2 * M, 6, SAND);
      if (percent > 0) rect(M, y + 15, ((W - 2 * M) * percent) / 100, 6, EMERALD);
    }
    put(detail, M, y + 23, 8, SLATE);
    y += 40;
  };

  newPage();
  const head = wrap(cover.headline, 24, W - 2 * M, true);
  const lead = wrap(cover.lead, 11, W - 2 * M);
  const bandHeight = 124 + head.length * 30 + lead.length * 16;
  rect(0, 0, W, bandHeight, NAVY);
  page.push(logo(M, 26, 46));
  put(`${cover.tool} · ${cover.completed}`, M, 90, 9, GOLD, true);
  head.forEach((line, i) => put(line, M, 106 + i * 30, 24, IVORY, true));
  lead.forEach((line, i) => put(line, M, 112 + head.length * 30 + i * 16, 11, IVORY));
  y = bandHeight + 16;
  if (cover.sample) para(cover.sample, { bold: true, colour: NAVY });

  draw({ title, para, bullets, room, bar });

  pages.forEach((p, i) => {
    page = p;
    rect(M, H - 44, W - 2 * M, 0.7, SAND);
    put(`Scale with Olaiya · Practical AI. Principled growth.`, M, H - 36, 8, SLATE);
    put(`${i + 1} of ${pages.length}`, W - M - 30, H - 36, 8, SLATE);
  });

  // Objects: 1 catalogue, 2 page list, 3 and 4 fonts, 5 details, then page and content pairs.
  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (en-GB) /ViewerPreferences << /DisplayDocTitle true >> >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`,
    font('Helvetica'),
    font('Helvetica-Bold'),
    `<< /Title (${literal(`Scale with Olaiya: ${cover.tool}`)}) >>`,
    ...pages.flatMap((p, i) => {
      const body = p.join('\n');
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`,
        `<< /Length ${body.length} >>\nstream\n${body}\nendstream`,
      ];
    }),
  ];
  let file = '%PDF-1.4\n';
  const offsets = objects.map((o, i) => { const at = file.length; file += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // Every character is plain ASCII by now, so length equals bytes.
  return Uint8Array.from(file, (c) => c.charCodeAt(0));
}
