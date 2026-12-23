// The short way's screens: four quick steps, three ready-made offers, and one check that it's all true.
import { announce, h } from '../dom.ts';
import { icon } from '../art.ts';
import { band, body, button, clearError, heading, questionCard, radioGroup, showErrors } from '../ui.ts';
import type { Part } from '../ui.ts';
import { scene } from './art.ts';
import { PAY, PRICE_UNITS, YES_RATE } from './data.v1.ts';
import { blocksFor, bonusOptions } from './engine.ts';
import { extract, hasPrivate, removePrivate } from './extract.ts';
import { priceLine, remedy, val, vals } from './model.ts';
import type { Costing, Entry } from './model.ts';
import { plainNumber, toMinor } from './core.ts';
import { HEADACHES, STYLES, compose, nicheOf, quickGap, readyOffers, settlePrice, understand, useKind, whoOptions } from './quick.ts';
import { NICHES, TRADES } from './trades.v1.ts';

export interface Ctx { entry: Entry; back: string; page: number; setPage: (n: number) => void; change: (apply: () => void) => void; go: (path: string) => void; redraw: (focus: string) => void; warning: () => Part }
export const QUICK_STEPS = 4;
const TABS = ['Your work', 'Your people', 'Their worries', 'Your price'];
const SCENES = ['paste', 'who', 'deep', 'clear'];

const top = (n: number, title: string, intro: string, picture: string) => band(
  h('div', { class: 'progress four', 'aria-hidden': 'true' }, Array.from({ length: QUICK_STEPS }, (_, i) => h('span', { class: i < n ? 'done' : '' }))),
  h('div', { class: 'hero short' }, h('div', {}, h('p', { class: 'eyebrow' }, n <= QUICK_STEPS ? `Step ${n} of ${QUICK_STEPS} · ${TABS[n - 1]}` : 'Your ideas are ready'), heading(title), h('p', { class: 'intro' }, intro)), scene(picture)));
/** Goes on, or back to the page they came from once nothing else is missing. */
function onwards(c: Ctx, n: number): void {
  const a = c.entry.a, gap = quickGap(a);
  if (c.back && !gap) { c.go(c.back); return; }
  c.go(n < QUICK_STEPS ? `/quick/${n + 1}` : '/choose');
}
/** After an early answer changes, the chosen offer is built again to match. */
const again = (a: Entry['a']) => { if (val(a, 'option')) compose(a, val(a, 'option')); };

export function quickScreen(n: number, c: Ctx): Node[] {
  return [work, people, worry, price][n - 1](c, vals(c.entry.a, 'problems').length ? 1 : 0);
}

function work(c: Ctx): Node[] {
  const a = c.entry.a, own = a.route === 'own', kinds = h('div', { id: 'kinds' });
  const choose = (id: string) => { c.change(() => useKind(a, id)); clearError('q01'); draw(); };
  const other = () => {
    const pick = h('select', { id: 'kind-list', onchange: () => { if (pick.value) choose(pick.value); } }, h('option', { value: '' }, 'Choose the closest…'),
      TRADES.map((t) => h('optgroup', { label: t.label }, NICHES.filter((k) => k.parent === t.id).map((k) => h('option', { value: k.id }, k.label)), h('option', { value: t.id }, t.id === 'other' ? 'None of these' : `Something else in ${t.label.toLowerCase()}`))));
    pick.value = val(a, 'sub') || val(a, 'trade');
    return h('div', { class: 'field' }, h('label', { for: 'kind-list' }, 'Not right? Pick from the list'), pick);
  };
  function draw(): void {
    const text = val(a, 'q01'), read = understand(text), now = nicheOf(a), list = [...read.niches, ...(now && !read.niches.includes(now) ? [now] : [])];
    kinds.replaceChildren(...(text.length < 4 ? [] : [h('div', { class: 'card found' }, h('h2', {}, now ? 'We think this is you' : 'Which one sounds like you?'), h('p', {}, now ? 'If it’s right, just carry on. Everything after this will be about this kind of work.' : list.length ? 'Tap the closest one.' : 'Pick the closest one, and we’ll build ideas around it.'),
      list.length > 0 && h('div', { class: 'tabs chips' }, list.map((k) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(k === now), onclick: () => { choose(k.id); document.querySelector<HTMLElement>('#kinds [aria-pressed=true]')?.focus(); } }, k.label))),
      other(), !now && val(a, 'trade') && name(),
      hasPrivate(text) && h('div', { class: 'note' }, h('p', {}, 'This may hold a phone number, an email address or a password. We don’t need it here.'), button('Take it out', () => { c.change(() => { a.q01 = removePrivate(text); c.entry.original = val(a, 'q01'); }); c.redraw('#q01'); })))].filter(Boolean) as Node[]));
  }
  const name = () => { const input = h('input', { type: 'text', id: 'label', maxlength: 60, autocomplete: 'off', oninput: () => { c.change(() => { a.label = input.value; }); } }); input.value = val(a, 'label'); return h('div', { class: 'field' }, h('label', { for: 'label' }, 'What do you call it, in a few words?'), input); };
  let guessed = val(a, 'sub');
  const box = h('textarea', { id: 'q01', rows: 4, maxlength: 2000, 'aria-describedby': 'q01-help q01-error', oninput: () => {
    c.change(() => { a.q01 = box.value; c.entry.original = box.value; });
    clearError('q01');
    // Our first guess is already chosen for them. A tap on another one wins.
    const best = understand(box.value).niches[0]?.id ?? '';
    if (best && best !== guessed && (!val(a, 'sub') || val(a, 'sub') === guessed)) { guessed = best; c.change(() => useKind(a, best)); }
    draw();
  } });
  box.value = val(a, 'q01');
  draw();
  const submit = (event: Event) => {
    event.preventDefault();
    if (val(a, 'trade') && !val(a, 'sub') && !val(a, 'label')) c.change(() => { a.label = extract(val(a, 'q01')).find((f) => f.id === 'label')?.set.label ?? ''; });
    const wrong = !val(a, 'q01') ? 'Tell us what you do. One line is enough.' : !val(a, 'trade') ? 'Pick the kind of work that’s closest to yours.' : !val(a, 'label') ? 'Give it a short name, in your own words.' : '';
    if (showErrors({ q01: wrong })) { if (!val(a, 'label') && val(a, 'trade')) { draw(); document.getElementById('label')?.focus(); } return; }
    if (nicheOf(a) || val(a, 'q03')) again(a);
    onwards(c, 1);
  };
  return [top(1, own ? 'Show us what you have' : 'What do you do?', own ? 'Paste what you tell customers today, or just say it in one line. We’ll do the rest.' : 'Say it the way you’d tell a friend. It doesn’t have to be neat, and you can’t get it wrong.', SCENES[0]),
    body(h('form', { novalidate: true, onsubmit: submit },
      questionCard('q01', 'M1', own ? 'What do you sell, who buys it, and what does it cost?' : 'What do you do, and who do you do it for?', own ? 'For example, “We clean offices for small teams, from £80 a week.”' : 'For example, “I braid hair at home for working women.” Tired of typing? Tap the microphone on your phone’s keyboard and talk.', box),
      kinds, h('div', { class: 'buttons' }, button('Back', () => c.go(c.back || '')), h('button', { type: 'submit', class: 'primary' }, 'That’s me, carry on'))), c.warning())];
}

function people(c: Ctx): Node[] {
  const a = c.entry.a;
  const take = (who: string) => { c.change(() => { a.q03 = who; again(a); }); onwards(c, 2); };
  const own = h('input', { type: 'text', id: 'q03', maxlength: 100, autocomplete: 'off', 'aria-describedby': 'q03-error' }), list = whoOptions(a);
  if (!list.includes(val(a, 'q03'))) own.value = val(a, 'q03');
  return [top(2, 'Who do you most like helping?', 'Tap one. You can still say yes to everybody else.', SCENES[1]),
    body(h('div', { class: 'picks', id: 'who' }, list.map((w) => h('button', { type: 'button', class: 'pick', 'aria-pressed': String(val(a, 'q03') === w), onclick: () => take(w) }, w.charAt(0).toUpperCase() + w.slice(1)))),
      h('details', { open: !!own.value }, h('summary', {}, 'Somebody else'), h('form', { novalidate: true, onsubmit: (event: Event) => { event.preventDefault(); if (!own.value.trim()) { showErrors({ q03: 'Tell us who, in a few words.' }); return; } take(own.value.trim()); } }, h('div', { class: 'field', id: 'field-q03' }, h('label', { for: 'q03' }, 'Who are they?'), own, h('p', { class: 'error', id: 'q03-error' })), h('button', { type: 'submit', class: 'secondary' }, 'Use this'))),
      h('div', { class: 'buttons' }, button('Back', () => c.go(c.back || '/quick/1'))), c.warning())];
}

function worry(c: Ctx): Node[] {
  const a = c.entry.a, blocks = blocksFor(a);
  const done = (ids: string[]) => { c.change(() => { a.problems = ids; again(a); }); onwards(c, 3); };
  const boxes = blocks.map((b) => { const input = h('input', { type: 'checkbox', name: 'problems', value: b.id, checked: vals(a, 'problems').includes(b.id) }); return { input, view: h('label', { class: 'option' }, input, h('span', {}, b.say)) }; });
  return [top(3, 'What have you heard them say?', 'Tap one or two. We’ll work out how to solve them, so you don’t have to.', SCENES[2]),
    body(h('form', { novalidate: true, onsubmit: (event: Event) => { event.preventDefault(); const on = boxes.filter((b) => b.input.checked).map((b) => b.input.value); if (!on.length) { showErrors({ problems: 'Tap at least one, or let us choose.' }); return; } done(on); } },
      h('fieldset', { class: 'question', id: 'field-problems', 'aria-describedby': 'problems-error' }, h('legend', {}, icon('C2'), h('span', {}, 'Your customers say, or think…')), h('div', { class: 'options' }, boxes.map((b) => b.view)), h('p', { class: 'error', id: 'problems-error' })),
      h('div', { class: 'buttons' }, button('Back', () => c.go(c.back || '/quick/2')), button('You choose for me', () => done([blocks[0].id, blocks[1].id])), h('button', { type: 'submit', class: 'primary' }, 'Continue'))), c.warning())];
}

const ZONES: [RegExp, string][] = [[/Lagos/, 'NGN'], [/Accra/, 'GHS'], [/Nairobi/, 'KES'], [/Johannesburg/, 'ZAR'], [/London/, 'GBP'], [/Dublin|Paris|Berlin|Madrid|Rome|Amsterdam/, 'EUR'], [/Kolkata|Calcutta/, 'INR'], [/Toronto|Vancouver/, 'CAD'], [/Australia/, 'AUD']];
const homeMoney = () => ZONES.find(([re]) => re.test(Intl.DateTimeFormat().resolvedOptions().timeZone))?.[1] ?? 'USD';
const PAID_NEW = [['none', 'Not yet'], ['enquiries', 'People have asked, but nobody has paid'], ['once', 'Yes, one or two people'], ['several', 'Yes, quite a few']], PAID_OWN = [['once', 'One or two people'], ['several', 'More than that']];
function price(c: Ctx): Node[] {
  const a = c.entry.a, own = a.route === 'own', set = (id: string) => (v: string) => c.change(() => { a[id] = v; });
  if (!val(a, 'currency')) a.currency = homeMoney();
  const amount = h('input', { type: 'text', id: 'price', inputmode: 'decimal', maxlength: 16, autocomplete: 'off', 'aria-describedby': 'price-error', oninput: () => { clearError('price'); c.change(() => { a.price = amount.value; if (a.q16 === 'quote') { delete a.q16; quote.checked = false; } }); } });
  const money = h('input', { type: 'text', id: 'currency', maxlength: 3, list: 'currency-list', autocomplete: 'off', oninput: () => set('currency')(money.value.trim().toUpperCase()) });
  const unit = h('select', { id: 'unit', onchange: () => set('unit')(unit.value) }, PRICE_UNITS.map((u) => h('option', { value: u.value }, u.label)));
  const quote = h('input', { type: 'checkbox', id: 'no-price', checked: a.q16 === 'quote', onchange: () => { clearError('price'); c.change(() => { if (quote.checked) { a.q16 = 'quote'; delete a.price; amount.value = ''; } else delete a.q16; }); } });
  amount.value = val(a, 'price'); money.value = val(a, 'currency'); unit.value = val(a, 'unit') || 'project';
  const yes = h('div', { id: 'more', hidden: a.q05 !== 'several' }, radioGroup('yesRate', [icon('O4'), h('span', {}, 'Of the last ten people who heard your price, how many said yes?')], YES_RATE, val(a, 'yesRate'), set('yesRate')),
    radioGroup('headache', [icon('O3'), h('span', {}, 'What’s your biggest headache right now?')], HEADACHES, val(a, 'headache'), set('headache')));
  const days = h('input', { type: 'text', id: 'delivN', inputmode: 'numeric', maxlength: 3, autocomplete: 'off', oninput: () => { clearError('gets'); c.change(() => { a.delivN = days.value; a.delivU = 'calendar days'; }); } });
  days.value = val(a, 'delivN');
  const daysBox = h('div', { class: 'field', hidden: a.gets !== 'door' }, h('label', { for: 'delivN' }, 'How many days does that take, even in a bad week?'), days);
  const submit = (event: Event) => {
    event.preventDefault();
    const n = plainNumber(val(a, 'price')), cur = val(a, 'currency'), thing = a.kindOf !== 'service';
    const wrong = { price: a.q16 === 'quote' ? '' : !val(a, 'price') ? 'Type your price, or tick the box below it.' : !n || !Number(n) ? 'Use a plain number, such as 1,200 or 45.50.' : !/^[A-Z]{3}$/.test(cur) ? 'Use the three letters for your money, such as NGN, GBP or USD.' : toMinor(val(a, 'price'), cur) === null ? 'That amount doesn’t work with this money.' : '',
      gets: thing && (!val(a, 'gets') || (a.gets === 'door' && !(/^\d{1,3}$/.test(val(a, 'delivN')) && Number(a.delivN) > 0))) ? 'Tell us how they get it, and how many days it takes.' : '', q05: val(a, 'q05') ? '' : 'Please choose one.', yesRate: a.q05 === 'several' && !val(a, 'yesRate') ? 'Please choose one. A guess is fine.' : '', headache: a.q05 === 'several' && !val(a, 'headache') ? 'Please choose one.' : '' };
    if (showErrors(wrong)) return;
    c.change(() => { if (a.q16 !== 'quote' && !['from', 'range', 'recurring'].includes(val(a, 'q16'))) a.q16 = 'fixed'; if (a.q05 !== 'several') { delete a.yesRate; delete a.headache; } settlePrice(a); if (a.q16 === 'recurring') a.minTerm = val(a, 'minTerm') || '0'; if (val(a, 'option')) { a.q12 = a.q16 === 'recurring' ? 'ongoing' : 'agreed'; again(a); } });
    onwards(c, 4);
  };
  return [top(4, own ? 'What do you charge today?' : 'What will you charge?', own ? 'Check the price, and tell us how it’s going.' : 'A first number is fine. You can change it any time.', SCENES[3]),
    body(h('form', { novalidate: true, onsubmit: submit },
      h('fieldset', { class: 'question', id: 'field-price' }, h('legend', {}, icon('S4'), h('span', {}, 'Your price')), h('div', { class: 'pair' }, h('div', { class: 'field' }, h('label', { for: 'price' }, 'How much?'), amount), h('div', { class: 'field' }, h('label', { for: 'unit' }, 'For each…'), unit), h('div', { class: 'field' }, h('label', { for: 'currency' }, 'Which money?'), money, h('datalist', { id: 'currency-list' }, 'NGN,USD,GBP,EUR,GHS,KES,ZAR,INR,CAD,AUD'.split(',').map((v) => h('option', { value: v }))))),
        h('label', { class: 'option' }, quote, h('span', {}, 'I don’t have one price. I look at the job first')), h('p', { class: 'error', id: 'price-error' })),
      a.kindOf !== 'service' && radioGroup('gets', [icon('D2'), h('span', {}, 'How do they get it?')], [{ value: 'collect', label: 'They pick it up' }, { value: 'door', label: 'We bring or send it' }], val(a, 'gets'), (v) => { set('gets')(v); daysBox.hidden = v !== 'door'; }), a.kindOf !== 'service' && daysBox,
      radioGroup('q05', [icon('M4'), h('span', {}, own ? 'How many people have paid you for it?' : 'Has anyone paid you for this yet?')], (own ? PAID_OWN : PAID_NEW).map(([value, label]) => ({ value, label })), val(a, 'q05'), (v) => { set('q05')(v); yes.hidden = v !== 'several'; }), yes,
      h('div', { class: 'buttons' }, button('Back', () => c.go(c.back || '/quick/3')), h('button', { type: 'submit', class: 'primary' }, c.back ? 'Save and go back' : 'Build my offers'))), c.warning())];
}

/** Three whole offers. The owner only has to point. */
export function chooseScreen(c: Ctx): Node[] {
  const a = c.entry.a, all = readyOffers(a), from = (c.page * 3) % all.length, line = priceLine({ ...a, minTerm: val(a, 'minTerm') || '0' });
  const take = (id: string) => { c.change(() => { compose(a, id); c.entry.done = [...new Set([...c.entry.done, 'sell', 'buyer', 'change', 'price', 'problems', 'ideas', 'boost', 'name', 'limits'])]; }); c.go(c.back && !quickGap(a) ? c.back : '/true'); };
  return [top(5, 'Which one would you be proud to send?', 'We looked at your customers’ worries from different sides, and built these for you. Tap the one that feels right. You can change any word later.', 'bricks'),
    body(h('ol', { class: 'ready', id: 'ready' }, all.slice(from, from + 3).map((x) => h('li', { class: `card${val(a, 'option') === x.id ? ' chosen' : ''}` },
      h('p', { class: 'eyebrow' }, STYLES[x.style]), h('h2', {}, x.name), h('p', { class: 'fix' }, x.line), x.moment && h('p', { class: 'moment' }, x.moment),
      h('h3', {}, 'What you’d do for them'), h('ul', {}, x.ideas.map((i) => h('li', {}, i.text))), h('p', {}, h('strong', {}, `A gift: ${x.bonus.name}. `), `${x.bonus.text}.`), line && h('p', { class: 'quiet' }, line),
      button('Use this one', () => take(x.id), 'primary')))),
      h('div', { class: 'buttons' }, button('Back', () => c.go(c.back || '/quick/4')), button('Show me three more', () => { c.setPage(c.page + 1); c.redraw('h1'); announce('Here are three more.'); })),
      h('p', { class: 'quiet' }, 'These ideas come from what we know about your kind of business. They’re not a promise of sales. You’ll check that everything is true on the next page.'), c.warning())];
}

/** The software guessed. Only the owner knows what's true, so this is the one check we never skip. */
export function trueScreen(c: Ctx, costs: Costing): Node[] {
  const e = c.entry, a = e.a, x = readyOffers(a).find((o) => o.id === val(a, 'option')), set = (id: string) => (v: string) => c.change(() => { a[id] = v; });
  const tick = (on: boolean, text: string, flip: (on: boolean) => void) => { const input = h('input', { type: 'checkbox', checked: on, onchange: () => c.change(() => flip(input.checked)) }); return h('label', { class: 'option' }, input, h('span', {}, text)); };
  const toggle = (id: 'ideas' | 'bonus', item: string) => (on: boolean) => { a[id] = on ? [...vals(a, id), item] : vals(a, id).filter((v) => v !== item); };
  const texts = Object.fromEntries(blocksFor(a).flatMap((b) => b.fixes.map((f, k) => [`${b.id}.${k}`, f]))), gift = bonusOptions(a).find((g) => g.id === x?.bonus.id);
  const ideas = [...new Set([...(x?.ideas.map((i) => i.id) ?? []), ...vals(a, 'ideas')])].filter((i) => texts[i]);
  const item = h('textarea', { id: 'item1', rows: 3, maxlength: 160, 'aria-describedby': 'item1-error', oninput: () => { clearError('item1'); set('item1')(item.value.replace(/\s+/g, ' ')); } });
  item.value = val(a, 'item1');
  const typed = (id: string, label: string, help: string, max = 120) => { const input = h('input', { type: 'text', id, maxlength: max, autocomplete: 'off', oninput: () => set(id)(input.value) }); input.value = val(a, id); return h('div', { class: 'field' }, h('label', { for: id }, label), h('p', { class: 'hint' }, help), input); };
  // The full promise, exactly as customers will read it.
  const promise = remedy({ ...e, a: { ...a, kind: val(a, 'kind') && a.kind !== 'none' ? a.kind : nicheOf(a)?.pledge ?? 'fix', pledgeOk: 'yes' } }, { ...costs, exposure: null }).text;
  const pay = a.q16 === 'recurring' ? PAY.filter((p) => ['period', 'after', 'agreed'].includes(p.value)) : PAY.filter((p) => p.value !== 'period');
  const extra = h('div', { class: 'field', hidden: a.extraPay !== 'yes' }, h('label', { for: 'extraPayX' }, 'What is it, and how much?'), (() => { const i = h('input', { type: 'text', id: 'extraPayX', maxlength: 160, autocomplete: 'off', oninput: () => { clearError('extraPay'); set('extraPayX')(i.value); } }); i.value = val(a, 'extraPayX'); return i; })());
  const term = h('input', { type: 'text', id: 'minTerm', inputmode: 'numeric', maxlength: 3, autocomplete: 'off', 'aria-describedby': 'minTerm-error', oninput: () => { clearError('minTerm'); set('minTerm')(term.value); } });
  term.value = val(a, 'minTerm') || '0';
  const submit = (event: Event) => {
    event.preventDefault();
    if (showErrors({ item1: val(a, 'item1') ? '' : 'Say the main thing they get.', minTerm: a.q16 !== 'recurring' || /^\d{1,3}$/.test(val(a, 'minTerm')) ? '' : 'Use a whole number, such as 0 or 3.', pledgeOk: val(a, 'pledgeOk') ? '' : 'Please choose one.', pay: val(a, 'pay') ? '' : 'Please choose one.', extraPay: !val(a, 'extraPay') ? 'Please choose one.' : a.extraPay === 'yes' && !val(a, 'extraPayX') ? 'Say what it is, so nobody gets a surprise.' : '' })) return;
    c.go('/preview');
  };
  return [band(h('p', { class: 'eyebrow' }, 'Last check'), heading('Is this true for you?'), h('p', { class: 'intro' }, 'We filled this in for you. Untick anything you can’t really do. It takes a minute, and it’s what makes people trust you.')),
    body(h('form', { novalidate: true, onsubmit: submit },
      questionCard('item1', 'O1', 'The main thing they get', 'We wrote this for you. Change it if it isn’t quite right.', item),
      h('fieldset', { class: 'question' }, h('legend', {}, icon('A3'), h('span', {}, 'You could do these for every customer')), h('p', { class: 'example' }, 'Untick the ones you can’t.'), h('div', { class: 'options' },
        ideas.map((i) => tick(vals(a, 'ideas').includes(i), texts[i], toggle('ideas', i))), gift && tick(vals(a, 'bonus').includes(gift.id), `A gift: ${gift.name}. ${gift.text}`, toggle('bonus', gift.id)),
        a.kindOf !== 'product' && ['theirs', 'online'].includes(val(a, 'where')) && tick(true, a.where === 'theirs' ? 'You go to them' : 'It all happens online', (on) => { a.where = on ? (nicheOf(a)?.where === 'online' ? 'online' : 'theirs') : 'mix'; }))),
      promise && radioGroup('pledgeOk', [icon('O4'), h('span', {}, 'Could you promise this to every customer?')], [{ value: 'yes', label: 'Yes, I could keep that promise' }, { value: 'no', label: 'Not now. Leave it out' }], val(a, 'pledgeOk') === 'unsure' ? '' : val(a, 'pledgeOk'), (v) => c.change(() => { a.pledgeOk = v; a.kind = v === 'yes' ? nicheOf(a)?.pledge ?? 'fix' : 'none'; }), h('p', { class: 'words example' }, promise)),
      radioGroup('pay', [icon('M4'), h('span', {}, 'When do they pay you?')], pay, val(a, 'pay'), set('pay')),
      a.q16 === 'recurring' && questionCard('minTerm', 'D4', `Must they stay for a number of ${val(a, 'unit')}s?`, 'Leave it at 0 if they can stop whenever they like.', term),
      radioGroup('extraPay', [icon('S4'), h('span', {}, 'Is there anything else they must pay, like delivery?')], [{ value: 'no', label: 'No. The price is the full price' }, { value: 'yes', label: 'Yes' }], val(a, 'extraPay'), (v) => { set('extraPay')(v); extra.hidden = v !== 'yes'; }), extra,
      h('div', { class: 'card' }, typed('seller', 'Your business name', 'You can leave this empty.', 80), typed('contact', 'Where should they reply?', 'You can leave this empty. For example, your business number. Customers will see it.')),
      h('div', { class: 'buttons' }, button('Back', () => c.go('/choose')), h('button', { type: 'submit', class: 'primary' }, 'Show my offer'))), c.warning())];
}
