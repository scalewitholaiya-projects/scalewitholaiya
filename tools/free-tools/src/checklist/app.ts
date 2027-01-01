// Checklist screens and navigation. All state lives in this module's memory:
// answers are never stored or put in the address bar. See ../details.ts for the name and email, and ../mail.ts for emailed results.
import { icon } from '../art.ts';
import { formatCompleted, localTimestamp } from '../dates.ts';
import { detailsScreen, known, showWho } from '../details.ts';
import { mailCard } from '../mail.ts';
import { questionsCard } from '../questions/card.ts';
import { announce, h } from '../dom.ts';
import { band, body, bulletList, button, confirmThen, heading, invitation, keepSection, planSection, setUpPage } from '../ui.ts';
import { scene } from './art.ts';
import { COPY, GROUPS, sampleEntry } from './data.v1.ts';
import { assess, changedJob, emptyEntry, jobErrors, jobsErrors, rank } from './model.ts';
import type { Entry, Result } from './model.ts';
import { buildPdf } from './pdf.ts';
import { PLAN_FIELDS, buildReport, reportText } from './report.ts';
import { jobsScreens, jobsSections } from './screens.ts';

const BASE = '/checklist';
const freshState = () => ({ started: false, sample: false, editing: false, touched: false, tab: GROUPS[0], entry: emptyEntry(), result: null as Result | null, planStart: '' });
let state = freshState();
const main = document.getElementById('main')!;
const hasWork = () => state.started && !state.sample && state.touched;

function go(path: string, replace = false): void {
  history[replace ? 'replaceState' : 'pushState'](null, '', BASE + path);
  render();
}

/** Every change to an answer comes through here, so an old result can never stay on show.
    Name a job when the change alters how that job works: its tests are then cleared. */
function change(apply: (e: Entry) => void, jobId?: string): void {
  apply(state.entry);
  state.touched = true;
  const cleared = !!jobId && changedJob(state.entry, jobId);
  const messages = [state.result && 'Your answer changed, so the previous result was cleared.', cleared && 'This job changed, so its last four safety checks need doing again.'].filter(Boolean);
  state.result = null;
  if (messages.length) announce(messages.join(' '));
}

function startAgain(): void {
  confirmThen('Start again?', 'This clears all your answers and your result. You can’t get them back.', 'Clear and start again', () => {
    state = freshState();
    go('');
    announce('Your answers were cleared.');
  });
}
function loadSample(): void {
  const load = () => { state = { ...freshState(), started: true, sample: true, entry: sampleEntry() }; generate(); };
  if (hasWork()) confirmThen('Replace your answers?', 'The example takes the place of what you have filled in so far.', 'Show the example', load);
  else load();
}
function startOwn(): void {
  if (state.sample) state = freshState();
  state.started = true;
  go('/jobs');
}
function generate(): void {
  const completedAt = localTimestamp(new Date());
  state.result = assess(state.entry, completedAt, state.sample);
  if (!state.planStart) state.planStart = completedAt.slice(0, 10);
  go('/results');
}

// ---------- shared pieces ----------

const steps = (n: number) => h('div', { class: 'progress four', 'aria-hidden': 'true' }, [1, 2, 3, 4].map((i) => h('span', { class: i <= n ? 'done' : '' })));
const warning = () => h('p', { class: 'quiet no-print' }, `Nothing is saved on this page. ${COPY.refreshWarning}`);
const sampleBanner = () => state.sample && h('div', { class: 'sample-banner' }, h('p', { class: 'wrap' },
  h('strong', {}, COPY.sampleLabel), ' ', h('button', { type: 'button', class: 'link no-print', onclick: startOwn }, 'Use my own jobs')));

/** Redraws the same screen, keeping the visitor's place. */
function redraw(focus: string): void {
  const y = window.scrollY;
  render(false);
  window.scrollTo(0, y);
  document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}

const screens = () => jobsScreens({
  state, go, change, render, redraw, steps, warning, startAgain, generate, savePlan: generate, planStart: state.planStart,
  place: (step) => step, askGoal: true, planFields: PLAN_FIELDS, before: '', finish: 'Show my result', notReady: 'Show me what to fix first',
});

// ---------- screens ----------

function landing(): Node[] {
  return [
    band(h('div', { class: 'hero' },
      h('div', {},
        h('p', { class: 'eyebrow' }, COPY.toolName),
        heading(`${COPY.headline[0]} `, h('em', {}, COPY.headline[1])),
        h('p', { class: 'intro' }, COPY.intro),
        h('div', { class: 'buttons' }, button(COPY.start, startOwn, 'primary'), button(COPY.sample, loadSample)),
        h('p', { class: 'quiet' }, COPY.reassurance)),
      scene('repeat'))),
    body(
      h('section', {},
        h('h2', {}, 'You don’t need to hand over everything'),
        h('p', {}, 'Some jobs are easy to hand over. Others should always stay with a person. This helps you tell them apart.'),
        scene('pick')),
      h('section', {},
        h('h2', {}, 'What you’ll walk away with'),
        h('ul', { class: 'gains' },
          h('li', {}, icon('D3'), h('div', {}, h('h3', {}, 'The time you could get back'), h('p', {}, 'After you’ve checked the drafts and looked after the system.'))),
          h('li', {}, icon('C2'), h('div', {}, h('h3', {}, 'What could go wrong'), h('p', {}, 'Ten simple safety checks, so nothing embarrassing reaches a customer.'))),
          h('li', {}, icon('O1'), h('div', {}, h('h3', {}, 'A one-page plan'), h('p', {}, 'Who does what, when to stop, and what to count. Ready to share with your team.')))))),
  ];
}

const freshStart = (): Node[] => [body(
  heading('There’s nothing here yet'),
  h('p', {}, 'This page doesn’t save your answers, so it starts empty when you open or refresh it.'),
  h('div', { class: 'buttons' }, button(COPY.start, startOwn, 'primary'), button(COPY.sample, loadSample)))];

function resultsScreen(r: Result): Node[] {
  const v = buildReport(r, state.planStart);
  return [
    band(
      h('p', { class: 'eyebrow' }, `Your result · ${formatCompleted(r.completedAt)}`),
      heading(v.headline), h('p', { class: 'intro' }, v.lead),
      v.numbers.length > 0 && h('ul', { class: 'big-numbers' }, v.numbers.map((n) => h('li', {}, h('strong', {}, n.value), h('span', {}, n.label)))),
      v.notices.map((n) => h('p', { class: 'next' }, n))),
    body(
      h('section', {}, h('h2', {}, 'What to do first'),
        h('ol', { class: 'priorities' }, v.actions.map((a, i) => h('li', { class: 'card' },
          h('div', { class: 'fix-head' }, h('span', { class: 'number', 'aria-hidden': 'true' }, String(i + 1)), h('h3', {}, a.title), icon(a.icon)),
          h('p', { class: 'fix' }, a.text),
          h('p', {}, h('strong', {}, 'What to count: '), a.measure))))),
      jobsSections(v, () => go('/safety'), () => go('/plan')),
      planSection(() => buildReport(r, state.planStart).plan, state.planStart, (value) => { state.planStart = value; }, v.planNotes),
      h('section', {},
        h('details', {}, h('summary', {}, 'What this covers'), bulletList(v.scope)),
        h('details', {}, h('summary', {}, 'What we assumed'), bulletList(v.assumptions)),
        h('details', {}, h('summary', {}, 'How we worked this out'), bulletList(v.derivation)),
        h('details', {}, h('summary', {}, 'Your answers'), v.inputs.map((g) => [h('h3', {}, g.title), h('dl', { class: 'answers' }, g.list.map((a) => h('div', {}, h('dt', {}, a.question), h('dd', {}, a.answer))))]))),
      keepSection({
        warning: COPY.refreshWarning, file: `${r.sample ? 'example-' : ''}time-back-plan-${r.completedAt.slice(0, 10)}.pdf`,
        pdf: () => buildPdf(r, state.planStart), text: () => reportText(r, state.planStart), mail: mailCard('checklist', () => reportText(r, state.planStart), r.sample),
        edit: 'Edit my answers', onedit: () => go('/compare'), onrestart: startAgain,
      }),
      h('p', { class: 'no-print' }, 'Not sure this is your biggest problem? ', h('a', { href: '/assessment', target: '_blank', rel: 'noopener' }, 'Try the free business check'),
        '. Losing customers who asked? ', h('a', { href: '/lost-customer-check', target: '_blank', rel: 'noopener' }, 'See what last month cost you'), '. Need the words? ', h('a', { href: '/prompts', target: '_blank', rel: 'noopener' }, 'Get ready-made prompts'), '. Want it all in one place? ', h('a', { href: '/diagnostic', target: '_blank', rel: 'noopener' }, 'Build my 30-day plan'), '. Not sure your offer is clear? ', h('a', { href: '/offer', target: '_blank', rel: 'noopener' }, 'Build a better one'), '.')),
    questionsCard('checklist', state.sample),
    invitation({ heading: COPY.inviteHeading, body: COPY.inviteBody, message: COPY.inviteRequest, diy: COPY.diy, paid: COPY.paidStep, sample: state.sample }),
  ];
}

// ---------- routing ----------

let rendered = false;
/** Sends the visitor to a step that needs answers, then on through the steps after it. */
const complete = (path: string) => { state.editing = false; go(path, true); };
function render(moved = true): void {
  const path = location.pathname.replace(/\/+$/, '').slice(BASE.length);
  const e = state.entry;
  const jobNumber = Number(/^\/job\/([1-3])$/.exec(path)?.[1] ?? 0);
  const unfinished = e.picked.findIndex((id) => Object.keys(jobErrors(e.jobs[id])).length > 0);
  let screen: Node[];
  if (path === '') screen = landing();
  else if (!state.started) screen = freshStart();
  else if (!state.sample && !known('checklist')) screen = detailsScreen('checklist', () => render());
  else if (path === '/jobs') screen = screens().jobsScreen();
  else if (Object.keys(jobsErrors(e)).length) return complete('/jobs');
  else if (jobNumber && jobNumber <= e.picked.length && (unfinished < 0 || jobNumber - 1 <= unfinished)) screen = screens().jobScreen(jobNumber - 1);
  else if (unfinished >= 0) return complete(`/job/${unfinished + 1}`);
  else {
    const { selected } = rank(e);
    if (path === '/results' && state.result) screen = resultsScreen(state.result);
    else if (path === '/safety' && selected) screen = screens().safetyScreen(selected);
    else if (path === '/plan' && selected) screen = screens().planScreen(selected);
    else if (path === '/compare') { state.editing = false; screen = screens().compareScreen(); }
    else return go('/compare', true);
  }

  const banner = path === '' ? null : sampleBanner();
  main.replaceChildren(...(banner ? [banner] : []), ...screen);
  const h1 = main.querySelector('h1')!;
  document.title = `${h1.textContent} · ${COPY.brand}`;
  if (rendered && moved) { window.scrollTo(0, 0); h1.focus({ preventScroll: true }); }
  rendered = true;
}

window.addEventListener('popstate', () => render());
window.addEventListener('beforeunload', (event) => { if (hasWork()) event.preventDefault(); });
setUpPage();
showWho();
render();
