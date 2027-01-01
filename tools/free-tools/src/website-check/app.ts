// Website Check screens. The visitor types an address, the website looks at that page once, and the result shows here.
// The result lives in this page's memory only. See ../details.ts for the name and email, and ../mail.ts for emailed results.
import { icon } from '../art.ts';
import { whatsappLink } from '../contact.ts';
import { formatCompleted, localTimestamp } from '../dates.ts';
import { detailsScreen, known, showWho } from '../details.ts';
import { announce, h } from '../dom.ts';
import { mailCard } from '../mail.ts';
import { CHECK_PAGE, DENTAL, SITES_PAGE, address as pageOf, say } from '../side.ts';
import { questionsCard } from '../questions/card.ts';
import { WHATSAPP_BUTTON, band, body, bulletList, button, heading, invitation, keepSection, setUpPage, showErrors, clearError } from '../ui.ts';
import { pageScene } from './art.ts';
import { COPY, PROBLEMS, SAMPLE, type CheckId, type Reading } from './data.v1.ts';
import { STATE, buildPdf, buildView, reportText, type Result } from './report.ts';

const BASE = pageOf('website-check');
const main = document.getElementById('main')!;
let address = '';
let result: Result | null = null;
let problem = '';
/** Counts the checks, so an old answer that arrives late is ignored. */
let turn = 0;

function go(path: string, replace = false): void {
  history[replace ? 'replaceState' : 'pushState'](null, '', BASE + path);
  render();
}
const link = (href: string, label: string, kind?: string) => h('a', { href, class: kind, target: '_blank', rel: 'noopener' }, label);

async function look(): Promise<void> {
  const mine = ++turn;
  result = null; problem = '';
  announce('Checking your website.');
  let got: { ok?: boolean; why?: string } & Partial<Reading> = {};
  try {
    const response = await fetch('/api/website-check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ address }) });
    got = await response.json();
  } catch { got = { ok: false, why: 'offline' }; }
  if (mine !== turn) return;
  if (got.ok) result = { reading: { host: got.host!, checks: got.checks!, seen: got.seen!, readable: got.readable! }, have: [], completedAt: localTimestamp(new Date()), sample: false };
  else problem = got.why && Object.hasOwn(PROBLEMS, got.why) ? got.why : 'offline';
  if (location.pathname.startsWith(`${BASE}/result`)) render();
}

function begin(typed: string): void {
  address = typed;
  result = null; problem = ''; turn++;
  go('/result');
}
const showSample = () => { address = ''; turn++; result = { reading: SAMPLE, have: [], completedAt: localTimestamp(new Date()), sample: true }; go('/result'); };
const again = () => { result = null; problem = ''; turn++; go(''); };

/** The one question this tool asks. */
function addressForm(label = COPY.start): HTMLElement {
  const input = h('input', { type: 'text', id: 'address', inputmode: 'url', autocomplete: 'url', autocapitalize: 'none', spellcheck: 'false', maxlength: 300, placeholder: say('yourbusiness.com'), 'aria-describedby': 'address-error', oninput: () => clearError('address') });
  input.value = address;
  return h('form', { novalidate: true, class: 'address-form', onsubmit: (event: Event) => {
    event.preventDefault();
    const typed = input.value.trim().replace(/\s+/g, '');
    if (showErrors({ address: /^(https?:\/\/)?[^/\s@:]+\.[^/\s@:.]{2,}(\/\S*)?$/i.test(typed) ? undefined : say('Please type your web address, like yourbusiness.com.') })) return;
    begin(typed);
  } }, h('div', { class: 'field', id: 'field-address' }, h('label', { for: 'address' }, COPY.ask), h('div', { class: 'address-row' }, input, h('button', { type: 'submit', class: 'primary' }, label)), h('p', { class: 'error', id: 'address-error' })));
}

// ---------- screens ----------

function landing(): Node[] {
  return [
    band(h('div', { class: 'hero' }, h('div', {},
      h('p', { class: 'eyebrow' }, COPY.toolName),
      heading(`${COPY.headline[0]} `, h('em', {}, COPY.headline[1])),
      h('p', { class: 'intro' }, COPY.intro),
      addressForm(),
      h('div', { class: 'buttons' }, button(COPY.none, () => go('/no-website')), button(COPY.sample, showSample)),
      h('p', { class: 'quiet' }, COPY.reassurance)), pageScene())),
    body(h('section', {}, h('h2', {}, 'What you’ll walk away with'), h('ul', { class: 'gains' },
      h('li', {}, icon('F1'), h('div', {}, h('h3', {}, 'The first things to fix'), h('p', {}, 'Up to three, in order, with how to do each one.'))),
      h('li', {}, icon('A3'), h('div', {}, h('h3', {}, say('Ten things a customer needs')), h('p', {}, 'What your page already does well, and what we couldn’t find.'))),
      h('li', {}, icon('D3'), h('div', {}, h('h3', {}, 'One number to watch'), h('p', {}, 'So you can tell whether each change helped.')))))),
  ];
}

const freshStart = (): Node[] => [body(heading('There’s nothing here yet'), h('p', {}, 'This page doesn’t save your result, so it starts empty when you open or refresh it.'), addressForm(), h('div', { class: 'buttons' }, button(COPY.none, () => go('/no-website')), button(COPY.sample, showSample)))];

const waiting = (): Node[] => [band(h('p', { class: 'eyebrow' }, COPY.toolName), heading('Looking at your website…'), h('p', { class: 'intro' }, 'This usually takes a few seconds.'), h('div', { class: 'looking', 'aria-hidden': 'true' }, h('span', {})))];

const failed = (): Node[] => [
  band(h('p', { class: 'eyebrow' }, COPY.toolName), heading(PROBLEMS[problem][0]), h('p', { class: 'intro' }, PROBLEMS[problem][1])),
  body(addressForm('Try again'), h('div', { class: 'buttons' }, button(COPY.none, () => go('/no-website')))),
];

function noWebsite(): Node[] {
  return [
    band(h('p', { class: 'eyebrow' }, 'No website yet?'), heading('Let’s help you ', h('em', {}, 'build one')),
      h('p', { class: 'intro' }, 'Our team builds websites that are clear, work well on phones and make it easy for people to contact you. See what we built for ourselves.'),
      h('div', { class: 'buttons' }, link(SITES_PAGE, 'See our websites and prices', 'primary'), link(whatsappLink(COPY.buildMessage), WHATSAPP_BUTTON, 'secondary'))),
    body(h('section', {}, h('h2', {}, 'Not ready for a website?'),
      h('p', {}, `That’s fine. Many ${say('businesses')} do well with Instagram and WhatsApp alone. The free Lost ${DENTAL ? 'Patient' : 'Customer'} Check shows what the people who already asked you may have cost you, and it doesn’t need a website.`),
      h('div', { class: 'buttons' }, link(CHECK_PAGE, 'See what last month cost me', 'secondary'), link(pageOf('prompts'), 'Get ready-made words', 'secondary')))),
  ];
}

function resultScreen(r: Result): Node[] {
  const v = buildView(r);
  const correct = (id: CheckId) => {
    const y = window.scrollY;
    r.have = r.have.includes(id) ? r.have.filter((x) => x !== id) : [...r.have, id];
    render(false);
    window.scrollTo(0, y);
    document.querySelector<HTMLElement>(`#check-${id} button`)?.focus({ preventScroll: true });
    announce(`Changed. ${buildView(r).lead}`);
  };
  return [
    r.sample && h('div', { class: 'sample-banner' }, h('p', { class: 'wrap' }, h('strong', {}, COPY.sampleLabel), ' ', h('button', { type: 'button', class: 'link no-print', onclick: again }, 'Check my own website'))),
    band(h('p', { class: 'eyebrow' }, `Your result · ${formatCompleted(r.completedAt)}`), heading(v.headline), h('p', { class: 'intro' }, v.lead),
      h('ul', { class: 'big-numbers' }, h('li', {}, h('strong', {}, `${v.found} of 10`), h('span', {}, 'found on your page')), h('li', {}, h('strong', {}, String(v.missing.length)), h('span', {}, 'we couldn’t find')))),
    body(
      v.first.length > 0 && h('section', {}, h('h2', {}, 'What to fix first'), h('ol', { class: 'priorities' }, v.first.map((c, i) => h('li', { class: 'card' },
        h('div', { class: 'fix-head' }, h('span', { class: 'number', 'aria-hidden': 'true' }, String(i + 1)), h('h3', {}, c.fix), icon(c.icon)),
        h('p', { class: 'fix' }, c.how), h('p', {}, h('strong', {}, 'What to count: '), c.count))))),
      h('section', {}, h('h2', {}, 'All ten checks'), h('p', {}, 'Did we miss something you already have? Tell us beside it, and your result changes.'),
        h('ul', { class: 'checks' }, v.rows.map(({ check, state, text }) => h('li', { id: `check-${check.id}`, class: state },
          icon(state === 'yes' || state === 'told' ? '' : state === 'no' ? 'C2' : 'O3'),
          h('div', {}, h('h3', {}, check.name, ' ', h('span', { class: 'state' }, STATE[state])), h('p', {}, text),
            !r.sample && (state === 'no' || state === 'told') && h('button', { type: 'button', class: 'link no-print', onclick: () => correct(check.id) }, state === 'no' ? 'I do have this' : 'Undo')))))),
      h('details', {}, h('summary', {}, 'What this covers'), bulletList(COPY.scope)),
      keepSection({ warning: COPY.leaving, file: `${r.sample ? 'example-' : ''}website-check-${r.completedAt.slice(0, 10)}.pdf`, pdf: () => buildPdf(r), text: () => reportText(r), mail: mailCard('website-check', () => reportText(r), r.sample), edit: 'Check another page', onedit: again, onrestart: () => { address = ''; again(); } }),
      h('p', { class: 'no-print' }, 'Need the words? ', link(pageOf('prompts'), 'Get ready-made prompts'), say('. Losing customers who asked? '), link(CHECK_PAGE, 'See what last month cost you'), '. Thinking of a new website? ', link(SITES_PAGE, 'See what we build'), '.')),
    questionsCard('website-check', r.sample, r.sample ? undefined : { website: r.reading.host, missing: buildView({ ...r, have: [] }).missing }),
    invitation({ heading: COPY.inviteHeading, body: COPY.inviteBody, message: COPY.inviteRequest, diy: COPY.diy, paid: COPY.paidStep, sample: r.sample, prices: 'sites' }),
  ].filter(Boolean) as Node[];
}

// ---------- routing ----------

let rendered = false;
function render(moved = true): void {
  const path = location.pathname.replace(/\/+$/, '').slice(BASE.length);
  let screen: Node[];
  if (path === '') screen = landing();
  else if (path === '/no-website') screen = noWebsite();
  else if (path !== '/result' || (!address && !result)) screen = freshStart();
  else if (result) screen = resultScreen(result);
  else if (problem) screen = failed();
  // Name and email come before the check, as in every other tool.
  else if (!known('website-check')) screen = detailsScreen('website-check', () => render());
  else { screen = waiting(); void look(); }
  main.replaceChildren(...screen);
  if (moved && rendered) { window.scrollTo(0, 0); main.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }); }
  rendered = true;
}

setUpPage();
showWho();
window.addEventListener('popstate', () => render());
// Leaving would lose a real result.
window.addEventListener('beforeunload', (event) => { if (result && !result.sample) event.preventDefault(); });
render();
