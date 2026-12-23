// What goes in the saved pack.
import { formatCompleted } from '../dates.ts';
import { INK, makePdf } from '../pdf.ts';
import { COPY } from './data.v1.ts';
import type { Result } from './model.ts';
import { buildReport } from './report.ts';

export function buildPdf(r: Result, planStart = ''): Uint8Array<ArrayBuffer> {
  const v = buildReport(r, planStart);
  const cover = { tool: COPY.toolName, completed: formatCompleted(r.completedAt), headline: v.headline, lead: v.lead, sample: r.sample ? COPY.sampleLabel : null };
  return makePdf(cover, ({ title, para, bullets, room }) => {
    const strong = { bold: true, colour: INK.navy, gap: 1 };
    // Typed line breaks are kept.
    const words = (text: string) => { text.split(/\n+/).filter((l) => l.trim()).forEach((l) => para(l, { colour: INK.navy, gap: 3 })); para('', { gap: 5 }); };
    v.notices.forEach((n) => para(n, { bold: true, colour: INK.navy }));
    title('What to do first');
    v.actions.forEach((a, n) => { room(60); para(`${n + 1}. ${a.title}`, { ...strong, size: 12 }); para(a.text, { gap: 1 }); para(`What to count: ${a.measure}`, { gap: 9 }); });
    if (v.next) { title('Your own next step'); words(v.next); }
    for (const i of v.items) {
      room(230);
      title(i.title);
      para(`${i.category} · ${i.id}`, { bold: true, colour: INK.emerald });
      para('The prompt', strong);
      words(i.prompt);
      room(50);
      para('The template', strong);
      words(i.template);
      if (i.open) para(i.open);
    }
    if (v.reply) { title('What an AI tool might write back (made up)'); words(v.reply); }
    title('Check before you send');
    bullets(v.checks.map((c) => `${c.topic}: ${c.text}`));
    title('When to use it again');
    para(v.reuse);
    if (v.plan.length) {
      title('Your next 30 days');
      v.plan.forEach((p) => { room(44); para(`${p.days}${p.dates ? ` (${p.dates})` : ''}: ${p.title}`, strong); para(p.text, { gap: 7 }); });
      bullets(v.planNotes);
    }
    title('What this covers');
    bullets([...v.scope, ...v.assumptions]);
    title('How we matched your answers');
    bullets(v.derivation);
    title('Your answers');
    bullets(v.inputs.map((a) => `${a.question} ${a.answer}`));
  });
}
