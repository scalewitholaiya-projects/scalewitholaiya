// The words of the three dental versions, read without a browser. The page would say which version it is; here the test says so, before anything is loaded.
import assert from 'node:assert/strict';
import { test } from 'node:test';

(globalThis as any).document = { documentElement: { dataset: { look: 'dental' } } };
const { asDental, address, PATHWAY } = await import('../src/side.ts');
const check = await import('../src/website-check/data.v1.ts'), prompts = await import('../src/prompts/data.v1.ts'), model = await import('../src/prompts/model.ts'), business = await import('../src/assessment/data.v1.ts'), scoring = await import('../src/assessment/scoring.ts'), report = await import('../src/assessment/report.ts');

test('the dental versions live beside the general ones and say whose they are', () => { assert.equal(PATHWAY, 'dental'); assert.equal(address('prompts'), '/prompts/dental'); assert.equal(asDental('Your customers and your business'), 'Your patients and your practice'); });
test('no general words are left in them', () => {
  const all = JSON.stringify([check.CHECKS, check.COPY, check.SAMPLE, check.PROBLEMS, prompts.COPY, prompts.CARDS.filter((c) => c.id !== 'P17'), prompts.QUESTIONS, prompts.SAMPLE_REPLY, business.QUESTIONS, business.AREA_INFO, business.PROFILE_QUESTIONS, { ...business.COPY, productHint: '' }]);
  assert.deepEqual(all.match(/.{30}(customer|\border(s|ed)?\b(?! [a-z]*,? and ticked)|invoice|naira|nigeria|lagos|lekki).{20}/gi)?.filter((x) => !/in order/.test(x)) ?? [], []);
  assert.deepEqual(all.match(/.{20}business.{10}/gi)?.filter((x) => !/business check/i.test(x)) ?? [], []);
});
test('every space in a prompt has its own example, and the made-up example fills them all', () => {
  for (const c of prompts.CARDS) assert.equal(c.examples.length, model.spaces(c).length, c.id);
  const pack = model.buildPack(prompts.sampleEntry(), '2027-01-01T10:00:00+00:00', true); assert.equal(pack.open, 0); assert.match(pack.items[0].template, /aligner treatment costs US\$3,200/);
});
test('patients stay out of the prompts, and nothing gives medical advice', () => { assert.match(prompts.COPY.caution, /Never put a patient’s name/); for (const id of ['P02', 'P15', 'P19']) assert.match(prompts.findCard(id)!.prompt, /Don’t give medical advice|don’t give medical advice/); assert.match(prompts.findCard('P04')!.prompt, /Don’t suggest a treatment/); });
test('the business check scores the same, and reads like a dentist’s', () => {
  const r = scoring.assess({ sells: 'both', workers: 'team', preference: 'Sales' }, scoring.answersFromString('2222 1111 0101 2222 1111 3333'), '2027-01-01T10:00:00+00:00', false), text = report.reportText(r);
  assert.equal(r.actions.length, 3); assert.doesNotMatch(text, /customer|\border\b(?!,)|your business\b/i); assert.match(text, /practice/); assert.equal(report.buildReport(r).check, '/lost-patient-check');
});
