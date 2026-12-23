// Checks every public sentence before it can be shared. A safety net, not legal advice.
export interface Allowed {
  /** Numbers that came from the owner's own answers, never from an edit. */
  approvedNumbers?: string[];
  /** Percentages the owner has given, such as "40%". */
  approvedPercents?: string[];
  hasUrgency?: boolean; hasScarcity?: boolean; hasEvidence?: boolean; hasResult?: boolean; priorPriceVerified?: boolean; hasRemedy?: boolean;
}
export interface Issue { name: string; line: string; why: string; fix: string; go?: string }

interface Rule { name: string; re: RegExp; ok?: (a: Allowed) => boolean | undefined; why: string; fix: string; go?: string }
const CUR = String.raw`(?:[$£€₦₵₹]|\b(?:USD|GBP|EUR|NGN|GHS|KES|ZAR|INR|CAD|AUD)\s?)`;
const RULES: Rule[] = [
  { name: 'hype or unsupported superlative', re: /\b(transform\w*|revolutionary|effortless\w*|guaranteed results?|the best|best in (the )?(world|industry|market|town)|number one|no\. ?1|world[- ]class|unbeatable|cheapest|game[- ]chang\w*|skyrocket\w*|explode your|(better|cheaper|faster) than (any|other|our|every)\w*)\b|#1\b|\b10x\b/i,
    why: 'Big words like this make people doubt you, unless you can prove them.', fix: 'Say the exact thing that changes instead.' },
  { name: 'pressure wording without a verified constraint', re: /\b(only \d+ (\w+ )?(left|spots?|places?|remaining)|(ends|closes|expires) (on )?(tonight|today|soon|tomorrow|this \w+|mon|tues|wednes|thurs|fri|satur|sun)\w*|last chance|today only|hurry|act now|limited[- ]time|countdown|while stocks? lasts?|don[’']t miss)\b/i, ok: (a) => a.hasUrgency || a.hasScarcity,
    why: 'This rushes people, and you haven’t recorded a real limit or closing date.', fix: 'Take it out, or record the real limit first.', go: 'deadline' },
  { name: 'value total or reduction without a verified prior or standalone price', re: new RegExp(String.raw`\b(total value|valued at|value of|you save|discount\w*|\d+ ?% off|half price|worth (over |up to )?${CUR}|(was|were|usually|normally) ${CUR}?\s?\d)|\bsave ${CUR}`, 'i'), ok: (a) => a.priorPriceVerified,
    why: 'A “was” price or a “total value” misleads people unless you really charged it before.', fix: 'Take it out. For free extras, just say “Included”.' },
  { name: 'quotation without approved evidence', re: /[“"][^”"]{12,}[”"]|\b(customers? (say|love|rate)|(five|5)[- ]star|rated \d|our reviews)\b/i, ok: (a) => a.hasEvidence,
    why: 'This sounds like a customer’s words, but you haven’t saved a real quote with their permission.', fix: 'Take it out, or add the real proof first.', go: 'proof' },
  { name: 'result claim without approved evidence', re: /\d+(\.\d+)? ?(%|per ?cent\b)|\b(double|triple) (your|their)\b|\b\d+ times (more|faster|better)\b/i, ok: (a) => a.hasResult,
    why: 'This promises a result. People will expect it every time.', fix: 'Take it out, or add a real result with dates and permission.', go: 'proof' },
  { name: 'guarantee wording without an approved remedy', re: /\bguarantee|\brisk[- ]free|\bmoney[- ]back|\b(full|100%) refund|\bno risk\b/i, ok: (a) => a.hasRemedy,
    why: 'This is a promise that could cost you money, and the terms aren’t written down.', fix: 'Take it out, or write the promise properly first.', go: 'remedy' },
  { name: 'pressure or fear', re: /\b(you[’']ll regret|before it[’']s too late|or else|left behind|you[’']re (failing|losing)|can[’']t afford (not to|to miss)|embarrass\w*|don[’']t be (stupid|the one))\b/i,
    why: 'Scaring people is not a fair way to sell.', fix: 'Say what they’ll be able to do instead.' },
];

const WORDS: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000 };
const plain = (n: string) => String(Number(n.replace(/,/g, '')));
/** Every number in some text, whether written as 10 or ten. */
export const numbersIn = (text: string): { shown: string; value: string }[] => [
  ...[...text.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => ({ shown: m[0].replace(/,$/, ''), value: plain(m[0]) })),
  ...[...text.toLowerCase().matchAll(/\b[a-z]+\b/g)].filter((m) => m[0] in WORDS).map((m) => ({ shown: m[0], value: String(WORDS[m[0]]) })),
];

/** One entry for each problem in one piece of public text. */
export function lintLine(text: string, allowed: Allowed): Issue[] {
  const out: Issue[] = RULES.filter((r) => r.re.test(text) && !r.ok?.(allowed)).map((r) => ({ name: r.name, line: text, why: r.why, fix: r.fix, go: r.go }));
  const known = new Set((allowed.approvedNumbers ?? []).map(plain));
  const seen = new Set<string>();
  for (const { shown, value } of numbersIn(text)) {
    if (known.has(value) || seen.has(value)) continue;
    seen.add(value);
    out.push({ name: `number ${shown} has no approved source`, line: text, why: `The number ${shown} doesn’t come from any of your answers.`, fix: 'Take it out, or put it in the right answer first.' });
  }
  for (const m of text.matchAll(/(\d+(?:\.\d+)?) ?%/g)) {
    if (known.has(plain(m[1])) && allowed.approvedPercents && !allowed.approvedPercents.includes(plain(m[1]))) {
      out.push({ name: `number ${m[0]} has no approved source`, line: text, why: `You never gave ${m[0]} as a percentage.`, fix: 'Take it out, or put it in the right answer first.' });
    }
  }
  return out;
}
/** The brief's own function: just the names of the problems. */
export const lintPublic = (text: string, allowed: Allowed = {}): string[] => lintLine(text, allowed).map((i) => i.name);
