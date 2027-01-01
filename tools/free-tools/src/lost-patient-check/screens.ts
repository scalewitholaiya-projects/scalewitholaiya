// Both checks: seven screens and seven questions. What they say comes from ./data.v1.ts or ../lost-customer-check/data.v1.ts.
// The number comes before anything about the owner is asked.
// Answers live in this page's memory. They leave it only when the owner asks for the five messages. See ../details.ts and ../mail.ts.
import { icon } from '../art.ts';
import { CONTACT, whatsappLink } from '../contact.ts';
import { known, placeHere, remember, showWho, visitor } from '../details.ts';
import { announce, copyText, h } from '../dom.ts';
import { emailCheck, emailIsOn } from '../email-on.ts';
import { mailCard } from '../mail.ts';
import { TIPS_ASK, WHATSAPP_ASK } from '../questions/data.v1.ts';
import { band, body, button, clearError, heading, radioGroup, setUpPage, showErrors, type Part } from '../ui.ts';
import { chat, teeth, wire } from './art.ts';
import { headline, reached, testFor, tested } from './headline.ts';
import { MOST, check, type Answers, type Currency, type Decides, type Result, type Sells, type Speed, type Trade } from './model.ts';
import { reportText } from './report.ts';
import type { Words } from './words.ts';

/** What they typed, exactly as they typed it. */
export interface Draft { sells?: Sells | Trade; decides?: Decides; asked: string; booked: string; worth: string; currency: Currency; speed?: Speed; second: string; cantTell: boolean }
const ZONES: Record<string, Currency> = { 'Asia/Dubai': 'AED', 'Asia/Riyadh': 'SAR', 'Europe/London': 'GBP', ...Object.fromEntries(['Dublin', 'Paris', 'Berlin', 'Madrid', 'Rome', 'Amsterdam', 'Brussels', 'Vienna', 'Lisbon', 'Helsinki', 'Athens'].map((x) => [`Europe/${x}`, 'EUR' as const])), ...Object.fromEntries(['Toronto', 'Vancouver', 'Edmonton', 'Winnipeg', 'Halifax'].map((x) => [`America/${x}`, 'CAD' as const])) };
/** Dollars, except where the phone's own clock says they are somewhere with another currency in the list. It asks for nothing and sends nothing. */
const home = (list: readonly Currency[]): Currency => { const c = ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone]; return c && list.includes(c) ? c : 'USD'; };

/** Draws one of the two checks. */
export function start(w: Words) {
  const {
    CANT_TELL, COPY, CURRENCIES, CURRENCY_NAMES, DECIDES_ASK, FORM, HEADLINE_WORDS, LOOK, MARK_WORDS, MESSAGE_RULES, MISTAKE, NAME, PLAN_HREF, PLAN_MESSAGE, READY_TITLE, SELLS_ASK, SPEED_ASK, TOOL,
    ask, errors, lastMonth, marks, messages, nextStep, num, reveal, screenTitles,
  } = w;
  testFor(LOOK);
  const main = document.getElementById('main')!;
  const month = lastMonth();

  const empty = (): Draft => ({ asked: '', booked: '', worth: '', currency: home(CURRENCIES), second: '', cantTell: false });
  let draft = empty();
  let step = 0;
  let given = false, failed = false;
  const contact = { name: '', email: '', phone: '', whatsapp: false, tips: false };

  const count = (typed: string) => { const t = typed.trim().replace(/[,\s]/g, ''); return /^\d+$/.test(t) ? Number(t) : null; };
  const open = () => Math.max(0, (count(draft.asked) ?? 0) - (count(draft.booked) ?? 0));
  const wrongCount = (typed: string, most: number, over: string): string | undefined => {
    const t = typed.trim();
    if (!t) return errors.number;
    if (/^[\d,\s]*\.\d+$/.test(t)) return errors.whole;
    const n = count(t);
    return n === null ? errors.number : n > most ? over : undefined;
  };
  const monthErrors = () => {
    const asked = wrongCount(draft.asked, MOST.asked, errors.big);
    if (!asked && count(draft.asked) === 0) return {};
    return { asked, booked: wrongCount(draft.booked, asked ? MOST.asked : count(draft.asked)!, asked ? errors.big : errors.booked(count(draft.asked)!)), worth: wrongCount(draft.worth, MOST.worth, errors.big) ?? (count(draft.worth) === 0 ? errors.worth : undefined) };
  };
  const replyErrors = () => ({ speed: draft.speed ? undefined : errors.choose, second: !open() || draft.cantTell ? undefined : wrongCount(draft.second, open(), errors.second(open())) });
  const practiceErrors = () => ({ sells: draft.sells ? undefined : errors.choose, decides: draft.decides ? undefined : errors.choose });
  const fine = (e: Record<string, string | undefined>) => !Object.values(e).some(Boolean);

  const nobody = () => count(draft.asked) === 0;
  /** Their answers, once every question on the way has one. */
  function answers(): Answers | null {
    if (!fine(practiceErrors()) || !fine(monthErrors()) || (!nobody() && !fine(replyErrors()))) return null;
    const first = { sells: draft.sells!, decides: draft.decides!, currency: draft.currency };
    if (nobody()) return { ...first, asked: 0, booked: 0, worth: count(draft.worth) ?? 0 };
    return { ...first, asked: count(draft.asked)!, booked: count(draft.booked)!, worth: count(draft.worth)!, speed: draft.speed!, ...(open() && { second: draft.cantTell ? 'unknown' as const : count(draft.second)! }) };
  }
  /** How many of the seven questions have an answer, for the wire. */
  const answered = () => [draft.sells, draft.decides, count(draft.asked) !== null, count(draft.booked) !== null, count(draft.worth), draft.speed, draft.cantTell || count(draft.second) !== null].filter(Boolean).length;

  // ---------- moving between screens ----------

  function go(to: number, replace = false): void {
    step = to;
    // The address stays the same, so a shared link always opens at the start. Back still goes one screen back.
    try { history[replace ? 'replaceState' : 'pushState']({ step }, ''); } catch { /* a page inside another page may not allow it */ }
    render();
  }
  /** For the private preview: puts made-up answers in and opens one screen. */
  function show(made: Partial<Draft> | null, to: number, done = false): void {
    draft = { ...empty(), ...made }; given = done; failed = false;
    go(to);
  }

  /** Where they are, so the preview can put it back after an update. Never the owner's details. */
  const now = () => ({ draft, step, done: given });

  const nav = (label: string, onnext: () => void) => h('div', { class: 'buttons steps-nav' }, button(COPY.back, () => go(step - 1)), button(label, onnext, 'primary'));
  const wireBox = () => h('div', { class: 'wire-box' });
  const drawWire = () => document.querySelector('.wire-box')?.replaceChildren(wire(7, answered(), LOOK));
  const changed = (name?: string) => { if (name) clearError(name); given = false; drawWire(); };
  /** Moves on, or shows what is missing. */
  const next = (wrong: () => Record<string, string | undefined>, to: () => number) => () => { if (!showErrors(wrong())) go(to()); };

  const top = (title: string, text: string, n: number) => band(
    h('p', { class: 'visually-hidden' }, `Step ${n} of 3.`), wireBox(), heading(title), h('p', { class: 'intro' }, text));

  function numberCard(name: 'asked' | 'booked' | 'worth' | 'second', question: string, help: string, o: { extra?: Part; before?: Part; after?: Part; disabled?: boolean } = {}): HTMLElement {
    const input = h('input', {
      id: name, type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 14, disabled: o.disabled, 'aria-describedby': `${name}-help ${name}-error`,
      oninput: () => { draft[name] = input.value; changed(name); if (name === 'asked') later(); },
    });
    input.value = draft[name];
    return h('div', { class: 'question card', id: `field-${name}` },
      h('label', { for: name, class: 'ask' }, h('span', {}, question)), h('p', { class: 'example', id: `${name}-help` }, help),
      h('div', { class: 'typed' }, o.before, input, o.after), o.extra, h('p', { class: 'error', id: `${name}-error` }));
  }
  /** If nobody asked, the next two questions make no sense. */
  function later(): void { for (const name of ['booked', 'worth']) { const el = document.getElementById(`field-${name}`); if (el) el.hidden = nobody(); } }

  // ---------- the screens ----------

  function landing(): Node[] {
    const [first, rest] = HEADLINE_WORDS[headline()];
    return [
      band(h('div', { class: 'hero check-hero' },
        h('div', {},
          h('p', { class: 'for-whom' }, h('span', { 'aria-hidden': 'true' }), COPY.who),
          heading(`${first} `, h('em', {}, rest)),
          h('p', { class: 'intro' }, COPY.intro),
          h('div', { class: 'buttons' }, button(COPY.start, () => { reached('started'); go(1); }, 'primary')),
          h('p', { class: 'quiet' }, COPY.reassurance)),
        chat(w))),
      body(h('section', {}, h('h2', {}, COPY.gainsTitle),
        h('ol', { class: 'check-gains' }, COPY.gains.map(([title, text]) => h('li', {}, h('h3', {}, title), h('p', {}, text)))),
        h('div', { class: 'buttons' }, button(COPY.start, () => { reached('started'); go(1); }, 'primary')),
        h('p', { class: 'check-name' }, NAME))),
    ];
  }

  function practiceScreen(): Node[] {
    const [title, text] = screenTitles.practice;
    return [top(title, text, 1), body(
      radioGroup('sells', [SELLS_ASK.ask], SELLS_ASK.options, draft.sells, (v) => { draft.sells = v as Sells | Trade; changed(); }),
      radioGroup('decides', [DECIDES_ASK.ask], DECIDES_ASK.options, draft.decides, (v) => { draft.decides = v as Decides; changed(); }),
      nav(COPY.next, next(practiceErrors, () => 2)))];
  }

  function monthScreen(): Node[] {
    const [title, text] = screenTitles.month(month), [askedQ, askedHelp] = ask.asked({ sells: draft.sells! }, month);
    const currency = h('select', { id: 'currency', 'aria-label': 'Which money', onchange: () => { draft.currency = currency.value as Currency; changed(); } }, CURRENCIES.map((c) => h('option', { value: c }, CURRENCY_NAMES[c])));
    currency.value = draft.currency;
    return [top(title, text, 2), body(
      numberCard('asked', askedQ, askedHelp), numberCard('booked', ask.booked[0], ask.booked[1]), numberCard('worth', ask.worth[0], ask.worth[1], { after: currency }),
      h('p', { class: 'quiet' }, COPY.countsOnly),
      nav(COPY.next, next(monthErrors, () => (nobody() ? 4 : 3))))];
  }

  function repliesScreen(): Node[] {
    const [title, text] = screenTitles.replies(month), n = open();
    const [q, help] = ask.second(n);
    const cant = h('input', { type: 'checkbox', id: 'cant-tell', onchange: () => {
      draft.cantTell = cant.checked; const input = document.getElementById('second') as HTMLInputElement;
      input.disabled = cant.checked; if (cant.checked) input.value = draft.second = ''; changed('second');
    } });
    cant.checked = draft.cantTell;
    return [top(title, text, 3), body(
      radioGroup('speed', [SPEED_ASK.ask], SPEED_ASK.options, draft.speed, (v) => { draft.speed = v as Speed; changed(); }, h('p', { class: 'example', id: 'speed-example' }, SPEED_ASK.help)),
      n > 0 && numberCard('second', q, help, { disabled: draft.cantTell, after: h('span', {}, `of ${num(n)}`), extra: h('label', { class: 'unsure' }, cant, CANT_TELL) }),
      nav(COPY.reveal, next(replyErrors, () => 4)))];
  }

  function revealScreen(a: Answers, r: Result): Node[] {
    const v = reveal(a, r, month);
    return [
      band(h('p', { class: 'eyebrow' }, NAME), heading(`${v.title[0]} `, h('em', {}, v.title[1])), h('p', { class: 'intro' }, v.lead), a.asked > 0 && teeth(a, r, w), v.year && h('p', { class: 'year' }, v.year)),
      body(
        v.sum.length > 0 && h('section', { class: 'sum card' }, h('h2', {}, v.sumTitle ?? 'How we worked it out'), v.sum.length > 1 ? h('ol', {}, v.sum.map((x) => h('li', {}, x))) : h('p', {}, v.sum[0]), v.half && h('p', { class: 'half' }, v.half)),
        v.wait && h('p', { class: 'wait' }, icon('C2'), h('span', {}, v.wait)),
        h('p', { class: 'quiet' }, v.note),
        h('div', { class: 'buttons steps-nav' }, button(COPY.back, () => go(a.asked ? 3 : 2)), button(v.button, () => go(a.asked ? 5 : 6), 'primary'))),
    ];
  }

  function field(id: 'name' | 'email' | 'phone', props: Record<string, unknown>): HTMLElement {
    const input = h('input', { id: `your-${id}`, 'aria-describedby': `your-${id}-error`, ...props, oninput: () => { contact[id] = input.value; clearError(`your-${id}`); } });
    input.value = contact[id];
    return h('div', { class: 'field', id: `field-your-${id}` }, h('label', { for: `your-${id}` }, FORM[id]), input, h('p', { class: 'error', id: `your-${id}-error` }));
  }
  const tickBox = (id: 'whatsapp' | 'tips', words: string, note?: string) => {
    const box = h('input', { type: 'checkbox', id: `tick-${id}`, onchange: () => { contact[id] = box.checked; } });
    box.checked = contact[id];
    return h('label', { class: 'option' }, box, h('span', {}, words, note && h('small', { class: 'under' }, note)));
  };

  function detailsForm(a: Answers): HTMLElement {
    const who = visitor();
    contact.name ||= who?.name ?? ''; contact.email ||= who?.email ?? '';
    let promised = false;
    const mailed = h('span', {}), explain = () => { promised = emailIsOn(); mailed.textContent = promised ? `${FORM.mailed} ` : ''; };
    explain(); void emailCheck.then(explain);
    const send = h('button', { type: 'submit', class: 'primary' }, FORM.button);
    const submit = async (event: Event) => {
      event.preventDefault();
      if (send.disabled) return;
      const name = contact.name.trim(), email = contact.email.trim(), phone = contact.phone.replace(/[\s().-]/g, '').replace(/^00/, '+');
      if (showErrors({
        'your-name': name ? undefined : FORM.errors.name, 'your-email': /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? undefined : FORM.errors.email,
        'your-phone': /^\+?[1-9]\d{8,14}$/.test(phone) ? undefined : FORM.errors.phone,
      })) return;
      send.disabled = true; send.textContent = 'One moment…';
      remember({ name, email, tips: contact.tips, mail: promised });
      known(TOOL);
      failed = !(await fetch('/api/lead', { method: 'POST', keepalive: true, signal: AbortSignal.timeout(8000), headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'check', name, email, phone, whatsapp: contact.whatsapp, tips: contact.tips, headline: tested(), answers: a, place: placeHere() }) }).then((x) => x.ok).catch(() => false));
      given = true;
      showWho();
      go(6);
    };
    return h('form', { novalidate: true, class: 'card details check-form', onsubmit: (e: Event) => void submit(e) },
      h('h2', {}, FORM.title), h('ol', { class: 'five' }, messages(a.sells).map((m) => h('li', {}, m.title))), h('p', {}, FORM.text),
      h('div', { class: 'pair' }, field('name', { type: 'text', autocomplete: 'name', maxlength: 80 }), field('email', { type: 'email', inputmode: 'email', autocomplete: 'email', maxlength: 254 })),
      field('phone', { type: 'tel', inputmode: 'tel', autocomplete: 'tel', maxlength: 24, placeholder: FORM.phoneHint }),
      tickBox('whatsapp', WHATSAPP_ASK, FORM.whatsappNote), tickBox('tips', TIPS_ASK),
      h('p', { class: 'quiet' }, mailed, `${FORM.notice} ${placeHere() ? `${FORM.place} ` : ''}`, h('a', { href: '/privacy-policy', target: '_blank', rel: 'noopener' }, 'Privacy Policy')),
      send, h('button', { type: 'button', class: 'link skip-form', onclick: () => go(6) }, FORM.skip));
  }

  function mistakeScreen(a: Answers, r: Result): Node[] {
    const m = MISTAKE[r.mistake];
    return [
      band(h('p', { class: 'eyebrow' }, NAME), heading(`${m.title[0]} `, h('em', {}, m.title[1])), h('p', { class: 'intro' }, m.feel),
        h('div', { class: 'today' }, h('h2', {}, 'Do this today'), h('p', {}, m.today))),
      body(
        h('section', {}, h('h2', {}, 'The three mistakes, and yours'), h('ul', { class: 'marks' }, marks(a, r).map((x) => h('li', { class: x.state }, h('h3', {}, x.name), h('strong', { class: 'mark' }, MARK_WORDS[x.state]), h('p', {}, x.text))))),
        given ? h('div', { class: 'buttons' }, button('Back to my five messages', () => go(6), 'primary')) : detailsForm(a),
        h('div', { class: 'buttons' }, button(COPY.back, () => go(4)))),
    ];
  }

  const away = (href: string, label: string, kind?: string) => h('a', { href, class: kind, target: '_blank', rel: 'noopener noreferrer' }, label);
  const booking = () => { const url = new URL(CONTACT.booking!); const place = placeHere(); if (place) url.searchParams.set('utm_source', place); return url.href; };

  function nextBox(a: Answers, r: Result): HTMLElement {
    const n = nextStep(a, r);
    const plan = (main: string) => h('div', { class: 'buttons' }, away(whatsappLink(PLAN_MESSAGE), n.button, main), PLAN_HREF && away(PLAN_HREF, 'See what’s in it', 'secondary'));
    const opens = h('p', { class: 'quiet' }, 'WhatsApp opens with your message typed in. Nothing goes until you press send.');
    if (n.free) return h('div', { class: 'next-box' }, h('h2', {}, n.title), n.text.map((t) => h('p', {}, t)),
      h('div', { class: 'tonight' }, h('h3', {}, n.free.title), h('p', {}, n.free.text), h('div', { class: 'buttons' }, away(`${n.free.href}${placeHere() ? `?from=${placeHere()}` : ''}`, n.free.button, 'primary'))),
      h('div', { class: 'after-call' }, h('h3', {}, w.PLAN_NAME), h('p', {}, n.free.plan), plan('secondary'), opens));
    return h('div', { class: 'next-box' }, h('h2', {}, n.title), n.text.map((t) => h('p', {}, t)),
      n.kind === 'call' ? h('div', { class: 'buttons' }, away(booking(), n.button, r.next === 'keep' ? 'secondary' : 'primary')) : plan('primary'),
      n.kind === 'plan' && opens,
      n.small && h('div', { class: 'after-call' }, h('h3', {}, n.small.title), h('p', {}, n.small.text, ' ', away(n.small.href, n.small.link))));
  }

  function lastScreen(a: Answers, r: Result): Node[] {
    if (!given) return [
      band(h('p', { class: 'eyebrow' }, NAME), heading('What to do ', h('em', {}, 'next.'))),
      body(nextBox(a, r), h('div', { class: 'buttons' }, button(COPY.back, () => go(a.asked ? 5 : 4)), a.asked > 0 && button('Get the five messages after all', () => go(5)))),
    ];
    const first = MISTAKE[r.mistake].first, list = messages(a.sells), status = h('div', { id: 'copy-status', class: 'copy-status' });
    return [
      band(h('p', { class: 'eyebrow' }, NAME), heading(`${READY_TITLE[0]} `, h('em', {}, READY_TITLE[1])), h('p', { class: 'intro' }, `Start with message ${first + 1}. ${MISTAKE[r.mistake].today}`), failed && h('p', { class: 'wait', role: 'alert' }, FORM.failed)),
      body(
        h('ol', { class: 'ready-messages' }, list.map((m, i) => h('li', {}, h('details', { open: i === first }, h('summary', {}, h('span', { class: 'number', 'aria-hidden': 'true' }, String(i + 1)), h('span', {}, m.title, i === first && h('strong', { class: 'mark' }, 'Start here'), h('small', { class: 'under' }, m.when))),
          h('p', { class: 'words bubble' }, m.words), h('button', { type: 'button', class: 'secondary', onclick: (e: Event) => { const b = e.currentTarget as HTMLButtonElement; void copyText(m.words, status, m.title, `“${m.title}” is copied.`).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy this message'; }, 2500); }); } }, 'Copy this message'))))),
        status, h('ul', { class: 'rules' }, MESSAGE_RULES.map((x) => h('li', {}, x))),
        mailCard(TOOL, () => reportText(a, r, month, w), false),
        nextBox(a, r),
        h('div', { class: 'buttons' }, button('See my number again', () => go(4)), button('Start again', () => { draft = empty(); given = false; go(0); }))),
    ];
  }

  // ---------- drawing ----------

  let drawn = false;
  function render(): void {
    const a = answers(), r = a && check(a);
    // Someone who comes back to a screen that needs answers starts where the first one is missing.
    const need = !fine(practiceErrors()) ? 1 : !fine(monthErrors()) ? 2 : !nobody() && !fine(replyErrors()) ? 3 : 7;
    if (step > need || (step > 4 && !r)) step = drawn && need < 4 && answered() ? need : 0;
    if (step === 3 && nobody()) step = 2;
    const screen = step === 0 ? landing() : step === 1 ? practiceScreen() : step === 2 ? monthScreen() : step === 3 ? repliesScreen() : step === 4 ? revealScreen(a!, r!) : step === 5 && a!.asked ? mistakeScreen(a!, r!) : lastScreen(a!, r!);
    main.replaceChildren(...screen);
    if (step === 2) later();
    drawWire();
    if (step === 0) reached('seen');
    if (step === 4) reached('number');
    const title = main.querySelector('h1')!;
    document.title = `${step ? title.textContent : NAME} · ${COPY.brand}`;
    if (drawn) { window.scrollTo(0, 0); title.focus({ preventScroll: true }); if (step === 4) announce(title.textContent ?? ''); }
    drawn = true;
  }

  window.addEventListener('popstate', (event) => { step = Number(event.state?.step) || 0; render(); });
  setUpPage();
  showWho();
  render();
  return { show, now };
}
