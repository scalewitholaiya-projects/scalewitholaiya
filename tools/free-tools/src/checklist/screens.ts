// The checklist's questions and report pieces. The checklist and the combined plan both use them.
import { icon } from '../art.ts';
import { announce, h, saveFile } from '../dom.ts';
import { band, body, bulletList, button, clearError, heading, questionCard, radioGroup, showErrors } from '../ui.ts';
import type { Choice, Part } from '../ui.ts';
import { scene } from './art.ts';
import { CHECKS, CHECK_OPTIONS, CHOICES, COPY, GOAL, GROUPS, NUMBERS, OWN_FIELDS, OWN_GROUP, TASKS, TRIAL_COLUMNS, findTask } from './data.v1.ts';
import { MAX_JOBS, checksOf, emptyJob, jobErrors, jobsErrors, rank } from './model.ts';
import type { CheckAnswer, Entry, PlanField } from './model.ts';
import { PLAN_LABELS, changesJob, jobCards, mustPretend, planDefaults, planFor, trialSheet } from './report.ts';
import type { JobCard, ReportView } from './report.ts';

export interface JobsHost {
  state: { entry: Entry; tab: string; editing: boolean };
  planStart: string;
  go: (path: string) => void;
  /** Name a job when the change alters how that job works. */
  change: (apply: (e: Entry) => void, jobId?: string) => void;
  render: (moved: boolean) => void;
  redraw: (focus: string) => void;
  steps: (n: number) => Node;
  /** Fits "Step 1 of 4" to the page it sits in. */
  place: (step: string) => string;
  warning: () => Node;
  startAgain: () => void;
  /** After the last safety check, or when no job is ready. */
  generate: () => void;
  savePlan: () => void;
  askGoal: boolean;
  before: string;
  finish: string;
  notReady: string;
  /** Lines of the one-page plan that can be changed here. */
  planFields: PlanField[];
}

const cardList = (cards: JobCard[], onchange?: (id: string) => void) => h('ul', { class: 'cases' }, cards.map((c) => h('li', { class: 'card' },
  h('p', { class: 'eyebrow' }, c.place), h('h3', {}, c.title), h('p', { class: `status${c.ready ? '' : ' wait'}` }, c.status),
  h('dl', {}, c.rows.map((l) => h('div', {}, h('dt', {}, l.label), h('dd', { class: l.low ? 'low' : '' }, l.value)))),
  c.why.length > 0 && bulletList(c.why),
  onchange && h('button', { type: 'button', class: 'link', 'aria-label': `Change answers for ${c.title}`, onclick: () => onchange(c.id) }, 'Change answers'))));

export function jobsScreens(host: JobsHost) {
  const { state, go, change, redraw, steps, warning } = host;
  const top = (step: number, eyebrow: string, title: string, intro: string, picture: HTMLElement) =>
    band(steps(step), h('div', { class: 'hero' }, h('div', {}, h('p', { class: 'eyebrow' }, host.place(eyebrow)), heading(title), h('p', { class: 'intro' }, intro)), picture));
  const form = (onsubmit: () => void, back: string, next: string, ...parts: Part[]) =>
    h('form', { novalidate: true, onsubmit: (event: Event) => { event.preventDefault(); onsubmit(); } }, parts,
      h('div', { class: 'buttons' }, button('Back', () => go(back)), h('button', { type: 'submit', class: 'primary' }, next)));
  const help = (name: string, words: string) => (words ? h('p', { class: 'example', id: `${name}-example` }, words) : undefined);

  function jobsScreen(): Node[] {
    const e = state.entry;
    const full = e.picked.length >= MAX_JOBS;
    const toggle = (id: string) => {
      change((x) => {
        if (x.picked.includes(id)) x.picked = x.picked.filter((p) => p !== id);
        else if (x.picked.length < MAX_JOBS) { x.picked = [...x.picked, id]; x.jobs[id] ??= emptyJob(); }
      });
      redraw(`input[value="${id}"]`);
      announce(`${state.entry.picked.length} of ${MAX_JOBS} picked.`);
    };
    const option = (id: string, label: string, note: string) => h('label', { class: 'option' },
      h('input', { type: 'checkbox', name: 'job', value: id, checked: e.picked.includes(id), disabled: full && !e.picked.includes(id), onchange: () => toggle(id) }),
      h('span', {}, label, h('small', { class: 'under' }, note)));
    const inTab = (group: string) => e.picked.filter((id) => (id === 'own' ? OWN_GROUP : findTask(e, id).group) === group).length;
    const ownField = (f: (typeof OWN_FIELDS)[number]) => {
      const input = h('input', { type: 'text', id: f.name, maxlength: 100, autocomplete: 'off', 'aria-describedby': `${f.name}-help ${f.name}-error`, oninput: () => { change((x) => { x.own[f.key] = input.value; }, 'own'); clearError(f.name); } });
      input.value = e.own[f.key];
      return questionCard(f.name, f.icon, f.question, f.help, input);
    };
    const submit = () => {
      const errors = jobsErrors(state.entry);
      // Show the tab that holds the missing words before pointing at them.
      if (Object.keys(errors).some((k) => k.startsWith('own-')) && state.tab !== OWN_GROUP) { state.tab = OWN_GROUP; host.render(false); }
      if (!showErrors(errors)) go(state.editing ? '/compare' : '/job/1');
    };
    return [
      top(1, 'Step 1 of 4: Your jobs', 'Which jobs do you do again and again?', 'Pick up to three. Choose the ones you’d love to do less often.', scene('pick')),
      body(
        form(submit, state.editing ? '/compare' : host.before, state.editing ? 'Save and go back' : 'Continue',
          host.askGoal && radioGroup('goal', [icon('D1'), h('span', {}, GOAL.question)], [...GOAL.options], e.goal, (v) => change((x) => { x.goal = v; })),
          h('fieldset', { id: 'field-jobs', class: 'question', 'aria-describedby': 'jobs-example jobs-error' },
            h('legend', {}, icon('S1'), h('span', {}, 'Which jobs take up your week?')),
            h('p', { class: 'example', id: 'jobs-example' }, 'Choose a part of your business, then pick from the list. Can’t find yours? Choose “Something else”.'),
            h('div', { class: 'tabs', role: 'group', 'aria-label': 'Parts of your business' }, GROUPS.map((g, i) => h('button', {
              type: 'button', id: `tab-${i}`, 'aria-pressed': String(g === state.tab), onclick: () => { state.tab = g; redraw(`#tab-${i}`); },
            }, `${g}${inTab(g) ? ` (${inTab(g)})` : ''}`))),
            h('div', { class: 'options' }, state.tab === OWN_GROUP
              ? option('own', 'Add my own job', 'Something you do often that isn’t on the list')
              : TASKS.filter((t) => t.group === state.tab).map((t) => option(t.id, t.title, `You’d get: ${t.output.charAt(0).toLowerCase()}${t.output.slice(1)}`))),
            h('p', { class: 'picked' }, e.picked.length
              ? `You’ve picked ${e.picked.length} of ${MAX_JOBS}: ${e.picked.map((id) => findTask(e, id).title || 'your own job').join('; ')}.${full ? ' To swap one, untick it first.' : ''}`
              : 'You haven’t picked any yet.'),
            h('p', { class: 'error', id: 'jobs-error' })),
          state.tab === OWN_GROUP && e.picked.includes('own') && h('div', { class: 'own' }, OWN_FIELDS.map(ownField))),
        warning()),
    ];
  }

  function jobScreen(index: number): Node[] {
    const e = state.entry;
    const id = e.picked[index];
    const job = (e.jobs[id] ??= emptyJob());
    const task = findTask(e, id);
    const last = index === e.picked.length - 1;
    const numberField = (n: (typeof NUMBERS)[number]) => {
      const input = h('input', { type: 'text', id: n.key, inputmode: n.key === 'F' ? 'numeric' : 'decimal', autocomplete: 'off', maxlength: 20, 'aria-describedby': `${n.key}-help ${n.key}-unit ${n.key}-error`,
        oninput: () => { change(() => { job[n.key] = input.value; }); clearError(n.key); } });
      input.value = job[n.key];
      return questionCard(n.key, n.icon, n.question, n.help, h('div', { class: 'typed' }, input, h('span', { id: `${n.key}-unit` }, n.unit)));
    };
    const choice = (c: (typeof CHOICES)[number]) => radioGroup(c.key, [icon(c.icon), h('span', {}, c.question)], [...c.options] as Choice[], job[c.key],
      // Where the minutes came from doesn't change how the job works.
      (v) => change(() => { (job as unknown as Record<string, string>)[c.key] = v; }, c.key === 'timing' ? undefined : id), help(c.key, c.help));
    const submit = () => { if (!showErrors(jobErrors(job))) go(state.editing || last ? '/compare' : `/job/${index + 2}`); };
    return [
      top(2, `Step 2 of 4: Job ${index + 1} of ${e.picked.length}`, task.title, `${COPY.system} For this job, it would give you: ${task.output.charAt(0).toLowerCase()}${task.output.slice(1)}.`, scene('minutes')),
      body(
        form(submit, state.editing ? '/compare' : index ? `/job/${index}` : '/jobs', state.editing ? 'Save and go back' : last ? 'Compare my jobs' : 'Next job',
          h('p', { class: 'note' }, 'Don’t know a number? Leave its box empty. We’ll show you how to find it.'),
          NUMBERS.map(numberField), choice(CHOICES[5]), CHOICES.slice(0, 5).map(choice)),
        warning()),
    ];
  }

  function compareScreen(): Node[] {
    const e = state.entry;
    const { order, selected } = rank(e);
    const next = h('button', { type: 'submit', class: 'primary' });
    const label = () => { next.textContent = rank(state.entry).selected ? 'Do the safety checks' : host.notReady; };
    label();
    const cards = jobCards(e);
    return [
      band(steps(3), h('p', { class: 'eyebrow' }, host.place('Step 3 of 4: Compare')),
        heading(order.length ? 'Here’s what to try first' : 'None of these is ready yet'),
        h('p', { class: 'intro' }, order.length ? 'Check your answers, then choose the job you want to plan.' : 'That’s fine. You’ll get a first step for each one.')),
      body(
        h('section', {}, cardList(cards, (id) => { state.editing = true; go(`/job/${e.picked.indexOf(id) + 1}`); }),
          h('p', { class: 'quiet' }, 'Don’t add the times together. Jobs can overlap.'),
          h('p', {}, h('button', { type: 'button', class: 'link', onclick: () => { state.editing = true; go('/jobs'); } }, 'Change my list of jobs'))),
        h('form', { novalidate: true, onsubmit: (event: Event) => { event.preventDefault(); if (rank(state.entry).selected) go('/safety'); else host.generate(); } },
          radioGroup('chosen', [icon('D1'), h('span', {}, order.length ? 'Which job do you want to plan?' : 'Want to plan one anyway? You can skip this.')],
            cards.map((c) => ({ value: c.id, label: c.title, note: c.ready ? `${c.place.toLowerCase()} in your list` : 'not ready yet' })), selected ?? undefined,
            (v) => { change((x) => { x.chosen = v; }); label(); }),
          h('div', { class: 'buttons' }, button('Start again', host.startAgain), next)),
        warning()),
    ];
  }

  function safetyScreen(id: string): Node[] {
    const e = state.entry;
    const set = (n: number, v: string) => change((x) => { const all = checksOf(x, id); all[n] = v as CheckAnswer; x.checks[id] = all; });
    return [
      top(4, 'Step 4 of 4: Safety checks', 'Is it safe to test?', `Ten quick checks for “${findTask(e, id).title}”. Most people can’t say yes to all of them today. That’s what this is for.`, scene('check')),
      body(
        e.retest[id] && checksOf(e, id).slice(6).some((c) => !c) && h('p', { class: 'note' }, 'You changed how this job works, so please answer checks 7 to 10 again.'),
        form(host.generate, '/compare', host.finish,
          CHECKS.map((c, n) => radioGroup(`check-${n + 1}`, [h('span', { class: 'number', 'aria-hidden': 'true' }, String(n + 1)), h('span', {}, c.question)], CHECK_OPTIONS, checksOf(e, id)[n], (v) => set(n, v), help(`check-${n + 1}`, c.help)))),
        warning()),
    ];
  }

  function planScreen(id: string): Node[] {
    const e = state.entry;
    const job = rank(e).jobs.find((j) => j.id === id)!;
    const base = planDefaults(e, job, host.planStart);
    const now = planFor(e, job, host.planStart);
    const field = (f: PlanField) => {
      const locked = f === 'inputs' && mustPretend(job);
      const input = h('textarea', { id: `plan-${f}`, rows: 2, maxlength: 200, autocomplete: 'off', disabled: locked, 'aria-describedby': `plan-${f}-help plan-${f}-error`,
        oninput: () => change((x) => {
          const plan = (x.plans[id] ??= {});
          // Clearing a box, or typing the suggestion back, returns to the suggestion.
          const words = input.value.replace(/\s+/g, ' ').trim();
          if (words && words !== base[f]) plan[f] = words; else delete plan[f];
        }, changesJob(f) ? id : undefined) });
      input.value = now[f];
      const note = locked ? 'This stays as it is until the job is cleared for real details.' : f === 'owner' ? 'If you work alone, write your own name.' : '';
      return questionCard(`plan-${f}`, PLAN_LABELS[f].icon, PLAN_LABELS[f].label, note, input);
    };
    return [
      band(h('p', { class: 'eyebrow' }, 'Your one-page plan'), heading('Make this plan your own'), h('p', { class: 'intro' }, `We’ve filled in a start for “${findTask(e, id).title}”. Change anything that doesn’t fit. If you change how the job works, you’ll do the last four safety checks again.`)),
      body(form(host.savePlan, '/results', 'Save my plan', host.planFields.map(field)), warning()),
    ];
  }

  return { jobsScreen, jobScreen, compareScreen, safetyScreen, planScreen };
}

/** Jobs side by side, minutes, safety checks, the one-page plan and what to write down. */
export function jobsSections(v: ReportView, onsafety: () => void, onplan: () => void): Part[] {
  const bars = v.selected?.bars.map((b) => {
    const fill = h('span', { class: 'fill' });
    fill.style.width = `${b.percent}%`;
    return h('li', {}, h('div', { class: 'bar-label' }, h('strong', {}, b.label), h('span', { class: 'value' }, b.value)),
      h('div', { class: 'bar', 'aria-hidden': 'true' }, fill), h('p', { class: 'quiet' }, b.detail));
  }) ?? [];
  return [
    h('section', {}, h('h2', {}, 'Your jobs side by side'), cardList(v.cards), h('p', { class: 'quiet' }, 'Don’t add the times together. Jobs can overlap.')),
    bars.length > 0 && h('section', {}, h('h2', {}, 'Your minutes each week'), h('p', {}, `For “${v.selected!.title}”.`), h('ul', { class: 'bars' }, bars)),
    v.selected && h('section', { class: `card${v.selected.hold ? ' safety' : ''}` },
      h('h2', {}, `Safety checks: ${v.selected.passed} of 10 done`), h('p', {}, h('strong', {}, v.selected.stage)),
      v.selected.open.length > 0 && [h('p', {}, 'Still to do, in this order:'), h('ol', {}, v.selected.open.map((o) => h('li', {}, h('strong', {}, `${o.topic}. `), o.text)))],
      h('p', { class: 'no-print' }, h('button', { type: 'button', class: 'link', onclick: onsafety }, 'Update my safety checks'))),
    v.brief.length > 0 && h('section', { class: 'one-page' }, h('h2', {}, 'Your one-page plan'),
      h('p', {}, 'Print this page or share it with whoever helps you with the job.'),
      h('dl', { class: 'told' }, v.brief.map((b) => h('div', {}, h('dt', {}, b.label), h('dd', {}, b.value)))),
      h('div', { class: 'buttons no-print' }, button('Change this plan', onplan))),
    v.selected && h('section', {}, h('h2', {}, 'What to write down during the test'),
      h('p', {}, 'Fill in one line each time. Count the mistakes as well as the minutes.'),
      h('dl', { class: 'told' }, TRIAL_COLUMNS.map(([name, note]) => h('div', {}, h('dt', {}, name), h('dd', {}, note)))),
      h('div', { class: 'buttons no-print' }, button('Get a blank sheet', () => { saveFile(trialSheet(), 'text/csv', 'test-sheet.csv'); announce('The blank sheet is saving. It opens in Excel or Google Sheets.'); })),
      h('p', { class: 'quiet no-print' }, 'It opens in Excel or Google Sheets.')),
  ];
}
