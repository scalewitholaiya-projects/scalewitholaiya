// One AI business story a day for the homepage, from TechCrunch's public feeds.
// Their rules (techcrunch.com/rss-terms-of-use): credit them, link to the full article,
// don't change their words and don't put adverts in the feed.

const FEEDS = ['category/artificial-intelligence', 'category/enterprise', 'category/commerce'].map((path) => `https://techcrunch.com/${path}/feed/`);
const HOUR = 3_600_000;
/** The story changes at 6am in Lagos, which is 5am UTC. */
const CHANGE_HOUR = 5;

type Theme = 'work' | 'customers' | 'selling' | 'safety' | 'tools';
export type Story = { title: string; summary: string; link: string; date: string; theme: Theme };

const themes: { theme: Theme; words: RegExp; points: number }[] = [
  { theme: 'work', words: /\b(jobs?|hir(e|es|ing)|workers?|workforce|employees|staff|headcount|layoffs?|laid off|productivity|workplace)\b/gi, points: 5 },
  { theme: 'customers', words: /\b(customers?|customer service|call cent(er|re)s?|support team|whatsapp|chatbots?)\b/gi, points: 5 },
  { theme: 'selling', words: /\b(small business(es)?|merchants?|sellers?|shoppers?|shopping|retail(ers?)?|e-?commerce|shopify|sales|advertis(ers|ing)|marketing|checkout)\b/gi, points: 5 },
  { theme: 'safety', words: /\b(cyberattacks?|hack(ed|ers|ing)?|data breach|scams?|fraud|security)\b/gi, points: 3 },
  { theme: 'tools', words: /\b(business(es)?|compan(y|ies)|enterprise|agents?|assistant|automat(es?|ion|ing)|small teams?)\b/gi, points: 2 },
];
const lessUseful = /\b(raises?|raised|funding|valuation|series [a-e]|seed round|ipo|lawsuit|sues?|acquires?|to acquire|podcast|leaves|resigns|steps down|disrupt 20\d\d)\b/i;
// Never on this website, however big the story is.
const never = /\b(war|warfare|weapons?|military|pentagon|nsa|killed|kills|murder|death|dies|suicide|sex|sexual|nudes?|nudif\w*|porn\w*|deepfakes?|abuse|gambl\w*|casinos?|betting|prediction markets?|crypto\w*|bitcoin|alcohol|dating|girlfriend|companions?|trump|elections?|consciousness|existence)\b/i;

const decode = (text: string) => text
  .replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '').replace(/<[^>]*>/g, '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();

type Item = Story & { time: number; score: number };

export function readFeed(xml: string): Item[] {
  return (xml.match(/<item>[\s\S]*?<\/item>/g) ?? []).flatMap((item) => {
    const get = (tag: string) => decode(item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1] ?? '');
    const title = get('title'), summary = get('description'), link = get('link'), time = Date.parse(get('pubDate'));
    const tags = (item.match(/<category>[\s\S]*?<\/category>/g) ?? []).map((c) => decode(c.replace(/<\/?category>/g, '')));
    const all = `${title} ${summary} ${tags.join(' ')}`;
    if (!title || !link.startsWith('https://techcrunch.com/') || !time || !tags.some((t) => /^(ai|artificial intelligence)$/i.test(t)) || never.test(all)) return [];
    // Words in the headline count double: that is what the story is really about.
    const found = themes.map((t) => ({ theme: t.theme, points: t.points * (new Set(title.toLowerCase().match(t.words)).size * 2 + new Set(summary.toLowerCase().match(t.words)).size) }));
    const best = found.reduce((a, b) => (b.points > a.points ? b : a));
    const score = found.reduce((sum, f) => sum + f.points, 0) - (lessUseful.test(`${title} ${summary}`) ? 8 : 0);
    return [{ title, summary, link, time, score, date: new Date(time).toISOString(), theme: best.points ? best.theme : 'tools' }];
  });
}

/** The same story all day, for everyone. */
export function pickStory(items: Item[], now: number): Story | null {
  const change = new Date(now); change.setUTCHours(CHANGE_HOUR, 0, 0, 0);
  const today = change.getTime() > now ? change.getTime() - 24 * HOUR : change.getTime();
  const choose = (until: number, skip?: string): Item | undefined => {
    for (const hours of [24, 72, 240]) {
      const [best] = items.filter((i) => i.link !== skip && i.time <= until && i.time > until - hours * HOUR && i.score >= 4).sort((a, b) => b.score - a.score || b.time - a.time);
      if (best) return best;
    }
  };
  const story = choose(today, choose(today - 24 * HOUR)?.link);
  return story ? { title: story.title, summary: story.summary, link: story.link, date: story.date, theme: story.theme } : null;
}

/** TechCrunch turns away requests that don't say what they are, so this one says it is a news reader. */
export async function getAiNews(): Promise<Story | null> {
  const feeds = await Promise.all(FEEDS.map((url) => fetch(url, { headers: { 'User-Agent': 'DailyNewsReader/1.0 (RSS)', Accept: 'application/rss+xml' }, next: { revalidate: 1800 }, signal: AbortSignal.timeout(6000) })
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
    .catch((error) => { console.error('AI news: could not read', url, error instanceof Error ? error.message : ''); return ''; })));
  const items = new Map(feeds.flatMap(readFeed).map((i) => [i.link, i]));
  return pickStory([...items.values()], Date.now());
}
