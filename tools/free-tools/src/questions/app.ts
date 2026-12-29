// The seven questions on a page of their own, for links in emails and WhatsApp messages.
import { showWho } from '../details.ts';
import { h } from '../dom.ts';
import { band, body, heading, setUpPage } from '../ui.ts';
import { openQuestions, questionsAreOn, questionsCard } from './card.ts';

setUpPage();
showWho();
openQuestions();
const main = document.getElementById('main')!;
const top = band(h('p', { class: 'eyebrow' }, 'Two minutes'), heading('Tell Ismail about your business'),
  h('p', { class: 'intro' }, 'Your answers go to Ismail, who reads them himself. If he doesn’t think he can help, he’ll tell you.'));
main.replaceChildren(top, questionsCard(null));
void questionsAreOn().then((on) => {
  if (!on) main.replaceChildren(top, body(h('h2', {}, 'This page isn’t open yet'), h('p', {}, 'You can still use the free tools, or book a free 20-minute call.'),
    h('div', { class: 'buttons' }, h('a', { class: 'primary', href: '/shop' }, 'See the free tools'), h('a', { class: 'secondary', href: 'https://calendly.com/scalewitholaiya/growth-call', target: '_blank', rel: 'noopener noreferrer' }, 'Book a Growth Call'))));
});
