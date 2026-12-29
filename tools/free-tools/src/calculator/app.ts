// Calculator screens and navigation. All state lives in this module's memory:
// answers are never stored or put in the address bar. See ../details.ts for the name and email, and ../mail.ts for emailed results.
import { icon } from '../art.ts';
import { formatCompleted, localTimestamp } from '../dates.ts';
import { detailsScreen, known, showWho } from '../details.ts';
import { mailCard } from '../mail.ts';
import { questionsCard } from '../questions/card.ts';
import { announce, h } from '../dom.ts';
import { band, body, bulletList, button, confirmThen, heading, invitation, keepSection, planSection, setUpPage } from '../ui.ts';
import { scene } from './art.ts';
import { COPY, sampleEntry } from './data.v1.ts';
import { assess, emptyEntry, fieldErrors, setupErrors } from './model.ts';
import type { Entry, Result } from './model.ts';
import { buildPdf } from './pdf.ts';
import { buildReport, reportText } from './report.ts';
import { moneyScreens, moneySections } from './screens.ts';

const BASE = '/calculator';
const freshState = () => ({ started: false, sample: false, editing: false, touched: false, entry: emptyEntry(), currencyText: '', result: null as Result | null, planStart: '' });
let state = freshState();
const main = document.getElementById('main')!;

const hasWork = () => state.started && !state.sample && state.touched;

function go(path: string, replace = false): void {
  history[replace ? 'replaceState' : 'pushState'](null, '', BASE + path);
  render();
}

/** Every change to an answer comes through here, so an old result can never stay on show. */
function change(apply: (e: Entry) => void): void {
  apply(state.entry);
  state.touched = true;
  if (!state.result) return;
  state.result = null;
  announce('Your answer changed, so the previous result was cleared.');
}

function startAgain(): void {
  confirmThen('Start again?', 'This clears all your numbers and your result. You can’t get them back.', 'Clear and start again', () => {
    state = freshState();
    go('');
    announce('Your numbers were cleared.');
  });
}
function loadSample(): void {
  const load = () => {
    state = { ...freshState(), started: true, sample: true, entry: sampleEntry(new Date()), currencyText: 'USD' };
    generate();
  };
  if (hasWork()) confirmThen('Replace your numbers?', 'The example takes the place of the numbers you have typed so far.', 'Show the example', load);
  else load();
}
function startOwn(): void {
  if (state.sample) state = freshState();
  state.started = true;
  go('/count');
}
function generate(): void {
  const completedAt = localTimestamp(new Date());
  state.result = assess(state.entry, completedAt, state.sample);
  if (!state.planStart) state.planStart = completedAt.slice(0, 10);
  state.editing = false;
  go('/results');
}

// ---------- shared pieces ----------

const steps = (n: number) => h('div', { class: 'progress three', 'aria-hidden': 'true' }, [1, 2, 3].map((i) => h('span', { class: i <= n ? 'done' : '' })));
const warning = () => h('p', { class: 'quiet no-print' }, `Nothing is saved on this page. ${COPY.refreshWarning}`);
const sampleBanner = () => state.sample && h('div', { class: 'sample-banner' }, h('p', { class: 'wrap' },
  h('strong', {}, COPY.sampleLabel), ' ', h('button', { type: 'button', class: 'link no-print', onclick: startOwn }, 'Use my own numbers')));

/** Redraws the same screen after a choice that changes the questions, keeping the visitor's place. */
function redraw(focus: string): void {
  const top = window.scrollY;
  render(false);
  window.scrollTo(0, top);
  document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}

const screens = () => moneyScreens({ state, go, change, redraw, steps, warning, place: (step) => step, before: '', after: () => '/summary', finish: 'Check my numbers' });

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
      scene('leak'))),
    body(
      h('section', {},
        h('h2', {}, 'They didn’t say no. They just didn’t hear from you.'),
        h('p', {}, 'Some people need time to think, and then forget. See what friendly reminders can look like. This story is made up.'),
        scene('follow')),
      h('section', {},
        h('h2', {}, 'What you’ll walk away with'),
        h('ul', { class: 'gains' },
          h('li', {}, icon('M4'), h('div', {}, h('h3', {}, 'A clear monthly number'), h('p', {}, 'What better follow-up could leave in your pocket, after its costs.'))),
          h('li', {}, icon('C2'), h('div', {}, h('h3', {}, 'The careful version'), h('p', {}, 'What happens if only half of it works, or none of it.'))),
          h('li', {}, icon('D4'), h('div', {}, h('h3', {}, 'A safe first step'), h('p', {}, 'One small test to try before you spend anything.')))))),
  ];
}

const freshStart = (): Node[] => [body(
  heading('There’s nothing here yet'),
  h('p', {}, 'This page doesn’t save your numbers, so it starts empty when you open or refresh it.'),
  h('div', { class: 'buttons' }, button(COPY.start, startOwn, 'primary'), button(COPY.sample, loadSample)))];

function summaryScreen(): Node[] {
  return [
    band(h('p', { class: 'eyebrow' }, 'Almost there'), heading('Do these numbers look right?'), h('p', { class: 'intro' }, 'Change anything that isn’t right, then see your result.')),
    body(
      screens().answerCards(),
      h('div', { class: 'buttons' }, button('Start again', startAgain), button('Show my result', generate, 'primary')),
      warning()),
  ];
}

function resultsScreen(r: Result): Node[] {
  const v = buildReport(r, state.planStart);

  return [
    band(
      h('p', { class: 'eyebrow' }, `Your result · ${formatCompleted(r.completedAt)}`),
      heading(v.headline), h('p', { class: 'intro' }, v.lead),
      v.numbers.length > 0 && h('ul', { class: 'big-numbers' }, v.numbers.map((n) => h('li', {}, h('strong', {}, n.value), h('span', {}, n.label)))),
      v.notice && h('p', { class: 'next' }, v.notice)),
    body(
      h('section', {}, h('h2', {}, 'What this covers'), bulletList(v.scope)),
      moneySections(v, r.derived),
      h('section', {}, h('h2', {}, 'What to do first'),
        h('ol', { class: 'priorities' }, v.actions.map((a, i) => h('li', { class: 'card' },
          h('div', { class: 'fix-head' }, h('span', { class: 'number', 'aria-hidden': 'true' }, String(i + 1)), h('h3', {}, a.title), icon(a.icon)),
          h('p', { class: 'fix' }, a.text),
          h('p', {}, h('strong', {}, 'What to count: '), a.measure))))),
      planSection(() => buildReport(r, state.planStart).plan, state.planStart, (value) => { state.planStart = value; }, v.planNotes),
      h('section', {},
        v.assumptions.length > 0 && h('details', {}, h('summary', {}, 'What we assumed'), bulletList(v.assumptions)),
        v.derivation.length > 0 && h('details', {}, h('summary', {}, 'How we worked this out'), bulletList(v.derivation)),
        h('details', {}, h('summary', {}, 'Your answers'), h('dl', { class: 'answers' }, v.inputs.map((a) => h('div', {}, h('dt', {}, a.question), h('dd', {}, a.answer)))))),
      keepSection({
        warning: COPY.refreshWarning, file: `${r.sample ? 'example-' : ''}follow-up-numbers-${r.completedAt.slice(0, 10)}.pdf`,
        pdf: () => buildPdf(r, state.planStart), text: () => reportText(r, state.planStart), mail: mailCard('calculator', () => reportText(r, state.planStart), r.sample),
        edit: 'Edit my numbers', onedit: () => go('/summary'), onrestart: startAgain,
      }),
      h('p', { class: 'no-print' }, 'Not sure what to fix first? ', h('a', { href: '/assessment', target: '_blank', rel: 'noopener' }, 'Try the free business check'), '. Short on time? ', h('a', { href: '/checklist', target: '_blank', rel: 'noopener' }, 'Find a job to hand over'), '. Need the words? ', h('a', { href: '/prompts', target: '_blank', rel: 'noopener' }, 'Get a ready-made follow-up'), '. Want it all in one place? ', h('a', { href: '/diagnostic', target: '_blank', rel: 'noopener' }, 'Build my 30-day plan'), '. Not sure your offer is clear? ', h('a', { href: '/offer', target: '_blank', rel: 'noopener' }, 'Build a better one'), '.')),
    questionsCard('calculator', state.sample),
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
  const wrong = (o: object) => Object.keys(o).length > 0;
  let screen: Node[];
  if (path === '') screen = landing();
  else if (!state.started) screen = freshStart();
  else if (!state.sample && !known('calculator')) screen = detailsScreen('calculator', () => render());
  else if (path === '/count') screen = screens().countScreen();
  else if (wrong(setupErrors(e))) return go('/count', true);
  else if (path === '/today') screen = screens().todayScreen();
  else if (wrong(fieldErrors(e, 'today'))) return complete('/today');
  else if (path === '/change') screen = screens().changeScreen();
  else if (wrong(fieldErrors(e, 'change'))) return complete('/change');
  else if (path === '/results' && state.result) screen = resultsScreen(state.result);
  else if (path === '/summary') { state.editing = false; screen = summaryScreen(); }
  else return go('/summary', true);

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
