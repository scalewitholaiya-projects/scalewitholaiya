// What goes in the growth plan's saved report.
import { drawMoney } from '../calculator/pdf.ts';
import { drawJobs, drawPlan } from '../checklist/pdf.ts';
import { formatCompleted } from '../dates.ts';
import { INK, makePdf } from '../pdf.ts';
import { COPY } from './data.v1.ts';
import type { Result } from './model.ts';
import { buildReport } from './report.ts';

const strong = { bold: true, colour: INK.navy, gap: 1 };

export function buildPdf(r: Result, planStart = ''): Uint8Array<ArrayBuffer> {
  const v = buildReport(r, planStart, true);
  const cover = { tool: COPY.toolName, completed: formatCompleted(r.completedAt), headline: v.headline, lead: v.lead, sample: r.sample ? COPY.sampleLabel : null };
  return makePdf(cover, (pen) => {
    const { title, para, bullets, room, bar } = pen;
    title('Why this comes first');
    para(v.why);
    if (v.over) para(v.over);
    title('Your plan at a glance');
    v.facts.forEach((f) => para(`${f.label}: ${f.value}`, { colour: INK.navy, gap: 2 }));
    if (v.numbers.length) {
      room(90);
      para('', { gap: 4 });
      v.numbers.forEach((n) => para(`${n.value} ${n.label}`, { size: 12, bold: true, colour: INK.emerald, gap: 2 }));
      if (v.separate) para(v.separate);
    }
    para(COPY.stop, { bold: true, colour: INK.navy });
    if (v.safety) { title(v.safety.heading); para(v.safety.intro); bullets(v.safety.items.map((i) => `${i.topic}: ${i.text}`)); }

    title(v.steps.length === 1 ? 'What to do' : 'What to do, in order');
    v.steps.forEach((s, i) => {
      room(96);
      para(`${i + 1}. ${s.title}`, { ...strong, size: 12 });
      para(s.text, { gap: 1 });
      para(`Why: ${s.because}`, { gap: 1 });
      para(`What to count: ${s.measure}`, { gap: 9 });
    });
    if (v.stepsNote) para(v.stepsNote);

    title('Your next 30 days');
    v.plan.forEach((p) => { room(44); para(`${p.days}${p.dates ? ` (${p.dates})` : ''}: ${p.title}`, strong); para(p.text, { gap: 7 }); });
    bullets(v.planNotes.slice(1));

    room(300); // Keeps the six bars together.
    title('How your business runs today');
    para(`${v.check.score.value}. ${v.check.score.band}`, { bold: true, colour: INK.navy });
    v.check.score.lines.forEach((l) => para(l, { gap: 2 }));
    para('', { gap: 4 });
    v.check.areas.forEach((a) => bar(a.label, a.value, a.detail, a.percent));
    if (v.check.toVerify.length) { title('Find out about these'); bullets(v.check.toVerify); }
    if (v.outside.length) { title('You said these don’t apply'); bullets(v.outside); }

    title('What better follow-up could be worth');
    para(v.moneyIntro);
    if (v.money?.notice) para(v.money.notice, { bold: true, colour: INK.navy });
    if (v.guesses.length) { para('Your guesses:', strong); bullets(v.guesses); }
    v.sheet.forEach((s) => { room(36); para(`${s.topic}: ${s.value}`, strong); para(s.how, { gap: 6 }); });
    if (v.money) drawMoney(pen, v.money);

    title('A job to hand over');
    para(v.jobsIntro);
    if (v.choice) para(v.choice);
    if (v.jobs) { v.jobs.notices.forEach((n) => para(n, { bold: true, colour: INK.navy })); drawJobs(pen, v.jobs); drawPlan(pen, v.jobs); } else {
      para(`An idea: ${v.suggestion.title}`, strong);
      para(`You’d get: ${v.suggestion.output}`, { gap: 1 });
      para(`What to count: ${v.suggestion.measure}`);
    }

    title('What we assumed');
    bullets(v.assumptions);
    title('How we worked this out');
    bullets(v.derivation);
    title('The codes behind this plan');
    bullets(v.codes);
    for (const g of v.inputs) {
      title(g.title);
      g.list.forEach((a) => { room(30); para(a.question, { size: 9, gap: 0 }); para(a.answer, { ...strong, size: 9, gap: 3 }); });
    }
  });
}
