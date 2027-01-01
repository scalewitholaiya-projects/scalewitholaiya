// The business check's questions and report pieces. The check and the combined plan both use them.
import { icon } from '../art.ts';
import { DENTAL, say } from '../side.ts';
import { h } from '../dom.ts';
import { band, body, heading, radioGroup, showMissing, button } from '../ui.ts';
import { level, scene } from './art.ts';
import { ANSWERS, AREAS, AREA_INFO, COPY, PROFILE_QUESTIONS, QUESTIONS, answerLabel } from './data.v1.ts';
import type { Answer, Profile } from './data.v1.ts';
import { profileLabel } from './report.ts';
import type { ReportView } from './report.ts';
import { wording } from './scoring.ts';
import type { Answers } from './scoring.ts';

export interface CheckHost {
  state: { profile: Partial<Profile>; answers: Partial<Answers>; editing: boolean };
  go: (path: string) => void;
  clearResult: () => void;
  steps: (part: number) => Node;
  warning: () => Node;
  /** Which days or customers to think about. */
  window: string;
  /** Where the last part leads, and what its button says. */
  after: () => string;
  finish: string;
}

export const profileMissing = (profile: Partial<Profile>) => PROFILE_QUESTIONS.filter((p) => !profile[p.key]);

export function checkScreens(host: CheckHost) {
  const { state, go, clearResult, steps, warning } = host;

  const profileFields = () => PROFILE_QUESTIONS.map((p) => radioGroup(p.key, [p.question], [...p.options], state.profile[p.key], (value) => {
    if (state.profile[p.key] !== value) clearResult();
    (state.profile as Record<string, string>)[p.key] = value;
  }));

  function areaScreen(number: number): Node[] {
    const area = AREAS[number - 1];
    const info = AREA_INFO[area];
    const questions = QUESTIONS.filter((q) => q.area === area);
    const submit = (event: Event) => {
      event.preventDefault();
      const missing = questions.filter((q) => !state.answers[q.id]);
      if (missing.length) return showMissing(missing.map((q) => q.id), 'Please choose one. If you don’t know, pick “I’m not sure”.');
      go(state.editing ? '/summary' : number === AREAS.length ? host.after() : `/area/${number + 1}`);
    };
    const back = state.editing ? '/summary' : number === 1 ? '/profile' : `/area/${number - 1}`;
    return [
      band(
        steps(number),
        h('div', { class: 'hero' },
          h('div', {},
            h('p', { class: 'eyebrow' }, `Part ${number} of ${AREAS.length}: ${info.label}`),
            heading(info.hook),
            h('p', { class: 'intro' }, `${info.label} means ${info.means}. ${info.intro}`)),
          scene(area))),
      body(
        h('p', { class: 'note' }, h('strong', {}, host.window), ` ${COPY.hints}`),
        !DENTAL && (state.profile.sells === 'products' || state.profile.sells === 'both') && h('p', { class: 'note' }, COPY.productHint),
        h('form', { novalidate: true, onsubmit: submit },
          questions.map((q) => {
            const words = wording(q, state.profile);
            return radioGroup(q.id, [icon(q.id), h('span', {}, words.question)],
              ANSWERS.map((a) => ({ value: a, label: answerLabel(a, state.profile.workers), mark: level(a) })), state.answers[q.id], (value) => {
                if (state.answers[q.id] !== value) clearResult();
                state.answers[q.id] = value as Answer;
              }, h('p', { class: 'example', id: `${q.id}-example` }, h('strong', {}, 'For example: '), words.example));
          }),
          h('div', { class: 'buttons' },
            button('Back', () => go(back)),
            h('button', { type: 'submit', class: 'primary' }, state.editing ? 'Check my answers' : number === AREAS.length ? host.finish : 'Continue'))),
        warning()),
    ];
  }

  /** Every answer, with a Change button for each part. */
  function answerCards(): Node[] {
    const edit = (path: string, label: string) =>
      h('button', { type: 'button', class: 'link', 'aria-label': `Change ${label}`, onclick: () => { state.editing = true; go(path); } }, 'Change');
    return [
        h('section', { class: 'card' },
          h('div', { class: 'card-head' }, h('h2', {}, say('Your business')), edit('/profile', say('Your business'))),
          h('dl', { class: 'told' }, PROFILE_QUESTIONS.map((p) => h('div', {},
            h('dt', {}, p.question), h('dd', {}, profileLabel(p.key, state.profile[p.key])))))),
        ...AREAS.map((area, i) => h('section', { class: 'card' },
          h('div', { class: 'card-head' },
            h('div', {}, h('h2', {}, AREA_INFO[area].label), h('p', { class: 'quiet' }, AREA_INFO[area].means)),
            edit(`/area/${i + 1}`, AREA_INFO[area].label)),
          h('dl', { class: 'told' }, QUESTIONS.filter((q) => q.area === area).map((q) => {
            const a = state.answers[q.id]!;
            return h('div', {}, h('dt', {}, icon(q.id), q.topic), h('dd', {}, level(a), answerLabel(a, state.profile.workers)));
          })))),
    ];
  }

  return { profileFields, areaScreen, answerCards };
}

/** The six parts side by side. */
export const areaBars = (v: ReportView) => h('ul', { class: 'bars' }, v.areas.map((a) => {
  const fill = h('span', { class: 'fill' });
  fill.style.width = `${a.percent ?? 0}%`;
  return h('li', {},
    h('div', { class: 'bar-label' }, h('strong', {}, a.label), h('span', { class: a.percent === null ? 'unscored' : 'value' }, a.value)),
    a.percent !== null && h('div', { class: 'bar', 'aria-hidden': 'true' }, fill),
    h('p', { class: 'quiet' }, a.detail));
}));

export const safetyCard = (v: Pick<ReportView, 'safety'>) => v.safety && h('section', { class: 'card safety' }, h('h2', {}, v.safety.heading), h('p', {}, v.safety.intro),
  h('ul', {}, v.safety.items.map((i) => h('li', {}, h('strong', {}, `${i.topic}. `), i.text))));
