// Asks for a name and email once, before the first question of any tool.
// Only the name, email, tool, which side its page was written for, tips choice and the place in the link they came through are sent from here. See mail.ts for emailed results.
import { announce, h } from './dom.ts';
import { emailCheck, emailIsOn } from './email-on.ts';
import { PATHWAY } from './side.ts';
import { band, body, heading } from './ui.ts';

export type Tool = 'offer' | 'assessment' | 'calculator' | 'checklist' | 'prompts' | 'diagnostic' | 'website-check' | 'lost-patient-check' | 'lost-customer-check';
/** mail: they were told their result would be emailed. */
interface Details { name: string; email: string; tips: boolean; sent: Tool[]; mail?: boolean; /** They ticked the tips box after an earlier tool was already saved. */ asked?: boolean }

/** The place in the link that brought them, such as "tiktok". It is read once, when the page opens, because the address changes with each step. It stays in this page's memory only. */
const cameFrom = new URLSearchParams(location.search).get('from')?.slice(0, 20) || undefined;
export const placeHere = (): string | undefined => cameFrom;

const KEY = 'swo-details';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

let details: Details | null = read();
const sending = new Set<Tool>();

function read(): Details | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return d && typeof d.name === 'string' && d.name && EMAIL.test(d.email) && Array.isArray(d.sent) ? d : null;
  } catch { return null; }
}
function keep(): void {
  // Some browsers block storage. The details then last until the page closes.
  try { if (details) localStorage.setItem(KEY, JSON.stringify(details)); else localStorage.removeItem(KEY); } catch { /* see above */ }
}

/** Saves this visit once for each tool. If it fails, the next visit tries again, so nobody is ever locked out. */
async function send(tool: Tool): Promise<void> {
  if (!details || details.sent.includes(tool) || sending.has(tool)) return;
  sending.add(tool);
  const now = details;
  try {
    const response = await fetch('/api/tool-lead', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: now.name, email: now.email, tips: now.tips && (now.sent.length === 0 || now.asked === true), tool, pathway: PATHWAY, place: placeHere() }),
    });
    if (response.ok && details === now) { now.sent.push(tool); delete now.asked; keep(); }
  } catch { /* offline: try again next time */ } finally { sending.delete(tool); }
}

export const visitor = () => details;
/** For a tool with a form of its own. Someone we know already keeps the list of tools they opened, unless the address is another one. */
export function remember(who: { name: string; email: string; tips: boolean; mail: boolean }): void {
  const same = details?.email.toLowerCase() === who.email.toLowerCase() ? details : null;
  details = { ...who, tips: who.tips || Boolean(same?.tips), sent: same?.sent ?? [], ...(who.tips && { asked: true }) };
  keep();
}

/** True once we know who this is. Also records that they opened this tool. */
export function known(tool: Tool): boolean {
  if (details) void send(tool);
  return details !== null;
}

/** The first screen of every tool for someone new. */
export function detailsScreen(tool: Tool, done: () => void): Node[] {
  const field = (id: string, label: string, props: Record<string, unknown>) => {
    const input = h('input', { id, required: true, 'aria-describedby': `${id}-error`, ...props });
    const error = h('p', { class: 'error', id: `${id}-error` });
    input.addEventListener('input', () => { error.textContent = ''; input.removeAttribute('aria-invalid'); });
    return { input, error, row: h('div', { class: 'field' }, h('label', { for: id }, label), input, error) };
  };
  const name = field('your-name', 'Your name', { type: 'text', autocomplete: 'name', maxlength: 80 });
  const email = field('your-email', 'Your email address', { type: 'email', autocomplete: 'email', maxlength: 254, inputmode: 'email' });
  const tips = h('input', { type: 'checkbox', id: 'tips' });

  // What this says must be true on the day, so it depends on whether email is switched on.
  let promised = false;
  const promise = h('span', {});
  const explain = () => {
    promised = emailIsOn();
    promise.textContent = promised
      ? 'When you finish, we’ll email you a copy of your result. It passes through our email service to reach you. '
      : tool === 'website-check' ? '' : 'Your answers stay on this page and are not sent to us. ';
    if (tool === 'website-check') promise.textContent += 'For this check, our website opens the page you typed, once. We also keep its address and what we found, so Ismail can help you with it. ';
  };
  explain();
  void emailCheck.then(explain);

  const submit = (event: Event) => {
    event.preventDefault();
    const who = name.input.value.trim();
    const address = email.input.value.trim();
    const wrong = [
      ...(who ? [] : [[name, 'Please enter your name.'] as const]),
      ...(EMAIL.test(address) ? [] : [[email, 'Please enter your full email address, like name@example.com.'] as const]),
    ];
    for (const [f, message] of wrong) { f.error.textContent = message; f.input.setAttribute('aria-invalid', 'true'); }
    if (wrong.length) { announce(wrong[0][1]); return wrong[0][0].input.focus(); }
    details = { name: who, email: address, tips: tips.checked, sent: [], mail: promised };
    keep();
    showWho();
    done();
  };

  return [
    band(h('p', { class: 'eyebrow' }, 'Before you start'), heading('First, tell us who you are'),
      h('p', { class: 'intro' }, 'It’s free. Fill this in once and you can use all our free tools on this device.')),
    body(h('form', { novalidate: true, class: 'card details', onsubmit: submit },
      h('div', { class: 'pair' }, name.row, email.row),
      h('label', { class: 'option' }, tips, h('span', {}, 'Also email me practical AI tips. I can stop at any time.')),
      h('p', { class: 'quiet' }, `We keep your name, your email and which free tools you use, so Ismail can follow up with you about them. ${placeHere() ? 'We also note where you found our link. ' : ''}`, promise,
        h('a', { href: '/privacy-policy', target: '_blank', rel: 'noopener' }, 'Privacy Policy')),
      h('button', { type: 'submit', class: 'primary' }, 'Start'))),
  ];
}

/** A line at the foot of the page, so someone sharing a device can change the name. */
export function showWho(): void {
  const foot = document.querySelector('.site-foot .wrap')!;
  document.getElementById('visitor-name')?.remove();
  if (!details) return;
  foot.append(h('p', { id: 'visitor-name' }, `You’re using the tools as ${details.name}. `, h('button', { type: 'button', class: 'link', onclick: () => {
    details = null;
    keep();
    showWho();
    announce('Your name and email were cleared from this device.');
  } }, 'Not you?')));
}
