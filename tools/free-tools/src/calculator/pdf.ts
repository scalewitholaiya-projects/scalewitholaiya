// What goes in the calculator's saved report. Money uses codes such as NGN,
// because the standard PDF font has no ₦ symbol.
import { formatCompleted } from '../dates.ts';
import { INK, makePdf } from '../pdf.ts';
import type { Pen } from '../pdf.ts';
import { COPY } from './data.v1.ts';
import type { Result } from './model.ts';
import { buildReport } from './report.ts';
import type { ReportView } from './report.ts';

const strong = { bold: true, colour: INK.navy, gap: 1 };
const pairs = ({ room, para }: Pen, list: { question: string; answer: string }[], size = 10) => list.forEach((p) => { room(36); para(p.question, { size, gap: 0 }); para(p.answer, { ...strong, size, gap: 6 }); });

export function drawMoney(pen: Pen, v: ReportView): void {
  const { title, para, room } = pen;
  if (v.compare.length) {
    title('Today and with the change, each month');
    for (const c of v.compare) { room(36); para(c.label, strong); para(`Today: ${c.today}.  With the change: ${c.after}.`, { gap: 6 }); }
    para(v.keepNote);
  }
  if (v.capacity) { title('Can you handle it?'); para(v.capacity); }
  if (v.cases.length) {
    title('What if it doesn’t go to plan?');
    for (const c of v.cases) { room(80); para(c.label, strong); c.rows.forEach((l) => para(`${l.label}: ${l.value}`, { gap: 0 })); para('', {}); }
  }
  if (v.costs.length) { title('Costs, and earning them back'); pairs(pen, v.costs); }
  if (v.totals.length) { title('Over time'); v.totals.forEach((t) => para(`${t.label}: ${t.value}`)); }
}

export function buildPdf(r: Result, planStart = ''): Uint8Array<ArrayBuffer> {
  const v = buildReport(r, planStart, true);
  const cover = { tool: COPY.toolName, completed: formatCompleted(r.completedAt), headline: v.headline, lead: v.lead, sample: r.sample ? COPY.sampleLabel : null };
  return makePdf(cover, (pen) => {
    const { title, para, bullets, room } = pen;
    if (v.notice) para(v.notice, { bold: true, colour: INK.navy });
    if (v.find.length) { title('Numbers to find'); v.find.forEach((f) => { room(36); para(f.topic, strong); para(f.how, { gap: 7 }); }); }
    drawMoney(pen, v);
    title('What to do first');
    v.actions.forEach((a, n) => { room(60); para(`${n + 1}. ${a.title}`, { ...strong, size: 12 }); para(a.text, { gap: 1 }); para(`What to count: ${a.measure}`, { gap: 9 }); });
    title('Your next 30 days');
    v.plan.forEach((p) => { room(44); para(`${p.days}${p.dates ? ` (${p.dates})` : ''}: ${p.title}`, strong); para(p.text, { gap: 7 }); });
    bullets(v.planNotes);
    title('What this covers');
    bullets([...v.scope, ...v.assumptions]);
    if (v.derivation.length) { title('How we worked this out'); bullets(v.derivation); }
    title('Your answers');
    pairs(pen, v.inputs, 9);
  });
}
