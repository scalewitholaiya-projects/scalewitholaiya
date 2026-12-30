// The offer builder's screens and navigation. All state lives in this module's
// memory: nothing is stored, put in the address bar or sent.
import { icon } from '../art.ts';
import { formatCompleted, localTimestamp } from '../dates.ts';
import { detailsScreen, known, showWho } from '../details.ts';
import { mailCard } from '../mail.ts';
import { questionsCard } from '../questions/card.ts';
import { announce, copyText, h, saveFile } from '../dom.ts';
import { band, body, bulletList, button, confirmThen, heading, invitation, popup, radioGroup, setUpPage, showErrors } from '../ui.ts';
import type { Part } from '../ui.ts';
import { scene } from './art.ts';
import type { Flag } from './core.ts';
import { CHECKS, COPY, EXPRESS, FINAL_FIELDS, HELP, LEVER_NAMES, MODULES, MOMENTS, SCREENS, STALL_ADVICE, STALLS, YES_SAYS, findModule, inviteRequest, showcase } from './data.v1.ts';
import type { Field, Module, Row, V } from './data.v1.ts';
import { angles, copyTips, gains, nudge, refresh } from './engine.ts';
import { guessNiches, guessTrade } from './trades.v1.ts';
import { chooseScreen, quickScreen, trueScreen } from './quickviews.ts';
import type { Ctx } from './quickviews.ts';
import { alternatives, quickGap } from './quick.ts';
import { LEVELS, buildRoadmap, levelOf } from './roadmap.ts';
import { extract, hasPrivate, removePrivate } from './extract.ts';
import type { Found } from './extract.ts';
import { fieldView } from './fields.ts';
import { allText, kit, otherVersion } from './kit.ts';
import { lintLine, numbersIn } from './lint.ts';
import { MUST_HAVE, afterChange, barWords, dateWords, draft, emptyEntry, exportJson, expressDone, fieldError, flagsBefore, flagsNow, helpKey, importJson, moduleErrors, nameIdeas, openChecks, overall, plays, priceRoom, safeOffer, screenErrors, shownFields, sortFixes, val, vals, weakest, whatNext } from './model.ts';
import type { Draft, Entry, Line, Next, YesNo } from './model.ts';
import { canPrint, fileName, offerPdf, privatePdf, roadmapPdf } from './pdf.ts';
import type { Paper } from './pdf.ts';
import { buildReport, funnelView, levelView, marketView, moneyView, nameOf, reportText, testView } from './report.ts';
import type { Section } from './report.ts';
import { afterYes, firstFive, firstLines, notSure, wordCheck } from './voice.ts';
import type { Move } from './voice.ts';

const BASE = '/offer';
const freshState = () => ({
  started: false, sample: false, touched: false, entry: emptyEntry(),
  /** Where a visitor goes back to after changing one answer. */
  back: '', notice: '', editing: '', paper: 'A4' as Paper, withPrice: false, checked: false,
  /** Kept on this page only, to see how long people take. */
  time: { start: 0, draft: 0, pdf: 0 },
  /** Answers we've already asked more about once. */
  nudged: [] as string[],
  /** Which three ready-made offers are showing. */
  page: 0,
});
let state = freshState();
const main = document.getElementById('main')!;
const hasWork = () => state.started && !state.sample && state.touched;
const now = () => localTimestamp(new Date());
const today = () => now().slice(0, 10);
const current = () => draft(state.entry, now());

function go(path: string, replace = false): void {
  history[replace ? 'replaceState' : 'pushState'](null, '', BASE + path);
  render();
}
/** Turns "refine/costs", "buyer" or "preview" into an address. */
const address = (to: string) => { const n = SCREENS.findIndex((s) => s.id === to); return n < 0 ? `/${to}` : `/build/${n + 1}`; };
const visit = (to: string, back = '') => { state.back = back; go(address(to)); };

/** Every change comes through here, so an old "yes" can never cover new words. */
function change(apply: () => void, message = ''): void {
  const agreed = state.entry.approved;
  apply();
  state.touched = true;
  const lapsed = agreed && current().signature !== agreed;
  if (lapsed) { state.entry.approved = state.entry.approvedB = ''; state.checked = false; }
  const say = [message, lapsed && 'Your offer changed, so please check it and say yes again before you share it.'].filter(Boolean).join(' ');
  if (say) { state.notice = say; announce(say); }
}
function redraw(focus: string): void {
  const y = window.scrollY;
  render(false);
  window.scrollTo(0, y);
  document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}

function begin(): void {
  if (state.sample || !state.started) state = freshState();
  state.started = true;
  state.time.start = performance.now();
}
const startLong = () => { begin(); go('/build/1'); };
/** Two short ways in: for people with no offer yet, and for people who are already paid. */
const startQuick = (route: 'new' | 'own') => { begin(); state.entry.a.route = route; go('/quick/1'); };
const startOwn = () => { state = freshState(); go(''); };
const isQuick = () => !!state.entry.a.route;
/** Where someone picks up again. */
const resume = () => { const gap = isQuick() ? quickGap(state.entry.a) : 0; go(gap ? (gap < 5 ? `/quick/${gap}` : gap === 5 ? '/choose' : '/true') : isQuick() ? '/preview' : expressDone(state.entry) ? '/draft' : '/build/1'); };
const startCheck = () => { begin(); go('/review'); };
function guarded(title: string, yes: string, action: () => void): void {
  if (hasWork()) confirmThen(title, 'This takes the place of what you’ve filled in so far.', yes, action); else action();
}
function loadSample(): void {
  guarded('Replace your answers?', 'Show the example', () => {
    state = { ...freshState(), started: true, sample: true };
    Object.assign(state.entry, showcase());
    state.entry.approved = current().signature;
    go('/preview');
  });
}
function startAgain(): void {
  confirmThen('Start again?', 'This clears all your answers and your offer. You can’t get them back unless you saved your draft.', 'Clear and start again', () => { state = freshState(); go(''); announce('Your answers were cleared.'); });
}
function openDraft(): void {
  const input = h('input', { type: 'file', accept: '.json,application/json', id: 'draft-file', 'aria-describedby': 'draft-error', onchange: async () => {
    const file = input.files?.[0];
    if (!file) return;
    const read = file.size > 500_000 ? { error: 'This file is too big to be a draft from this page.' } : importJson(await file.text());
    if ('error' in read) { error.textContent = read.error; return; }
    document.querySelector('dialog')?.close();
    guarded('Replace your answers?', 'Open the draft', () => {
      state = { ...freshState(), started: true, touched: true, entry: read.entry };
      state.time.start = performance.now();
      state.notice = `Your draft is open. Check it and say yes again before you share it.${read.ignored ? ` We left out ${read.ignored} ${read.ignored === 1 ? 'thing' : 'things'} we didn’t recognise.` : ''}`;
      resume();
    });
  } });
  const error = h('p', { class: 'error', id: 'draft-error', role: 'alert' });
  popup('Open a saved draft', (close) => [h('div', { class: 'field' }, h('label', { for: 'draft-file' }, 'Choose the draft file you saved from this page'), input, error), h('p', { class: 'quiet' }, 'It opens on this page only. Nothing is uploaded.'), h('div', { class: 'buttons' }, button('Close', close))]);
}
const saveDraft = () => popup('Save your draft to finish later', (close) => [
  h('p', {}, 'This saves a small file on your device. Open it here again whenever you like.'),
  h('p', { class: 'note' }, 'It holds everything you typed, including your costs and private notes. Don’t send it to customers.'),
  h('div', { class: 'buttons' }, button('Cancel', close), button('Save my draft', () => { saveFile(exportJson(state.entry, now()), 'application/json', `offer-draft-${today()}.json`); close(); announce('Your draft is saving.'); }, 'primary'))]);

// ---------- shared pieces ----------

const steps = (n: number, of: number) => h('div', { class: `progress ${of === 4 ? 'four' : 'eight'}`, 'aria-hidden': 'true' }, Array.from({ length: of }, (_, i) => h('span', { class: i < n ? 'done' : '' })));
const warning = () => h('p', { class: 'quiet no-print' }, `Nothing is saved on this page. ${COPY.refreshWarning} `, !state.sample && h('button', { type: 'button', class: 'link', onclick: saveDraft }, 'Save my draft for later'));
const link = (label: string, onclick: () => void, name?: string) => h('button', { type: 'button', class: 'link', 'aria-label': name, onclick }, label);
const sampleBanner = () => state.sample && h('div', { class: 'sample-banner no-print' }, h('p', { class: 'wrap' }, h('strong', {}, COPY.sampleLabel), ' ', link('Use my own business', startOwn)));
const hero = (eyebrow: string, title: string, intro: string, picture: string, top?: Part) => band(top, h('div', { class: 'hero' }, h('div', {}, h('p', { class: 'eyebrow' }, eyebrow), heading(title), h('p', { class: 'intro' }, intro)), scene(picture)));
const plainBand = (eyebrow: string, title: string, intro: string) => band(h('p', { class: 'eyebrow' }, eyebrow), heading(title), h('p', { class: 'intro' }, intro));

let lastBars: Record<string, number> = {};
/** Solid for a clear yes, light for "not answered yet", dotted for "if you do this". */
function bars(flags: Flag[], o: { id: string; dotted?: string } = { id: 'now' }): HTMLElement {
  return h('ul', { class: 'bars strength' }, barWords(flags).map((b) => {
    const solid = h('span', { class: 'solid' }), light = h('span', { class: 'light' }), dots = h('span', { class: 'dots' }), key = `${o.id}-${b.lever}`;
    solid.style.width = `${lastBars[key] ?? 0}%`;
    requestAnimationFrame(() => { solid.style.width = `${b.low}%`; });
    lastBars[key] = b.low;
    light.style.width = `${b.high}%`;
    const more = o.dotted === b.lever && b.low < 100;
    if (more) { dots.style.left = `${b.low}%`; dots.style.width = '25%'; }
    return h('li', {}, h('div', { class: 'bar-label' }, h('strong', {}, b.name), h('span', { class: 'value' }, b.low === b.high ? `${b.low} out of 100` : `${b.low} to ${b.high} out of 100`)),
      h('div', { class: 'bar', role: 'img', 'aria-label': `${b.name}: ${b.words}.${more ? ' It could go up if you do the next step.' : ''}` }, light, solid, more && dots),
      h('p', { class: 'quiet' }, b.means, b.open > 0 && ` ${b.open} ${b.open === 1 ? 'check' : 'checks'} not answered yet.`));
  }));
}
const legend = (dotted: boolean) => h('p', { class: 'quiet legend' }, h('span', { class: 'key solid' }), 'Clear yes ', h('span', { class: 'key light' }), 'Not answered yet ', dotted && [h('span', { class: 'key dots' }), 'If you do the next step']);

const questionsWord = (n: number) => `About ${n} ${n === 1 ? 'question' : 'questions'}`;
function strengthSection(d: Draft, back: string): HTMLElement {
  const e = state.entry, flags = flagsNow(e, d), next = whatNext(e, d), before = flagsBefore(e), lever = weakest(flags, val(e.a, 'q10') || null), all = overall(flags);
  const fixAt = (n: Next) => () => visit(n.go, back);
  const moves = plays(e, flags), open = openChecks(e, d);
  return h('section', { id: 'strength' }, h('h2', {}, 'How strong is your offer?'),
    before.some((f) => f !== null) ? h('div', { class: 'pair' }, h('div', {}, h('h3', {}, 'Before'), bars(before, { id: 'before' })), h('div', {}, h('h3', {}, 'Now'), bars(flags, { id: 'now', dotted: lever }))) : bars(flags, { id: 'now', dotted: lever }),
    legend(true), all && h('p', { class: 'fix' }, all), h('p', { class: 'quiet' }, COPY.caption),
    h('div', { class: 'card fix-next' }, h('p', { class: 'eyebrow' }, 'Fix this next'), h('h3', {}, next.now.title), h('p', {}, next.now.why), h('div', { class: 'buttons' }, button('Do this now', fixAt(next.now), 'primary'), h('span', { class: 'quiet' }, questionsWord(next.now.questions)))),
    next.later.length > 0 && h('details', {}, h('summary', {}, 'What to do after that'), h('ul', {}, next.later.map((n) => h('li', {}, n.title, ' ', link('Open', fixAt(n), `Open: ${n.title}`))))),
    moves.length > 0 && h('details', {}, h('summary', {}, `Ways to lift “${LEVER_NAMES[lever].name}”`), h('ul', { class: 'cases plays' }, moves.map((p) => h('li', { class: 'card' }, h('h3', {}, p.title), h('p', {}, p.how), h('p', {}, h('strong', {}, 'Check first: '), p.first), link('Do this', () => visit(p.go, back), `Do this: ${p.title}`)))), h('p', { class: 'quiet' }, 'These are only ideas. Nothing changes on your offer until you answer.')),
    open.length > 0 && h('details', { id: 'own-checks' }, h('summary', {}, `Answer ${open.length === 1 ? 'the open check' : `${open.length} open checks`} yourself`), open.map((c) => yesNo(`own-${c.id}`, c.ask, e.own[c.id], (v) => { change(() => setOr(e.own, c.id, v)); redrawChecks(); }))));
}
/** Keeps the list open and the visitor's place while the bars move. */
function redrawChecks(): void {
  const focus = document.activeElement as HTMLInputElement | null, find = focus?.name ? `input[name="${focus.name}"][value="${focus.value}"]` : 'h1';
  const y = window.scrollY;
  render(false);
  const list = document.querySelector<HTMLDetailsElement>('#own-checks');
  if (list) list.open = true;
  window.scrollTo(0, y);
  (document.querySelector<HTMLElement>(find) ?? document.querySelector<HTMLElement>('#own-checks summary') ?? main).focus({ preventScroll: true });
}
const setOr = (to: Record<string, YesNo>, id: string, v: string) => { if (v === 'yes' || v === 'no') to[id] = v; else delete to[id]; };
const yesNo = (name: string, ask: string, value: string | undefined, pick: (v: string) => void) => radioGroup(name, [h('span', {}, ask)], [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: '', label: 'I’m not sure' }], value ?? '', pick);

// ---------- the offer itself ----------

const PARTS: [string, string[]][] = [
  ['', ['sellerDisplayName', 'title', 'buyerLine', 'headline', 'benefit', 'madeFor']], ['What you get', ['included']], ['How it works', ['howItWorks']], ['How we make it easy', ['ease']], ['When it happens', ['firstMilestone', 'completion', 'acceptanceTest']], ['What we need from you', ['buyerDuties']],
  ['See for yourself', ['unseen', 'approvedProof', 'honest']], ['Price', ['priceOrQuote', 'payment', 'excluded']], ['Bonuses', ['approvedExtras']], ['Our promise to you', ['approvedRemedy']], ['Other options', ['levels']], ['Good to know', ['approvedConstraint', 'validity']], ['What to do next', ['nextStep']],
];
const NAMES: Record<string, string> = { sellerDisplayName: 'your business name', title: 'the title', buyerLine: 'the line about their day', madeFor: 'who you made it for', unseen: 'what they never see', honest: 'when not to buy', headline: 'the first line', benefit: 'what they can do', priceOrQuote: 'the price', payment: 'when they pay', excluded: 'what’s not included', nextStep: 'the next step' };
function offerCard(d: Draft, edit: boolean): HTMLElement {
  const show = (l: Line): Part => {
    const problems = d.issues.filter((i) => i.slot === l.slot), name = NAMES[l.slot] ?? `“${l.made.slice(0, 40)}”`;
    if (edit && state.editing === l.slot) return editor(l);
    const words = l.slot === 'title' ? h('p', { class: 'offer-title' }, l.text) : h('p', { class: `line ${l.slot.split('.')[0]}` }, l.text || h('em', {}, 'Taken out'));
    return h('div', { class: `offer-line${l.text ? '' : ' gone no-print'}` }, words, edit && link('Change', () => { state.editing = l.slot; redraw('#line-text'); }, `Change ${name}`),
      problems.map((p) => h('div', { class: 'problem no-print', role: 'group', 'aria-label': 'Problem with this line' }, h('p', {}, h('strong', {}, 'This line can’t go out yet. '), p.why, ' ', p.fix),
        !l.edited && !edit ? link('Fix it', () => go('/preview')) : null, p.go && link(p.go === 'remedy' ? 'Write the promise properly' : p.go === 'deadline' ? 'Record the real limit' : 'Add the real proof', () => visit(`refine/${p.go}`, '/preview')),
        l.edited && link('Go back to our words', () => { change(() => { delete state.entry.edits[l.slot]; }); redraw('h1'); }))));
  };
  return h('article', { class: `offer${d.clean ? '' : ' draft'}`, 'aria-label': 'Your offer' }, !d.clean && h('p', { class: 'draft-mark' }, 'DRAFT'),
    PARTS.map(([title, slots]) => { const lines = d.lines.filter((l) => slots.includes(l.slot.split('.')[0]) && (edit || l.text)).sort((x, y) => slots.indexOf(x.slot.split('.')[0]) - slots.indexOf(y.slot.split('.')[0])); return lines.length > 0 && h('div', { class: `offer-part${lines.some((l) => l.text) ? '' : ' no-print'}` }, title && h('h3', {}, title), lines.map(show)); }));
}
/** Shows the answer behind every line, so nothing on the page is a mystery. */
const SOURCE: Record<string, string> = { unseen: 'trust', honest: 'trust', ease: 'speed', title: 'refine/name', buyerLine: 'buyer', madeFor: 'buyer', headline: 'change', benefit: 'change', acceptanceTest: 'change', included: 'price', priceOrQuote: 'price', howItWorks: 'trust', firstMilestone: 'speed', completion: 'speed', buyerDuties: 'speed', excluded: 'limits', payment: 'limits', nextStep: 'limits', approvedProof: 'refine/proof', approvedExtras: 'refine/extras', approvedRemedy: 'refine/remedy', levels: 'refine/levels', approvedConstraint: 'refine/deadline' };
/** Lines we built together point to the step that made them. */
const QUICK_SOURCE: Record<string, string> = { title: 'choose', headline: 'choose', benefit: 'choose', buyerLine: 'quick/3', madeFor: 'quick/2', included: 'true', approvedExtras: 'true', approvedRemedy: 'true', ease: 'true', payment: 'true', nextStep: 'true', sellerDisplayName: 'true', priceOrQuote: 'quick/4', completion: 'quick/4' };
const QUICK_NAME: Record<string, string> = { choose: 'Which one would you be proud to send?', true: 'Is this true for you?', 'quick/2': 'Who do you most like helping?', 'quick/3': 'What have you heard them say?', 'quick/4': 'Your price' };
function sourceOf(l: Line): string {
  if (isQuick() && !state.entry.lists.proof?.length && QUICK_SOURCE[l.slot.split('.')[0]]) return QUICK_SOURCE[l.slot.split('.')[0]];
  const a = state.entry.a, slot = l.slot.split('.')[0], own = ['item1', 'item2', 'item3'].filter((k) => val(a, k)).length;
  if (slot === 'title' && state.entry.done.includes('name')) return 'name';
  if (slot === 'title' && !val(a, 'title')) return 'sell';
  if (slot === 'headline' && / without |No more /.test(l.made)) return 'problems';
  if (slot === 'included' && Number(l.slot.split('.')[1]) >= own) return 'ideas';
  if (slot === 'approvedExtras' && l.made.startsWith('Bonus:')) return 'boost';
  if (slot === 'approvedRemedy' && val(a, 'pledgeOk')) return 'boost';
  if (slot === 'approvedConstraint' && state.entry.done.includes('boost')) return 'boost';
  if (slot === 'approvedProof' && !(state.entry.lists.proof ?? []).length) return 'trust';
  if (slot === 'completion' && a.kindOf === 'product') return 'sell';
  return SOURCE[slot];
}
function whereFrom(d: Draft): Part {
  const e = state.entry;
  const why = (l: Line) => {
    if (l.edited) return 'You changed these words yourself.';
    if (l.slot === 'headline' && Object.values(MOMENTS).includes(l.text)) return 'We suggested this, and you said yes.';
    if (l.slot.startsWith('approvedExtras') && e.a.ideaUse === 'yes' && !d.costs.extras.some((x) => x.fits)) return 'We suggested this, and you said you do it.';
    const go = sourceOf(l);
    if (go in QUICK_NAME) return `${['choose', 'quick/3'].includes(go) ? 'We wrote it from' : 'Your answer in'} “${QUICK_NAME[go]}”`;
    return go ? `Your answer in “${(go.startsWith('refine/') ? findModule(go.slice(7)) : SCREENS.find((s) => s.id === go))!.title}”` : 'Your answer on this page.';
  };
  return [
    h('details', { id: 'sources' }, h('summary', {}, 'Where each line came from'), h('dl', { class: 'told' }, d.lines.filter((l) => l.text).map((l) => { const go = sourceOf(l); return h('div', {}, h('dt', {}, l.text), h('dd', {}, why(l), ' ', go && link('Change', () => visit(go, '/preview'), `Change the answer behind: ${l.text.slice(0, 50)}`))); }))),
    e.original.trim() && h('details', { id: 'compare' }, h('summary', {}, 'Your old words, and your new ones'), h('div', { class: 'pair' }, h('div', {}, h('h3', {}, 'Before'), h('p', { class: 'words' }, e.original)), h('div', {}, h('h3', {}, 'Now'), h('p', { class: 'words' }, [d.pub.title, d.pub.buyerLine, d.pub.headline, d.pub.benefit, d.pub.priceOrQuote, d.pub.nextStep].filter(Boolean).join('\n'))))),
  ];
}
function editor(l: Line): HTMLElement {
  const box = h('textarea', { id: 'line-text', rows: 3, maxlength: 600 });
  box.value = l.text;
  const done = () => { state.editing = ''; redraw('.offer .link'); };
  const save = (text: string) => { change(() => { const t = text.replace(/\s+/g, ' ').trim(); if (t === l.made) delete state.entry.edits[l.slot]; else state.entry.edits[l.slot] = { from: l.made, text: t }; }); done(); };
  const ideas = alternatives(l.slot, state.entry.a, l.text);
  return h('div', { class: 'field editing' }, h('label', { for: 'line-text' }, 'Change these words'), box, ideas.length > 0 && h('div', {}, h('p', { class: 'hint' }, 'Or tap one of ours.'), h('div', { class: 'tabs chips suggest' }, ideas.map((t) => h('button', { type: 'button', class: 'chip', onclick: () => { box.value = t; box.focus(); } }, t)))), h('div', { class: 'buttons' }, button('Save these words', () => save(box.value), 'primary'), l.edited && button('Go back to our words', () => save(l.made)), !MUST_HAVE.includes(l.slot) && button('Take this line out', () => save('')), button('Cancel', done)));
}

function saveOffer(d: Draft, status: HTMLElement): void {
  try {
    const bytes = offerPdf(d.clean ? d.pub : safeOffer(d), { paper: state.paper, clean: d.clean, issued: dateWords(today()) });
    saveFile(bytes, 'application/pdf', `${d.clean ? '' : 'draft-'}${fileName(d.pub.title, today())}`);
    if (!state.time.pdf) state.time.pdf = performance.now();
    const words = d.clean ? 'Your offer is saving as a PDF. Look in your Downloads folder.' : 'Your draft is saving as a PDF, marked DRAFT on every page. Look in your Downloads folder.';
    status.replaceChildren(h('p', {}, words, d.issues.length ? ' Lines with a problem were left out or put back to our words.' : '', canPrint(d.lines.map((l) => l.text).join(' ')) ? '' : ' Some letters can’t be shown in the PDF. Use Print instead for those.'));
    announce(words);
  } catch {
    status.replaceChildren(h('p', { class: 'error' }, 'The PDF didn’t work this time. Your answers are safe. Try again, or use Print and choose “Save as PDF”.'));
  }
}
const paperPick = () => { const pick = h('select', { id: 'paper', onchange: () => { state.paper = pick.value as Paper; } }, h('option', { value: 'A4' }, 'A4 (most countries)'), h('option', { value: 'Letter' }, 'US Letter')); pick.value = state.paper; return h('div', { class: 'field' }, h('label', { for: 'paper' }, 'Paper size'), pick); };

// ---------- screens ----------

const route = (title: string, text: string, onclick: () => void) => h('button', { type: 'button', class: 'route', onclick }, h('strong', {}, title), h('span', {}, text));
function landing(): Node[] {
  const more = h('div', { class: 'more-ways' }, link('Check an offer I already use', () => guarded('Start with an offer you already use?', 'Start', () => { state = freshState(); startCheck(); })), link('Open a saved draft', openDraft));
  const first = hasWork()
    ? [h('p', {}, 'You’ve already started an offer on this page.'), h('div', { class: 'buttons' }, button('Carry on with my offer', resume, 'primary'), button('Start fresh', () => confirmThen('Start fresh?', 'This clears the answers you gave earlier.', 'Clear and start fresh', startOwn)))]
    : [h('div', { class: 'routes' }, route('I don’t have an offer yet', 'You do something well, but you’re not sure how to sell it.', () => startQuick('new')), route('People already pay me', 'You want more of them to say yes, at a price that’s fair to you.', () => startQuick('own'))), h('div', { class: 'more-ways' }, link('See an example first', loadSample), link('Use the long version', startLong))];
  return [
    band(h('div', { class: 'hero' }, h('div', {}, h('p', { class: 'eyebrow' }, COPY.toolName), heading(`${COPY.headline[0]} `, h('em', {}, COPY.headline[1])), h('p', { class: 'intro' }, COPY.intro), first, more, h('p', { class: 'quiet' }, COPY.reassurance)), scene('first'))),
    body(
      h('section', {}, h('h2', {}, 'What’s an offer?'), h('p', {}, COPY.whatIsOffer), h('p', {}, 'Most offers list what the business does. Good ones show what gets better for the customer. This helps you build the second kind. We don’t just tidy your words. We look for what hurts, find ways to fix it, keep the ideas they’d love, and only say what’s true.')),
      h('section', {}, h('h2', {}, 'What you’ll walk away with'), h('ul', { class: 'gains' }, ([['D1', 'A new promise and name', 'Built from what your customers are tired of, not from what you do.'], ['O1', 'An offer ready to send', 'A PDF with what they get, bonuses, a fair promise and your price.'], ['M1', 'Words to send', 'WhatsApp messages, emails, a full sales page, first lines to choose from, and what to say when someone isn’t sure.']] as const).map(([i, t, p]) => h('li', {}, icon(i), h('div', {}, h('h3', {}, t), h('p', {}, p))))))),
  ];
}
const freshStart = (): Node[] => [body(heading('There’s nothing here yet'), h('p', {}, 'This page doesn’t save your answers, so it starts empty when you open or refresh it.'), h('div', { class: 'buttons' }, button('Build my offer', startOwn, 'primary'), button('Use the long version', startLong), button('Open a saved draft', openDraft), button('See an example first', loadSample)))];

/** What decides which questions show. The screen is redrawn only when this changes. */
const shape = (fields: Field[], a: Row) => JSON.stringify([shownFields(fields, a).map((f) => [f.id, f.parts?.filter((p) => p.show?.(a) ?? true).map((p) => p.id)]), fields.some((f) => f.kind === 'duties') && vals(a, 'q13').map((d) => [a[`duty-${d}`], a[`dutyIn-${d}`]]), fields.some((f) => f.kind === 'personal') && a.q07, fields.some((f) => f.kind === 'idea') && a.q10, fields.some((f) => f.suggest) && [a.trade, a.kind]]);
function setter(fields: Field[], a: Row, row = '') {
  return (id: string, v: V) => {
    const was = shape(fields, a), old = a[id];
    let message = '';
    const focus = (document.activeElement as HTMLInputElement | null), find = focus?.type === 'radio' || focus?.type === 'checkbox' ? `input[name="${focus.name}"][value="${focus.value}"]` : focus?.id ? `[id="${focus.id}"]` : 'h1';
    change(() => {
      a[id] = v;
      if (row) return;
      message = afterChange(state.entry, id);
      if (id === 'q07' && !val(a, 'personal')) a.personal = MOMENTS[v as string] ?? '';
    });
    if (message && old !== v) { state.notice = message; announce(message); }
    if (shape(fields, a) !== was) redraw(find);
  };
}

function useFound(f: Found): void {
  const a = state.entry.a, on = Object.entries(f.set).every(([k, v]) => a[k] === v), find = `[data-found="${f.id}"]`;
  const apply = () => { change(() => { if (on) for (const k of Object.keys(f.set)) delete a[k]; else Object.assign(a, f.set); }); redraw(find); };
  // Two different answers: the visitor decides which one is right.
  const clash = on ? undefined : Object.entries(f.set).find(([k, v]) => val(a, k) && val(a, k) !== v && !['q16', 'q12'].includes(k));
  if (!clash || extract(val(a, 'q01')).some((x) => x.group && x.group === f.group && x.set[clash[0]] === a[clash[0]])) return apply();
  popup('Which one is right?', (close) => [h('p', {}, `You answered “${val(a, clash[0])}”. Your pasted words say “${clash[1]}”.`), h('div', { class: 'buttons' }, button(`Keep “${val(a, clash[0])}”`, close), button(`Use “${clash[1]}”`, () => { close(); apply(); }, 'primary'))]);
}
/** The kind of business the words sound like. Only a suggestion until it's tapped. */
const tradeChip = (text: string): Found[] => { const n = guessNiches(text)[0]; if (n) return [{ id: 'trade', screen: 1, label: `Your kind of business: ${n.label.charAt(0).toLowerCase()}${n.label.slice(1)}`, set: { trade: n.parent, sub: n.id }, at: [0, 0] }]; const t = guessTrade(text); return t ? [{ id: 'trade', screen: 1, label: `Your kind of business: ${t.label.toLowerCase()}`, set: { trade: t.id }, at: [0, 0] }] : []; };
const chip = (f: Found) => h('button', { type: 'button', class: 'chip', 'data-found': f.id, 'aria-pressed': String(Object.entries(f.set).every(([k, v]) => state.entry.a[k] === v)), onclick: () => useFound(f) }, f.label);
/** The pasted words with the useful bits marked, and buttons to accept them. */
function foundSection(text: string): Part[] {
  const found = extract(text), marks: Node[] = [];
  let at = 0;
  const kind = tradeChip(text);
  for (const f of [...found].sort((x, y) => x.at[0] - y.at[0])) { if (f.at[0] < at) continue; marks.push(document.createTextNode(text.slice(at, f.at[0])), h('mark', {}, text.slice(...f.at))); at = f.at[1]; }
  return [
    hasPrivate(text) && h('div', { class: 'note' }, h('p', {}, 'This may hold a phone number, an email address or a password. Customers don’t need it here.'), button('Take it out', () => { change(() => { state.entry.a.q01 = removePrivate(text); }); redraw('#q01'); })),
    found.length + kind.length > 0 && h('div', { class: 'card found' }, h('h2', {}, 'We spotted these. Are they right?'), h('p', { class: 'words' }, marks, text.slice(at)), h('p', {}, 'Tap each one that’s right. We’ll fill it in for you, and you can change it later.'), h('div', { class: 'tabs chips' }, [...found, ...kind].map(chip))),
  ];
}

/** On the simple path, the owner is checking their own numbers right now. */
function checkedToday(): void {
  const a = state.entry.a;
  if (val(a, 'sc') && a.sc !== 'nothing') Object.assign(a, { scBy: val(a, 'scBy') || 'the owner', scDate: today() });
  if (val(a, 'ur') && a.ur !== 'nothing') Object.assign(a, { urBy: val(a, 'urBy') || 'the owner', urZone: val(a, 'urZone') || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' });
}
function questionScreen(n: number): Node[] {
  const s = SCREENS[n - 1], e = state.entry, a = e.a, quick = n <= EXPRESS, set = setter(s.fields, a);
  const slot = h('div', { id: 'found' });
  if (n === 1) slot.append(...(foundSection(val(a, 'q01')).filter(Boolean) as Node[]));
  const left = n === 1 ? [] : extract(val(a, 'q01')).filter((f) => f.screen === n);
  const fields = shownFields(s.fields, a).map((f) => {
    const view = fieldView(f, a, (id, v) => { set(id, v); if (id === 'q01') { const parts = foundSection(v as string).filter(Boolean) as Node[]; document.getElementById('found')?.replaceChildren(...parts); if (!e.original || !e.done.includes('sell')) e.original = v as string; } });
    return f.id === 'q01' ? [view, slot] : view;
  });
  const askMore = (): boolean => {
    const f = fields.length ? shownFields(s.fields, a).find((x) => !state.nudged.includes(x.id) && nudge(x.id, a)) : undefined;
    if (!f) return false;
    const more = nudge(f.id, a)!, box = document.getElementById(f.id) as HTMLInputElement;
    state.nudged.push(f.id);
    document.getElementById(`nudge-${f.id}`)?.remove();
    document.getElementById(`${f.id}-error`)!.after(h('div', { class: 'note nudge', id: `nudge-${f.id}`, tabindex: '-1' }, h('p', {}, h('strong', {}, 'Tell us a little more. '), more.say), h('div', { class: 'tabs chips' }, more.ideas.map((t) => h('button', { type: 'button', class: 'chip', onclick: () => { box.value = t; set(f.id, t); box.focus(); } }, t))), h('p', { class: 'quiet' }, 'Happy with it as it is? Press the button at the bottom again.')));
    document.getElementById(`nudge-${f.id}`)!.focus();
    announce(more.say);
    return true;
  };
  const onwards = () => { const back = state.back; state.back = ''; go(back || (n === EXPRESS ? '/draft' : n === SCREENS.length ? '/preview' : `/build/${n + 1}`)); };
  const finish = (skip: boolean) => { change(() => { e.done = [...e.done.filter((x) => x !== s.id), ...(skip ? [] : [s.id])]; e.skipped = [...e.skipped.filter((x) => x !== s.id), ...(skip ? [s.id] : [])]; }); onwards(); };
  return [
    hero(quick ? `Step ${n} of ${EXPRESS} · ${s.tab}` : `Make it hard to refuse · ${n - EXPRESS} of ${SCREENS.length - EXPRESS} · ${s.tab}`, s.title, s.intro, s.scene, quick ? steps(n, EXPRESS) : steps(n - EXPRESS, SCREENS.length - EXPRESS)),
    body(left.length > 0 && h('div', { class: 'card found' }, h('p', {}, h('strong', {}, 'From the words you pasted. '), 'Tap what’s right.'), h('div', { class: 'tabs chips' }, left.map(chip))),
      h('form', { novalidate: true, onsubmit: (event: Event) => { event.preventDefault(); if (!showErrors(screenErrors(s.id, a)) && !askMore()) { if (s.id === 'boost') checkedToday(); finish(false); } } }, fields,
        h('div', { class: 'buttons' }, button('Back', () => go(state.back || (n === 1 ? '' : n === EXPRESS + 1 ? '/draft' : `/build/${n - 1}`))), !quick && button('Skip this for now', () => finish(true)), h('button', { type: 'submit', class: 'primary' }, state.back ? 'Save and go back' : n === EXPRESS ? 'Show my first draft' : n === SCREENS.length ? 'Show my offer' : 'Continue'))), warning()),
  ];
}

/** The idea behind the whole tool, in one picture made of words. */
const whyYes = () => h('section', { class: 'card story' }, h('h2', {}, 'Why do people say yes?'), h('p', {}, 'They weigh up four things in their head, without knowing it. Two pull them in. Two push them away.'),
  h('div', { class: 'pair versus' }, h('div', {}, h('h3', {}, 'Make these bigger'), h('p', {}, h('strong', {}, 'The dream. '), 'How good will life be after this?'), h('p', {}, h('strong', {}, 'How sure they are. '), 'Will it really work for me?')), h('div', {}, h('h3', {}, 'Make these smaller'), h('p', {}, h('strong', {}, 'The wait. '), 'How long until I feel it?'), h('p', {}, h('strong', {}, 'The effort. '), 'What do I have to do, or give up?'))),
  h('p', { class: 'fix' }, 'You don’t win by being cheaper. You win when it’s a big dream that feels sure, soon and easy. The next steps work on all four.'));
/** What they brought, and what they're leaving with. */
function gainsSection(d: Draft): Part {
  const e = state.entry, list = gains(d.pub, e.a);
  return e.done.includes('ideas') && h('section', { class: 'no-print', id: 'gains' }, h('h2', {}, 'Look how far you’ve come'), h('div', { class: 'pair versus' }, h('div', {}, h('h3', {}, 'You came with'), h('p', { class: 'words' }, e.original.trim() || val(e.a, 'label'))), h('div', { class: 'won' }, h('h3', {}, 'You’re leaving with'), h('dl', {}, list.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))))));
}
/** Lots of doors, one offer. Good first lines are found by writing many and choosing. */
function linesSection(d: Draft): HTMLElement {
  const status = h('div', { class: 'copy-status' });
  return h('section', { class: 'no-print', id: 'lines' }, h('h2', {}, 'Pick your first line'), h('p', {}, 'Far more people read the first line than the rest. So don’t use the first one you think of. Show three of these to a customer, and ask which one they’d stop for.'),
    h('dl', { class: 'told' }, firstLines(d.pub, state.entry.a).map((x) => h('div', {}, h('dt', {}, x.kind), h('dd', {}, x.line, ' ', link('Copy', () => void copyText(x.line, status, 'Your first line', 'Copied. Nothing was sent.'), `Copy this line: ${x.line}`))))), status);
}
const moveList = (title: string, intro: string, moves: Move[]): Part => moves.length > 0 && h('details', {}, h('summary', {}, title), h('p', {}, intro), h('ol', { class: 'tips' }, moves.map((m) => h('li', {}, h('strong', {}, m.title), m.say && h('p', { class: 'say' }, m.say), h('p', {}, m.how)))));
/** Only for the owner: price, doubts, and life after the sale. */
function movesSection(d: Draft): HTMLElement {
  const a = state.entry.a, room = priceRoom(state.entry, d.costs), says = YES_SAYS[val(a, 'yesRate')];
  return h('section', { class: 'no-print', id: 'moves' }, h('h2', {}, 'What to do when you’re talking to a customer'), h('p', {}, 'Only you see this part.'),
    moveList('When they’re not sure', 'Go down the list, and stop as soon as one helps. None of them cuts your price for nothing.', notSure(d.pub, a)),
    moveList('After they say yes', 'The people who already trust you are the easiest to help again. Here’s the first month.', afterYes(d.pub, a)),
    moveList('Your first five customers', 'You haven’t sold this much yet, so start small and close to home.', firstFive(a)),
    says && h('details', {}, h('summary', {}, 'Could you charge a little more?'), h('p', {}, says), room && h('p', { class: 'fix' }, room), h('p', { class: 'quiet' }, 'This is a guide from your own numbers, and your market may be different. Change the price for new customers only, and tell regulars early.')));
}
/** Paste anything. It only gives advice, and nothing is kept. */
function wordsSection(): HTMLElement {
  const out = h('div', { role: 'status', id: 'word-notes' });
  const box = h('textarea', { id: 'my-words', rows: 5, maxlength: 3000, 'aria-describedby': 'my-words-help' });
  const check = () => { const t = box.value.trim(), notes = t ? wordCheck(t) : []; out.replaceChildren(...(!t ? [h('p', {}, 'Paste some words first.')] : notes.length ? [h('ul', { class: 'priorities' }, notes.map((n) => h('li', { class: 'card' }, h('p', { class: 'fix' }, n.what), h('p', {}, n.fix))))] : [h('p', { class: 'note' }, 'It reads well. Now read it out loud. If you’d say it to someone’s face, send it.')])); };
  return h('section', { class: 'no-print', id: 'word-check' }, h('h2', {}, 'Does it sound like you?'), h('div', { class: 'field' }, h('label', { for: 'my-words' }, 'Paste any message or post you’ve written'), h('p', { class: 'hint', id: 'my-words-help' }, 'We’ll point out the bits that sound stiff, vague or pushy. It stays on this page.'), box), h('div', { class: 'buttons' }, button('Check my words', check)), out);
}
const postSection = (d: Draft): HTMLElement => h('section', { class: 'no-print', id: 'posts' }, h('h2', {}, 'What to post about it'), h('p', {}, 'One good offer gives you weeks of things to say. Each idea has a first line to copy, and tells you what to do next.'),
  angles(d.pub, state.entry.a).map((x, i) => { const status = h('div', { class: 'copy-status' }); return h('details', { class: 'kit' }, h('summary', {}, x.title), h('p', { class: 'words mail' }, x.hook), h('p', {}, x.how), button(`Copy first line ${i + 1}`, () => void copyText(x.hook, status, x.title, 'Copied. Nothing was sent.')), status); }),
  h('h3', {}, 'How to write it so people feel it'), h('ol', { class: 'tips' }, copyTips(d.pub, state.entry.a).map((x) => h('li', {}, h('strong', {}, x.tip), h('p', {}, `Try: ${x.try}`)))),
  h('h3', {}, 'When people stop noticing it'), h('p', {}, 'It happens to every good offer. Don’t throw it away. Change the smallest thing first, count the replies, and only then try the next one.'), h('ol', { class: 'tips', id: 'refresh' }, refresh(d.pub, state.entry.a).map((x) => h('li', {}, h('strong', {}, x.what), h('p', {}, x.how)))));
function draftScreen(): Node[] {
  const d = current(), e = state.entry, stall = val(e.a, 'q02');
  if (!state.time.draft) state.time.draft = performance.now();
  const status = h('div', { class: 'copy-status' });
  const todo = SCREENS.findIndex((s, i) => i >= EXPRESS && !e.done.includes(s.id) && !e.skipped.includes(s.id)) + 1;
  return [
    plainBand('Your first draft', 'Here’s your offer so far', 'It’s clear now. But clear isn’t enough. Next, we take away every reason to say no.'),
    body(offerCard(d, false),
      h('div', { class: 'buttons' }, todo ? button('Make it hard to refuse', () => { state.back = ''; go(`/build/${todo}`); }, 'primary') : button('Finish my offer', () => go('/preview'), 'primary'), todo ? button('Finish it as it is', () => go('/preview')) : null, button('Save this draft as a PDF', () => saveOffer(d, status))), status,
      whyYes(),
      strengthSection(d, '/draft'),
      stall && h('section', { class: 'card' }, h('h2', {}, 'You said sales get stuck here'), h('p', { class: 'fix' }, `${nameOf(STALLS, stall)}.`), h('p', {}, h('strong', {}, 'Ask yourself: '), STALL_ADVICE[stall].ask), h('p', {}, h('strong', {}, 'Try this first: '), STALL_ADVICE[stall].test), ['few', 'late', 'disappointed'].includes(stall) && h('p', { class: 'quiet' }, 'A better offer helps, but it won’t fix this on its own.')),
      h('p', {}, link('Change my answers', () => visit('sell'))), warning()),
  ];
}

/** Looks at an offer the owner already uses, before anything is rewritten. */
function reviewScreen(): Node[] {
  const e = state.entry, text = e.original;
  const results = () => {
    if (!e.original.trim()) return [];
    const known = { approvedNumbers: numbersIn(e.original).map((x) => x.value) };
    const issues = lintLine(e.original, known);
    return [
      h('section', {}, h('h2', {}, 'Risky words'), issues.length ? h('ul', { class: 'priorities' }, issues.map((i) => h('li', { class: 'card' }, h('p', { class: 'fix' }, i.why), h('p', {}, i.fix)))) : h('p', { class: 'note' }, 'We found no risky words. That doesn’t mean it’s clear yet, so answer the checks below.')),
      h('section', {}, h('h2', {}, 'How strong is it today?'), bars(flagsBefore(e), { id: 'before' }), legend(false), h('p', { class: 'quiet' }, COPY.caption)),
      h('section', {}, h('h2', {}, 'Check it honestly'), h('p', {}, 'Look only at the words you pasted. Leave it on “I’m not sure” if you can’t tell.'),
        (['O', 'L', 'T', 'E'] as const).map((l, i) => h('details', { open: i === 0, 'data-lever': l }, h('summary', {}, `${LEVER_NAMES[l].name}: ${LEVER_NAMES[l].means}`), CHECKS.filter((c) => c.id.startsWith(l)).map((c) => yesNo(`before-${c.id}`, c.ask, e.before[c.id], (v) => { change(() => setOr(e.before, c.id, v)); redrawReview(); }))))),
      h('div', { class: 'buttons' }, button('Make it better', () => { change(() => { e.a.q01 = e.original; }); go('/build/1'); }, 'primary')),
    ];
  };
  const out = h('div', { id: 'review-out' }, results());
  const box = h('textarea', { id: 'review-text', rows: 5, maxlength: 2000, oninput: () => { change(() => { e.original = box.value; }); out.replaceChildren(...results()); } });
  box.value = text;
  return [plainBand('Check my offer', 'Is your offer clear today?', 'Paste the words you send to customers. We’ll look at them before we change anything.'),
    body(h('div', { class: 'question card' }, h('label', { for: 'review-text', class: 'ask' }, icon('M1'), h('span', {}, 'Paste your offer')), h('p', { class: 'example' }, 'Leave out names and private details.'), box), out, h('div', { class: 'buttons' }, button('Back', () => go(''))), warning())];
}
function redrawReview(): void {
  const open = [...document.querySelectorAll<HTMLDetailsElement>('[data-lever][open]')].map((x) => x.dataset.lever), f = document.activeElement as HTMLInputElement, y = window.scrollY;
  render(false);
  for (const x of document.querySelectorAll<HTMLDetailsElement>('[data-lever]')) x.open = open.includes(x.dataset.lever);
  window.scrollTo(0, y);
  document.querySelector<HTMLElement>(`input[name="${f.name}"][value="${f.value}"]`)?.focus({ preventScroll: true });
}

function refineMenu(): Node[] {
  const e = state.entry;
  return [hero('Go deeper', 'Pick one thing to improve', 'Each one is short. Do the ones that help, and leave the rest.', 'deep'),
    body(h('ul', { class: 'cases menu' }, MODULES.map((m) => h('li', { class: 'card lib' }, h('div', { class: 'fix-head' }, icon(m.mark), h('h2', { class: 'h3' }, m.title)), h('p', {}, m.gives), h('div', { class: 'foot' }, h('span', { class: e.done.includes(m.id) ? 'status' : 'quiet' }, e.done.includes(m.id) ? 'Done' : 'Not started'), link(e.done.includes(m.id) ? 'Change' : 'Open', () => go(`/refine/${m.id}`), `${e.done.includes(m.id) ? 'Change' : 'Open'}: ${m.title}`))))),
      h('div', { class: 'buttons' }, button('Back to my offer', () => go('/preview'), 'primary'), button('See my private report', () => go('/report'))), warning())];
}

const table = (rows: [string, string][]) => h('dl', { class: 'told' }, rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
/** What the answers in one topic tell the owner. */
function moduleResult(m: Module): Part[] {
  const e = state.entry, a = e.a, d = current(), about = d.notes.filter((n) => n.go === `refine/${m.id}`).map((n) => n.text);
  const kept = (yes: string | undefined) => (about.length ? [h('p', {}, 'This stays off your offer for now:'), bulletList(about)] : yes ? [h('p', {}, 'This is now on your offer:'), h('p', { class: 'fix' }, yes)] : [h('p', {}, 'Your offer stays as it is.')]);
  switch (m.id) {
    case 'buyers': {
      const chosen = val(a, 'chosen'), clash = chosen && chosen !== val(a, 'q03');
      return [clash && h('div', { class: 'note' }, h('p', {}, `Your offer says “${val(a, 'q03')}”, but you chose “${chosen}”. Which one is right?`), h('div', { class: 'buttons' }, button(`Change it to “${chosen}”`, () => { let said = ''; change(() => { a.q03 = chosen; said = afterChange(e, 'q03'); }); if (said) state.notice = said; redraw('#outcome'); }, 'primary'), button('Keep my offer as it is', () => { change(() => { delete a.chosen; }); redraw('#outcome'); }))),
        marketView(e).map((g) => h('div', { class: 'card' }, h('h3', {}, g.name), g.best && h('p', { class: 'status' }, 'Try this group first'), g.tie && h('p', { class: 'status' }, 'It’s a tie. You choose.'), h('p', { class: 'fix' }, g.score), table(g.rows), g.gaps.length > 0 && bulletList(g.gaps), g.fits && g.flat && h('p', { class: 'quiet' }, 'The number asking is steady, not growing.'), g.fits && g.name !== val(a, 'q03') && button('Use this group in my offer', () => { change(() => { a.chosen = g.name; }); redraw('#outcome'); }))),
        !marketView(e).some((g) => g.fits) && h('p', {}, 'None of these is ready yet, so keep your offer as it is and do the steps above first.')];
    }
    case 'costs': case 'work': case 'paid': { const v = moneyView(d); return [table(v.rows), bulletList(v.notes), d.costs.missing.length > 0 && m.id !== 'work' && button('Add who does the work', () => go('/refine/work')), m.id === 'work' && button('Next: check your price', () => go('/refine/costs'), 'primary')]; }
    case 'levels': return [levelView(d).map((l) => h('div', { class: 'card' }, h('h3', {}, l.name), table(l.rows))), about.length > 0 && bulletList(about)];
    case 'fixes': return [h('ul', { class: 'priorities' }, sortFixes(e.lists.fixes ?? []).map((v) => h('li', { class: 'card' }, h('h3', {}, val(v.row, 'idea')), h('p', { class: `status${['core', 'yes'].includes(v.keep) ? '' : ' wait'}` }, { core: 'Keep it in your main offer', yes: 'Add it', simplify: 'Make it simpler', check: 'Check it first', no: 'Leave it out' }[v.keep]), h('p', {}, v.why)))), h('p', {}, 'After you fix something, ask: “What gets in their way next?”')];
    case 'name': return [h('p', {}, 'Tap one to use it. Pick the one a stranger would understand.'), h('div', { class: 'tabs chips' }, nameIdeas(a).map((n) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(val(a, 'title') === n), onclick: () => { change(() => { a.title = n; }); redraw('.chip[aria-pressed=true]'); } }, n)))];
    case 'proof': return d.pub.approvedProof.length ? [h('p', {}, 'This is now on your offer:'), bulletList(d.pub.approvedProof), about.length > 0 && bulletList(about)] : kept(undefined);
    case 'extras': return d.pub.approvedExtras.length ? [h('p', {}, 'This is now on your offer:'), bulletList(d.pub.approvedExtras), about.length > 0 && bulletList(about)] : kept(undefined);
    case 'remedy': return kept(d.pub.approvedRemedy);
    case 'deadline': return [d.pub.approvedConstraint.length > 0 && bulletList(d.pub.approvedConstraint), about.length > 0 && bulletList(about), !d.pub.approvedConstraint.length && !about.length && h('p', {}, 'No limits, and that’s fine. Your offer doesn’t need any.')];
    case 'funnel': { const f = funnelView(a); return [table(f.rows), bulletList(f.notes)]; }
    case 'tests': return testView(e).map((x) => h('div', { class: 'card' }, h('h3', {}, x.name), table(x.rows)));
    default: return [h('p', {}, 'Saved. You’ll find it in your private report.')];
  }
}
function moduleScreen(m: Module): Node[] {
  const e = state.entry, single = e.a, list = m.list && (e.lists[m.id] ??= [{}]);
  if (list && !list.length) list.push({});
  const blockFor = (a: Row, row: string) => { const set = setter(m.fields, a, row); return shownFields(m.fields, a).map((f) => fieldView(f, a, set, row)); };
  const errors = () => (list ? Object.assign({}, ...list.map((a, i) => Object.fromEntries(Object.entries(moduleErrors(m, a)).map(([k, v]) => [`${k}-${i}`, v])))) : moduleErrors(m, single)) as Record<string, string>;
  const submit = (event: Event) => {
    event.preventDefault();
    const wrong = errors();
    for (const k of Object.keys(wrong)) { const box = document.getElementById(`field-${k}`)?.closest('details'); if (box) box.open = true; }
    if (showErrors(wrong)) return;
    change(() => { if (list) e.lists[m.id] = list.filter((r) => Object.values(r).some((v) => v.length)); e.done = [...e.done.filter((x) => x !== m.id), m.id]; });
    render(false);
    const title = document.getElementById('outcome')!;
    title.scrollIntoView({ block: 'start' });
    title.focus({ preventScroll: true });
  };
  const rowName = (r: Row, i: number) => val(r, m.list!.name) || `${m.list!.one.charAt(0).toUpperCase()}${m.list!.one.slice(1)} ${i + 1}`;
  return [
    plainBand('Go deeper', m.title, `${m.gives} You can leave anything blank.`),
    body(h('form', { novalidate: true, onsubmit: submit },
      list ? list.map((r, i) => h('details', { class: 'repeat', open: i === list.length - 1 || !Object.keys(r).length }, h('summary', {}, rowName(r, i)), blockFor(r, `-${i}`), (list.length > 1 || Object.keys(r).length > 0) && button(`Take out “${rowName(r, i).slice(0, 40)}”`, () => { change(() => { list.splice(i, 1); }); redraw('h1'); }))) : blockFor(single, ''),
      list && list.length < m.list!.max && button(`Add another ${m.list!.one}`, () => { change(() => { list.push({}); }); render(false); document.querySelector<HTMLElement>('.repeat:last-of-type summary')!.focus(); }),
      h('div', { class: 'buttons' }, button('Back', () => go('/refine')), h('button', { type: 'submit', class: 'primary' }, 'Save my answers'))),
      e.done.includes(m.id) && h('section', { class: 'part' }, h('h2', { id: 'outcome', tabindex: '-1' }, 'What this tells you'), moduleResult(m), h('div', { class: 'buttons' }, button('Back to my offer', () => go(state.back || '/preview'), 'primary'), button('Improve something else', () => go('/refine')))), warning()),
  ];
}

function kitSection(d: Draft): HTMLElement {
  const items = kit(d.pub, state.withPrice), e = state.entry, other = otherVersion(d.pub), otherSigned = other && JSON.stringify(other);
  const price = h('input', { type: 'checkbox', id: 'with-price', checked: state.withPrice, onchange: () => { state.withPrice = price.checked; redraw('#with-price'); } });
  return h('section', { class: 'no-print', id: 'kit' }, h('h2', {}, 'Words ready to send'), h('p', {}, 'They only use what’s on your offer. Copy the one you need, then paste it yourself.'),
    items.map((k) => {
      const status = h('div', { id: `status-${k.id}`, class: 'copy-status' }), locked = k.id === 'versionb' && e.approvedB !== otherSigned;
      let timer: ReturnType<typeof setInterval> | undefined;
      const clock = h('span', { class: 'value', role: 'timer' }, '');
      return h('details', { class: 'kit' }, h('summary', {}, k.title), h('p', { class: 'quiet' }, k.note), k.id === 'direct' && h('label', { class: 'unsure' }, price, h('span', {}, 'Add my price')), h('p', { class: 'words mail' }, k.text),
        locked ? button('Yes, these words are right too', () => { change(() => { e.approvedB = otherSigned!; }); redraw('#status-versionb'); document.querySelector<HTMLDetailsElement>('.kit:last-of-type')!.open = true; })
          : button(`Copy ${k.title.charAt(0).toLowerCase() === 'w' && k.id === 'whatsapp' ? 'WhatsApp message' : `“${k.title}”`}`, () => { void copyText(k.text, status, k.title, 'Copied. Nothing was sent.'); if (!e.copies.includes(k.id)) e.copies.push(k.id); }),
        k.id === 'pitch' && h('p', {}, button('Time myself', () => { clearInterval(timer); let n = 0; clock.textContent = ' 0 seconds'; timer = setInterval(() => { n++; if (!clock.isConnected || n > 90) return clearInterval(timer); clock.textContent = ` ${n} seconds${n > 40 ? '. Try to make it shorter.' : ''}`; }, 1000); }), clock), status);
    }),
    h('div', { class: 'buttons' }, button('Save all the words as one file', () => { saveFile(allText(items.filter((k) => k.id !== 'versionb' || e.approvedB === otherSigned)), 'text/plain;charset=utf-8', `offer-words-${today()}.txt`); announce('Your words are saving.'); })));
}

const editAll = () => (isQuick() ? visit('quick/1', '/preview') : visit('sell'));
/** Says how long it took, and offers the other ready-made ones. */
function quickBar(): HTMLElement {
  if (!state.time.draft) state.time.draft = performance.now();
  const s = Math.round((state.time.draft - state.time.start) / 1000), took = state.time.start ? (s < 90 ? `${s} seconds` : `${Math.round(s / 60)} minutes`) : '';
  return h('div', { class: 'note no-print', id: 'quick-bar' }, h('p', {}, h('strong', {}, took ? `You built this in ${took}. ` : 'Here’s your offer. '), 'The words are ours, and the facts are yours. Tap “Change” beside any line.'), button('Try a different one', () => { state.back = ''; go('/choose'); }));
}
const roadmapCard = (): HTMLElement => { const n = levelOf(state.entry.a), l = LEVELS[n - 1]; return h('section', { class: 'card offer-level no-print', id: 'level' }, h('p', { class: 'eyebrow' }, `Your offer is at level ${n} of ${LEVELS.length}`), h('h2', {}, l.name), h('p', {}, `Your next goal: ${l.goal}`), h('div', { class: 'buttons' }, button('Show me what to do next', () => go('/roadmap'), 'primary'))); };
function roadmapScreen(): Node[] {
  const d = current(), n = levelOf(state.entry.a), sections = buildRoadmap(state.entry, d), made = formatCompleted(now()), status = h('div', { id: 'copy-status', class: 'copy-status no-print' });
  const save = () => { saveFile(roadmapPdf(sections, LEVELS.map((l) => l.name), n, { paper: state.paper, made, seller: d.pub.sellerDisplayName ?? '' }), 'application/pdf', `offer-roadmap-${today()}.pdf`); status.replaceChildren(h('p', {}, 'Your roadmap is saving as a PDF. Look in your Downloads folder.')); announce('Your roadmap is saving.'); };
  return [
    band(h('div', { class: 'hero' }, h('div', {}, h('p', { class: 'eyebrow' }, 'My offer roadmap'), heading(`Level ${n}: `, h('em', {}, LEVELS[n - 1].name)), h('p', { class: 'intro' }, `Your next goal: ${LEVELS[n - 1].goal}`), h('div', { class: 'buttons no-print' }, button('Save my roadmap', save, 'primary'))), scene('levels'))),
    body(h('ol', { class: 'levels', 'aria-label': 'The five levels' }, LEVELS.map((l, i) => h('li', { class: i + 1 === n ? 'on' : i + 1 < n ? 'past' : '', 'aria-current': i + 1 === n ? 'step' : undefined }, h('strong', {}, `${i + 1}. ${l.name}`), h('span', {}, i + 1 === n ? `You are here. ${l.short}` : l.short)))),
      sections.map(sectionView),
      h('section', { class: 'no-print' }, h('h2', {}, 'Keep your roadmap'), h('p', {}, 'It’s about seven short pages. Only you see it.'), paperPick(), h('div', { class: 'buttons' }, button('Save', save, 'primary'), button('Print', () => window.print()), button('Copy as plain text', () => void copyText(reportText(sections, made).replace(/^PRIVATE STRATEGY REPORT\n\n.*\n\n/, 'MY OFFER ROADMAP\n\n'), status, 'Your roadmap', 'Copied. Nothing was sent.')), button('Edit my answers', editAll), button('Start again', startAgain)), status, h('p', {}, link('Back to my offer', () => go('/preview')))), warning()),
  ];
}

function previewScreen(): Node[] {
  const d = current(), e = state.entry, a = e.a, set = setter(FINAL_FIELDS, a), ready = !d.missing.length && !d.issues.length;
  const status = h('div', { id: 'copy-status', class: 'copy-status' });
  const agree = h('input', { type: 'checkbox', id: 'agree', checked: state.checked, onchange: () => { state.checked = agree.checked; error.textContent = ''; } });
  const error = h('p', { class: 'error', id: 'agree-error' });
  const approve = () => {
    // Checked again here, because a date may have passed since the page was drawn.
    const fresh = current();
    if (!agree.checked) { error.textContent = 'Please read your offer, then tick the box.'; agree.focus(); return; }
    if (fresh.signature !== d.signature) { redraw('h1'); return; }
    change(() => { e.approved = fresh.signature; });
    redraw('#approved');
    announce('Your offer is ready to share.');
  };
  const finals = shownFields(FINAL_FIELDS, a).map((f) => fieldView(f, a, set));
  // Typing here updates the page once the visitor leaves the box, so it never jumps while they type.
  const more = h('section', { class: 'no-print' }, h('h2', {}, 'Two last things'), finals, h('div', { class: 'buttons' }, button('Put these on my offer', () => { if (!showErrors(Object.fromEntries(FINAL_FIELDS.map((f) => [f.id, fieldError(f, a, false)])))) redraw('.offer .link'); })));
  const say = state.sample ? null : !ready
    ? h('section', { class: 'card safety no-print', id: 'todo' }, h('h2', {}, 'Before you can share it'), h('ul', {}, d.missing.map((m) => h('li', {}, m.text, ' ', m.go !== 'preview' && link('Fix it', () => visit(m.go, '/preview'), `Fix: ${m.text}`))), d.issues.length > 0 && h('li', {}, 'Fix the lines marked on your offer above.')), h('p', {}, 'Until then, it’s marked DRAFT.'))
    : d.clean ? h('section', { class: 'card no-print', id: 'approved', tabindex: '-1' }, h('p', { class: 'status' }, 'You said yes to this offer. It’s ready to share.'), h('p', { class: 'quiet' }, 'If you change anything, we’ll ask you to check it again.'))
      : h('section', { class: 'card fix-next no-print', id: 'say-yes' }, h('h2', {}, 'Is every word true?'), h('p', {}, 'Read it once more. Check the price, what’s included, the dates and anything you promise.'), h('label', { class: 'option' }, agree, h('span', {}, 'I’ve checked it. It’s true, and I can do it at this price.')), error, h('div', { class: 'buttons' }, button('Yes, this is my offer', approve, 'primary')));
  const help = HELP[helpKey(e, d)];
  const copyAll = () => (d.clean ? void copyText(kit(d.pub, false).find((k) => k.id === 'page')!.text, status, 'Your offer', 'Copied. Nothing was sent.') : popup('Say yes to your offer first', (close) => [h('p', {}, 'You can copy the words once everything on the offer is finished and you’ve said it’s true.'), h('div', { class: 'buttons' }, button('Close', close, 'primary'))]));
  return [
    h('div', { class: 'no-print' }, plainBand(d.clean ? 'Your offer' : 'Check your offer', d.clean ? 'Your offer is ready' : 'Read it like a customer', d.clean ? 'Send it to five people this week. Don’t explain it. See what they ask.' : 'This is the page your customers will see. Change any line you like.')),
    body(state.sample && h('p', { class: 'sample-mark' }, 'EXAMPLE'), isQuick() && quickBar(), offerCard(d, true), gainsSection(d), !state.sample && !isQuick() && more, say, roadmapCard(),
      d.clean && linesSection(d), d.clean && kitSection(d), d.clean && postSection(d), d.clean && movesSection(d), d.clean && wordsSection(),
      h('section', { class: 'no-print' }, h('h2', {}, 'Keep your offer'), 
        // Only an offer they have said yes to is emailed. Their private report never is.
        d.clean && mailCard('offer', () => allText(kit(d.pub, state.withPrice).filter((k) => k.id !== 'versionb')), state.sample),
        h('p', {}, `Save it now. ${COPY.refreshWarning}`), paperPick(),
        h('div', { class: 'buttons' }, button('Save', () => saveOffer(d, status), 'primary'), button('Print', () => window.print()), button('Copy as plain text', copyAll), button('Edit my answers', editAll), button('Start again', startAgain)), status,
        h('p', {}, link('Save my draft to finish later', saveDraft))),
      h('div', { class: 'no-print' }, whereFrom(d), strengthSection(d, '/preview'),
        d.notes.length > 0 && h('details', {}, h('summary', {}, 'What we kept off your offer, and why'), h('ul', {}, d.notes.map((n) => h('li', {}, n.text, ' ', link('Open', () => visit(n.go, '/preview'), `Open: ${n.text.slice(0, 60)}`))))),
        h('section', {}, h('h2', {}, 'Want to go deeper?'), h('p', {}, 'Check your price, add real proof, write a fair promise, or see your private report.'), h('div', { class: 'buttons' }, button('Improve one thing', () => go('/refine')), button('See my private report', () => go('/report')))),
        )),
    questionsCard('offer', state.sample),
    invitation({ heading: help.heading, body: help.body, message: inviteRequest, diy: COPY.diy, paid: help.paid, sample: state.sample, prices: 'sites' }),
  ];
}

const sectionView = (x: Section) => h('div', { class: 'part' }, h('h2', { tabindex: '-1' }, x.title), x.parts.map((p) => (typeof p === 'string' ? h('p', {}, p) : 'head' in p ? h('h3', { class: 'gap' }, p.head) : 'list' in p ? bulletList(p.list) : table(p.rows))));
function reportScreen(): Node[] {
  const d = current(), made = formatCompleted(now()), sections = buildReport(state.entry, d, now()), status = h('div', { id: 'copy-status', class: 'copy-status no-print' });
  const parts = sections.map(sectionView);
  const spent = state.time.draft && state.time.start ? Math.round((state.time.draft - state.time.start) / 1000) : 0;
  return [
    plainBand('Private strategy report', 'For your eyes only', 'Your costs, ideas and next steps. Don’t send this to customers.'),
    body(h('p', { class: 'private-mark' }, 'PRIVATE'), h('nav', { class: 'no-print', 'aria-label': 'Parts of your report' }, h('div', { class: 'tabs jump' }, sections.map((x, i) => button(x.title, () => { const t = parts[i].querySelector('h2')!; t.scrollIntoView({ block: 'start' }); t.focus({ preventScroll: true }); }, '')))), parts,
      !state.sample && spent > 0 && h('p', { class: 'quiet' }, `You had your first draft after ${spent < 90 ? `${spent} seconds` : `${Math.round(spent / 60)} minutes`}. Only this page knows that.`),
      h('section', { class: 'no-print' }, h('h2', {}, 'Keep your report'), paperPick(), h('div', { class: 'buttons' },
        button('Save', () => { saveFile(privatePdf(sections, { paper: state.paper, made }), 'application/pdf', `private-strategy-report-${today()}.pdf`); status.replaceChildren(h('p', {}, 'Your private report is saving as a PDF. Every page says PRIVATE.')); announce('Your private report is saving.'); }, 'primary'),
        button('Print', () => window.print()), button('Copy as plain text', () => void copyText(reportText(sections, made), status, 'Your private report', 'Copied. Nothing was sent.')), button('Back to my offer', () => go('/preview')), button('Start again', startAgain)), status), warning()),
  ];
}

// ---------- routing ----------

let rendered = false;
function render(moved = true): void {
  const path = location.pathname.replace(/\/+$/, '').slice(BASE.length), build = Number(/^\/build\/([1-9]|1[0-2])$/.exec(path)?.[1] ?? 0), topic = findModule(/^\/refine\/([a-z]+)$/.exec(path)?.[1] ?? '');
  let screen: Node[];
  const quick = Number(/^\/quick\/([1-4])$/.exec(path)?.[1] ?? 0) || (path === '/choose' ? 5 : path === '/true' ? 6 : 0), missing = isQuick() ? quickGap(state.entry.a) : 0;
  const ctx: Ctx = { entry: state.entry, back: state.back, page: state.page, setPage: (n) => { state.page = n; }, change, go: (p) => { if (p === state.back) state.back = ''; go(p); }, redraw, warning };
  // The first unfinished quick screen, if any.
  const gap = SCREENS.slice(0, EXPRESS).findIndex((s) => Object.keys(screenErrors(s.id, state.entry.a)).length) + 1;
  if (moved) { state.editing = ''; lastBars = {}; }
  if (path === '') screen = landing();
  else if (!state.started) screen = freshStart();
  else if (!state.sample && !known('offer')) screen = detailsScreen('offer', () => render());
  else if (path === '/review') screen = reviewScreen();
  else if (quick && !isQuick()) return go(expressDone(state.entry) ? '/preview' : '/build/1', true);
  else if (missing && (!quick || quick > missing)) return go(missing < 5 ? `/quick/${missing}` : missing === 5 ? '/choose' : '/true', true);
  else if (quick) screen = quick < 5 ? quickScreen(quick, ctx) : quick === 5 ? chooseScreen(ctx) : trueScreen(ctx, current().costs);
  else if (build && (!gap || build <= gap)) screen = questionScreen(build);
  else if (gap) return go(`/build/${gap}`, true);
  else if (path === '/draft') screen = draftScreen();
  else if (path === '/refine') screen = refineMenu();
  else if (topic) screen = moduleScreen(topic);
  else if (path === '/report') screen = reportScreen();
  else if (path === '/roadmap') screen = roadmapScreen();
  else if (path === '/preview') screen = previewScreen();
  else return go('/preview', true);

  const notice = path !== '' && state.notice ? h('div', { class: 'wrap no-print' }, h('p', { class: 'note notice' }, state.notice)) : null;
  if (path !== '' && moved) state.notice = '';
  const banner = path === '' ? null : sampleBanner();
  main.replaceChildren(...(banner ? [banner] : []), ...(notice ? [notice] : []), ...screen);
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
