// Prompt library screens and navigation. All state lives in this module's memory:
// answers are never stored or put in the address bar. See ../details.ts for the name and email, and ../mail.ts for emailed results. Copying never runs an AI tool.
import { icon } from '../art.ts';
import { formatCompleted, localTimestamp } from '../dates.ts';
import { detailsScreen, known, showWho } from '../details.ts';
import { mailCard } from '../mail.ts';
import { questionsCard } from '../questions/card.ts';
import { announce, copyText, h } from '../dom.ts';
import { canPrint } from '../pdf.ts';
import { band, body, bulletList, button, confirmThen, heading, invitation, keepSection, planSection, popup, questionCard, radioGroup, setUpPage } from '../ui.ts';
import type { Choice, Part } from '../ui.ts';
import { scene } from './art.ts';
import { CARDS, CATEGORIES, COPY, QUESTIONS, SAFETY, categoryOf, findCard, sampleEntry } from './data.v1.ts';
import type { Card } from './data.v1.ts';
import { MAX_PACK, addToPack, bestMatches, buildPack, emptyEntry, exampleText, fill, openSpaces, ourWords, search, spaces, withSafety, wordsOf } from './model.ts';
import type { Entry, Filter, Result, Side } from './model.ts';
import { buildPdf } from './pdf.ts';
import { buildReport, reportText } from './report.ts';

const BASE = '/prompts';
const noFilter = (): Filter => ({ query: '', category: '', onlySaved: false });
const freshState = () => ({ started: false, sample: false, touched: false, guided: false, filter: noFilter(), saved: new Set<string>(), entry: emptyEntry(), result: null as Result | null, planStart: '' });
let state = freshState();
const main = document.getElementById('main')!;
const hasWork = () => state.started && !state.sample && state.touched;

function go(path: string, replace = false): void {
  history[replace ? 'replaceState' : 'pushState'](null, '', BASE + path);
  render();
}
/** Every change to an answer comes through here, so an old pack can never stay on show. */
function change(apply: (e: Entry) => void): void {
  apply(state.entry);
  state.touched = true;
  if (state.result) announce('You changed something, so your finished pack was cleared. Make it again when you’re ready.');
  state.result = null;
}
function startAgain(): void {
  confirmThen('Start again?', 'This clears everything you typed, your saved prompts and your pack. You can’t get them back.', 'Clear and start again', () => {
    state = freshState();
    go('');
    announce('Everything was cleared.');
  });
}
function loadSample(): void {
  const load = () => { state = { ...freshState(), started: true, sample: true, guided: true, entry: sampleEntry() }; generate(); };
  if (hasWork()) confirmThen('Replace what you typed?', 'The example takes the place of what you have filled in so far.', 'Show the example', load);
  else load();
}
/** Leaves the example behind, so made-up details never become the visitor's own. */
function begin(path: string): void {
  if (state.sample) state = freshState();
  state.started = true;
  go(path);
}
function generate(): void {
  const completedAt = localTimestamp(new Date());
  state.result = buildPack(state.entry, completedAt, state.sample);
  if (!state.planStart) state.planStart = completedAt.slice(0, 10);
  go('/results');
}

// ---------- shared pieces ----------

const steps = (n: number) => h('div', { class: 'progress three', 'aria-hidden': 'true' }, [1, 2, 3].map((i) => h('span', { class: i <= n ? 'done' : '' })));
const warning = () => h('p', { class: 'quiet no-print' }, `Nothing is saved on this page. ${COPY.refreshWarning}`);
const sampleBanner = () => state.sample && h('div', { class: 'sample-banner' }, h('p', { class: 'wrap' },
  h('strong', {}, COPY.sampleLabel), ' ', h('button', { type: 'button', class: 'link no-print', onclick: () => begin('/find') }, 'Use my own details')));
const cautionNote = () => state.entry.risky !== 'no' && h('p', { class: 'note' }, h('strong', {}, 'Stay safe. '), COPY.caution,
  state.entry.risky === '' && ' You haven’t told us if this is private or risky, so we show this to be careful.');
const packLine = () => h('p', { class: 'picked' }, state.entry.picked.length
  ? [`${state.entry.picked.length} of ${MAX_PACK} in your pack. `, h('button', { type: 'button', class: 'link', onclick: () => go('/pack') }, 'Open my pack')]
  : `Your pack is empty. It can hold up to ${MAX_PACK} prompts.`);

/** Redraws the same screen, keeping the visitor's place. */
function redraw(focus: string): void {
  const y = window.scrollY;
  render(false);
  window.scrollTo(0, y);
  document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}

/** Asks first when spaces are still empty. */
function copyCheck(open: string[], text: () => string, status: HTMLElement, label: string, done: string): void {
  const copy = () => void copyText(text(), status, label, done);
  if (!open.length) return copy();
  popup(open.length === 1 ? '1 space is still empty' : `${open.length} spaces are still empty`, (close) => [
    h('p', {}, 'The empty ones stay in square brackets, so you can fill them in later.'),
    bulletList(open),
    h('div', { class: 'buttons' }, button('Go back and fill them in', close, 'primary'), button('Copy it anyway', () => { close(); copy(); })),
  ]);
}
const DONE: Record<Side | 'both', string> = {
  prompt: 'Prompt copied. Now paste it into your AI tool.',
  template: 'Template copied. Paste it where you need it.',
  both: 'Prompt and template copied.',
};
const both = (prompt: string, template: string) => `THE PROMPT\n${prompt}\n\nTHE TEMPLATE\n${template}`;

// ---------- screens ----------

function landing(): Node[] {
  return [
    band(h('div', { class: 'hero' },
      h('div', {},
        h('p', { class: 'eyebrow' }, COPY.toolName),
        heading(`${COPY.headline[0]} `, h('em', {}, COPY.headline[1])),
        h('p', { class: 'intro' }, COPY.intro),
        h('div', { class: 'buttons' }, button(COPY.start, () => begin('/find'), 'primary'), button(COPY.sample, loadSample)),
        h('p', { class: 'quiet' }, COPY.reassurance)),
      scene('blank'))),
    body(
      h('section', {}, h('h2', {}, 'Why AI gives you strange answers'),
        h('p', {}, COPY.whatIsPrompt, ' Leave out the facts, and it may fill the gaps by guessing.'),
        scene('clear')),
      h('section', {}, h('h2', {}, 'What you get'),
        h('ul', { class: 'gains' },
          h('li', {}, icon('S3'), h('div', {}, h('h3', {}, 'A prompt'), h('p', {}, 'Paste it into your AI tool. It writes the first draft for you to check.'))),
          h('li', {}, icon('O1'), h('div', {}, h('h3', {}, 'A template'), h('p', {}, 'Not using AI? Fill in the spaces yourself and you’re done.'))),
          h('li', {}, icon('O2'), h('div', {}, h('h3', {}, 'A pack to keep'), h('p', {}, 'Put up to five together, then save or print them for next time.')))),
        h('div', { class: 'buttons' }, button(COPY.browse, () => begin('/library'))))),
  ];
}

const freshStart = (): Node[] => [body(
  heading('There’s nothing here yet'),
  h('p', {}, 'This page doesn’t save your answers, so it starts empty when you open or refresh it.'),
  h('div', { class: 'buttons' }, button(COPY.start, () => begin('/find'), 'primary'), button(COPY.browse, () => begin('/library'))))];

function findScreen(): Node[] {
  const e = state.entry;
  const choice = (key: 'category' | 'format' | 'often' | 'risky') => {
    const q = QUESTIONS[key];
    return radioGroup(key, [icon(q.icon), h('span', {}, q.question)], q.options as unknown as Choice[], e[key], (v) => change((x) => { x[key] = v; }),
      'help' in q ? h('p', { class: 'example', id: `${key}-example` }, q.help) : undefined);
  };
  const words = h('input', { type: 'text', id: 'words', maxlength: 80, autocomplete: 'off', 'aria-describedby': 'words-help words-error', oninput: () => change((x) => { x.words = words.value; }) });
  words.value = e.words;
  const submit = (event: Event) => { event.preventDefault(); state.guided = true; state.filter = noFilter(); go('/library'); };
  return [
    band(steps(1), h('div', { class: 'hero' }, h('div', {}, h('p', { class: 'eyebrow' }, 'Step 1 of 3: Find it'), heading('Tell us what you need to write'),
      h('p', { class: 'intro' }, 'Five quick questions. Skip any you don’t know.')), scene('find'))),
    body(h('form', { novalidate: true, onsubmit: submit },
      choice('category'), questionCard('words', QUESTIONS.words.icon, QUESTIONS.words.question, QUESTIONS.words.help, words), choice('format'), choice('often'), choice('risky'),
      h('div', { class: 'buttons' }, button('Back', () => go('')), h('button', { type: 'submit', class: 'primary' }, 'Show me the best fit'))),
    warning()),
  ];
}

function libraryScreen(): Node[] {
  const f = state.filter;
  const matches = state.guided ? bestMatches(state.entry) : [];
  const list = h('ul', { class: 'cases' });
  const summary = h('p', { class: 'picked', id: 'found' });
  const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Parts of your business' });
  const query = h('input', { type: 'text', id: 'search', maxlength: 80, autocomplete: 'off', oninput: () => { f.query = query.value; draw(true); } });
  query.value = f.query;

  const cardItem = (c: Card) => {
    const save = h('button', { type: 'button', class: 'link', 'aria-pressed': String(state.saved.has(c.id)), 'aria-label': `Save ${c.title}`, onclick: () => {
      if (!state.saved.delete(c.id)) state.saved.add(c.id);
      state.touched = true;
      if (f.onlySaved) { draw(true); document.getElementById('only-saved')!.focus(); return; }
      const on = state.saved.has(c.id);
      save.setAttribute('aria-pressed', String(on));
      save.textContent = on ? '★ Saved' : '☆ Save';
      label();
    } }, state.saved.has(c.id) ? '★ Saved' : '☆ Save');
    return h('li', { class: 'card lib' }, h('p', { class: 'eyebrow' }, categoryOf(c.category).label), h('h3', {}, c.title), h('p', {}, c.gives),
      h('div', { class: 'foot' }, h('button', { type: 'button', class: 'link', 'aria-label': `Use ${c.title}`, onclick: () => go(`/card/${c.id.toLowerCase()}`) }, 'Use this'), save));
  };
  const saved = h('button', { type: 'button', id: 'only-saved', onclick: () => { f.onlySaved = !f.onlySaved; draw(true); } });
  const label = () => { saved.textContent = `★ My saved ones (${state.saved.size})`; saved.setAttribute('aria-pressed', String(f.onlySaved)); };
  const clear = button('Clear filters', () => { Object.assign(f, noFilter()); query.value = ''; draw(true); query.focus(); });
  const tabButtons = [{ id: '', label: 'All' }, ...CATEGORIES].map((c) => h('button', { type: 'button', onclick: () => { f.category = c.id; draw(true); } }, c.label));
  tabs.append(...tabButtons, saved);

  function draw(tell: boolean): void {
    const found = search(f, state.saved);
    const active = [f.category && categoryOf(f.category).label, f.query.trim() && `“${f.query.trim()}”`, f.onlySaved && 'saved ones'].filter(Boolean);
    summary.textContent = `Showing ${found.length} of ${CARDS.length}.${active.length ? ` Only showing: ${active.join(', ')}.` : ''}`;
    if (tell) announce(summary.textContent);
    clear.hidden = !active.length;
    [{ id: '' }, ...CATEGORIES].forEach((c, i) => tabButtons[i].setAttribute('aria-pressed', String(f.category === c.id)));
    label();
    list.replaceChildren(...found.map(cardItem));
    empty.hidden = found.length > 0;
    empty.textContent = f.onlySaved && !state.saved.size ? 'You haven’t saved any yet. Press “Save” on the ones you like.' : 'Nothing matches that. Try a broader word such as reply, task or sales.';
  }
  const empty = h('p', { class: 'note', id: 'nothing' });
  draw(false);

  return [
    band(steps(1), h('p', { class: 'eyebrow' }, 'Step 1 of 3: Find it'), heading(matches.length ? 'Here’s your best fit' : 'Pick one to start'),
      h('p', { class: 'intro' }, matches.length ? 'Start with the first one, or look through all 24 below.' : 'All 24 are here. Use the words or the buttons to narrow them down.')),
    body(
      matches.length > 0 && h('section', {}, h('ol', { class: 'priorities' }, matches.map((m, i) => h('li', { class: 'card' },
        h('div', { class: 'fix-head' }, h('span', { class: 'number', 'aria-hidden': 'true' }, String(i + 1)), h('h2', { class: 'h3' }, m.card.title)),
        h('p', { class: 'fix' }, m.card.gives),
        h('p', {}, h('strong', {}, 'Why this one? '), `${m.reasons.join('. ')}.`),
        h('button', { type: 'button', class: i ? 'secondary' : 'primary', 'aria-label': `Use this one: ${m.card.title}`, onclick: () => go(`/card/${m.card.id.toLowerCase()}`) }, 'Use this one')))),
      h('p', {}, h('button', { type: 'button', class: 'link', onclick: () => go('/find') }, 'Change my answers'))),
      state.guided && !matches.length && h('p', { class: 'note' }, 'Your answers didn’t point to one prompt, so here they all are. Try a broader word such as reply, task or sales. ',
        h('button', { type: 'button', class: 'link', onclick: () => go('/find') }, 'Change my answers')),
      h('section', {}, h('h2', {}, 'All 24 prompts'),
        h('div', { class: 'field' }, h('label', { for: 'search' }, 'Search by word'), query), tabs, summary, clear, empty, list),
      packLine(),
      h('div', { class: 'buttons' }, button('Back', () => go(state.guided ? '/find' : '')), !state.guided && button('Help me choose', () => go('/find')))),
  ];
}

function cardScreen(c: Card): Node[] {
  const e = state.entry;
  const all = spaces(c);
  const views = {} as Record<Side, HTMLElement>;
  const status = {} as Record<Side | 'both', HTMLElement>;
  for (const k of ['prompt', 'template', 'both'] as const) status[k] = h('div', { id: `status-${k}`, class: 'copy-status' });
  const draw = () => {
    for (const side of ['prompt', 'template'] as const) {
      const edited = e.edits[c.id]?.[side];
      views[side].replaceChildren(...(edited !== undefined ? [edited] : fill(c, side, e.values[c.id]).map((p) => (p.kind === 'fixed' ? p.text : h('span', { class: p.kind }, p.text)))));
    }
  };
  views.prompt = h('p', { class: 'words' });
  views.template = h('p', { class: 'words' });
  draw();

  const editedNote = e.edits[c.id] && h('p', { class: 'note' }, 'You changed these words in your pack. If you type in a space below, we go back to our wording with your new details.');
  const field = (key: string) => {
    const n = all.findIndex((x) => x.key === key);
    const { label, example, side } = all[n];
    const id = `space-${n}`;
    // Pasted messages can be long, so the prompt gets bigger boxes.
    const input = side === 'prompt' ? h('textarea', { id, rows: 2, maxlength: 2000, 'aria-describedby': `${id}-help` }) : h('input', { type: 'text', id, maxlength: 300, autocomplete: 'off', 'aria-describedby': `${id}-help` });
    input.value = e.values[c.id]?.[key] ?? '';
    input.addEventListener('input', () => {
      change((x) => { (x.values[c.id] ??= {})[key] = input.value; delete x.edits[c.id]; });
      if (editedNote) editedNote.hidden = true;
      draw();
    });
    return h('div', { class: 'field' }, h('label', { for: id }, label), h('p', { class: 'hint', id: `${id}-help` }, `For example: ${example}`), input);
  };
  const own = (side: Side) => all.filter((x) => x.side === side).map((x) => field(x.key));
  const shared = all.filter((x) => x.side === 'prompt' && c.template.includes(x.marker)).map((x) => `“${x.label}”`);
  const text = (side: Side) => (side === 'prompt' ? withSafety(wordsOf(e, c.id, 'prompt')) : wordsOf(e, c.id, 'template'));
  const inPack = e.picked.includes(c.id);
  const togglePack = () => {
    if (inPack) change((x) => { x.picked = x.picked.filter((p) => p !== c.id); });
    else {
      if (e.picked.length >= MAX_PACK) {
        return popup('Your pack is full', (close) => [h('p', {}, `A pack holds up to ${MAX_PACK} prompts, so it stays easy to use. Take one out to make room.`),
          h('div', { class: 'buttons' }, button('Open my pack', () => { close(); go('/pack'); }, 'primary'), button('Close', close))]);
      }
      change((x) => { addToPack(x, c.id); });
    }
    redraw('#pack-toggle');
    announce(inPack ? 'Taken out of your pack.' : `Added. ${e.picked.length} of ${MAX_PACK} in your pack.`);
  };
  return [
    band(steps(2), h('div', { class: 'hero' }, h('div', {}, h('p', { class: 'eyebrow' }, `Step 2 of 3: ${categoryOf(c.category).label}`), heading(c.title), h('p', { class: 'intro' }, `You’ll get: ${c.gives.charAt(0).toLowerCase()}${c.gives.slice(1)}.`)), scene('fill'))),
    body(
      cautionNote(), editedNote,
      h('section', {}, h('h2', {}, 'Use it with an AI tool'), h('p', {}, COPY.whatIsPrompt),
        h('div', { class: 'card' }, h('h3', {}, 'Add your details'), own('prompt')),
        h('div', { class: 'card' }, h('h3', {}, 'Your prompt'), h('p', { class: 'quiet' }, h('strong', {}, 'Safety words we always add: '), SAFETY), views.prompt,
          h('div', { class: 'buttons' }, button('Copy the prompt', () => copyCheck(openSpaces(e, c.id, 'prompt'), () => text('prompt'), status.prompt, 'Your prompt', DONE.prompt), 'primary')), status.prompt),
        h('details', {}, h('summary', {}, 'What do I do with it?'), h('ol', {}, ['Copy the prompt.', 'Open your AI tool, such as ChatGPT, Claude or Gemini.', 'Paste it in and press send.', 'Read the answer. Fix anything wrong before you use it.'].map((t) => h('li', {}, t))), h('p', {}, 'Copying doesn’t run AI or send anything. That only happens when you paste it somewhere yourself.'))),
      h('section', {}, h('h2', {}, 'Or write it yourself'), h('p', {}, 'No AI needed. Fill in the spaces and copy.'),
        h('div', { class: 'card' }, h('h3', {}, 'Add your details'), shared.length > 0 && h('p', { class: 'quiet' }, `${shared.join(' and ')} is copied from above.`), own('template')),
        h('div', { class: 'card' }, h('h3', {}, 'Your template'), views.template,
          h('div', { class: 'buttons' }, button('Copy the template', () => copyCheck(openSpaces(e, c.id, 'template'), () => text('template'), status.template, 'Your template', DONE.template))), status.template)),
      h('details', {}, h('summary', {}, 'See it filled in (made-up example)'), h('h3', {}, 'The prompt'), h('p', { class: 'words' }, exampleText(c, 'prompt')), h('h3', {}, 'The template'), h('p', { class: 'words' }, exampleText(c, 'template'))),
      h('section', { class: 'card' }, h('h2', {}, 'Keep it for later'), packLine(),
        h('div', { class: 'buttons' },
          h('button', { type: 'button', id: 'pack-toggle', class: 'secondary', onclick: togglePack }, inPack ? 'Take out of my pack' : 'Add to my pack'),
          button('Copy both', () => copyCheck([...new Set([...openSpaces(e, c.id, 'prompt'), ...openSpaces(e, c.id, 'template')])], () => both(text('prompt'), text('template')), status.both, 'Your prompt and template', DONE.both))), status.both),
      h('div', { class: 'buttons' }, button('Back to the list', () => go('/library'))),
      warning()),
  ];
}

function packScreen(): Node[] {
  const e = state.entry;
  if (!e.picked.length) return [body(heading('Your pack is empty'), h('p', {}, 'Open a prompt you like and press “Add to my pack”.'), h('div', { class: 'buttons' }, button('Show me the prompts', () => go('/library'), 'primary')))];
  const task = h('input', { type: 'text', id: 'task', maxlength: 80, autocomplete: 'off', 'aria-describedby': 'task-help task-error', oninput: () => change((x) => { x.task = task.value; }) });
  task.value = e.task;
  const next = h('textarea', { id: 'next', rows: 2, maxlength: 300, 'aria-describedby': 'next-help next-error', oninput: () => change((x) => { x.next = next.value; }) });
  next.value = e.next;
  const item = (id: string, n: number) => {
    const c = findCard(id)!;
    const left = h('p', { class: 'status wait' });
    const count = () => {
      const open = openSpaces(e, id, 'prompt').length + openSpaces(e, id, 'template').length;
      left.textContent = open ? `${open} ${open === 1 ? 'space' : 'spaces'} left to fill in` : 'Every space is filled in';
      left.classList.toggle('wait', open > 0);
    };
    const area = (side: Side, label: string) => {
      const input = h('textarea', { id: `${id}-${side}`, rows: side === 'prompt' ? 6 : 3, maxlength: 12000, oninput: () => {
        // Clearing the box, or typing our words back, returns to our wording.
        change((x) => { const own = (x.edits[id] ??= {}); if (input.value.trim() && input.value !== ourWords(x, id, side)) own[side] = input.value; else delete own[side]; if (!Object.keys(own).length) delete x.edits[id]; });
        count();
      } });
      input.value = wordsOf(e, id, side);
      return h('div', { class: 'field' }, h('label', { for: input.id }, label), input);
    };
    count();
    return h('li', { class: 'card' }, h('div', { class: 'fix-head' }, h('span', { class: 'number', 'aria-hidden': 'true' }, String(n + 1)), h('h2', { class: 'h3' }, c.title)), left,
      area('prompt', 'The prompt'), area('template', 'The template'),
      h('div', { class: 'foot' },
        h('button', { type: 'button', class: 'link', 'aria-label': `Fill in the spaces: ${c.title}`, onclick: () => go(`/card/${id.toLowerCase()}`) }, 'Fill in the spaces'),
        h('button', { type: 'button', class: 'link', 'aria-label': `Take out ${c.title}`, onclick: () => { change((x) => { x.picked = x.picked.filter((p) => p !== id); }); render(); announce('Taken out of your pack.'); } }, 'Take out')));
  };
  return [
    band(steps(3), h('p', { class: 'eyebrow' }, 'Step 3 of 3: Your pack'), heading('Check your pack before you save it'), h('p', { class: 'intro' }, 'You can change any of the words here. We add the safety words to each prompt for you.')),
    body(h('form', { novalidate: true, onsubmit: (event: Event) => { event.preventDefault(); generate(); } },
      cautionNote(),
      questionCard('task', 'D1', 'What is this pack for?', 'For example, “Answer price questions”. You can skip this.', task),
      h('ol', { class: 'priorities' }, e.picked.map(item)),
      radioGroup('often', [icon(QUESTIONS.often.icon), h('span', {}, QUESTIONS.often.question)], QUESTIONS.often.options as unknown as Choice[], e.often, (v) => change((x) => { x.often = v; })),
      questionCard('next', 'D4', 'What will you do next?', 'One small thing, like “Try the price reply on Monday”. You can skip this.', next),
      h('div', { class: 'buttons' }, button(e.picked.length < MAX_PACK ? 'Add another' : 'Back to the list', () => go('/library')), h('button', { type: 'submit', class: 'primary' }, 'Make my pack'))),
    warning()),
  ];
}

function resultsScreen(r: Result): Node[] {
  const v = buildReport(r, state.planStart);
  const reuse = h('p', {}, v.reuse);
  const words = (id: string, side: Side, label: string, text: string, open: string[]) => {
    const status = h('div', { id: `${id}-${side}-status`, class: 'copy-status no-print' });
    return [h('h3', {}, label), h('p', { class: 'words' }, text),
      h('p', { class: 'no-print' }, h('button', { type: 'button', class: 'secondary', 'aria-label': `Copy ${label.toLowerCase()}: ${findCard(id)!.title}`, onclick: () => copyCheck(open, () => text, status, label, DONE[side]) }, side === 'prompt' ? 'Copy the prompt' : 'Copy the template')), status] as Part[];
  };
  return [
    band(h('p', { class: 'eyebrow' }, `Your pack · ${formatCompleted(r.completedAt)}`), heading(v.headline), h('p', { class: 'intro' }, v.lead),
      h('ul', { class: 'big-numbers' }, v.numbers.map((n) => h('li', {}, h('strong', {}, n.value), h('span', {}, n.label)))),
      v.notices.map((n) => h('p', { class: 'next' }, n))),
    body(
      h('section', {}, h('h2', {}, 'What to do first'), h('ol', { class: 'priorities' }, v.actions.map((a, i) => h('li', { class: 'card' },
        h('div', { class: 'fix-head' }, h('span', { class: 'number', 'aria-hidden': 'true' }, String(i + 1)), h('h3', {}, a.title), icon(a.icon)),
        h('p', { class: 'fix' }, a.text), h('p', {}, h('strong', {}, 'What to count: '), a.measure),
        a.checklist && h('p', { class: 'no-print' }, h('a', { href: '/checklist', target: '_blank', rel: 'noopener' }, 'Open the time back checklist')))))),
      v.next && h('section', { class: 'card' }, h('h2', {}, 'Your own next step'), h('p', { class: 'words' }, v.next)),
      h('section', {}, h('h2', {}, 'Your prompts and templates'),
        v.items.map((i, n) => h('article', { class: 'card pack-item' }, h('p', { class: 'eyebrow' }, `${i.category} · ${i.id}`), h('h2', { class: 'h3' }, i.title),
          i.open && h('p', { class: 'status wait' }, i.open), words(i.id, 'prompt', 'The prompt', i.prompt, r.items[n].open.prompt), words(i.id, 'template', 'The template', i.template, r.items[n].open.template)))),
      v.reply && h('section', {}, h('h2', {}, 'What an AI tool might write back'), h('blockquote', {}, v.reply), h('p', { class: 'quiet' }, 'We made up this reply and its price, to show you the idea.')),
      h('section', { class: 'card' }, h('h2', {}, 'Check before you send'), h('ul', {}, v.checks.map((c) => h('li', {}, h('strong', {}, `${c.topic}. `), c.text)))),
      h('section', {}, h('h2', {}, 'When to use it again'), reuse),
      v.plan.length > 0 && planSection(() => buildReport(r, state.planStart).plan, state.planStart, (value) => { state.planStart = value; reuse.textContent = buildReport(r, value).reuse; }, v.planNotes),
      h('section', {},
        h('details', {}, h('summary', {}, 'What this covers'), bulletList(v.scope)),
        h('details', {}, h('summary', {}, 'What we assumed'), bulletList(v.assumptions)),
        h('details', {}, h('summary', {}, 'How we matched your answers'), bulletList(v.derivation)),
        h('details', {}, h('summary', {}, 'Your answers'), h('dl', { class: 'answers' }, v.inputs.map((a) => h('div', {}, h('dt', {}, a.question), h('dd', {}, a.answer)))))),
      !canPrint(reportText(r, state.planStart)) && h('p', { class: 'note no-print' }, 'Some letters or emojis you typed can’t go in the saved PDF. They will show as “?”. Use Print or Copy to keep them.'),
      keepSection({
        warning: COPY.refreshWarning, file: `${r.sample ? 'example-' : ''}my-prompts-${r.completedAt.slice(0, 10)}.pdf`,
        pdf: () => buildPdf(r, state.planStart), text: () => reportText(r, state.planStart), mail: mailCard('prompts', () => reportText(r, state.planStart), r.sample),
        edit: 'Edit my answers', onedit: () => go('/pack'), onrestart: startAgain,
      }),
      h('p', { class: 'no-print' }, 'Not sure what to fix first? ', h('a', { href: '/assessment', target: '_blank', rel: 'noopener' }, 'Try the free business check'),
        '. Losing customers who asked? ', h('a', { href: '/calculator', target: '_blank', rel: 'noopener' }, 'See what follow-up could be worth'),
        '. Want one plan for all of it? ', h('a', { href: '/diagnostic', target: '_blank', rel: 'noopener' }, 'Build my 30-day plan'), '. Not sure your offer is clear? ', h('a', { href: '/offer', target: '_blank', rel: 'noopener' }, 'Build a better one'), '.')),
    questionsCard('prompts', state.sample),
    invitation({ heading: COPY.inviteHeading, body: COPY.inviteBody, message: COPY.inviteRequest, diy: COPY.diy, paid: COPY.paidStep, sample: state.sample }),
  ];
}

// ---------- routing ----------

let rendered = false;
function render(moved = true): void {
  const path = location.pathname.replace(/\/+$/, '').slice(BASE.length);
  const chosen = findCard((/^\/card\/(p\d\d)$/.exec(path)?.[1] ?? '').toUpperCase());
  let screen: Node[];
  if (path === '') screen = landing();
  else if (!state.sample && !known('prompts')) screen = detailsScreen('prompts', () => render());
  // The library is the same for everyone, so a direct link to it works.
  else if (path === '/find' || path === '/library' || chosen) {
    state.started = true;
    screen = chosen ? cardScreen(chosen) : path === '/find' ? findScreen() : libraryScreen();
  } else if (!state.started) screen = freshStart();
  else if (path === '/results' && state.result) screen = resultsScreen(state.result);
  else if (path === '/pack') screen = packScreen();
  else return go(path === '/results' ? '/pack' : '/library', true);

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
