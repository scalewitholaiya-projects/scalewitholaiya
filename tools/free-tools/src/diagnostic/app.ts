// The growth plan's screens and navigation. The questions come from the other three
// tools. All state lives in this module's memory: nothing is stored, put in the
// address bar or sent.
import { icon } from '../art.ts';
import { scene as jobScene } from '../checklist/art.ts';
import { scene as moneyScene } from '../calculator/art.ts';
import { AREAS, QUESTIONS } from '../assessment/data.v1.ts';
import { areaBars, checkScreens, safetyCard } from '../assessment/screens.ts';
import { missingIds } from '../assessment/scoring.ts';
import { emptyEntry as emptyMoney, fieldErrors, setupErrors } from '../calculator/model.ts';
import { moneyScreens, moneySections } from '../calculator/screens.ts';
import { findTask } from '../checklist/data.v1.ts';
import { changedJob, emptyEntry as emptyJobs, jobErrors, jobsErrors, rank } from '../checklist/model.ts';
import { PLAN_FIELDS } from '../checklist/report.ts';
import { jobsScreens, jobsSections } from '../checklist/screens.ts';
import { formatCompleted, localTimestamp, parseDate } from '../dates.ts';
import { detailsScreen, known, showWho } from '../details.ts';
import { mailCard } from '../mail.ts';
import { questionsCard } from '../questions/card.ts';
import { announce, h } from '../dom.ts';
import { band, body, bulletList, button, clearError, confirmThen, heading, invitation, keepSection, planSection, questionCard, radioGroup, setUpPage, showErrors } from '../ui.ts';
import type { Choice, Part } from '../ui.ts';
import { scene } from './art.ts';
import { AIM, COPY, JOBS, JOB_GOAL, MONEY, OWNER, OWNER_NAME, PERIOD, PERIOD_NAME, TIME, sampleEntry, suggestedTask } from './data.v1.ts';
import { assess, emptyEntry, jobsDone, moneyDone, ownerErrors, startErrors, wantsMoney } from './model.ts';
import type { Entry, Result } from './model.ts';
import { buildPdf } from './pdf.ts';
import { aboutAnswers, buildReport, choiceAnswers, reportText } from './report.ts';

const BASE = '/diagnostic';
const freshState = () => {
  const entry = emptyEntry();
  return {
    started: false, sample: false, touched: false,
    /** True once every step has been seen, so changes lead back to the summary. */
    seen: false,
    entry, result: null as Result | null, planStart: '',
    check: { profile: entry.profile, answers: entry.answers, editing: false },
    money: { entry: entry.moneyEntry, currencyText: '', editing: false },
    jobs: { entry: entry.jobsEntry, tab: 'Getting noticed', editing: false },
  };
};
let state = freshState();
const main = document.getElementById('main')!;
const hasWork = () => state.started && !state.sample && state.touched;

/** Points the three tools' screens at the answers held in the entry. */
function useEntry(entry: Entry): void {
  state.entry = entry;
  Object.assign(state.check, { profile: entry.profile, answers: entry.answers });
  state.money.entry = entry.moneyEntry;
  state.jobs.entry = entry.jobsEntry;
}

function go(path: string, replace = false): void {
  history[replace ? 'replaceState' : 'pushState'](null, '', BASE + path);
  render();
}

/** Every change to an answer comes through here, so an old plan can never stay on show. */
function change(apply?: () => void, jobId?: string): void {
  apply?.();
  state.touched = true;
  const cleared = !!jobId && changedJob(state.entry.jobsEntry, jobId);
  const messages = [state.result && 'Your answer changed, so the previous plan was cleared.', cleared && 'This job changed, so its last four safety checks need doing again.'].filter(Boolean);
  state.result = null;
  if (messages.length) announce(messages.join(' '));
}

function startAgain(): void {
  confirmThen('Start again?', 'This clears all your answers and your plan. You can’t get them back.', 'Clear and start again', () => {
    state = freshState();
    go('');
    announce('Your answers were cleared.');
  });
}
function loadSample(): void {
  const load = () => { state = { ...freshState(), started: true, sample: true, seen: true }; useEntry(sampleEntry(new Date())); state.money.currencyText = 'USD'; generate(); };
  if (hasWork()) confirmThen('Replace your answers?', 'The example takes the place of what you have filled in so far.', 'Show the example', load);
  else load();
}
function startOwn(): void {
  if (state.sample) state = freshState();
  state.started = true;
  go('/start');
}
function generate(): void {
  const completedAt = localTimestamp(new Date());
  state.result = assess(state.entry, completedAt, state.sample);
  if (!state.planStart) state.planStart = completedAt.slice(0, 10);
  go('/results');
}
/** Onwards the first time through, and back to the summary after that. */
const next = (path: string) => (state.seen ? '/summary' : path);

// ---------- shared pieces ----------

/** One bar for the whole journey: you, your business, your sales, your jobs, your plan. */
const steps = (n: number, part = 1) => h('div', { class: 'progress five', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map((i) => {
  const s = h('span', { class: i < n || (i === n && part === 1) ? 'done' : '' });
  if (i === n && part < 1) s.style.background = `linear-gradient(90deg, var(--emerald) ${part * 100}%, var(--track) ${part * 100}%)`;
  return s;
}));
/** "Step 2 of 4: Compare" becomes "Your time · part 2 of 4 · Compare". */
const place = (name: string) => (step: string) => step.replace(/^Step (\d) of (\d)(?:: )?/, (_, a, b) => `${name} · part ${a} of ${b} · `).replace(/ · $/, '');
const warning = () => h('p', { class: 'quiet no-print' }, `Nothing is saved on this page. ${COPY.refreshWarning}`);
const sampleBanner = () => state.sample && h('div', { class: 'sample-banner' }, h('p', { class: 'wrap' },
  h('strong', {}, COPY.sampleLabel), ' ', h('button', { type: 'button', class: 'link no-print', onclick: startOwn }, 'Use my own business')));

/** Redraws the same screen, keeping the visitor's place. */
function redraw(focus: string): void {
  const y = window.scrollY;
  render(false);
  window.scrollTo(0, y);
  document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}

const windowText = () => ({ days: 'Think about the last 30 days.', cases: 'Think about your last ten customers.', other: `Think about the time you chose: ${state.entry.periodName.trim()}.`, '': '' })[state.entry.period];

const checkUi = () => checkScreens({
  state: state.check, go: (path) => go(path === '/profile' ? '/start' : path), clearResult: () => change(), warning, window: windowText(),
  steps: (part) => steps(2, part / AREAS.length), after: () => next('/money'), finish: 'Continue',
});
const moneyUi = () => moneyScreens({
  state: state.money, go, change: (apply) => change(() => apply(state.entry.moneyEntry)), redraw, steps: (n) => steps(3, n / 3), place: place('Your sales'), warning,
  before: '/money', after: () => next('/work'), finish: 'Continue',
  guess: state.entry.money === 'some' ? { is: (f) => !!state.entry.guesses[f], set: (f, on) => change(() => { state.entry.guesses[f] = on; }) } : undefined,
});
const jobsUi = () => jobsScreens({
  state: state.jobs, go, change: (apply, id) => change(() => apply(state.entry.jobsEntry), id), render, redraw, steps: (n) => steps(4, n / 4), place: place('Your time'), warning, startAgain,
  planStart: state.planStart, planFields: PLAN_FIELDS.filter((f) => f !== 'owner' && f !== 'review'),
  generate: () => go(next('/owner')), savePlan: generate, askGoal: false, before: '/work', finish: 'Continue', notReady: 'Continue',
});

/** A question screen of our own, with the same shape as the borrowed ones. */
function questions(o: { step: number; eyebrow: string; title: string; intro: string; picture: HTMLElement; fields: Part[]; back: string; submit: string; check: () => Record<string, string | undefined>; done: () => void }): Node[] {
  return [
    band(steps(o.step), h('div', { class: 'hero' }, h('div', {}, h('p', { class: 'eyebrow' }, o.eyebrow), heading(o.title), h('p', { class: 'intro' }, o.intro)), o.picture)),
    body(h('form', { novalidate: true, onsubmit: (event: Event) => { event.preventDefault(); if (!showErrors(o.check())) o.done(); } }, o.fields,
      h('div', { class: 'buttons' }, button('Back', () => go(o.back)), h('button', { type: 'submit', class: 'primary' }, o.submit))), warning()),
  ];
}
function choice(name: string, mark: string, q: { question: string; help?: string; options: readonly Choice[] }, current: string, onpick: (v: string) => void) {
  return radioGroup(name, [icon(mark), h('span', {}, q.question)], [...q.options], current, onpick, q.help ? h('p', { class: 'example', id: `${name}-example` }, q.help) : undefined);
}
/** A typed answer that only shows after one choice. */
function extra(name: 'periodName' | 'ownerName', mark: string, q: { question: string; help: string }, shown: boolean): HTMLElement {
  const input = h('input', { type: 'text', id: name, maxlength: 60, autocomplete: 'off', 'aria-describedby': `${name}-help ${name}-error`, oninput: () => { change(() => { state.entry[name] = input.value; }); clearError(name); } });
  input.value = state.entry[name];
  const card = questionCard(name, mark, q.question, q.help, input);
  card.hidden = !shown;
  return card;
}

// ---------- screens ----------

function landing(): Node[] {
  const begin = hasWork()
    ? [h('p', {}, 'You’ve already started a plan on this page.'), h('div', { class: 'buttons' }, button('Carry on with my answers', () => go('/summary'), 'primary'), button('Start fresh', () => confirmThen('Start fresh?', 'This clears the answers you gave earlier.', 'Clear and start fresh', () => { state = freshState(); startOwn(); })))]
    : [h('div', { class: 'buttons' }, button(COPY.start, startOwn, 'primary'), button(COPY.sample, loadSample))];
  return [
    band(h('div', { class: 'hero' },
      h('div', {},
        h('p', { class: 'eyebrow' }, COPY.toolName),
        heading(`${COPY.headline[0]} `, h('em', {}, COPY.headline[1])),
        h('p', { class: 'intro' }, COPY.intro), begin,
        h('p', { class: 'quiet' }, COPY.reassurance)),
      scene('first'))),
    body(
      h('section', {},
        h('h2', {}, 'Your whole business on one page'),
        h('p', {}, 'First, 24 quick questions about how your business runs. Then, only if you want to, add your sales numbers and a job you’d love to hand over.'),
        scene('join')),
      h('section', {},
        h('h2', {}, 'What you’ll walk away with'),
        h('ul', { class: 'gains' },
          h('li', {}, icon('D1'), h('div', {}, h('h3', {}, 'One clear first step'), h('p', {}, 'And the reason it comes before everything else.'))),
          h('li', {}, icon('D2'), h('div', {}, h('h3', {}, 'A name and a date'), h('p', {}, 'Who is in charge, and the day you’ll check if it worked.'))),
          h('li', {}, icon('D4'), h('div', {}, h('h3', {}, 'A plan that fits your week'), h('p', {}, 'Even if you only have an hour to spare.')))))),
  ];
}

const freshStart = (): Node[] => [body(
  heading('There’s nothing here yet'),
  h('p', {}, 'This page doesn’t save your answers, so it starts empty when you open or refresh it.'),
  h('div', { class: 'buttons' }, button(COPY.start, startOwn, 'primary'), button(COPY.sample, loadSample)))];

function startScreen(): Node[] {
  const e = state.entry;
  const other = extra('periodName', 'D4', PERIOD_NAME, e.period === 'other');
  return questions({
    step: 1, eyebrow: 'Step 1 of 5 · You', title: 'What do you want from the next 30 days?', intro: 'Five quick questions, so the plan fits you and the business you run.', picture: scene('first'),
    fields: [
      choice('aim', 'D1', AIM, e.aim, (v) => change(() => { e.aim = v as Entry['aim']; e.jobsEntry.goal = JOB_GOAL[v as 'sales']; })),
      checkUi().profileFields(),
      choice('period', 'D4', PERIOD, e.period, (v) => { change(() => { e.period = v as Entry['period']; }); other.hidden = v !== 'other'; }), other,
    ],
    back: state.seen ? '/summary' : '', submit: state.seen ? 'Save and go back' : 'Continue',
    check: () => { const w = startErrors(state.entry); return { aim: w.aim, sells: w.sells, workers: w.workers, preference: w.preference, period: w.period, periodName: w.periodName }; },
    done: () => go(next('/area/1')),
  });
}

/** Asks before typing starts, and offers earlier answers back instead of quietly reusing them. */
function offerScreen(o: { step: number; name: 'money' | 'jobs'; eyebrow: string; title: string; intro: string; picture: HTMLElement; q: { question: string; help: string; options: readonly Choice[] }; mark: string; note?: Part; back: string; skip: Part; wants: () => boolean; used: () => boolean; clear: () => void; first: string; after: string }): Node[] {
  const e = state.entry;
  const again = h('div', { class: 'note' }, h('p', {}, 'You typed some answers here earlier.'),
    h('div', { class: 'buttons' }, button('Use my earlier answers', () => go(o.first), 'primary'), button('Start fresh', () => { change(o.clear); go(o.first); })));
  const show = () => { again.hidden = !(o.wants() && o.used()); submit.hidden = !again.hidden; };
  const submit = h('button', { type: 'submit', class: 'primary' }, 'Continue');
  const view = [
    band(steps(o.step, 0), h('div', { class: 'hero' }, h('div', {}, h('p', { class: 'eyebrow' }, o.eyebrow), heading(o.title), h('p', { class: 'intro' }, o.intro)), o.picture)),
    body(o.note,
      h('form', { novalidate: true, onsubmit: (event: Event) => { event.preventDefault(); if (!showErrors({ [o.name]: ['', 'skip'].includes(e[o.name]) ? 'Please choose one.' : '' })) go(o.wants() ? o.first : next(o.after)); } },
        choice(o.name, o.mark, o.q, e[o.name], (v) => { change(() => { (e as unknown as Record<string, string>)[o.name] = v; }); show(); }),
        again, h('div', { class: 'buttons' }, button('Back', () => go(state.seen ? '/summary' : o.back)), submit)),
      o.skip, warning()),
  ];
  show();
  return view;
}

const moneyOffer = () => offerScreen({
  step: 3, name: 'money', eyebrow: 'Step 3 of 5 · Your sales', title: 'Want to see what better follow-up could be worth?', mark: 'M4', picture: moneyScene('leak'),
  intro: 'This part is up to you. Leaving it out doesn’t change your score.', q: MONEY, back: `/area/${AREAS.length}`,
  note: !state.seen && h('p', { class: 'note' }, h('strong', {}, 'Well done. That was the long part. '), 'Use numbers from the same business you’ve just told us about.'),
  skip: !state.seen && h('p', {}, 'In a hurry? ', h('button', { type: 'button', class: 'link', onclick: () => { change(() => { state.entry.money = 'skip'; state.entry.jobs = 'no'; }); go('/owner'); } }, 'Skip to my plan'), ' You’ll only have two short questions left.'),
  wants: () => wantsMoney(state.entry), used: () => !!state.entry.moneyEntry.unit,
  clear: () => { state.entry.moneyEntry = emptyMoney(); state.entry.guesses = {}; state.money.entry = state.entry.moneyEntry; state.money.currencyText = ''; }, first: '/count', after: '/work',
});
function jobsOffer(): Node[] {
  const preview = assess({ ...state.entry, money: 'skip', jobs: 'no', owner: 'me', time: 'unsure' }, localTimestamp(new Date()));
  const task = suggestedTask(preview.area);
  if (!state.entry.jobsEntry.picked.length) state.jobs.tab = task.group;
  return offerScreen({
    step: 4, name: 'jobs', eyebrow: 'Step 4 of 5 · Your time', title: 'Which job would you love to stop doing?', mark: 'D3', picture: jobScene('repeat'),
    intro: 'Pick a job you repeat, and see how much time you could get back. This part is up to you too.', q: JOBS, back: wantsMoney(state.entry) ? '/change' : '/money',
    note: h('p', { class: 'note' }, h('strong', {}, 'An idea from your answers: '), `“${task.title}”. It’s only a suggestion. You choose.`), skip: null,
    wants: () => state.entry.jobs === 'yes', used: () => state.entry.jobsEntry.picked.length > 0,
    clear: () => { state.entry.jobsEntry = { ...emptyJobs(), goal: JOB_GOAL[state.entry.aim || 'unsure'] }; state.jobs.entry = state.entry.jobsEntry; }, first: '/jobs', after: '/owner',
  });
}

function ownerScreen(): Node[] {
  const e = state.entry;
  const who = extra('ownerName', 'D2', OWNER_NAME, e.owner === 'named');
  return questions({
    step: 5, eyebrow: 'Step 5 of 5 · Your plan', title: 'Who will make it happen?', intro: 'Two last questions. A plan works when one person looks after it, and it fits into their week.', picture: scene('owner'),
    fields: [
      choice('owner', 'D2', OWNER, e.owner, (v) => { change(() => { e.owner = v as Entry['owner']; }); who.hidden = v !== 'named'; }), who,
      choice('time', 'D3', TIME, e.time, (v) => change(() => { e.time = v as Entry['time']; })),
    ],
    back: state.seen ? '/summary' : e.jobs === 'yes' ? (rank(e.jobsEntry).selected ? '/safety' : '/compare') : e.money === 'skip' ? '/money' : '/work',
    submit: 'Check my answers', check: () => ownerErrors(state.entry), done: () => go('/summary'),
  });
}

const answerList = (list: { question: string; answer: string }[]) => h('dl', { class: 'told' }, list.map((a) => h('div', {}, h('dt', {}, a.question), h('dd', {}, a.answer))));
function summaryScreen(): Node[] {
  const e = state.entry;
  const edit = (label: string, path: string) => h('button', { type: 'button', class: 'link', 'aria-label': `Change ${label}`, onclick: () => go(path) }, 'Change');
  const card = (title: string, path: string, ...inside: Part[]) => h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, title), edit(title, path)), inside);
  const { selected } = rank(e.jobsEntry);
  // The check's own cards, folded away: the first holds the three business questions.
  const [business, ...areas] = checkUi().answerCards();
  return [
    band(h('p', { class: 'eyebrow' }, 'Almost there'), heading('Does this look right?'), h('p', { class: 'intro' }, 'Change anything that isn’t right, then see your plan.')),
    body(
      card('What you want', '/start', answerList(aboutAnswers(e))),
      business,
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, 'Your 24 answers')), h('details', {}, h('summary', {}, 'Look at them or change one'), areas)),
      wantsMoney(e)
        ? h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', {}, 'Your sales'), edit('Your sales', '/money')), h('details', {}, h('summary', {}, 'Look at your numbers or change one'), moneyUi().answerCards()))
        : card('Your sales', '/money', h('p', {}, 'Left out for now. That’s fine. Your plan will show you which numbers to find.')),
      e.jobs === 'yes'
        ? card('A job to hand over', '/work', h('p', {}, selected ? `You chose “${findTask(e.jobsEntry, selected).title}”.` : 'None of your jobs is ready to hand over yet.'),
          h('p', {}, h('button', { type: 'button', class: 'link', onclick: () => go('/compare') }, 'Look at your jobs'), selected && h('button', { type: 'button', class: 'link', onclick: () => go('/safety') }, 'Change the safety checks')))
        : card('A job to hand over', '/work', h('p', {}, 'Left out for now. Your plan will suggest one.')),
      card('Who will make it happen', '/owner', answerList(choiceAnswers(e))),
      h('div', { class: 'buttons' }, button('Start again', startAgain), button('Show my plan', generate, 'primary')),
      warning()),
  ];
}

function resultsScreen(r: Result): Node[] {
  const v = buildReport(r, state.planStart);
  const parts: [string, HTMLElement][] = [];
  const part = (name: string, title: string, ...inside: (Part | Part[])[]) => {
    const head = h('h2', { tabindex: '-1' }, title);
    parts.push([name, head]);
    return h('div', { class: 'part' }, head, inside);
  };
  const [, compare, capacity, cases, costs, running] = v.money ? moneySections(v.money, r.money!.derived) : [];
  const [cards, bars, checks, onePage, trial] = v.jobs ? jobsSections(v.jobs, () => go('/safety'), () => go('/plan')) : [];

  /** Day 30 of the plan, unless the visitor picked another day. */
  const reviewDay = () => {
    const start = parseDate(state.planStart);
    return r.entry.review || (start === null ? '' : new Date(start + 29 * 86_400_000).toISOString().slice(0, 10));
  };
  let shown = v.review;
  /** Changes the date wherever it shows, without redrawing the page under the visitor. */
  const showReview = () => {
    const now = buildReport(r, state.planStart).review;
    for (const dd of main.querySelectorAll('dd')) if (dd.textContent === shown) dd.textContent = now;
    shown = now;
  };
  const review = h('input', { type: 'date', id: 'review', min: '2000-01-01', max: '2100-12-31', 'aria-describedby': 'review-error', onchange: () => {
    const ok = parseDate(review.value) !== null;
    reviewError.textContent = ok || !review.value ? '' : 'Please enter a date from 2000 to 2100.';
    if (!ok && review.value) return;
    // Only the date changes, so the plan itself stands.
    state.entry.review = r.entry.review = review.value;
    showReview();
  } });
  const reviewError = h('p', { class: 'error', id: 'review-error' });
  review.value = reviewDay();

  const plan = part('Your 30 days', 'Your 30 days, step by step',
    planSection(() => buildReport(r, state.planStart).plan, state.planStart, (value) => { state.planStart = value; review.value = reviewDay(); showReview(); }, v.planNotes, ''),
    h('section', { class: 'card' }, h('h2', {}, 'Who, when and what to watch'),
      h('dl', { class: 'told' },
        h('div', {}, h('dt', {}, 'Who is in charge'), h('dd', {}, v.owner, h('button', { type: 'button', class: 'link no-print', 'aria-label': 'Change who is in charge', onclick: () => go('/owner') }, 'Change'))),
        h('div', {}, h('dt', {}, 'Number to watch'), h('dd', {}, v.nextMeasure)),
        h('div', {}, h('dt', {}, 'Look at it again on'), h('dd', {}, v.review))),
      h('div', { class: 'field no-print' }, h('label', { for: 'review' }, 'Pick another day to look at it again'), review, reviewError)),
    v.prompt && h('p', { class: 'no-print' }, 'Want ready-made words to start with? ', h('a', { href: v.prompt.href, target: '_blank', rel: 'noopener' }, `Open “${v.prompt.title}”`), '. It’s free, and you don’t need it to finish your plan.'));

  const business = part('Your business', 'How your business runs today',
    h('p', { class: 'fix' }, `${v.check.score.value}. ${v.check.score.band}`), v.check.score.lines.map((l) => h('p', {}, l)),
    areaBars(v.check),
    v.check.strongest && h('section', {}, h('h2', {}, 'What you already do best'), h('p', {}, v.check.strongest)),
    v.check.toVerify.length > 0 && h('section', {}, h('h2', {}, 'Find out about these'), h('p', {}, 'You weren’t sure about them, so we didn’t score them.'), bulletList(v.check.toVerify)),
    v.outside.length > 0 && h('section', {}, h('h2', {}, 'You said these don’t apply'), bulletList(v.outside)));

  const money = part('Your sales', 'What better follow-up could be worth',
    h('p', { class: v.money ? 'fix' : '' }, v.moneyIntro), v.money?.notice && h('p', { class: 'note' }, v.money.notice),
    v.guesses.length > 0 && h('section', {}, h('h2', {}, 'The numbers you guessed'), bulletList(v.guesses)),
    v.sheet.length > 0 && h('dl', { class: 'told' }, v.sheet.map((s) => h('div', {}, h('dt', {}, s.topic), h('dd', {}, h('span', {}, h('strong', {}, s.value), h('br'), s.how))))),
    capacity, cases,
    v.money && h('details', {}, h('summary', {}, 'See all the numbers'), compare, costs, running),
    h('p', { class: 'no-print' }, button(v.money ? 'Change my sales numbers' : 'Add my sales numbers', () => go(v.money ? '/today' : '/money'))));

  const time = part('Your time', 'A job to hand over',
    h('p', { class: v.jobs ? 'fix' : '' }, v.jobsIntro), v.choice && h('p', {}, v.choice), v.jobs?.notices.map((n) => h('p', { class: 'note' }, n)),
    !v.jobs && h('section', { class: 'card' }, h('p', { class: 'eyebrow' }, v.suggestion.group), h('h3', {}, v.suggestion.title), h('p', {}, `You’d get: ${v.suggestion.output.charAt(0).toLowerCase()}${v.suggestion.output.slice(1)}.`), h('p', {}, h('strong', {}, 'What to count: '), v.suggestion.measure)),
    checks, onePage,
    v.jobs && h('details', {}, h('summary', {}, 'See all the job details'), bars, cards, trial),
    h('p', { class: 'no-print' }, button(v.jobs ? 'Change my jobs' : 'Choose a job', () => go(v.jobs ? '/compare' : '/work'))));

  return [
    band(
      h('p', { class: 'eyebrow' }, `Your next 30 days · ${formatCompleted(r.completedAt)}`),
      heading(v.headline), h('p', { class: 'intro' }, v.lead),
      v.numbers.length > 0 && h('ul', { class: 'big-numbers' }, v.numbers.map((n) => h('li', {}, h('strong', {}, n.value), h('span', {}, n.label)))),
      v.separate && h('p', { class: 'quiet' }, v.separate)),
    body(
      h('section', {}, h('h2', {}, 'Why this comes first'), h('p', { class: 'fix' }, v.why), v.over && h('p', {}, v.over)),
      safetyCard({ safety: v.safety }),
      h('section', {}, h('h2', {}, 'Your plan at a glance'), answerList(v.facts.map((f) => ({ question: f.label, answer: f.value }))),
        h('p', { class: 'stop' }, h('strong', {}, 'When to stop: '), COPY.stop)),
      h('section', {}, h('h2', {}, v.steps.length === 1 ? 'What to do' : 'What to do, in order'),
        h('ol', { class: 'priorities' }, v.steps.map((a, i) => h('li', { class: 'card' },
          h('div', { class: 'fix-head' }, h('span', { class: 'number', 'aria-hidden': 'true' }, String(i + 1)), h('h3', {}, a.title), icon(a.icon)),
          h('p', { class: 'fix' }, a.text),
          h('p', {}, h('strong', {}, 'What to count: '), a.measure),
          h('p', { class: 'quiet' }, a.because)))),
        v.stepsNote && h('p', {}, v.stepsNote)),
      h('nav', { class: 'no-print', 'aria-label': 'Parts of your plan' }, h('p', {}, h('strong', {}, 'Want the detail? Jump to:')), h('div', { class: 'tabs jump' },
        parts.map(([name, head]) => button(name, () => { head.scrollIntoView({ block: 'start' }); head.focus({ preventScroll: true }); }, '')))),
      plan, business, money, time,
      h('section', {},
        h('details', {}, h('summary', {}, 'What we assumed'), bulletList(v.assumptions)),
        h('details', {}, h('summary', {}, 'How we worked this out'), bulletList(v.derivation)),
        h('details', {}, h('summary', {}, 'The codes behind this plan'), bulletList(v.codes)),
        h('details', {}, h('summary', {}, 'Your answers'), v.inputs.map((g) => [h('h3', {}, g.title), h('dl', { class: 'answers' }, g.list.map((a) => h('div', {}, h('dt', {}, a.question), h('dd', {}, a.answer))))]))),
      keepSection({
        warning: COPY.refreshWarning, file: `${r.sample ? 'example-' : ''}growth-plan-${r.completedAt.slice(0, 10)}.pdf`,
        pdf: () => buildPdf(r, state.planStart), text: () => reportText(r, state.planStart), mail: mailCard('diagnostic', () => reportText(r, state.planStart), r.sample),
        edit: 'Edit my answers', onedit: () => go('/summary'), onrestart: startAgain,
      }),
    ),
    questionsCard('diagnostic', state.sample),
    invitation({ heading: COPY.inviteHeading, body: COPY.inviteBody, message: COPY.inviteRequest, diy: COPY.diy, paid: COPY.paidStep, sample: state.sample }),
  ];
}

// ---------- routing ----------

const wrong = (o: object) => Object.keys(o).length > 0;
/** The first unfinished step in a chosen part, or nothing. */
function moneyGap(): string | null {
  const m = state.entry.moneyEntry;
  return wrong(setupErrors(m)) ? '/count' : wrong(fieldErrors(m, 'today')) ? '/today' : wrong(fieldErrors(m, 'change')) ? '/change' : null;
}
function jobsGap(): string | null {
  const j = state.entry.jobsEntry;
  if (wrong(jobsErrors(j))) return '/jobs';
  const open = j.picked.findIndex((id) => wrong(jobErrors(j.jobs[id])));
  return open < 0 ? null : `/job/${open + 1}`;
}

let rendered = false;
function render(moved = true): void {
  const path = location.pathname.replace(/\/+$/, '').slice(BASE.length);
  const e = state.entry;
  const area = Number(/^\/area\/([1-6])$/.exec(path)?.[1] ?? 0);
  const job = Number(/^\/job\/([1-3])$/.exec(path)?.[1] ?? 0);
  const complete = (to: string) => { state.money.editing = state.jobs.editing = state.check.editing = false; go(to, true); };
  let screen: Node[];
  const unanswered = missingIds(e.answers);

  if (path === '') screen = landing();
  else if (!state.started) screen = freshStart();
  else if (!state.sample && !known('diagnostic')) screen = detailsScreen('diagnostic', () => render());
  else if (path === '/start') screen = startScreen();
  else if (wrong(startErrors(e))) return go('/start', true);
  else if (area) screen = checkUi().areaScreen(area);
  else if (unanswered.length) return complete(`/area/${AREAS.indexOf(QUESTIONS.find((q) => q.id === unanswered[0])!.area) + 1}`);
  else if (path === '/money') screen = moneyOffer();
  else if (!e.money) return go('/money', true);
  else if (['/count', '/today', '/change'].includes(path) && wantsMoney(e)) {
    const gap = moneyGap();
    const order = ['/count', '/today', '/change'];
    if (gap && order.indexOf(gap) < order.indexOf(path)) return complete(gap);
    screen = path === '/count' ? moneyUi().countScreen() : path === '/today' ? moneyUi().todayScreen() : moneyUi().changeScreen();
  } else if (wantsMoney(e) && !moneyDone(e)) return complete(moneyGap()!);
  else if (path === '/work') screen = jobsOffer();
  else if (!e.jobs) return go('/work', true);
  else if (path === '/jobs' && e.jobs === 'yes') screen = jobsUi().jobsScreen();
  else if (job && e.jobs === 'yes' && job <= e.jobsEntry.picked.length && !wrong(jobsErrors(e.jobsEntry)) && (jobsDone(e) || job <= Number(jobsGap()!.slice(5)))) screen = jobsUi().jobScreen(job - 1);
  else if (e.jobs === 'yes' && !jobsDone(e)) return complete(jobsGap()!);
  else if (path === '/compare' && e.jobs === 'yes') { state.jobs.editing = false; screen = jobsUi().compareScreen(); }
  else if (path === '/safety' && e.jobs === 'yes' && rank(e.jobsEntry).selected) screen = jobsUi().safetyScreen(rank(e.jobsEntry).selected!);
  else if (path === '/owner') screen = ownerScreen();
  else if (wrong(ownerErrors(e))) return go('/owner', true);
  else if (path === '/plan' && e.jobs === 'yes' && rank(e.jobsEntry).selected) screen = jobsUi().planScreen(rank(e.jobsEntry).selected!);
  else if (path === '/results' && state.result) screen = resultsScreen(state.result);
  else if (path === '/summary') { state.seen = true; state.check.editing = state.money.editing = state.jobs.editing = false; screen = summaryScreen(); }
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
