// Page pieces every tool shares: layout, questions, pop-ups, invitation and email form.
import { announce, copyText, h, saveFile } from './dom.ts';
import { icon, logo } from './art.ts';
import { parseDate } from './dates.ts';
import { CONTACT, whatsappLink } from './contact.ts';

export const heading = (...parts: (Node | string)[]) => h('h1', { tabindex: '-1' }, parts);
export const button = (label: string, onclick: () => void, kind = 'secondary') => h('button', { type: 'button', class: kind, onclick }, label);
export type Part = Node | string | null | false | undefined;
/** Navy section across the full width. */
export const band = (...parts: (Part | Part[])[]) => h('div', { class: 'band' }, h('div', { class: 'wrap' }, parts));
export const body = (...parts: (Part | Part[])[]) => h('div', { class: 'wrap body' }, parts);

/** Opens a pop-up. Escape closes it and focus returns to the button that opened it. */
export function popup(title: string, content: (close: () => void) => Part[]): void {
  const dialog = h('dialog', { 'aria-labelledby': 'popup-title' });
  // Focus starts on the title, so long pop-ups open at the top.
  dialog.append(h('h2', { id: 'popup-title', tabindex: '-1', autofocus: true }, title), h('div', {}, content(() => dialog.close())));
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}

export function confirmThen(title: string, body: string, yes: string, action: () => void): void {
  popup(title, (close) => [
    h('p', {}, body),
    h('div', { class: 'buttons' }, button('Cancel', close), button(yes, () => { close(); action(); }, 'primary')),
  ]);
}

function whatsappPopup(message: string): void {
  const status = h('div', { id: 'request-status', class: 'copy-status' });
  popup('Your message is ready', (close) => [
    h('p', {}, 'WhatsApp opens with these words already typed. You can change them, and nothing goes until you press send. Your answers are not included.'),
    h('blockquote', {}, message),
    h('div', { class: 'buttons' },
      h('a', { class: 'primary', href: whatsappLink(message), target: '_blank', rel: 'noopener noreferrer' }, 'Open WhatsApp'),
      button('Copy the message', () => void copyText(message, status, 'Your message', 'Message copied. It has not been sent.')),
      button('Close', close)),
    status,
  ]);
}

const bookingSoon = (message: string) => popup('Online booking opens soon', (close) => [
  h('p', {}, 'You can’t pick a time here just yet. Send Ismail a message on WhatsApp and agree a time together.'),
  h('div', { class: 'buttons' }, button(WHATSAPP_BUTTON, () => { close(); whatsappPopup(message); }, 'primary'), button('Close', close)),
]);

export const BOOK_BUTTON = 'Book a Growth Call';
export const WHATSAPP_BUTTON = 'Message Ismail on WhatsApp';

/** The offer of help after a full result. Switched off in the made-up example. */
export function invitation(o: { heading: string; body: string; message: string; diy: string; paid: string; sample: boolean }): HTMLElement {
  return h('div', { class: 'band invite no-print' }, h('div', { class: 'wrap' },
    h('h2', {}, o.heading),
    h('p', { class: 'intro' }, o.body),
    o.sample
      ? h('p', { class: 'quiet' }, 'Booking, WhatsApp and email are switched off in the example. Use your own business to switch them on.')
      : [
          h('div', { class: 'buttons' },
            CONTACT.booking
              ? h('a', { class: 'primary', href: CONTACT.booking, target: '_blank', rel: 'noopener noreferrer' }, BOOK_BUTTON)
              : button(BOOK_BUTTON, () => bookingSoon(o.message), 'primary'),
            button(WHATSAPP_BUTTON, () => whatsappPopup(o.message))),
          h('p', {}, o.diy),
          h('details', {}, h('summary', {}, 'What if I want someone to build it for me?'), h('p', {}, o.paid)),
        ]));
}

export interface Choice { value: string; label: string; note?: string; mark?: HTMLElement }

export function radioGroup(name: string, legend: Part[], options: Choice[], current: string | undefined, onpick: (v: string) => void, extra?: Node) {
  const errorId = `${name}-error`;
  return h('fieldset', { id: `field-${name}`, class: 'question', 'aria-describedby': extra ? `${name}-example ${errorId}` : errorId },
    h('legend', {}, legend),
    extra,
    h('div', { class: 'options' }, options.map((o) => {
      const input = h('input', {
        type: 'radio', name, value: o.value, checked: current === o.value,
        onchange: () => { onpick(o.value); document.getElementById(errorId)!.textContent = ''; },
      });
      return h('label', { class: 'option' }, input, o.mark, h('span', {}, o.label, o.note && h('small', {}, ` (${o.note})`)));
    })),
    h('p', { class: 'error', id: errorId }));
}

/** Writes an error beside each unanswered field and moves focus to the first. */
export function showMissing(names: string[], message: string): void {
  for (const name of names) document.getElementById(`${name}-error`)!.textContent = message;
  document.querySelector<HTMLInputElement>(`#field-${names[0]} input`)!.focus();
  announce(`${names.length} ${names.length === 1 ? 'question needs' : 'questions need'} an answer.`);
}

/** Writes each error beside its question and moves to the first one. */
export function showErrors(errors: Record<string, string | undefined>): boolean {
  const wrong = Object.entries(errors).filter(([, message]) => message);
  for (const [name, message] of wrong) {
    document.getElementById(`${name}-error`)!.textContent = message!;
    document.getElementById(name)?.setAttribute('aria-invalid', 'true');
  }
  if (!wrong.length) return false;
  document.querySelector<HTMLElement>(`#field-${wrong[0][0]} :is(input, select, textarea)`)!.focus();
  announce(`${wrong.length} ${wrong.length === 1 ? 'question needs' : 'questions need'} another look.`);
  return true;
}
export const clearError = (name: string) => {
  const slot = document.getElementById(`${name}-error`);
  if (slot) slot.textContent = '';
  document.getElementById(name)?.removeAttribute('aria-invalid');
};

/** One question answered by typing or picking from a list. */
export const questionCard = (name: string, mark: string, question: string, help: string, ...controls: Part[]) =>
  h('div', { class: 'question card', id: `field-${name}` },
    h('label', { for: name, class: 'ask' }, icon(mark), h('span', {}, question)),
    help && h('p', { class: 'example', id: `${name}-help` }, help),
    controls,
    h('p', { class: 'error', id: `${name}-error` }));

export const bulletList = (items: string[]) => h('ul', {}, items.map((i) => h('li', {}, i)));

/** The 30-day plan, with a start date the visitor can change. */
export function planSection(rows: () => { days: string; dates: string; title: string; text: string }[], start: string, onstart: (value: string) => void, notes: string[], title = 'Your next 30 days'): HTMLElement {
  const list = h('ol', { class: 'plan' });
  const draw = () => list.replaceChildren(...rows().map((p) =>
    h('li', {}, h('p', { class: 'dates' }, `${p.days}${p.dates ? ` · ${p.dates}` : ''}`), h('h3', {}, p.title), h('p', {}, p.text))));
  const error = h('p', { class: 'error', id: 'plan-error' });
  const input = h('input', { type: 'date', id: 'plan-start', min: '2000-01-01', max: '2100-12-31', 'aria-describedby': 'plan-error', onchange: () => {
    onstart(input.value);
    error.textContent = parseDate(input.value) === null ? 'Please enter a date from 2000 to 2100. Until then, the plan shows day numbers only.' : '';
    draw();
  } });
  input.value = start;
  draw();
  return h('section', {}, title && h('h2', {}, title),
    h('div', { class: 'no-print field' }, h('label', { for: 'plan-start' }, 'I’ll start on'), input, error), list, bulletList(notes));
}

/** Save, Print, Copy, Edit and Start again: five separate buttons. */
export function keepSection(o: { warning: string; file: string; pdf: () => Uint8Array<ArrayBuffer>; text: () => string; edit: string; onedit: () => void; onrestart: () => void }): HTMLElement {
  const status = h('div', { id: 'copy-status', class: 'copy-status no-print' });
  const save = () => {
    saveFile(o.pdf(), 'application/pdf', o.file);
    const message = 'Your report is saving as a PDF. Look in your Downloads folder.';
    status.replaceChildren(h('p', {}, message));
    announce(message);
  };
  return h('section', { class: 'no-print' }, h('h2', {}, 'Keep your result'),
    h('p', {}, `Save it now. ${o.warning}`),
    h('div', { class: 'buttons' },
      button('Save', save, 'primary'),
      button('Print', () => window.print()),
      button('Copy as plain text', () => void copyText(o.text(), status, 'Report text', 'Report copied. Paste it somewhere safe.')),
      button(o.edit, o.onedit),
      button('Start again', o.onrestart)),
    status);
}

/** Asks for a first name and email. Sending is not connected, so it shows the email and says so. */
export function emailForm(write: (firstName: string) => { subject: string; lines: string[] }): HTMLElement {
  const field = (id: string, label: string, props: Record<string, unknown>) => {
    const input = h('input', { id, 'aria-describedby': `${id}-error`, ...props });
    const error = h('p', { class: 'error', id: `${id}-error` });
    input.addEventListener('input', () => { error.textContent = ''; input.removeAttribute('aria-invalid'); });
    return { input, error, row: h('div', { class: 'field' }, h('label', { for: id }, label), input, error) };
  };
  const name = field('first-name', 'Your first name', { type: 'text', autocomplete: 'given-name', maxlength: 60 });
  const email = field('email', 'Your email address', { type: 'email', autocomplete: 'email', maxlength: 254, inputmode: 'email' });
  const tips = h('input', { type: 'checkbox', id: 'tips' });
  const submit = (event: Event) => {
    event.preventDefault();
    const first = name.input.value.trim();
    const address = email.input.value.trim();
    const wrong = [
      ...(first ? [] : [[name, 'Please enter your first name.'] as const]),
      ...(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(address) ? [] : [[email, 'Please enter your full email address, like name@example.com.'] as const]),
    ];
    for (const [f, message] of wrong) { f.error.textContent = message; f.input.setAttribute('aria-invalid', 'true'); }
    if (wrong.length) return wrong[0][0].input.focus();
    const mail = write(first);
    popup('Preview only. Nothing was sent', (close) => [
      h('p', {}, `Email sending is not switched on yet. Once it is, this will go to ${address}.`),
      h('div', { class: 'mail' }, h('p', {}, h('strong', {}, mail.subject)), mail.lines.map((l) => h('p', {}, l))),
      h('p', {}, tips.checked ? 'You said yes to weekly tips.' : 'You did not ask for weekly tips, so you would only get this one email.'),
      h('div', { class: 'buttons' }, button('Close', close, 'primary')),
    ]);
  };
  return h('section', { class: 'card no-print', id: 'email-result' },
    h('h2', {}, 'Want a copy in your inbox?'),
    h('p', {}, 'Tell Ismail your first name and where to send it. You already have your full result above, so this is up to you.'),
    h('form', { novalidate: true, onsubmit: submit },
      h('div', { class: 'pair' }, name.row, email.row),
      h('label', { class: 'option' }, tips, h('span', {}, 'Also send me one practical tip a week. I can stop at any time.')),
      h('p', { class: 'quiet' }, 'Scale with Olaiya uses your details to send your result, and tips only if you tick the box.'),
      h('button', { type: 'submit', class: 'primary' }, 'Email my result')));
}

/** Logos in the header and footer, and closed sections opened for printing. */
export function setUpPage(): void {
  // Closed sections would be missing from the printed report.
  let opened: HTMLDetailsElement[] = [];
  window.addEventListener('beforeprint', () => {
    // Add to the list: some browsers signal twice before one print.
    for (const d of document.querySelectorAll<HTMLDetailsElement>('main details:not([open])')) { d.open = true; opened.push(d); }
  });
  window.addEventListener('afterprint', () => { for (const d of opened) d.open = false; opened = []; });

  document.getElementById('brand')!.replaceChildren(logo());
  document.getElementById('brand-foot')!.replaceChildren(logo(true));
}
