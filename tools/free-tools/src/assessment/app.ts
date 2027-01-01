// Screens and navigation. All state lives in this module's memory:
// answers are never written to storage or the address bar. See ../details.ts for the name and email, and ../mail.ts for emailed results.
import { detailsScreen, known, showWho } from '../details.ts';
import { mailCard } from '../mail.ts';
import { questionsCard } from '../questions/card.ts';
import { announce, h } from '../dom.ts';
import { CHECK_PAGE, address, say } from '../side.ts';
import { icon } from '../art.ts';
import { band, body, bulletList, button, confirmThen, heading, invitation, keepSection, planSection, setUpPage, showMissing } from '../ui.ts';
import { phone, ring, scene } from './art.ts';
import { AREAS, AREA_INFO, COPY, QUESTIONS, SAMPLE } from './data.v1.ts';
import type { Profile } from './data.v1.ts';
import { areaBars, checkScreens, profileMissing, safetyCard } from './screens.ts';
import { answersFromString, assess, missingIds } from './scoring.ts';
import type { Answers, Result } from './scoring.ts';
import { buildReport, formatCompleted, localTimestamp, reportText } from './report.ts';
import { buildPdf } from './pdf.ts';

const BASE = address('assessment');
const freshState = () => ({
  started: false,
  sample: false,
  editing: false,
  profile: {} as Partial<Profile>,
  answers: {} as Partial<Answers>,
  result: null as Result | null,
  planStart: '',
});
let state = freshState();

const main = document.getElementById('main')!;
const hasWork = () => state.started && !state.sample && (Object.keys(state.profile).length > 0 || Object.keys(state.answers).length > 0);

function go(path: string, replace = false): void {
  history[replace ? 'replaceState' : 'pushState'](null, '', BASE + path);
  render();
}

function clearResult(): void {
  if (!state.result) return;
  state.result = null;
  announce('Your answer changed, so the previous result was cleared.');
}

function startAgain(): void {
  confirmThen('Start again?', 'This clears all your answers and your result. You can’t get them back.', 'Clear and start again', () => {
    state = freshState();
    go('');
    announce('Your answers were cleared.');
  });
}

function loadSample(): void {
  const load = () => {
    state = { ...freshState(), started: true, sample: true, profile: { ...SAMPLE.profile }, answers: answersFromString(SAMPLE.answers) };
    generate();
  };
  if (hasWork()) confirmThen('Replace your answers?', 'The example takes the place of the answers you have given so far.', 'Show the example', load);
  else load();
}

function startOwn(): void {
  if (state.sample) state = freshState();
  state.started = true;
  go('/profile');
}

function generate(): void {
  const now = new Date();
  const completedAt = localTimestamp(now);
  state.result = assess(state.profile as Profile, state.answers as Answers, completedAt, state.sample);
  if (!state.planStart) state.planStart = completedAt.slice(0, 10);
  state.editing = false;
  go('/results');
}

// ---------- shared pieces ----------

const sampleBanner = () => state.sample && h('div', { class: 'sample-banner' }, h('p', { class: 'wrap' },
  h('strong', {}, COPY.sampleLabel), ' ',
  h('button', { type: 'button', class: 'link no-print', onclick: startOwn }, say('Check my own business'))));

const warning = () => h('p', { class: 'quiet no-print' }, `Nothing is saved on this page. ${COPY.refreshWarning}`);

const screens = () => checkScreens({
  state, go, clearResult, warning, window: COPY.window, after: () => '/summary', finish: 'Check my answers',
  steps: (part) => h('div', { class: 'progress', 'aria-hidden': 'true' }, AREAS.map((_, i) => h('span', { class: i < part ? 'done' : '' }))),
});

// ---------- screens ----------

function landing(): Node[] {
  const picture = h('div', { class: 'scene-slot' }, scene('Sales'));
  const tabs = AREAS.map((area) => h('button', {
    type: 'button', 'aria-pressed': String(area === 'Sales'),
    onclick: () => {
      for (const t of tabs) t.setAttribute('aria-pressed', String(t === tabs[AREAS.indexOf(area)]));
      picture.replaceChildren(scene(area));
    },
  }, AREA_INFO[area].label));
  return [
    band(h('div', { class: 'hero' },
      h('div', {},
        h('p', { class: 'eyebrow' }, COPY.toolName),
        heading(`${COPY.headline[0]} `, h('em', {}, COPY.headline[1])),
        h('p', { class: 'intro' }, COPY.intro),
        h('div', { class: 'buttons' }, button(COPY.start, startOwn, 'primary'), button(COPY.sample, loadSample)),
        h('p', { class: 'quiet' }, COPY.reassurance)),
      phone())),
    body(
      h('section', {},
        h('h2', {}, say('What a calmer business looks like')),
        h('p', {}, say('Pick a part of the business. See how it often looks today, and how it looks with a simple system behind it. The people and prices are made up.')),
        h('div', { class: 'tabs', role: 'group', 'aria-label': say('Part of the business') }, tabs),
        picture),
      h('section', {},
        h('h2', {}, 'What you’ll walk away with'),
        h('ul', { class: 'gains' },
          h('li', {}, icon('O3'), h('div', {}, h('h3', {}, 'Where people slip away'), h('p', {}, say('A clear picture of six parts of your business, side by side.')))),
          h('li', {}, icon('D1'), h('div', {}, h('h3', {}, 'The first thing to fix'), h('p', {}, 'Up to three fixes, in order, so you’re not trying to do everything at once.'))),
          h('li', {}, icon('D4'), h('div', {}, h('h3', {}, 'A plan for the next 30 days'), h('p', {}, 'Small steps with dates, and one number to watch.')))))),
  ];
}

function freshStart(): Node[] {
  return [body(
    heading('There’s nothing here yet'),
    h('p', {}, 'This page doesn’t save your answers, so it starts empty when you open or refresh it.'),
    h('div', { class: 'buttons' }, button(COPY.start, startOwn, 'primary'), button(COPY.sample, loadSample)))];
}

function profileScreen(): Node[] {
  const submit = (event: Event) => {
    event.preventDefault();
    const missing = profileMissing(state.profile);
    if (missing.length) return showMissing(missing.map((p) => p.key), 'Please choose one.');
    go(state.editing ? '/summary' : '/area/1');
  };
  return [
    band(h('p', { class: 'eyebrow' }, 'Before we start'), heading(say('Tell us about your business')),
      h('p', { class: 'intro' }, say('Three quick questions, so the words fit the kind of business you run.'))),
    body(
      h('form', { novalidate: true, onsubmit: submit },
        screens().profileFields(),
        h('div', { class: 'buttons' },
          button('Back', () => go(state.editing ? '/summary' : '')),
          h('button', { type: 'submit', class: 'primary' }, state.editing ? 'Save and go back' : 'Continue'))),
      warning()),
  ];
}

function summaryScreen(): Node[] {
  return [
    band(h('p', { class: 'eyebrow' }, 'Almost there'), heading(say('Does this look like your business?')),
      h('p', { class: 'intro' }, 'Here is what you told us. Change anything that isn’t right, then see your result.')),
    body(
      screens().answerCards(),
      h('div', { class: 'buttons' }, button('Start again', startAgain), button('Show my result', generate, 'primary')),
      warning()),
  ];
}

function resultsScreen(result: Result): Node[] {
  const v = buildReport(result, state.planStart);

  const firstArea = result.actions[0].area;

  return [
    band(
      h('p', { class: 'eyebrow' }, `Your result · ${formatCompleted(result.completedAt)}`),
      h('div', { class: 'hero result' },
        h('div', {}, heading(v.headline), h('p', { class: 'intro' }, v.lead)),
        h('div', { class: 'score' },
          result.derived.overall !== null && ring(result.derived.overall),
          h('p', { class: `score-value${result.derived.overall === null ? ' words' : ''}` }, v.score.value))),
      h('p', { class: 'next' }, v.score.band)),
    body(
      h('section', {}, h('h2', {}, 'What your score means'), v.score.lines.map((l) => h('p', {}, l))),
      h('section', {}, h('h2', {}, say('The six parts of your business')),
        areaBars(v)),
      safetyCard(v),
      v.strongest && h('section', {}, h('h2', {}, 'What you already do best'), h('p', {}, v.strongest)),
      h('section', {}, h('h2', {}, v.actions.length === 1 ? 'What to fix first' : `Your ${v.actions.length === 2 ? 'two' : 'three'} fixes, in order`),
        h('ol', { class: 'priorities' }, v.actions.map((a, i) => h('li', { class: 'card' },
          h('div', { class: 'fix-head' }, h('span', { class: 'number', 'aria-hidden': 'true' }, String(i + 1)), h('h3', {}, a.title), icon(a.id)),
          h('p', { class: 'fix' }, a.text),
          h('dl', {},
            h('div', {}, h('dt', {}, 'Who'), h('dd', {}, a.owner)),
            h('div', {}, h('dt', {}, 'What to count'), h('dd', {}, a.measure)),
            h('div', {}, h('dt', {}, 'On day 7'), h('dd', {}, a.day7)))))),
        v.check && h('p', { class: 'no-print' }, h('a', { class: 'secondary', href: v.check, target: '_blank', rel: 'noopener' }, 'See what last month cost you')),
        v.checklist && h('p', { class: 'no-print' }, h('a', { class: 'secondary', href: v.checklist, target: '_blank', rel: 'noopener' }, 'Find a job to hand over')),
        v.prompts && h('p', { class: 'no-print' }, h('a', { class: 'secondary', href: v.prompts, target: '_blank', rel: 'noopener' }, 'Get ready-made words to use'))),
      v.toVerify.length > 0 && h('section', {}, h('h2', {}, 'Find out about these'), h('p', {}, 'You weren’t sure about them. Checking your last three examples is usually a good start.'), bulletList(v.toVerify)),
      v.experiment && firstArea && h('section', {}, h('h2', {}, v.experiment.heading),
        h('p', { class: 'fix' }, v.experiment.text), h('p', {}, v.experiment.note), scene(firstArea)),
      v.plan.length > 0 && planSection(() => buildReport(result, state.planStart).plan, state.planStart, (value) => { state.planStart = value; }, v.planNotes),
      h('section', {},
        h('details', {}, h('summary', {}, 'What this result covers'), bulletList(v.scope)),
        h('details', {}, h('summary', {}, 'How we worked this out'), bulletList(v.derivation)),
        h('details', {}, h('summary', {}, 'Your answers'),
          h('dl', { class: 'answers' },
            v.profile.map((p) => h('div', {}, h('dt', {}, p.question), h('dd', {}, p.answer))),
            v.inputs.map((i) => h('div', {}, h('dt', {}, i.question), h('dd', {}, i.answer)))))),
      keepSection({
        warning: COPY.refreshWarning, file: `${result.sample ? 'example-' : ''}business-check-${result.completedAt.slice(0, 10)}.pdf`,
        pdf: () => buildPdf(result, state.planStart), text: () => reportText(result, state.planStart), mail: mailCard('assessment', () => reportText(result, state.planStart), result.sample),
        edit: 'Edit my answers', onedit: () => go('/summary'), onrestart: startAgain,
      }),
      h('p', { class: 'no-print' }, say('Losing customers who asked? '), h('a', { href: CHECK_PAGE, target: '_blank', rel: 'noopener' }, 'See what last month cost you'), '. Not sure what people see on your website? ', h('a', { href: address('website-check'), target: '_blank', rel: 'noopener' }, 'Check it free'), '.')),
    questionsCard('assessment', state.sample),
    invitation({ heading: COPY.inviteHeading, body: COPY.inviteBody, message: COPY.inviteRequest, diy: COPY.diy, paid: COPY.paidStep, sample: state.sample }),
  ];
}

// ---------- routing ----------

function render(): void {
  const path = location.pathname.replace(/\/+$/, '').slice(BASE.length);
  const area = /^\/area\/([1-6])$/.exec(path);
  let screen: Node[];

  if (path === '') screen = landing();
  else if (!state.started) screen = freshStart();
  else if (!state.sample && !known('assessment')) screen = detailsScreen('assessment', () => render());
  else if (path === '/profile') screen = profileScreen();
  else if (profileMissing(state.profile).length) return go('/profile', true);
  else if (area) screen = screens().areaScreen(Number(area[1]));
  else {
    const missing = missingIds(state.answers);
    if (missing.length) {
      const firstArea = AREAS.indexOf(QUESTIONS.find((q) => q.id === missing[0])!.area) + 1;
      return go(`/area/${firstArea}`, true);
    }
    if (path === '/results' && state.result) screen = resultsScreen(state.result);
    else if (path === '/summary') { state.editing = false; screen = summaryScreen(); }
    else return go('/summary', true);
  }

  const banner = path === '' ? null : sampleBanner();
  main.replaceChildren(...(banner ? [banner] : []), ...screen);
  const h1 = main.querySelector('h1')!;
  document.title = `${h1.textContent} · ${COPY.brand}`;
  if (rendered) { window.scrollTo(0, 0); h1.focus({ preventScroll: true }); }
  rendered = true;
}
let rendered = false;

window.addEventListener('popstate', render);
window.addEventListener('beforeunload', (event) => { if (hasWork()) event.preventDefault(); });

setUpPage();
showWho();
render();
