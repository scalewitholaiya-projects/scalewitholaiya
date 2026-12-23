// The calculator's questions and report pieces. The calculator and the combined plan both use them.
import { icon } from '../art.ts';
import { h } from '../dom.ts';
import { toFixed, toNumber } from '../fraction.ts';
import { band, body, button, clearError, heading, questionCard, radioGroup, showErrors } from '../ui.ts';
import type { Choice, Part } from '../ui.ts';
import { runningChart, scene } from './art.ts';
import { COPY, SETUP, UNITS, fieldWording, finishedMonths, monthName, readCurrency } from './data.v1.ts';
import { activeFields, canBeUnknown, currencyList, fieldErrors, readField, setupErrors } from './model.ts';
import type { Derived, Entry, Field } from './model.ts';
import { fieldAnswers, setupAnswers } from './report.ts';
import type { ReportView } from './report.ts';

export interface MoneyHost {
  state: { entry: Entry; currencyText: string; editing: boolean };
  go: (path: string) => void;
  change: (apply: (e: Entry) => void) => void;
  redraw: (focus: string) => void;
  steps: (n: number) => Node;
  /** Fits "Step 1 of 3" to the page it sits in. */
  place: (step: string) => string;
  warning: () => Node;
  before: string;
  after: () => string;
  finish: string;
  /** Lets the visitor mark a number as a guess. */
  guess?: { is: (f: Field) => boolean; set: (f: Field, on: boolean) => void };
}

const names = new Intl.DisplayNames(['en-GB'], { type: 'currency' });
const currencies = currencyList().map((code) => ({ code, name: names.of(code) ?? code }));

export function moneyScreens(host: MoneyHost) {
  const { state, go, change, redraw, steps, warning } = host;

  function numberField(f: Field): HTMLElement {
    const e = state.entry;
    const w = fieldWording(f, e);
    const input = h('input', {
      type: 'text', id: f, name: f, inputmode: w.suffix === 'months' || !w.suffix ? 'numeric' : 'decimal', autocomplete: 'off', maxlength: 34,
      'aria-describedby': `${f}-help ${f}-unit ${f}-error`, disabled: !!e.unknown[f],
      oninput: () => { change((x) => { x.values[f] = input.value; }); clearError(f); },
    });
    input.value = e.values[f] ?? '';
    const unit = { money: e.currency, of100: 'out of 100', months: 'months', '': '' }[w.suffix];
    return questionCard(f, w.icon, w.question, w.help,
      h('div', { class: 'typed' }, input, unit && h('span', { id: `${f}-unit` }, unit)),
      canBeUnknown(f) && h('label', { class: 'unsure' },
        h('input', { type: 'checkbox', name: `${f}-unknown`, checked: !!e.unknown[f], onchange: (event: Event) => {
          const on = (event.target as HTMLInputElement).checked;
          change((x) => { x.unknown[f] = on; });
          input.disabled = on;
          clearError(f);
        } }),
        h('span', {}, 'I don’t know yet')),
      host.guess && w.suffix !== 'months' && h('label', { class: 'unsure' },
        h('input', { type: 'checkbox', name: `${f}-guess`, checked: host.guess.is(f), onchange: (event: Event) => host.guess!.set(f, (event.target as HTMLInputElement).checked) }),
        h('span', {}, 'This is a guess')));
  }

  function formScreen(o: { step: number; eyebrow: string; title: string; intro: string; picture: HTMLElement; fields: Part[]; back: string; next: string; check: () => Record<string, string | undefined>; submit?: string }): Node[] {
    const submit = (event: Event) => {
      event.preventDefault();
      if (!showErrors(o.check())) go(state.editing ? '/summary' : o.next || host.after());
    };
    return [
      band(steps(o.step), h('div', { class: 'hero' },
        h('div', {}, h('p', { class: 'eyebrow' }, host.place(o.eyebrow)), heading(o.title), h('p', { class: 'intro' }, o.intro)), o.picture)),
      body(
        h('form', { novalidate: true, onsubmit: submit }, o.fields,
          h('div', { class: 'buttons' },
            button('Back', () => go(state.editing ? '/summary' : o.back)),
            h('button', { type: 'submit', class: 'primary' }, state.editing ? 'Check my numbers' : o.next ? 'Continue' : host.finish))),
        warning()),
    ];
  }

  function countScreen(): Node[] {
    const e = state.entry;
    const choices = (key: 'unit' | 'mode' | 'evidence' | 'basis', mark: string, options: readonly Choice[], after?: () => void) => {
      const { question, help } = SETUP[key];
      return radioGroup(key, [icon(mark), h('span', {}, question)], [...options], e[key], (value) => { change((x) => { (x as unknown as Record<string, string>)[key] = value; }); after?.(); },
        help ? h('p', { class: 'example', id: `${key}-example` }, help) : undefined);
    };
    const nameInput = h('input', { type: 'text', id: 'unitName', maxlength: 40, autocomplete: 'off', 'aria-describedby': 'unitName-help unitName-error', oninput: () => { change((x) => { x.unitName = nameInput.value; }); clearError('unitName'); } });
    nameInput.value = e.unitName;
    const nameCard = questionCard('unitName', 'M1', SETUP.unitName.question, SETUP.unitName.help, nameInput);
    nameCard.hidden = e.unit !== 'other';
    const money = h('input', {
      type: 'text', id: 'currency', list: 'currencies', autocomplete: 'off', maxlength: 60, 'aria-describedby': 'currency-help currency-error',
      oninput: () => { state.currencyText = money.value; change((x) => { x.currency = readCurrency(money.value, currencies); }); clearError('currency'); },
      onchange: () => { if (e.currency) { money.value = state.currencyText = `${e.currency} – ${names.of(e.currency)}`; } },
    });
    money.value = state.currencyText;
    const month = h('select', { id: 'month', 'aria-describedby': 'month-help month-error', onchange: () => { change((x) => { x.month = month.value; }); clearError('month'); } },
      h('option', { value: '' }, 'Choose a month'),
      finishedMonths(new Date()).map((m) => h('option', { value: m }, monthName(m))));
    month.value = e.month;
    return formScreen({
      step: 1, eyebrow: 'Step 1 of 3', title: 'First, what are we counting?', intro: 'A few quick choices, so every question after this fits your business.',
      picture: scene('count'), back: host.before, next: '/today', check: () => setupErrors(state.entry),
      fields: [
        choices('unit', 'S1', Object.entries(UNITS).map(([value, u]) => ({ value, label: u.label, note: u.note })), () => { nameCard.hidden = state.entry.unit !== 'other'; }),
        nameCard,
        questionCard('currency', 'M4', SETUP.currency.question, SETUP.currency.help, money, h('datalist', { id: 'currencies' }, currencies.map((c) => h('option', { value: `${c.code} – ${c.name}` })))),
        questionCard('month', 'D4', SETUP.month.question, SETUP.month.help, month),
        choices('mode', 'M1', SETUP.mode.options),
        choices('evidence', 'O1', SETUP.evidence.options),
        choices('basis', 'C3', SETUP.basis.options),
      ],
    });
  }

  function todayScreen(): Node[] {
    const e = state.entry;
    const flip = (id: string, label: string, apply: (x: Entry) => void) =>
      h('p', { class: 'flip' }, h('button', { type: 'button', class: 'link', id, onclick: () => { change(apply); redraw(`#${id}`); } }, label));
    const fields = activeFields(e, 'today');
    return formScreen({
      step: 2, eyebrow: 'Step 2 of 3: Today', title: 'How does it look right now?', intro: `Use numbers from ${monthName(e.month)} only. If you don’t know one, tick the box and we’ll show you how to find it.`,
      picture: scene('keep'), back: '/count', next: '/change', check: () => fieldErrors(state.entry, 'today'),
      fields: [
        fields.slice(0, -2).map(numberField),
        flip('flip-how', e.how === 'counts' ? 'I only know this as “out of every 100”' : 'I’d rather type how many people', (x) => { x.how = x.how === 'counts' ? 'percent' : 'counts'; }),
        fields.slice(-2).map(numberField),
        flip('flip-margin', e.margin === 'cost' ? 'I know what I keep out of every 100 instead' : 'I’d rather type what one sale costs me', (x) => { x.margin = x.margin === 'cost' ? 'percent' : 'cost'; }),
      ],
    });
  }

  /** Today's figure beside the question about the future, so nobody has to remember it. */
  function reminder(f: Field): string {
    const e = state.entry;
    const v = (g: Field) => { const r = readField(e, g); return 'value' in r ? r.value : null; };
    const [top, bottom, percent]: [Field, Field, Field] = f === 'E1' ? ['engaged', 'N', 'E0'] : f === 'R1' ? ['wins', 'engaged', 'R0'] : ['wins', 'N', 'B0'];
    if (e.how === 'percent') { const p = v(percent); return p ? `Today it’s ${e.values[percent]!.trim()} out of 100.` : ''; }
    const [a, b] = [v(top), v(bottom)];
    if (!a || !b || b.n === 0n) return '';
    const share = toFixed({ n: a.n * b.d * 100n, d: a.d * b.n }, 2).replace(/\.?0+$/, (z) => (z.startsWith('.') ? '' : z));
    return `Today it’s about ${share} out of 100.`;
  }

  function changeScreen(): Node[] {
    const e = state.entry;
    const [firstField, ...rest] = activeFields(e, 'change').filter((f) => f !== 'R1');
    const withReminder = (f: Field) => {
      const field = numberField(f);
      const now = reminder(f);
      if (now) field.querySelector('.example')!.before(h('p', { class: 'today-now' }, now));
      return field;
    };
    const same = h('label', { class: 'option' },
      h('input', { type: 'checkbox', id: 'sameClose', checked: e.sameClose, onchange: () => { change((x) => { x.sameClose = !x.sameClose; }); redraw('#sameClose'); } }),
      h('span', {}, 'After a proper conversation, the same share of people would buy as today'));
    return formScreen({
      step: 3, eyebrow: 'Step 3 of 3: The change', title: e.basis === 'measured' ? 'What happened after the change?' : 'Now imagine nobody gets forgotten', intro: COPY.theChange,
      picture: scene('follow'), back: '/today', next: '', check: () => fieldErrors(state.entry, 'change'),
      fields: [
        withReminder(firstField),
        e.mode === 'detailed' && h('div', { class: 'same' }, same),
        e.mode === 'detailed' && !e.sameClose && withReminder('R1'),
        rest.map(numberField),
      ],
    });
  }

  /** Every number, with a Change button for each step. */
  function answerCards(): Node[] {
    const block = (title: string, path: string, list: { question: string; answer: string }[]) => h('section', { class: 'card' },
      h('div', { class: 'card-head' }, h('h2', {}, title),
        h('button', { type: 'button', class: 'link', 'aria-label': `Change ${title}`, onclick: () => { state.editing = true; go(path); } }, 'Change')),
      h('dl', { class: 'told' }, list.map((a) => h('div', {}, h('dt', {}, a.question), h('dd', {}, a.answer)))));
    return [
      block('What we’re counting', '/count', setupAnswers(state.entry)),
      block('Today', '/today', fieldAnswers(state.entry, 'today')),
      block('With the change', '/change', fieldAnswers(state.entry, 'change')),
    ];
  }

  return { countScreen, todayScreen, changeScreen, answerCards };
}

/** The numbers side by side, three cases, costs and the running total. */
export function moneySections(v: ReportView, d: Derived | null): Part[] {
  const payback = d?.payback.kind === 'months' ? toNumber(d.payback.months) : null;
  return [
    v.find.length > 0 && h('section', {}, h('h2', {}, 'Numbers to find'),
      h('dl', { class: 'told' }, v.find.map((f) => h('div', {}, h('dt', {}, f.topic), h('dd', {}, f.how))))),
    v.compare.length > 0 && h('section', {}, h('h2', {}, 'Each month, today and with the change'),
      h('table', { class: 'compare' },
        h('thead', {}, h('tr', {}, h('td', {}), h('th', { scope: 'col' }, 'Today'), h('th', { scope: 'col' }, 'With the change'))),
        h('tbody', {}, v.compare.map((c) => h('tr', {}, h('th', { scope: 'row' }, c.label), h('td', {}, c.today), h('td', {}, c.after))))),
      h('p', { class: 'quiet' }, v.keepNote)),
    v.capacity && h('section', { class: 'card' }, h('h2', {}, 'Can you handle it?'), h('p', {}, v.capacity)),
    v.cases.length > 0 && h('section', {}, h('h2', {}, 'What if it doesn’t go to plan?'),
      h('p', {}, 'Things rarely go exactly as hoped, so look at all three before you decide.'),
      h('ul', { class: 'cases' }, v.cases.map((c) => h('li', { class: 'card' }, h('h3', {}, c.label),
        h('dl', {}, c.rows.map((l) => h('div', {}, h('dt', {}, l.label), h('dd', { class: l.low ? 'low' : '' }, l.value)))))))),
    v.costs.length > 0 && h('section', {}, h('h2', {}, 'Costs, and earning them back'),
      h('dl', { class: 'told' }, v.costs.map((c) => h('div', {}, h('dt', {}, c.question), h('dd', {}, c.answer))))),
    d && h('section', {}, h('h2', {}, 'Where you stand over time'),
      runningChart(d.running.map((a, m) => ({ month: m, amount: toNumber(a), label: v.months[m].value })), payback),
      h('dl', { class: 'told' }, v.totals.map((t) => h('div', {}, h('dt', {}, t.label), h('dd', {}, t.value)))),
      h('details', {}, h('summary', {}, 'See every month'),
        h('table', { class: 'compare' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Month'), h('th', { scope: 'col' }, 'Where you stand'))),
          h('tbody', {}, v.months.map((m) => h('tr', {}, h('th', { scope: 'row' }, m.month ? String(m.month) : 'Start'), h('td', {}, m.value))))))),
  ];
}
