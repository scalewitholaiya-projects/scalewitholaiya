// What goes in the checklist's saved report.
import { formatCompleted } from '../dates.ts';
import { INK, makePdf } from '../pdf.ts';
import type { Pen } from '../pdf.ts';
import { COPY, TRIAL_COLUMNS } from './data.v1.ts';
import type { Result } from './model.ts';
import { buildReport } from './report.ts';
import type { ReportView } from './report.ts';

const strong = { bold: true, colour: INK.navy, gap: 1 };

export function drawJobs({ title, para, bullets, room, bar }: Pen, v: ReportView): void {
  title('Your jobs side by side');
  for (const c of v.cards) {
    room(110);
    para(`${c.place}: ${c.title}`, { ...strong, size: 12 });
    para(c.status, { bold: true, colour: INK.emerald, gap: 2 });
    c.rows.forEach((l) => para(`${l.label}: ${l.value}`, { gap: 0 }));
    c.why.forEach((w) => para(w, { colour: INK.navy, gap: 0 }));
    para('', { gap: 8 });
  }
  if (v.selected) {
    room(180);
    title(`Minutes each week: ${v.selected.title}`);
    v.selected.bars.forEach((b) => bar(b.label, b.value, b.detail, b.percent));
    title(`Safety checks: ${v.selected.passed} of 10 done`);
    para(v.selected.stage, { bold: true, colour: INK.navy });
    bullets(v.selected.open.map((o) => `${o.topic}. ${o.text}`));
  }
}
export function drawPlan({ title, para, bullets, room }: Pen, v: ReportView): void {
  if (v.brief.length) {
    room(540); // Keeps the plan on one page.
    title('Your one-page plan');
    v.brief.forEach((b) => { room(36); para(b.label, strong); para(b.value, { gap: 6 }); });
    title('What to write down during the test');
    bullets(TRIAL_COLUMNS.map(([name, note]) => `${name}: ${note}`));
  }
}

export function buildPdf(r: Result, planStart = ''): Uint8Array<ArrayBuffer> {
  const v = buildReport(r, planStart);
  const cover = { tool: COPY.toolName, completed: formatCompleted(r.completedAt), headline: v.headline, lead: v.lead, sample: r.sample ? COPY.sampleLabel : null };
  return makePdf(cover, (pen) => {
    const { title, para, bullets, room } = pen;
    v.notices.forEach((n) => para(n, { bold: true, colour: INK.navy }));
    drawJobs(pen, v);
    title('What to do first');
    v.actions.forEach((a, n) => { room(60); para(`${n + 1}. ${a.title}`, { ...strong, size: 12 }); para(a.text, { gap: 1 }); para(`What to count: ${a.measure}`, { gap: 9 }); });
    drawPlan(pen, v);
    title('Your next 30 days');
    v.plan.forEach((p) => { room(44); para(`${p.days}${p.dates ? ` (${p.dates})` : ''}: ${p.title}`, strong); para(p.text, { gap: 7 }); });
    bullets(v.planNotes);
    title('What this covers');
    bullets([...v.scope, ...v.assumptions]);
    title('How we worked this out');
    bullets(v.derivation);
    for (const group of v.inputs) {
      title(group.title);
      group.list.forEach((a) => { room(30); para(a.question, { size: 9, gap: 0 }); para(a.answer, { ...strong, size: 9, gap: 6 }); });
    }
  });
}
