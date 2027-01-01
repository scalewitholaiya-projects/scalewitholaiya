// The seven questions after a result. Shown only when the website says they are switched on.
// Nothing is sent until the visitor presses the button, and "No, thank you" sends nothing at all.
import { CONTACT } from '../contact.ts';
import { placeHere, visitor, type Tool } from '../details.ts';
import { icon } from '../art.ts';
import { announce, h } from '../dom.ts';
import { PATHWAY } from '../side.ts';
import { BOOK_BUTTON, button, clearError, radioGroup, showErrors } from '../ui.ts';
import { CONTACT_ASK, CONTACT_OPTIONS, HEADING, HOW_USED, INTRO, MAX_WHAT, NOTICE_VERSIONS, PAGE_HEADING, PAGE_INTRO, POINTS_NOTICE, QUESTIONS, WHATSAPP_ASK, type Answers } from './data.v1.ts';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
type State = 'closed' | 'open' | 'sending' | 'failed' | 'sent' | 'declined';
// Kept while the page is open, so going back to edit a result doesn't lose them. Never stored.
const answers: Answers = {};
const extra = { contact: '', phone: '', whatsapp: false, name: '', email: '' };
let state: State = 'closed';

type Switch = { on: boolean; cards: boolean };
let asked: Promise<Switch> | null = null;
/** Asked once, and only when there is a result to show. */
const website = () => (asked ??= fetch('/api/lead').then((r) => (r.ok ? r.json() : null)).then((r) => ({ on: r?.on === true, cards: r?.cards === true })).catch(() => ({ on: false, cards: false })));
const post = (body: object) => fetch('/api/lead', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

const told = new Set<string>();
/** "found" is only for the website check, which told them we keep it. */
export interface Found { website: string; missing: string[] }
async function finished(tool: Tool, found?: Found): Promise<void> {
  const who = visitor();
  const once = tool + (found ? ` ${found.website}` : '');
  if (!who || told.has(once) || !(await website()).cards) return;
  told.add(once);
  await post({ kind: 'finished', tool, email: who.email, ...found }).catch(() => told.delete(once));
}

export function questionsCard(tool: Tool | null, sample = false, found?: Found): HTMLElement {
  const box = h('div', { class: `wrap body asks${tool ? '' : ' alone'} no-print`, hidden: true });
  if (sample) return box;
  if (tool) void finished(tool, found);
  void website().then(({ on }) => { if (on) { box.hidden = false; draw(); } });

  const show = (next: State, focus = true) => {
    state = next;
    draw();
    if (focus) box.querySelector<HTMLElement>('h2')?.focus();
  };

  async function submit(event: Event): Promise<void> {
    event.preventDefault();
    if (state === 'sending') return;
    const who = visitor() ?? { name: extra.name.trim(), email: extra.email.trim() };
    const phone = extra.phone.replace(/[\s().-]/g, '');
    if (showErrors({
      'ask-name': who.name ? undefined : 'Please enter your name.',
      'ask-email': EMAIL.test(who.email) ? undefined : 'Please enter your full email address, like name@example.com.',
      'ask-phone': !phone || /^\+?\d{7,15}$/.test(phone) ? undefined : 'Please check the number, or leave it empty.',
      'ask-contact': extra.contact ? undefined : 'Please choose one, so we know what you’re comfortable with.',
    })) return;
    if (extra.contact === 'no') return show('declined');
    show('sending', false);
    const ok = await post({ kind: 'answers', tool: tool ?? undefined, name: who.name, email: who.email, answers, notice: NOTICE_VERSIONS[0], contact: extra.contact, phone: phone || undefined, whatsapp: Boolean(phone) && extra.whatsapp, ...(tool && { pathway: PATHWAY }), place: placeHere() })
      .then((r) => r.ok).catch(() => false);
    show(ok ? 'sent' : 'failed');
    announce(ok ? 'Your answers were sent to Ismail.' : 'Your answers were not sent. Please try again.');
  }

  const typed = (id: string, label: string, key: 'phone' | 'name' | 'email', props: Record<string, unknown>) => {
    const input = h('input', { id, 'aria-describedby': `${id}-error`, ...props, oninput: () => { extra[key] = input.value; clearError(id); } });
    input.value = extra[key];
    return h('div', { class: 'field', id: `field-${id}` }, h('label', { for: id }, label), input, h('p', { class: 'error', id: `${id}-error` }));
  };

  const policy = (text: string) => h('a', { href: '/privacy-policy', target: '_blank', rel: 'noopener' }, text);
  const pointsNotice = () => h('div', { class: 'points-notice', role: 'note' }, icon('F1'),
    h('p', {}, h('strong', {}, POINTS_NOTICE.title), ` ${POINTS_NOTICE.text} `, policy('Privacy Policy')));

  function form(): HTMLElement {
    const what = h('input', { type: 'text', id: 'ask-what', maxlength: MAX_WHAT, autocomplete: 'off', oninput: () => { answers.what = what.value; } });
    what.value = answers.what ?? '';
    const whatsapp = h('input', { type: 'checkbox', id: 'ask-whatsapp', onchange: () => { extra.whatsapp = whatsapp.checked; } });
    whatsapp.checked = extra.whatsapp;
    return h('form', { novalidate: true, onsubmit: (e: Event) => void submit(e) },
      state === 'failed' && h('p', { class: 'error', role: 'alert' }, 'We couldn’t send your answers just now. Nothing was lost. Please try again, or message Ismail on WhatsApp below.'),
      !visitor() && h('div', { class: 'pair' },
        typed('ask-name', 'Your name', 'name', { type: 'text', autocomplete: 'name', maxlength: 80 }),
        typed('ask-email', 'Your email address', 'email', { type: 'email', autocomplete: 'email', maxlength: 254 })),
      QUESTIONS.map((q, i) => (q.options.length
        ? radioGroup(`ask-${q.id}`, [`${i + 1}. ${q.ask}`], q.options, answers[q.id], (v) => { answers[q.id] = v; })
        : h('div', { class: 'question card' }, h('label', { for: 'ask-what', class: 'ask' }, `${i + 1}. ${q.ask}`), h('p', { class: 'example' }, 'One short line is enough. Please leave out private details.'), what))),
      radioGroup('ask-contact', [h('span', {}, CONTACT_ASK, h('small', {}, ' (needed)'))], CONTACT_OPTIONS, extra.contact || undefined, (v) => { extra.contact = v; }),
      h('details', {}, h('summary', {}, 'Would WhatsApp suit you better?'),
        typed('ask-phone', 'Your WhatsApp number, with the country code', 'phone', { type: 'tel', autocomplete: 'tel', maxlength: 24, inputmode: 'tel' }),
        h('label', { class: 'option' }, whatsapp, h('span', {}, WHATSAPP_ASK))),
      h('p', { class: 'quiet' }, `${HOW_USED} `, policy('Privacy Policy')),
      h('button', { type: 'submit', class: 'primary', disabled: state === 'sending' }, state === 'sending' ? 'Sending…' : 'Send my answers'));
  }

  function draw(): void {
    const title = (text: string) => h('h2', { tabindex: '-1' }, text);
    const book = CONTACT.booking && h('a', { class: 'secondary', href: CONTACT.booking, target: '_blank', rel: 'noopener noreferrer' }, BOOK_BUTTON);
    box.replaceChildren(h('div', { class: 'asks-card' }, (
      state === 'closed' ? [title(HEADING), h('p', {}, INTRO), button('Answer the questions', () => show('open'), 'primary')]
      : state === 'sent' ? [title('Thank you. Ismail has your answers'), h('p', {}, 'He’ll read them himself and write to you. If you’d rather choose a time now, you can.'), book]
      : state === 'declined' ? [title('That’s fine. Nothing was sent'), h('p', {}, 'Your answers stayed on this page, and nobody will contact you about them.' + (tool ? ' Your result is still yours.' : '')), button('Change my mind', () => show('open'))]
      : [title(tool ? HEADING : PAGE_HEADING), h('p', {}, tool ? INTRO : PAGE_INTRO), pointsNotice(), form()]) as Node[]));
  }
  return box;
}

/** For the page that holds only the questions. */
export const openQuestions = () => { if (state === 'closed') state = 'open'; };
export const questionsAreOn = () => website().then((w) => w.on);
