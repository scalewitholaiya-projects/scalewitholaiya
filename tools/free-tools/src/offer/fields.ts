// Draws one question of any kind. Answers go straight back through `set`.
import { icon } from '../art.ts';
import { h } from '../dom.ts';
import { clearError, questionCard, radioGroup } from '../ui.ts';
import type { Part } from '../ui.ts';
import { DUTIES, DUTY_WORDS, HESITATIONS, IDEAS, MOMENTS } from './data.v1.ts';
import type { Field, Option, Row, Sub, V } from './data.v1.ts';
import { dutiesOf, val, vals } from './model.ts';
import { CORE_WORDS } from './trades.v1.ts';
import { bonus, crowdCheck, facts, ideas, ladder, mix, names, problems, story, worth } from './workshop.ts';

export type Setter = (id: string, value: V) => void;
const YES_NO: Option[] = [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'Not yet' }];
const example = (name: string, help?: string) => (help ? h('p', { class: 'example', id: `${name}-example` }, help) : undefined);

function typed(id: string, value: string, set: (v: string) => void, o: { long?: boolean; type?: string; max?: number; list?: string; describe: string }): HTMLElement {
  const props = { id, maxlength: o.max ?? 160, autocomplete: 'off', 'aria-describedby': o.describe };
  const input: HTMLInputElement | HTMLTextAreaElement = o.long
    ? h('textarea', { ...props, rows: 4 })
    : h('input', { ...props, type: ['date', 'datetime'].includes(o.type!) ? (o.type === 'date' ? 'date' : 'datetime-local') : 'text', inputmode: o.type === 'num' ? 'decimal' : undefined, list: o.list && `${id}-list` });
  input.value = value;
  input.addEventListener('input', () => set(input.value));
  return input;
}
function dropDown(id: string, options: Option[], value: string, set: (v: string) => void, describe: string): HTMLSelectElement {
  const select = h('select', { id, 'aria-describedby': describe, onchange: () => set(select.value) }, h('option', { value: '' }, 'Choose…'), options.map((o) => h('option', { value: o.value }, o.note ? `${o.label} (${o.note})` : o.label)));
  select.value = value;
  return select;
}

/** Only the choices that make sense for what they sell. */
const fits = (f: Field, a: Row) => f.options!.filter((o) => o.only?.(a) ?? true);
/** Tick boxes, where some choices clear all the others. */
function checks(f: Field, name: string, a: Row, set: Setter): HTMLElement {
  const box = h('fieldset', { id: `field-${name}`, class: 'question', 'aria-describedby': `${f.help ? `${name}-example ` : ''}${name}-error` },
    h('legend', {}, icon(f.mark ?? 'S1'), h('span', {}, f.ask)), example(name, f.help) ?? h('p', { class: 'example' }, 'Choose all that fit.'),
    h('div', { class: 'options' }, fits(f, a).map((o) => {
      const input = h('input', { type: 'checkbox', name, value: o.value, checked: vals(a, f.id).includes(o.value), onchange: () => {
        const alone = f.alone ?? [];
        const now = !input.checked ? vals(a, f.id).filter((v) => v !== o.value) : alone.includes(o.value) ? [o.value] : [...vals(a, f.id).filter((v) => !alone.includes(v)), o.value];
        for (const other of box.querySelectorAll<HTMLInputElement>('input')) other.checked = now.includes(other.value);
        clearError(name);
        set(f.id, now);
      } });
      return h('label', { class: 'option' }, input, h('span', {}, o.label, o.note && (o.note.length > 40 ? h('small', { class: 'under' }, o.note) : h('small', {}, ` (${o.note})`))));
    })), h('p', { class: 'error', id: `${name}-error` }));
  return box;
}

function group(f: Field, name: string, key: (id: string) => string, a: Row, set: Setter): HTMLElement {
  const part = (p: Sub) => {
    const id = key(p.id), value = val(a, p.id), describe = `${name}-error`, save = (v: string) => { clearError(name); set(p.id, v); };
    return h('div', { class: 'field' }, h('label', { for: id }, p.label),
      p.type === 'pick' ? dropDown(id, p.options!, value, save, describe) : typed(id, value, (v) => save(p.id === 'currency' ? v.trim().toUpperCase() : v), { type: p.type, list: p.list, describe, max: p.type === 'num' ? 16 : 160 }),
      p.list && h('datalist', { id: `${id}-list` }, p.list.split(',').map((v) => h('option', { value: v }))));
  };
  return h('fieldset', { id: `field-${name}`, class: 'question', 'aria-describedby': f.help ? `${name}-example` : undefined },
    h('legend', {}, icon(f.mark ?? 'S4'), h('span', {}, f.ask)), example(name, f.help),
    h('div', { class: f.parts!.some((p) => p.type === 'num' || p.type === 'date') ? 'pair' : '' }, f.parts!.filter((p) => p.show?.(a) ?? true).map(part)),
    h('p', { class: 'error', id: `${name}-error` }));
}

function personal(f: Field, a: Row, set: Setter): Part[] {
  const idea = MOMENTS[val(a, 'q07')];
  return [
    questionCard('personal', f.mark!, idea ? 'Here’s a moment for your offer. Does it sound like your customer?' : 'What’s one good moment in their day afterwards?', f.help!, typed('personal', val(a, 'personal'), (v) => { clearError('personal'); set('personal', v); }, { describe: 'personal-help personal-error' }),
      h('div', { class: 'options own' }, ([['keep', 'Yes, put it on my offer'], ['drop', 'Leave it out']] as const).map(([value, label]) => h('label', { class: 'option' },
        h('input', { type: 'radio', name: 'personalUse', value, checked: a.personalUse === value, onchange: () => { clearError('personal'); set('personalUse', value); } }), h('span', {}, label))))),
  ];
}
function idea(f: Field, a: Row, set: Setter): HTMLElement {
  const worry = val(a, 'q10') || 'unsure', it = IDEAS[worry], name = HESITATIONS.find((x) => x.value === worry)!.label;
  const lead = h('p', { class: 'example', id: 'idea-example' }, worry === 'unsure' ? it.idea : `You said they worry about this: “${name}”. ${it.idea}`);
  if (!it.line) return h('div', { class: 'card', id: 'field-idea' }, h('p', { class: 'ask' }, icon(f.mark!), f.ask), lead, h('p', { class: 'error', id: 'idea-error' }));
  return radioGroup('idea', [icon(f.mark!), h('span', {}, f.ask)], [{ value: 'yes', label: 'I do this already. Add it to my offer' }, { value: 'later', label: 'Good idea, but not yet' }, { value: 'no', label: 'It doesn’t fit' }], val(a, 'ideaUse'), (v) => set('ideaUse', v), lead);
}
function duties(f: Field, a: Row, set: Setter): HTMLElement {
  return h('fieldset', { id: 'field-duties', class: 'question' }, h('legend', {}, icon(f.mark!), h('span', {}, f.ask)), h('p', { class: 'example' }, f.help),
    dutiesOf(a).map((d) => {
      const id = `duty-${d.id}`, save = (key: string) => (v: string) => { clearError('duties'); set(key, v); };
      return h('div', { class: 'duty' }, h('h3', {}, DUTIES.find((x) => x.value === d.id)!.label),
        h('div', { class: 'field' }, h('label', { for: `text-${id}` }, 'What exactly do you need?'), typed(`text-${id}`, d.text, save(`dutyText-${d.id}`), { describe: 'duties-error' }), h('p', { class: 'hint' }, `For example, “${DUTY_WORDS[d.id]}”.`)),
        d.locked ? h('p', { class: 'note' }, 'Only your customer can do this one, so it stays on their list.')
          : [h('div', { class: 'field' }, h('label', { for: id }, 'Who does it?'), dropDown(id, [{ value: 'keep', label: 'They do it' }, { value: 'prefill', label: 'We fill in what we can, and they check it' }, { value: 'handle', label: 'We do it for them' }], d.who, save(id), 'duties-error')),
            d.who && d.who !== 'keep' && h('div', { class: 'field' }, h('label', { for: `in-${id}` }, 'Is that in your price today?'), dropDown(`in-${id}`, YES_NO, d.fits, save(`dutyIn-${d.id}`), 'duties-error'),
              d.fits === 'no' && h('p', { class: 'hint' }, 'Then your offer still asks them for it. We’ll keep this as a private idea until you’ve checked the cost.'))]);
    }), h('p', { class: 'error', id: 'duties-error' }));
}

/** Three great answers, and starting points to tap, go right above the box they help with. */
function withHelp(f: Field, a: Row, set: Setter, view: Part | Part[], name: string): Part | Part[] {
  const suggest = f.suggest?.(a) ?? [], el = (Array.isArray(view) ? view[0] : view) as HTMLElement;
  if (!f.great && !suggest.length) return view;
  const anchor = el.querySelector('.options, input, textarea, .pair, .chips');
  const spot = [...el.children].find((c) => anchor && c.contains(anchor)) ?? el.lastElementChild;
  if (f.great) el.insertBefore(h('div', { class: 'great' }, h('p', {}, h('strong', {}, 'What great looks like')), h('ul', {}, f.great.map((t) => h('li', {}, t)))), spot);
  if (suggest.length) el.insertBefore(h('div', {}, h('p', { class: 'hint' }, 'Need a start? Tap one, then make it your own.'), h('div', { class: 'tabs chips suggest' }, suggest.map((t) => h('button', { type: 'button', class: 'chip', onclick: () => { const box = document.getElementById(name) as HTMLInputElement; box.value = t; clearError(name); set(f.id, t); box.focus(); } }, t)))), spot);
  return view;
}
/** `row` keeps names apart when the same questions repeat for several customers. */
export function fieldView(f: Field, a: Row, set: Setter, row = ''): Part | Part[] { return withHelp(f, a, set, draw(f, a, set, row), `${f.id}${row}`); }
function draw(f: Field, a: Row, set: Setter, row: string): Part | Part[] {
  const key = (id: string) => `${id}${row}`, name = key(f.id), save = (v: string) => { clearError(name); set(f.id, v); };
  switch (f.kind) {
    case 'story': return story(f);
    case 'facts': return facts(f, a, set);
    case 'crowd': return crowdCheck(f, a, set);
    case 'ladder': return ladder(f, a, set);
    case 'worth': return worth(f, a, set);
    case 'problems': return problems(f, a, set);
    case 'ideas': return ideas(f, a, set);
    case 'mix': return mix(f, a, set);
    case 'bonus': return bonus(f, a, set);
    case 'names': return names(f, a, set);
    case 'pick': if (f.id === 'core') { const say = h('p', { class: 'fix', role: 'status' }, CORE_WORDS[val(a, 'core') as 'health']?.say ?? ''); return [radioGroup(name, [icon(f.mark!), h('span', {}, f.ask)], f.options!, val(a, f.id), (v) => { save(v); say.textContent = CORE_WORDS[v as 'health'].say; }, example(name, f.help)), say]; }
      if (f.says) { const say = h('p', { class: 'fix', role: 'status' }, f.says[val(a, f.id)] ?? ''); return [radioGroup(name, [icon(f.mark!), h('span', {}, f.ask)], fits(f, a), val(a, f.id), (v) => { save(v); say.textContent = f.says![v] ?? ''; }, example(name, f.help)), say]; }
      return radioGroup(name, [icon(f.mark ?? 'D1'), h('span', {}, f.ask)], fits(f, a), val(a, f.id), save, example(name, f.help));
    case 'many': return checks(f, name, a, set);
    case 'group': return group(f, name, key, a, set);
    case 'personal': return personal(f, a, set);
    case 'idea': return idea(f, a, set);
    case 'duties': return duties(f, a, set);
    default: return questionCard(name, f.mark ?? 'M1', f.ask, f.help ?? '', typed(name, val(a, f.id), save, { long: f.kind === 'long', max: f.max, describe: `${f.help ? `${name}-help ` : ''}${name}-error` }));
  }
}
