'use client';

import type { ReactNode } from 'react';
import { ArrowDown, Check } from 'lucide-react';
import type { ToolId } from '@/content/free-tools';
import type { Pathway } from '@/content/pathways';
import { useAutoStep } from '@/hooks/use-auto-step';
import { cn } from '@/lib/utils';

// Small working samples of each free tool, for dental practices and for every other business. Every business and number in them is made up.

/** "large": in the big card at the top of the free tools page. */
type Auto = { index: number; pick: (i: number) => void; large?: boolean; side?: Pathway };

const Choices = ({ label, items, index, pick }: Omit<Auto, 'large' | 'side'> & { label: string; items: string[] }) => (
  <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
    {items.map((item, i) => (
      <button key={item} type="button" aria-pressed={index === i} onClick={() => pick(i)} className={cn('rounded-full px-3 py-1.5 text-xs font-medium transition-colors', index === i ? 'bg-[#C9A227] text-[#0F1B2D]' : 'bg-foreground/10 text-foreground hover:bg-foreground/20')}>{item}</button>
    ))}
  </div>
);

const Panel = ({ large, children }: { large?: boolean; children: ReactNode }) => (
  <div className={cn('flex flex-col tool-panel p-5 text-foreground', large ? 'h-full min-h-[25rem] justify-center rounded-2xl sm:p-8' : 'h-[19.5rem] sm:h-[17.5rem] lg:h-[19.5rem] xl:h-[17.5rem]')}>
    {children}
    <p className={cn('text-[11px] text-quiet', large ? 'mt-5' : 'mt-auto pt-2')}>Tap to try it. This is a made-up example.</p>
  </div>
);

const offers = [
  { who: 'Braces', before: 'We offer quality orthodontic services.', promise: 'Know your options and the full price before you start.', details: ['For adults thinking about braces', 'One visit to plan it, in plain words', 'Evening visits available'], reply: 'That’s what I need!' },
  { who: 'Aligners', before: 'Clear aligners available here.', promise: 'Find out in one visit if clear aligners suit you.', details: ['For busy people who travel', 'The dentist checks your teeth first', 'One written price'], reply: 'Can I come on Saturday?' },
  { who: 'Implants', before: 'Implants at affordable prices.', promise: 'Leave your first visit with a clear plan.', details: ['For people missing a tooth', 'Every step and cost explained', 'Time to decide, no pressure'], reply: 'When can I come in?' },
];

const OfferPreview = ({ index, pick, large }: Auto) => {
  const o = offers[index];
  if (!large) return (
    <Panel>
      <p className="mb-3 text-sm font-medium">What does this practice offer?</p>
      <Choices label="Pick a treatment" items={offers.map((x) => x.who)} index={index} pick={pick} />
      <div key={index} className="tp-play mt-4 rounded-xl bg-white dark:bg-[#FAF8F3] p-4 text-[#0F1B2D]">
        <p className="tp-1 text-xs text-[#0F1B2D]/70 line-through decoration-[#C9A227]">{o.before}</p>
        <p className="tp-3 mt-2 font-display text-xl font-semibold leading-tight">{o.promise}</p>
      </div>
    </Panel>
  );
  return (
    <Panel large>
      <Choices label="Pick a treatment" items={offers.map((x) => x.who)} index={index} pick={pick} />
      <div key={index} className="tp-play mt-5">
        <div className="tp-1 rounded-xl bg-foreground/10 p-4"><p className="text-xs text-quiet">Before</p><p className="mt-1 text-quiet line-through decoration-[#C9A227]/70">{o.before}</p></div>
        <ArrowDown className="tp-2 mx-auto my-2 h-5 w-5 text-[#C9A227]" aria-hidden="true" />
        <div className="tp-3 rounded-xl bg-white dark:bg-[#FAF8F3] p-5 text-[#0F1B2D] shadow-xl">
          <p className="text-xs font-semibold text-[#0E7C66]">After</p>
          <p className="mt-1 font-display text-2xl font-semibold leading-tight sm:text-3xl">{o.promise}</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {o.details.map((d) => <li key={d} className="flex items-center gap-2"><Check className="h-4 w-4 flex-shrink-0 text-[#0E7C66]" aria-hidden="true" />{d}</li>)}
          </ul>
        </div>
        <p className="tp-4 ml-auto mt-3 w-fit rounded-2xl rounded-br-sm bg-[#7FD8BE] px-4 py-2 text-sm font-medium text-[#0F1B2D]">“{o.reply}”</p>
      </div>
    </Panel>
  );
};

const answers = [
  { label: 'Not yet', score: 15, title: 'Fix this first', text: 'Choose who replies, and by when.' },
  { label: 'Sometimes', score: 50, title: 'Nearly there', text: 'Write the steps down so nobody is missed.' },
  { label: 'Every time', score: 95, title: 'This part is strong', text: 'Leave it alone and check the next one.' },
];
const CheckPreview = ({ index, pick, large }: Auto) => (
  <Panel large={large}>
    <p className="mb-3 text-sm font-medium">Someone asks what braces cost. Does anyone follow up?</p>
    <Choices label="Pick an answer" items={answers.map((a) => a.label)} index={index} pick={pick} />
    <div className="mt-4 rounded-xl bg-white dark:bg-[#FAF8F3] p-4 text-[#0F1B2D]">
      <div className="h-2.5 overflow-hidden rounded-full bg-[#0F1B2D]/10"><div className={cn('h-full rounded-full transition-all duration-700', index === 2 ? 'bg-[#0E7C66]' : 'bg-[#C9A227]')} style={{ width: `${answers[index].score}%` }} /></div>
      <div key={index} className="tp-play"><p className="tp-1 mt-3 font-display text-xl font-semibold leading-tight">{answers[index].title}</p><p className="tp-2 text-sm">{answers[index].text}</p></div>
    </div>
  </Panel>
);

// The same sum as the two checks: 40 people asked, 8 booked or bought, and one is worth $1,500 to a practice, or $300 to another business.
const lostSteps = [4, 8, 12, 16];
const TOOTH_SHAPE = 'M7 4h14a5 5 0 0 1 5 5v13a11 11 0 0 1-11 11h-2A11 11 0 0 1 2 22V9a5 5 0 0 1 5-5Z', CHAT_SHAPE = 'M7 5H21A5 5 0 0 1 26 10V21A5 5 0 0 1 21 26H13L7 32V26A5 5 0 0 1 2 21V10A5 5 0 0 1 7 5Z';
const LostPreview = ({ index, pick, large, other }: Auto & { other?: boolean }) => {
  const lost = lostSteps[index], cost = (lost * 8 * (other ? 300 : 1500)) / 40;
  return (
    <Panel large={large}>
      <p className={cn('text-sm font-medium', large ? 'mb-3' : 'mb-2')}>40 people asked last month and 8 {other ? 'bought' : 'booked'}. How many never heard from you again?</p>
      <Choices label="People who never heard back" items={lostSteps.map(String)} index={index} pick={pick} />
      <div className={cn('flex flex-wrap gap-1', large ? 'mt-3' : 'mt-2')} aria-hidden="true">
        {Array.from({ length: 40 }, (_, i) => <svg key={i} viewBox="0 0 28 36" className={large ? 'h-5 w-4' : 'h-4 w-3'}><path d={other ? CHAT_SHAPE : TOOTH_SHAPE} className={cn('transition-all duration-500', i < 8 ? 'fill-[#0E7C66] stroke-[#0E7C66]' : i < 40 - lost ? 'fill-white stroke-[#8FB5AA] dark:fill-white/20' : 'fill-transparent stroke-[#C9A227] [stroke-dasharray:4_4]')} strokeWidth="2.4" /></svg>)}
      </div>
      <div className={cn('rounded-xl bg-white px-4 ', large ? 'mt-3 py-3' : 'mt-2 py-2', 'text-[#0F1B2D] dark:bg-[#FAF8F3]')}>
        <p className="text-sm">What that may have cost</p>
        <p key={index} className="font-display text-3xl font-semibold lining-nums leading-none">${cost.toLocaleString('en')} <span className="font-sans text-sm font-normal">in one month</span></p>
      </div>
    </Panel>
  );
};

const LostPatientPreview = (p: Auto) => <LostPreview {...p} />, LostCustomerPreview = (p: Auto) => <LostPreview {...p} other />;

const VALUE = 1000;
const CalculatorPreview = ({ index, pick, large }: Auto) => {
  const extra = index + 1;
  return (
    <Panel large={large}>
      <label className="block text-sm font-medium">If you followed up, how many more would book?
        <input type="range" min={1} max={8} value={extra} onChange={(e) => pick(Number(e.target.value) - 1)} aria-valuetext={`${extra} more people`} className="mt-3 w-full accent-[#C9A227]" />
      </label>
      <div className="mt-2 flex gap-1.5" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <svg key={i} viewBox="0 0 24 30" className={cn('h-8 flex-1 transition-colors duration-300', i < extra ? 'text-[#C9A227]' : 'text-foreground/20')}><circle cx="12" cy="8" r="6" fill="currentColor" /><path d="M1 30a11 13 0 0 1 22 0z" fill="currentColor" /></svg>
        ))}
      </div>
      <div className="mt-3 rounded-xl bg-white dark:bg-[#FAF8F3] px-4 py-3 text-[#0F1B2D]">
        <p className="text-sm">{extra} more × {VALUE.toLocaleString('en')} each</p>
        <p className="font-display text-3xl font-semibold lining-nums leading-none">{(extra * VALUE).toLocaleString('en')} <span className="font-sans text-sm font-normal">more a month, before costs</span></p>
      </div>
    </Panel>
  );
};

const jobs = [
  { label: 'Same questions', now: 180, then: 60, back: '2 hours' },
  { label: 'Visit reminders', now: 120, then: 30, back: '1½ hours' },
  { label: 'Weekly report', now: 90, then: 30, back: '1 hour' },
];
const time = (m: number) => (m < 60 ? `${m} min` : m === 90 ? '1½ hours' : `${m / 60} ${m === 60 ? 'hour' : 'hours'}`);
const ChecklistPreview = ({ index, pick, large }: Auto) => {
  const job = jobs[index];
  return (
    <Panel large={large}>
      <p className="mb-3 text-sm font-medium">Which job eats your week?</p>
      <Choices label="Pick a job" items={jobs.map((j) => j.label)} index={index} pick={pick} />
      <div className="mt-4 space-y-2 text-xs">
        {([['Today', job.now, 'bg-[#B9C4D0]'], ['With a simple system', job.then, 'bg-[#7FD8BE]']] as const).map(([name, mins, colour]) => (
          <div key={name}><div className="flex justify-between"><span>{name}</span><span>{time(mins)}</span></div><div className="mt-1 h-2.5 rounded-full bg-foreground/10"><div className={cn('h-full rounded-full transition-all duration-700', colour)} style={{ width: `${(mins / 180) * 100}%` }} /></div></div>
        ))}
      </div>
      <p className="mt-3 text-sm">You could get back <strong className="font-display text-xl text-primary">{job.back}</strong> a week</p>
    </Panel>
  );
};

type Sample = { label: string; words: [text: string, yours?: boolean][] };
const generalPrompts: Sample[] = [
  { label: 'Give a price', words: [['Hi '], ['Amina', true], [', thanks for asking about '], ['the birthday cake', true], ['. It’s '], ['45', true], [' and includes '], ['a name and candles', true], ['. Would '], ['Tuesday', true], [' suit you?']] },
  { label: 'Follow up', words: [['Hi '], ['Daniel', true], [', you asked about '], ['the garden', true], [' last week. Do you have any questions before you decide?']] },
  { label: 'Say thank you', words: [['Hi '], ['Layla', true], [', thank you for '], ['your first order', true], ['. Is there anything we could do better next time?']] },
];
const dentalPrompts: Sample[] = [
  { label: 'Give a price', words: [['Hi '], ['Amina', true], [', thanks for asking about '], ['clear aligners', true], ['. The first visit is '], ['200', true], [' and includes '], ['a scan', true], ['. Would '], ['Tuesday', true], [' suit you?']] },
  { label: 'Follow up', words: [['Hi '], ['Daniel', true], [', you asked about '], ['an implant', true], [' last week. Do you have any questions before you decide?']] },
  { label: 'Say thank you', words: [['Hi '], ['Layla', true], [', thank you for coming in for '], ['your first visit', true], ['. Is there anything we could do better next time?']] },
];
const PromptsPreview = ({ index, pick, large, side }: Auto) => {
  const prompts = side === 'dental' ? dentalPrompts : generalPrompts;
  return (
  <Panel large={large}>
    <p className="mb-3 text-sm font-medium">What do you need to write?</p>
    <Choices label="Pick a message" items={prompts.map((p) => p.label)} index={index} pick={pick} />
    <div key={index} className="tp-play mt-4 min-h-[7.25rem] rounded-xl rounded-bl-sm bg-white dark:bg-[#FAF8F3] p-4 text-sm leading-relaxed text-[#0F1B2D]">
      {prompts[index].words.map(([text, yours], i) => <span key={i} className={cn('tp-word', yours && 'rounded bg-[#C9A227]/30 px-1 font-medium')} style={{ animationDelay: `${i * 0.16}s` }}>{text}</span>)}
    </div>
    <p className="mt-2 text-xs text-quiet"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#C9A227]" />You add the gold parts.</p>
  </Panel>
  );
};

const plan = [
  { label: 'Day 1', title: 'Do one thing', text: 'List everyone who asked for a price this month.' },
  { label: 'Day 7', title: 'Check your number', text: 'How many people got a reply the same day?' },
  { label: 'Day 30', title: 'Decide what’s next', text: 'Keep it, change it, or start the next step.' },
];
const PlanPreview = ({ index, pick, large }: Auto) => (
  <Panel large={large}>
    <p className="text-sm font-medium">One plan. One step at a time.</p>
    <div className="relative mt-5" role="group" aria-label="Pick a day">
      <div className="absolute left-[16.66%] right-[16.66%] top-3.5 h-1 rounded-full bg-foreground/15"><div className="h-full rounded-full bg-[#C9A227] transition-all duration-700" style={{ width: `${index * 50}%` }} /></div>
      <div className="relative grid grid-cols-3">
        {plan.map((p, i) => (
          <button key={p.label} type="button" aria-pressed={index === i} onClick={() => pick(i)} className="flex flex-col items-center gap-1 text-xs font-medium">
            <span className={cn('grid h-8 w-8 place-items-center rounded-full border-2 transition-colors duration-500', i <= index ? 'border-[#C9A227] bg-[#C9A227] text-[#0F1B2D]' : 'border-foreground/30 bg-background')}>{i < index ? <Check className="h-4 w-4" aria-hidden="true" /> : i + 1}</span>{p.label}
          </button>
        ))}
      </div>
    </div>
    <div key={index} className="tp-play mt-4 rounded-xl bg-white dark:bg-[#FAF8F3] p-4 text-[#0F1B2D]"><p className="tp-1 font-display text-xl font-semibold leading-tight">{plan[index].title}</p><p className="tp-2 mt-1 text-sm">{plan[index].text}</p></div>
  </Panel>
);

const generalPages = [
  { label: 'Cake shop', text: 'We read: “Welcome to our website”', found: 6, fix: 'Say what you do in your main heading' },
  { label: 'Builder', text: 'We couldn’t find a WhatsApp link', found: 7, fix: 'Add a WhatsApp button' },
  { label: 'Tutor', text: 'We couldn’t find what past customers say', found: 8, fix: 'Show what real customers say' },
];
const dentalPages = [
  { label: 'Orthodontist', text: 'We read: “Welcome to our website”', found: 6, fix: 'Say what you do in your main heading' },
  { label: 'Dentist', text: 'We couldn’t find a WhatsApp link', found: 7, fix: 'Add a WhatsApp button' },
  { label: 'Implant clinic', text: 'We couldn’t find your opening hours', found: 8, fix: 'Add when you’re open' },
];
const WebsitePreview = ({ index, pick, large, side }: Auto) => {
  const pages = side === 'dental' ? dentalPages : generalPages;
  return (
  <Panel large={large}>
    <p className="mb-3 text-sm font-medium">Whose website shall we look at?</p>
    <Choices label="Pick a website" items={pages.map((p) => p.label)} index={index} pick={pick} />
    <div key={index} className="tp-play mt-4 rounded-xl bg-white dark:bg-[#FAF8F3] p-4 text-[#0F1B2D]">
      <div className="flex gap-1" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <span key={i} className={cn('h-2 flex-1 rounded-full', i < pages[index].found ? 'bg-[#0E7C66]' : 'bg-[#0F1B2D]/15')} />)}</div>
      <p className="tp-1 mt-2 text-xs">{pages[index].found} of 10 found. {pages[index].text}</p>
      <p className="tp-2 mt-2 text-xs font-semibold text-[#0E7C66]">Fix this first</p>
      <p className="tp-3 font-display text-lg font-semibold leading-tight">{pages[index].fix}</p>
    </div>
  </Panel>
  );
};

const previews: Record<ToolId, { View: (props: Auto) => ReactNode; count: number; ms: number }> = {
  'lost-patient-check': { View: LostPatientPreview, count: lostSteps.length, ms: 2600 },
  'lost-customer-check': { View: LostCustomerPreview, count: lostSteps.length, ms: 2900 },
  offer: { View: OfferPreview, count: offers.length, ms: 6000 },
  'website-check': { View: WebsitePreview, count: generalPages.length, ms: 4600 },
  assessment: { View: CheckPreview, count: 3, ms: 3400 },
  calculator: { View: CalculatorPreview, count: 8, ms: 1300 },
  checklist: { View: ChecklistPreview, count: 3, ms: 3800 },
  prompts: { View: PromptsPreview, count: 3, ms: 5200 },
  diagnostic: { View: PlanPreview, count: 3, ms: 3600 },
};

const ToolPreview = ({ tool, large, side }: { tool: ToolId; large?: boolean; side?: Pathway }) => {
  const { View, count, ms } = previews[tool];
  const { ref, step, choose } = useAutoStep<HTMLDivElement>(ms);
  return <div ref={ref} className="h-full"><View index={step % count} pick={choose} large={large} side={side} /></div>;
};

export default ToolPreview;
