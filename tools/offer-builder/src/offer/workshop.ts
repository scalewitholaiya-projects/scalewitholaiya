// The hands-on parts of the offer builder: the crowd check, the ladder, the brick game,
// the sorting board, bonuses and names. Each one redraws only itself.
import { icon } from '../art.ts';
import { h } from '../dom.ts';
import { clearError, radioGroup } from '../ui.ts';
import type { Part } from '../ui.ts';
import type { Field, Row } from './data.v1.ts';
import { CROWD, FIX_KINDS, MOST_BONUSES, OWN, blocksFor, bonusOptions, buyerOf, chosenBlocks, crowd, ideasOf, joinName, nameNotes, nameParts, ownLadder, worthWords } from './engine.ts';
import type { Box, NamePart } from './engine.ts';
import type { Setter } from './fields.ts';
import { longName, nameIdeas, val, vals } from './model.ts';
import { BRICK, CHECKED, LADDERS, LENSES, NIGERIA, findTrade, packOf } from './trades.v1.ts';

const head = (f: Field, ask = f.ask) => h('p', { class: 'ask' }, icon(f.mark ?? 'S1'), h('span', {}, ask));
const error = (id: string) => h('p', { class: 'error', id: `${id}-error` });
const hint = (t: string) => h('p', { class: 'example' }, t);
const away = (url: string, label: string) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, label);

export const story = (f: Field) => h('section', { class: 'card story', id: `field-${f.id}` }, head(f), h('div', { class: 'pair versus' }, f.versus!.map(([title, lines]) => h('div', {}, h('h3', {}, title), lines.map((t) => h('p', {}, t))))), h('p', { class: 'fix' }, f.moral));

const WAYS = { up: 'Growing', flat: 'Slow or flat', down: 'Shrinking' };
export function facts(f: Field, a: Row, set: Setter): HTMLElement {
  const t = packOf(a) ?? findTrade('other')!, ways = t.facts.map((x) => x.way);
  const verdict = !ways.length ? 'We don’t have a trusted number for your kind of business. Here’s a quick way to check: ask three people in your trade if they’re busier than last year, and look up your trade on your country’s statistics website.'
    : ways.every((w) => w === 'up') ? 'Good news: the numbers we found point up. More people are coming, so be the one with the clearest offer.'
      : ways.includes('up') ? 'It’s a mixed picture. Part of this market is growing, and part of it is slow or shrinking. So aim at the growing part.'
        : 'We’ll be honest: this market isn’t growing fast. You can still do very well, but not by being one more of the same. Win by helping a clearer person, better than anyone near them.';
  const labels = ['Hurts the most', 'Can pay', 'Easy to find', 'Maybe growing. Check it'];
  const now = h('p', { class: 'quiet', role: 'status' }, `Your offer is aimed at: ${buyerOf(a)}.`);
  const chips = t.parts.map((who, i) => { const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(buyerOf(a) === who), onclick: () => { set('q03', who); chips.forEach((c) => c.setAttribute('aria-pressed', String(c === b))); now.textContent = `Your offer is aimed at: ${who}.`; } }, h('strong', {}, `${labels[i]}: `), who); return b; });
  return h('section', { class: 'card', id: `field-${f.id}` }, head(f),
    h('ul', { class: 'facts' }, [...t.facts, ...(t.facts.length ? [NIGERIA] : [])].map((x) => h('li', {}, h('span', { class: `way ${x.way}` }, WAYS[x.way]), h('p', {}, x.text), h('p', { class: 'quiet' }, 'Source: ', away(x.url, x.source), `. Checked ${CHECKED}.`)))),
    h('p', { class: 'fix' }, verdict), t.facts.length > 0 && h('p', { class: 'quiet' }, 'More jobs usually means more customers, but not always. Most of these are US numbers, because the US looks ten years ahead. Your town may be different.'),
    h('h3', {}, 'Which part of this market should you aim at?'), h('p', {}, 'These are our ideas, not statistics. Tap one if it fits you better.'), h('div', { class: 'tabs chips' }, chips), now);
}

export function crowdCheck(f: Field, a: Row, set: Setter): HTMLElement {
  const out = h('div', { role: 'status' });
  const draw = () => { const c = crowd(a); out.replaceChildren(...(c.done ? [h('p', { class: 'fix' }, c.line), ...(c.warnings.length ? [h('ul', {}, c.warnings.map((w) => h('li', {}, w)))] : [])] : [])); };
  draw();
  return h('section', { class: 'card', id: `field-${f.id}` }, head(f), hint('Be honest here. Only you see this.'),
    CROWD.map((q) => radioGroup(q.id, [h('span', {}, q.ask)], q.options.map(([value, label]) => ({ value, label })), val(a, q.id), (v) => { clearError(f.id); set(q.id, v); draw(); }, h('p', { class: 'example', id: `${q.id}-example` }, q.why))), error(f.id), out);
}

export function ladder(f: Field, a: Row, set: Setter): HTMLElement {
  const own = h('ol', { class: 'ladder' }), use = h('div', { class: 'buttons' }), said = h('p', { class: 'status', role: 'status' });
  const draw = () => {
    own.replaceChildren(...ownLadder(a).map((x) => h('li', {}, x)));
    use.replaceChildren(...(val(a, 'niche') ? [h('button', { type: 'button', class: 'secondary', onclick: () => { set('q03', val(a, 'niche').slice(0, 100)); draw(); said.textContent = 'Done. Your offer now speaks to them.'; } }, 'Make this who my offer is for')] : []));
  };
  const input = h('input', { type: 'text', id: f.id, maxlength: 100, autocomplete: 'off', 'aria-describedby': `${f.id}-error`, oninput: () => { set(f.id, input.value); said.textContent = ''; draw(); } });
  input.value = val(a, f.id);
  draw();
  return h('section', { class: 'card', id: `field-${f.id}` }, head(f), h('p', {}, 'Same skill, clearer person, higher price. When something is made for exactly you, you stop comparing it. Here are three made-up examples:'),
    h('div', { class: 'cases ladders' }, LADDERS.map((l) => h('div', { class: 'card' }, h('h3', {}, l.title), h('ol', { class: 'ladder' }, l.steps.map(([who, price]) => h('li', {}, who, ' ', h('strong', {}, price))))))),
    h('h3', {}, 'Now yours'), own, h('label', { for: f.id }, 'Add one more detail about them'), hint(`${f.help} For example, “working parents near Hill Road School who both work full time”.`), input, use, said, error(f.id));
}

export function worth(f: Field, a: Row, set: Setter): HTMLElement {
  const out = h('p', { class: 'fix', role: 'status' }, worthWords(a)), cur = val(a, 'currency').toUpperCase();
  const box = (id: string) => { const input = h('input', { type: 'text', inputmode: 'decimal', id, maxlength: 16, autocomplete: 'off', 'aria-describedby': `${f.id}-help ${f.id}-error`, oninput: () => { clearError(f.id); set(id, input.value); out.textContent = worthWords(a); } }); input.value = val(a, id); return input; };
  return h('section', { class: 'card', id: `field-${f.id}` }, head(f), h('p', {}, 'Most people set a price from what the work costs them. Customers think about something else: what the problem costs them. A plumber who stops a flood in ten minutes isn’t selling ten minutes.'),
    h('div', { class: 'field' }, h('label', { for: 'worthCost' }, `${f.parts![0].label}${cur ? ` (${cur})` : ''}`), h('p', { class: 'example', id: `${f.id}-help` }, 'You can skip this. Add up wasted money, lost work and lost time. For example, four hours of cleaning every weekend is about 200 hours a year. A careful guess is fine, and only you see it.'), box('worthCost')), h('div', { class: 'field' }, h('label', { for: 'worthPaid' }, `${f.parts![1].label}${cur ? ` (${cur})` : ''}`), box('worthPaid')), out, error(f.id));
}

export function problems(f: Field, a: Row, set: Setter): HTMLElement {
  const bigBox = h('div', {});
  const draw = () => {
    const picked = chosenBlocks(a);
    const pick = h('select', { id: 'big', onchange: () => set('big', pick.value) }, picked.map((b) => h('option', { value: b.id }, b.say.replace(/[“”]/g, ''))));
    if (picked[0]) pick.value = picked[0].id;
    bigBox.replaceChildren(...(picked.length > 1 ? [h('div', { class: 'field' }, h('label', { for: 'big' }, 'Which one hurts them the most?'), h('p', { class: 'hint' }, 'We’ll put this one in your main promise.'), pick)] : []));
  };
  draw();
  return h('fieldset', { id: `field-${f.id}`, class: 'question', 'aria-describedby': `${f.id}-example ${f.id}-error` }, h('legend', {}, icon(f.mark!), h('span', {}, f.ask)), h('p', { class: 'example', id: `${f.id}-example` }, f.help),
    h('div', { class: 'options' }, blocksFor(a).map((b) => { const box = h('input', { type: 'checkbox', name: f.id, value: b.id, checked: vals(a, 'problems').includes(b.id), onchange: () => { clearError(f.id); set('problems', box.checked ? [...vals(a, 'problems'), b.id] : vals(a, 'problems').filter((x) => x !== b.id)); if (!vals(a, 'problems').includes(val(a, 'big'))) set('big', ''); draw(); } }); return h('label', { class: 'option' }, box, h('span', {}, b.say, h('small', { class: 'under' }, `They’re tired of ${b.pain.replace(/\byour\b/g, 'their').replace(/\byou\b/g, 'they').replace(/\byourself\b/g, 'themselves')}.`))); })),
    bigBox, error(f.id));
}

const BOXES: { id: Box; title: string; what: string }[] = [
  { id: 'lead', title: 'They love it, and it costs you little', what: 'Keep these. Lead with them.' }, { id: 'big', title: 'They love it, but it costs you a lot', what: 'Keep these if your price covers them. They’re why you can charge more.' },
  { id: 'small', title: 'It’s cheap, but they don’t care much', what: 'Let these go. They make your offer longer, not better.' }, { id: 'heavy', title: 'It costs a lot, and they don’t care much', what: 'Let these go first. They eat your profit.' },
];
let redrawBoard = () => {};
export function ideas(f: Field, a: Row, set: Setter): HTMLElement {
  const list = chosenBlocks(a);
  return h('section', { class: 'card', id: `field-${f.id}` }, head(f), hint(list.length ? 'Say yes to an idea if you could do it, even if you don’t do it today. We’ll sort them next.' : 'You didn’t tick a worry from our list, so think of your own fixes in the next box.'),
    list.map((b) => h('fieldset', { class: 'worry' }, h('legend', {}, h('span', {}, b.say)), h('div', { class: 'options' }, b.fixes.map((text, k) => { const id = `${b.id}.${k}`; const box = h('input', { type: 'checkbox', name: f.id, value: id, checked: vals(a, 'ideas').includes(id), onchange: () => { set('ideas', box.checked ? [...vals(a, 'ideas'), id] : vals(a, 'ideas').filter((x) => x !== id)); redrawBoard(); } }); return h('label', { class: 'option' }, box, h('span', {}, h('small', { class: 'tag' }, FIX_KINDS[k]), text)); })))), error(f.id));
}
let brick = 0, spin = 0;
export function mix(f: Field, a: Row, set: Setter): Part[] {
  const use = h('p', { class: 'brick', role: 'status' }, BRICK[brick]), count = h('span', { class: 'quiet' }, `Use ${brick + 1} of ${BRICK.length}`);
  const worries = [...chosenBlocks(a).map((b) => b.pain), ...(val(a, 'myPain') ? [val(a, 'myPain')] : [])];
  const combo = () => { const about = worries.length ? worries[spin % worries.length] : 'their biggest worry', at = LENSES.slice(0, 5).map((l, i) => l.options[(spin * (i + 1) + i) % l.options.length]), wild = LENSES[5].options[spin % 4];
    return [h('p', {}, 'How could you take away ', h('strong', {}, about), ' if…'), h('ul', {}, [`it’s for ${at[0]}`, at[1], `it happens ${at[2]}`, at[3], `they can reach you ${at[4]}`].map((x) => h('li', {}, x))), h('p', { class: 'fix' }, `And what if ${wild}?`)]; };
  const card = h('div', { class: 'spin', role: 'status' }, combo());
  const board = h('div', { id: 'board' });
  const draw = (focus = '') => {
    const all = ideasOf(a);
    const choice = (id: string, label: string, value: string, options: [string, string][]) => { const s = h('select', { id, onchange: () => { set(id, s.value); draw(id); } }, options.map(([v, t]) => h('option', { value: v }, t))); s.value = value; return h('div', { class: 'field' }, h('label', { for: id }, label), s); };
    board.replaceChildren(...BOXES.map((b) => { const mine = all.filter((x) => x.box === b.id); return h('div', { class: `bin ${b.id}` }, h('h3', {}, b.title), h('p', { class: 'quiet' }, b.what), mine.length ? h('ul', {}, mine.map((x) => h('li', {}, h('p', {}, x.text), h('div', { class: 'pair' }, choice(`love-${x.id}`, 'Would they love it?', x.love, [['lots', 'A lot'], ['bit', 'Only a little']]), choice(`cost-${x.id}`, 'What does it cost you?', x.cost, [['little', 'A little'], ['lots', 'A lot']]))))) : h('p', { class: 'quiet' }, b.id === 'small' ? 'Nothing here. Things like branded pens and newsletters usually land in this box.' : 'Nothing here.')); }));
    if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
  };
  redrawBoard = () => draw();
  draw();
  return [h('section', { class: 'card', id: `field-${f.id}` }, head(f), h('p', {}, 'Here’s a small game. What can you do with a brick? Most people say “build a wall” and stop. Keep going.'),
    h('div', { class: 'game' }, use, h('div', { class: 'buttons' }, h('button', { type: 'button', class: 'secondary', onclick: () => { brick = (brick + 1) % BRICK.length; use.textContent = BRICK[brick]; count.textContent = `Use ${brick + 1} of ${BRICK.length}`; } }, 'Show me another use'), count)),
    h('p', {}, 'It’s one brick, with twelve uses. Your skill is the same. You can break it into small pieces, make it bigger, change who gets it, and stack the pieces in new ways. Each piece is a building block for your offer.'),
    h('h3', {}, 'Now do it with your own work'), card, h('div', { class: 'buttons' }, h('button', { type: 'button', class: 'secondary', onclick: () => { spin++; card.replaceChildren(...combo()); } }, 'Mix it again')),
    h('div', { class: 'pair versus' }, h('div', {}, h('h3', {}, 'What if they paid ten times more?'), h('p', {}, 'What would you do for them then? A cleaner might change the sheets, fill the fridge and leave flowers. Now, which part could you do today?')), h('div', {}, h('h3', {}, 'What if they paid almost nothing?'), h('p', {}, 'You’d still have to help them, without being there. A cleaner might send a five-minute plan that keeps the kitchen clean all week. That costs little, and you can give it to everyone.'))),
    h('p', {}, 'Did that give you an idea? Write it the way you’d tell a customer. If it fits, it goes on your offer.'),
    OWN.map((k, i) => { const input = h('input', { type: 'text', id: k, maxlength: 120, autocomplete: 'off', oninput: () => { set(k, input.value); draw(); } }); input.value = val(a, k); return h('div', { class: 'field' }, h('label', { for: k }, `My idea ${i + 1}`), i === 0 && h('p', { class: 'hint' }, 'For example, “We stock your fridge with milk and bread, so you come home to breakfast.”'), input); }), error(f.id)),
  h('section', { class: 'card', id: 'sorting' }, h('h2', {}, 'Keep the gold, drop the rest'), h('p', {}, 'More isn’t better. We sorted your ideas by two things: how much they’d love it, and what it costs you. We guessed, so please correct us. Only the first two boxes go on your offer.'), h('p', { class: 'quiet' }, 'They love it when it matters to them, comes fast and is easy to use. It costs you a lot when a person has to do it every time. Just starting out? A few costly ones are fine. They help you win your first customers, and you can find a cheaper way later.'), board)];
}

export function bonus(f: Field, a: Row, set: Setter): HTMLElement {
  const options = bonusOptions(a), boxes = options.map((x) => { const box = h('input', { type: 'checkbox', name: f.id, value: x.id, checked: vals(a, 'bonus').includes(x.id), onchange: () => { set('bonus', box.checked ? [...vals(a, 'bonus'), x.id] : vals(a, 'bonus').filter((v) => v !== x.id)); cap(); } }); return { box, x }; });
  const cap = () => { const live = vals(a, 'bonus').filter((v) => options.some((x) => x.id === v)).length; for (const { box } of boxes) box.disabled = !box.checked && live >= MOST_BONUSES; };
  cap();
  return h('fieldset', { id: `field-${f.id}`, class: 'question' }, h('legend', {}, icon(f.mark!), h('span', {}, f.ask)), h('p', { class: 'example' }, f.help),
    h('div', { class: 'options' }, boxes.map(({ box, x }) => h('label', { class: 'option' }, box, h('span', {}, x.name ? [h('strong', {}, x.name), h('small', { class: 'under' }, `${x.text}, so ${x.so}.`)] : x.text)))), h('p', { class: 'quiet' }, 'A good bonus has a name, and takes away one more worry. Don’t put a big made-up price on a bonus. People don’t believe it. Just say it’s included.'), error(f.id));
}

export function names(f: Field, a: Row, set: Setter): HTMLElement {
  const notes = h('p', { class: 'quiet', role: 'status' }), list = nameIdeas(a);
  const chips = list.map((n) => h('button', { type: 'button', class: 'chip', onclick: () => { input.value = n; save(n); } }, n));
  const draw = () => { const t = val(a, f.id), good = t ? nameNotes(t, a) : []; chips.forEach((c, i) => c.setAttribute('aria-pressed', String(list[i] === t))); notes.textContent = !t ? '' : good.length ? `Why it works: it ${good.map((x) => (x === 'short enough to remember' ? 'is short enough to remember' : x)).join(', and it ')}.` : 'It doesn’t say who it’s for or what changes yet. Could you add one of those?'; };
  const save = (v: string) => { clearError(f.id); set(f.id, v); draw(); };
  const input = h('input', { type: 'text', id: f.id, maxlength: 70, autocomplete: 'off', 'aria-describedby': `${f.id}-error`, oninput: () => save(input.value) });
  input.value = val(a, f.id);
  draw();
  // Their own name, from small parts. Only the finished name is kept.
  const picks: Partial<Record<NamePart['id'], string>> = {}, made = h('p', { class: 'fix', role: 'status', id: 'made-name' }, 'Pick two or more parts.');
  const use = h('button', { type: 'button', class: 'secondary', disabled: true, onclick: () => { input.value = joinName(picks).slice(0, 70); save(input.value); input.focus(); } }, 'Use this name');
  const maker = nameParts(a, longName(a)).map((p) => { const s = h('select', { id: `part-${p.id}`, onchange: () => { picks[p.id] = s.value; const n = Object.values(picks).filter(Boolean).length, t = joinName(picks); use.disabled = n < 2 || !t || t.length > 70; made.textContent = n < 2 || !t ? 'Pick two or more parts.' : t.length > 70 ? 'That’s too long to remember. Leave one part out.' : t; } }, h('option', { value: '' }, 'Leave it out'), p.options.map((t) => h('option', { value: t }, t))); return h('div', { class: 'field' }, h('label', { for: `part-${p.id}` }, p.label), s); });
  return h('section', { class: 'card', id: `field-${f.id}` }, head(f), hint(f.help!), h('div', { class: 'tabs chips' }, chips), h('div', { class: 'field' }, h('label', { for: f.id }, 'The name on my offer'), input), notes, error(f.id),
    h('h3', {}, 'Or build your own from small parts'), h('p', {}, 'You don’t need them all. Three is plenty.'), h('div', { class: 'pair' }, maker), made, h('div', { class: 'buttons' }, use),
    h('h3', {}, 'Try a name in five seconds'), h('p', {}, 'Say it to someone who doesn’t know your business. Then ask, “What do you think I sell, and who is it for?” If they get it, keep it.'));
}
