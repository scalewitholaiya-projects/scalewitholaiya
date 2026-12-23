// What goes in the business check's saved report.
import { INK, makePdf } from '../pdf.ts';
import { COPY } from './data.v1.ts';
import { buildReport, formatCompleted } from './report.ts';
import type { Result } from './scoring.ts';

export { wrap } from '../pdf.ts';

export function buildPdf(r: Result, planStart = ''): Uint8Array<ArrayBuffer> {
  const v = buildReport(r, planStart);
  const cover = { tool: COPY.toolName, completed: formatCompleted(r.completedAt), headline: v.headline, lead: v.lead, sample: r.sample ? COPY.sampleLabel : null };
  return makePdf(cover, ({ title, para, bullets, room, bar }) => {
    title('Your score');
    para(v.score.value, { size: 26, colour: INK.emerald, bold: true, gap: 0 });
    para(v.score.band, { bold: true, colour: INK.navy });
    v.score.lines.forEach((l) => para(l, { gap: 2 }));

    title('The six parts of your business');
    for (const a of v.areas) bar(a.label, a.value, a.detail, a.percent);

    if (v.safety) {
      title(v.safety.heading);
      para(v.safety.intro);
      bullets(v.safety.items.map((i) => `${i.topic}: ${i.text}`));
    }
    if (v.strongest) { title('What you already do best'); para(v.strongest); }

    title(v.actions.length === 1 ? 'What to fix first' : `What to fix first, in order`);
    v.actions.forEach((a, i) => {
      room(96);
      para(`${i + 1}. ${a.title}`, { size: 12, colour: INK.navy, bold: true, gap: 1 });
      para(a.text, { gap: 1 });
      para(`Who: ${a.owner}`, { gap: 1 });
      para(`What to count: ${a.measure}`, { gap: 1 });
      para(`On day 7: ${a.day7}`, { gap: 9 });
    });
    if (v.toVerify.length) { title('Find out about these'); bullets(v.toVerify); }
    if (v.experiment) { title(v.experiment.heading); para(v.experiment.text, { bold: true, colour: INK.navy }); para(v.experiment.note); }
    if (v.plan.length) {
      title('Your next 30 days');
      for (const p of v.plan) {
        room(44);
        para(`${p.days}${p.dates ? ` (${p.dates})` : ''}: ${p.title}`, { bold: true, colour: INK.navy, gap: 1 });
        para(p.text, { gap: 7 });
      }
      bullets(v.planNotes);
    }
    title('What this result covers');
    bullets(v.scope);
    title('How we worked this out');
    bullets(v.derivation);
    title('Your answers');
    v.profile.forEach((p) => para(`${p.question} ${p.answer}`, { size: 9, gap: 3 }));
    for (const i of v.inputs) {
      room(36);
      para(i.question, { size: 9, gap: 0 });
      para(i.answer, { size: 9, colour: INK.navy, bold: true, gap: 5 });
    }
  });
}
