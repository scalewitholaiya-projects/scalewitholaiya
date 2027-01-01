// A joined question, read back into its parts. "Cakes, $250" holds what they sell and what it costs, and the draft
// offer needs to know which of the two is there. It only sorts their own words. When it can't tell, the part stays
// empty, and Ismail is shown it as missing. It never guesses.
type Answers = Record<string, string | string[]>;

const str = (v?: string | string[]) => (typeof v === 'string' ? v.trim() : '');
const list = (t: string) => t.split('\n').map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)]\s)\s*/, '').trim()).filter(Boolean);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const lc = (t: string) => (/^(?:[A-Z][A-Z0-9]|I\b)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const join = (l: string[]) => l.join('\n');

const COIN = '(?:dollars?|dirhams?|dhs?|riyals?|pounds?|euros?|usd|aed|sar|gbp|eur|sr)';
const SUM = '\\d[\\d,.]*k?';
const RANGE = `${SUM}(?:\\s?(?:to|and|-|–)\\s?[$£€]?\\s?${SUM})?`;
/** An amount with its currency, such as "$250 to $400 each" or "from 3,000 AED". */
const MONEY = new RegExp(`(?:\\b(?:from|about|around|up to|between)\\s+)?(?:(?:[$£€]|\\b${COIN})\\s?${RANGE}(?:\\s?${COIN}\\b)?|\\b${RANGE}\\s?(?:[$£€]|${COIN}\\b))(?:\\s?(?:each|per \\w+|an? \\w+)\\b)?`, 'i');
/** A bare number at the end, after a comma or a dash: "Cupcakes - 300". */
const BARE = new RegExp(`(?<=[,:(–-]\\s*)(?:(?:from|about|around)\\s+)?${RANGE}(?:\\s?(?:each|per \\w+))?(?=\\)?$)`, 'i');
const price = (l: string) => (MONEY.exec(l) ?? BARE.exec(l))?.[0].replace(/[.,]+$/, '').trim();

function sells(t: string) {
  const found = list(t).map((l) => { const cost = price(l); const at = cost ? l.lastIndexOf(cost) : -1; const before = at < 0 ? l : l.slice(0, at), after = at < 0 ? '' : l.slice(at + cost!.length);
    // Take the price off the end of a line. In the middle of a sentence, the sentence stays whole.
    return { name: cost && /^[\s.,)]*$/.test(after) ? before.replace(/[\s,:(–-]+$/, '').replace(/\s+(?:for|at|is|are|costs?)$/i, '') : l, cost }; });
  const main = found.findIndex((f) => f.name);
  // A price on a line of its own belongs to the one above it.
  const cost = main < 0 ? undefined : found[main].cost ?? (found[main + 1] && !found[main + 1].name ? found[main + 1].cost : undefined);
  return { offers: join(found.map((f) => f.name).filter(Boolean)), mainprice: cost ? cap(cost) : '' };
}

const EXTRA = /^(?:extras?|bonus|gift)\b|(?<![-\w]|\b(?:gluten|sugar|dairy|nut|egg|lactose|pain|stress|alcohol|cruelty)\s)free(?!-|\s(?:of|from)\b)\b|\bno (?:extra )?(?:cost|charge)\b|\b(?:complimentary|bonus|gift|extras?)\b/i;
const gets = (t: string) => { const all = list(t).flatMap((l) => l.split(/(?<=[.!;])\s+(?=(?:extras?|bonus|gift)\b)/i)); return { inside: join(all.filter((l) => !EXTRA.test(l))), extra: join(all.filter((l) => EXTRA.test(l)).map((l) => cap(l.replace(/^(?:little )?(?:extras?|bonus|gift)\s*[:–-]\s*/i, '')))) }; };

const NOT = /^(?:it[’']?s )?not (?:right |good |suitable |meant )?for\b(?![ -]profit)\s*:?\s*|^(?:it )?isn[’']?t (?:right )?for\s*:?\s*/i;
function best(t: string) {
  const no: string[] = [];
  const yes = list(t).map((l) => l.split(/(?<=[.!?])\s+/).filter((s) => { if (!NOT.test(s)) return true; no.push(s.replace(NOT, '')); return false; }).join(' ')).filter(Boolean);
  return { customer: join(yes), notfor: no.join(' ') };
}

const MEET = /\b(?:groups?|forums?|pages?|markets?|schools?|nurser(?:y|ies)|mosques?|church(?:es)?|gyms?|clubs?|events?|fairs?|conferences?|meetings?|malls?|cafes?|cafés?|offices?|towers?|universit(?:y|ies)|communit(?:y|ies)|podcasts?|newsletters?|instagram|facebook|tiktok|linkedin|whatsapp|telegram|youtube|snapchat|pinterest|google|reddit)\b/i;
const around = (t: string) => { const all = list(t); return { where: all[0] ?? '', gather: join(all.filter((l, i) => i > 0 || MEET.test(l))) }; };

const SPOKEN = /[“"]([^”"]{4,})[”"]/;
const OTHERS = /^(?:(?:and|then)\s+)?(?:other people|others|people|friends|family|everyone|everybody|guests|neighbours|colleagues)\b.*?\b(?:says?|asks?|notices?|tells?|comments?|compliments?|sees?)\b[\s,:]*(?:that\s+)?/i;
function better(t: string) {
  let notice = '';
  const after = list(t).map((l, i, all) => {
    const said = SPOKEN.exec(l);
    // The whole answer in quote marks is the change itself, not what others say.
    if (said && !(all.length === 1 && said[0].length >= l.length)) { notice ||= `“${said[1]}”`; return l.replace(said[0], '').replace(/[,;.]?\s*(?:(?:and|while|so|then)\s+)?(?:[\p{L}’']+\s+){0,4}(?:says?|asks?|hears?|tells? them|notices?)[\s,:.]*$/iu, '').replace(/^[\s.,]+$/, ''); }
    if (i > 0 && OTHERS.test(l)) { notice ||= cap(l.replace(OTHERS, '')) || l; return ''; }
    return l;
  }).filter(Boolean);
  return { after: join(after), notice };
}

const WE = /^(?:we|i|our|my)\b/i, THEY = /^(?:they|you|(?:the |our |your )?(?:customers?|clients?|patients?|parents?|people|students?|guests?|buyers?))\b(?![’'](?:re|ll|ve))/i;
/** Something they receive is no effort. */
const GIVEN = /^\S+\s+(?:get|gets|receive|receives|see|sees|hear|hears)\b/i;
/** "They have to pay half" becomes "Pay half". */
const act = (l: string) => { const rest = l.replace(THEY, '').replace(/^[\s,]*(?:(?:will |also |only )?(?:have to|need to|must|should|can|will|only|just|then|also)\b\s*)*:?\s*/i, ''); return THEY.test(l) && rest && !/^(?:are|is|have|has|get|gets|receive|don)\b/i.test(rest) ? cap(rest) : l; };
function steps(t: string) {
  const all = list(t), they = all.filter((l) => THEY.test(l)), we = all.some((l) => WE.test(l));
  return { way: join(all.filter((l) => !/^they have to:/i.test(l)).map(act)), effort: join((they.length ? they.filter((l) => !GIVEN.test(l)) : we ? all.filter((l) => !WE.test(l)) : []).map(act)) };
}

const LENGTH = '(?:minutes?|hours?|days?|weeks?|months?|years?)';
const WHEN = new RegExp(`\\b${LENGTH}\\b|\\b(?:today|tomorrow|tonight|straight away|immediately|at once|visit)\\b`, 'i');
const ALLOFIT = /\b(?:all|whole|everything|altogether|total|finish(?:ed)?|done|completed?|start to)\b/i;
/** Only a length of time, such as "Usually 12 to 18 months for braces". */
const ONLY = new RegExp(`^(?:(?:about|around|usually|normally|roughly|between|within|in|up to|less than|under|over|it takes|takes)\\s+)*(?:\\d+|an?(?=\\s+(?:few|couple|${LENGTH}))|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\\b[^,]{0,24}\\b${LENGTH}\\b`, 'i');
function soon(t: string) {
  const bits = list(t).flatMap((l) => l.split(/(?<=[.!?;])\s+|,\s*(?:and\s+)?(?=(?:then|all|the whole|everything|it)\b)/i)).flatMap((l) => { const two = l.split(/,?\s+and\s+(?=(?:the|it|all|everything)\b)/i); return two.length === 2 && two.every((x) => WHEN.test(x)) ? two : [l]; }).map((l) => l.replace(/[.;,]+$/, '').trim()).filter(Boolean);
  const whole = bits.findIndex((b) => ALLOFIT.test(b) && WHEN.test(b)), last = whole >= 0 ? whole : bits.length > 1 && WHEN.test(bits.at(-1)!) ? bits.length - 1 : bits.length === 1 && ONLY.test(bits[0]) ? 0 : -1;
  const tidy = (b: string) => cap(b.replace(/^(?:and |then )*(?:it[’']?s |is |it is )?(?:all |everything(?: is)? |the whole thing(?: is)? )?(?:done|finished|complete|takes)?\s*:?\s*(?:in |within )?(?=about|around|usually|up to|between|less|under|\d|an? |one|two|three|four|five|six|ten|twelve)/i, ''));
  return { first: cap(bits.find((_, i) => i !== last) ?? ''), finish: last < 0 ? '' : tidy(bits[last]) };
}

const TIMES = /\b(?:seasons?|summer|winter|spring|autumn|christmas|new year|ramadan|eid|easter|diwali|holidays?|weddings?|january|february|march|april|may|june|july|august|september|october|november|december|weekends?|festive|school|year|busy|busiest|busier|quiet(?:er|est)?)\b/i;
const MANY = /\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|fifty|hundred|dozen|few|unlimited|as many)\b/i;
function busy(t: string) {
  const bits = list(t).flatMap((l) => l.split(/(?<=[.!?;])\s+|,\s*(?:and|but)\s+|,\s*(?=(?:we[’']re\s+)?(?:busy|busier|busiest|mostly|especially)\b)|\s+(?:and|but)\s+(?=(?:we|i|the|it)\b)/i)).map((l) => l.replace(/[.;,]+$/, '').trim()).filter(Boolean);
  const room = bits.find((b) => MANY.test(b) && !TIMES.test(b)) ?? bits.find((b) => /^\D{0,12}\d/.test(b));
  return { room: room ? cap(room) : '', season: cap(bits.filter((b) => b !== room && TIMES.test(b)).map((b) => b.replace(/^(?:(?:and|but) )?(?:(?:we[’']?re|we are|i[’']?m|it[’']?s|the)\s+)?(?:busiest|busier|busy)(?: times?)?(?: are| is)?\s*:?\s*(?:in |during |around )?/i, '') || b).join(', ')) };
}

const STALLS: [string, string][] = [['late', 'late'], ['few', 'few'], ['other', 'cheaper'], ['price', 'quiet'], ['later', 'think'], ['unsure', 'unsure']];
const stops = (v: string[]) => ({ worry: v.filter((x) => !['late', 'few', 'unsure'].includes(x)), stall: STALLS.filter(([x]) => v.includes(x)).map(([, s]) => s) });

const MAIL = /[^\s@,;<>()]+@[^\s@,;<>()]+\.[a-z]{2,}/gi, TEL = /(?:\+|\b)\d[\d ().-]{6,}\d/g, WEB = /@[\w.]{2,}|\b(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|net|org|co|ae|sa|uk|shop|store|io|me|info|biz|online|school|dental|clinic|app)\b\S*|\b(?:instagram|tiktok|facebook|linkedin|youtube|snapchat|twitter|website)\b/gi;
function contact(t: string) {
  const mail = t.match(MAIL) ?? []; let rest = t.replace(MAIL, ' ');
  const web = rest.match(WEB) ?? []; rest = rest.replace(WEB, ' ');
  const tel = (rest.match(TEL) ?? []).filter((x) => x.replace(/\D/g, '').length >= 7); rest = rest.replace(TEL, ' ');
  const place = list(rest).map((l) => l.replace(/\b(?:phone|tel|call|mobile|e-?mail|whatsapp|web|site|website|social media|on|and|or|us|at|is|our|my)\b/gi, ' ').replace(/^[\s:,.&/-]+|[\s:,.&/-]+$/g, '').replace(/\s+/g, ' ')).filter((l) => (l.match(/\p{L}/gu) ?? []).length >= 6);
  return { pphone: tel.join(', '), pemail: mail.join(', '), address: join(place), handles: web.join(', ') };
}

const PAY = /\b(?:pay(?:s|ing|ment|ments)?|paid|orders?|ordering|book(?:s|ing)?|transfers?|cash|cards?|deposits?|half|invoices?|instal?lments?|monthly|delivery|message|whatsapp|call|online|parts?)\b/i;
const money = (t: string) => ({ prices: price(t) || list(t).some((l) => price(l)) || /\bprices?\b/i.test(t) ? t : '', pay: PAY.test(t) ? t : '' });

const SPLIT: Record<string, (t: string) => Record<string, string>> = { sells, gets, best, around, better, steps, soon, busy, contact, money };

/** Their answers, with every joined one read back into its parts. Parts answered on the earlier form stay as they were. */
export function parts(a: Answers): Answers {
  const found: Answers = {};
  for (const [id, split] of Object.entries(SPLIT)) if (str(a[id])) Object.assign(found, split(str(a[id]).replace(/\r/g, '')));
  if (Array.isArray(a.stops) && a.stops.length) Object.assign(found, stops(a.stops));
  return { ...found, ...a };
}

/** Answers someone started on the earlier form, moved into the joined questions so that they see them in the new boxes. Nothing is dropped. */
export function joined(old: Answers, colour: (v: string) => string): Answers {
  const a = { ...old };
  const on = (id: string, from: string[], make: () => string | string[]) => { const has = from.some((f) => (Array.isArray(a[f]) ? a[f].length : str(a[f]))); if (has) { const v = make(); const now = str(a[id]); a[id] = Array.isArray(v) ? [...new Set([...(Array.isArray(a[id]) ? a[id] as string[] : []), ...v])] : [now, v].filter(Boolean).join('\n'); } for (const f of from) delete a[f]; };
  const t = (id: string) => str(a[id]), tag = (word: string, id: string) => list(t(id)).map((l) => `${word}${l}`), v = (id: string) => (Array.isArray(a[id]) ? a[id] as string[] : []);
  on('sells', ['offers', 'mainprice'], () => { const [main, ...rest] = list(t('offers')); return join([[main, t('mainprice')].filter(Boolean).join(', '), ...rest].filter(Boolean)); });
  on('gets', ['inside', 'extra'], () => join([t('inside'), ...tag('Extra: ', 'extra')].filter(Boolean)));
  on('best', ['customer', 'notfor'], () => join([t('customer'), t('notfor') && `Not for: ${lc(t('notfor'))}`].filter(Boolean)));
  on('around', ['where', 'gather'], () => join([t('where'), t('gather')].filter(Boolean)));
  on('better', ['after', 'notice'], () => join([t('after'), t('notice') && (SPOKEN.test(t('notice')) ? t('notice') : `“${t('notice')}”`)].filter(Boolean)));
  on('steps', ['way', 'effort'], () => join([t('way'), ...list(t('effort')).map((l) => `They have to: ${lc(l)}`)].filter(Boolean)));
  on('soon', ['first', 'finish'], () => join([t('first'), t('finish') && `All done: ${lc(t('finish'))}`].filter(Boolean)));
  on('busy', ['room', 'season'], () => join([t('room'), t('season') && `Busiest: ${lc(t('season'))}`].filter(Boolean)));
  on('stops', ['worry', 'stall'], () => [...v('worry'), ...STALLS.filter(([, s]) => s === t('stall')).map(([x]) => x)].filter((x, _, all) => x !== 'unsure' || all.length === 1));
  on('feels', ['feel', 'say'], () => [...v('feel'), ...t('say').split(/[,\n]|\s+and\s+/).map((w) => cap(w.trim())).filter(Boolean)]);
  on('story', ['meaning', 'symbols'], () => join([t('meaning'), t('symbols') && `Symbol: ${lc(t('symbols'))}`].filter(Boolean)));
  on('tastes', ['admire', 'never', 'avoid'], () => join([t('admire'), t('never') && `Never: ${lc(t('never'))}`, v('avoid').length ? `Colours to avoid: ${v('avoid').map(colour).join(', ')}` : ''].filter(Boolean)));
  on('stay', ['keep', 'codes'], () => join([t('keep'), t('codes') && `Colour codes: ${t('codes')}`].filter(Boolean)));
  on('contact', ['pphone', 'pemail', 'address', 'handles'], () => join(['pphone', 'pemail', 'address', 'handles'].map(t).filter(Boolean)));
  on('money', ['prices', 'pay'], () => join([t('prices'), t('pay')].filter(Boolean)));
  on('rules', ['respect', 'more'], () => join([t('respect'), t('more')].filter(Boolean)));
  return a;
}
