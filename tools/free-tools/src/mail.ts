// Emails a copy of a finished result. Shown only when the website says email is switched on.
import { visitor, type Tool } from './details.ts';
import { announce, h } from './dom.ts';
import { emailIsOn } from './email-on.ts';
import { PATHWAY } from './side.ts';

const LIMIT = 3;
const KEY = 'swo-mailed';
type State = 'ready' | 'sending' | 'sent' | 'failed';
let state: State = 'ready';
let redraw = () => {};

const today = () => new Date().toISOString().slice(0, 10);
/** How many copies of this tool's result went out today. No answers are stored, only the count. */
function count(tool: Tool, add = 0): number {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    const counts: Record<string, number> = saved.day === today() ? saved.counts : {};
    if (add) { counts[tool] = (counts[tool] ?? 0) + add; localStorage.setItem(KEY, JSON.stringify({ day: today(), counts })); }
    return counts[tool] ?? 0;
  } catch { return state === 'sent' ? 1 : 0; }
}

async function send(tool: Tool, text: string): Promise<void> {
  const who = visitor();
  if (!who || state === 'sending') return;
  state = 'sending'; redraw();
  let ok = false;
  try {
    const response = await fetch('/api/tool-result', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tool, pathway: PATHWAY, name: who.name, email: who.email, result: text, copy: count(tool) + 1 }),
    });
    ok = response.ok && (await response.json()).sent === true;
  } catch { /* offline */ }
  if (ok) count(tool, 1);
  state = ok ? 'sent' : 'failed';
  redraw();
  announce(ok ? `We’ve emailed a copy to ${who.email}.` : 'We couldn’t email your result. Please save it instead.');
}

/** The first copy goes by itself, for people who were told so when they started. After that, they choose. */
export function mailCard(tool: Tool, text: () => string, sample: boolean): HTMLElement {
  const box = h('div', { class: 'mail-card no-print' });
  if (sample) return box;
  const send1 = () => void send(tool, text());
  const button = (label: string) => h('button', { type: 'button', class: 'secondary', onclick: send1 }, label);
  redraw = () => {
    const who = visitor();
    box.hidden = !emailIsOn() || !who;
    if (box.hidden) return;
    const left = count(tool) < LIMIT;
    box.replaceChildren(...(state === 'sending' ? [h('p', {}, 'Emailing a copy to ', h('strong', {}, who!.email), '…')]
      : state === 'failed' ? [h('p', {}, 'We couldn’t email it just now. Please save it below instead.'), button('Try again')]
      : count(tool) ? [h('p', {}, 'We’ve emailed a copy to ', h('strong', {}, who!.email), '. Can’t see it? Check your spam folder.'), ...(left ? [button('Email me the latest version')] : [])]
      : [h('p', {}, 'Want a copy in your inbox? We’ll send it to ', h('strong', {}, who!.email), '.'), button('Email me my result')]));
  };
  redraw();
  if (emailIsOn() && visitor()?.mail && !count(tool) && state === 'ready') send1();
  return box;
}
