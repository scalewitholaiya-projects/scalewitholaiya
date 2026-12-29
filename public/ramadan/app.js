/* One Ayah a Day: the screens. Words are in content.js, feedback rules in feedback.js, saving in platform.js. */
{
const C = window.CONTENT, F = window.FEEDBACK, P = window.PLATFORM, TRIAL = window.TRIAL || null;
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PAGE = Object.fromEntries(C.pages.map(p => [p.id, p]));
const FIRST = '2027-02-08';

/* ---------- dates: always the phone's own calendar day */
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const utc = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const diff = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const add = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const nice = (s, wd = true) => { const d = new Date(utc(s)); return (wd ? DAYS[d.getUTCDay()] + ' ' : '') + d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; };
const short = s => { const d = new Date(utc(s)); return DAYS[d.getUTCDay()].slice(0, 3) + ' ' + d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; };
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(utc(s));

/* ---------- what is saved */
let S = P.store.load() || {}, own = S, view = 'own', failed = !P.store.works();
const today = () => view !== 'own' && TRIAL ? TRIAL.date(view) : iso(new Date());
const first = () => isDate(S.first) ? S.first : FIRST;
const eid = () => isDate(S.eid) ? S.eid : add(first(), 30);
let timer = 0;
function flush() { clearTimeout(timer); timer = 0; if (view !== 'own') return; S.at = Date.now(); failed = !P.store.save(S); note(failed ? 'Not saved. This browser isn’t letting the app keep anything.' : 'Saved'); }
function save(now) { clearTimeout(timer); if (now) flush(); else timer = setTimeout(flush, 350); }
function set(k, v, now) { if (v === '' || v === false || v == null) delete S[k]; else S[k] = v; save(now); }
addEventListener('pagehide', () => timer && flush());
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (timer) flush(); } else if (shown !== today()) show(); });
let noteT = 0;
function note(t) { const n = $('#note'); n.textContent = view === 'own' ? t : 'Sample only, not saved'; n.classList.add('on'); clearTimeout(noteT); if (!failed) noteT = setTimeout(() => n.classList.remove('on'), 1600); }

/* where they are in the year */
function where(d = today()) {
  const n = diff(first(), d) + 1;
  if (d >= eid()) return d === eid() ? { at: 'eid' } : { at: 'after', i: diff(eid(), d) - 1 };
  if (n >= 1) return { at: 'day', n: Math.min(n, 30) };
  const left = 1 - n;                                               /* days until the first fast */
  return left > 28 ? { at: 'early', left } : { at: 'prep', left, w: Math.floor((28 - left) / 7), k: (28 - left) % 7 };
}

/* ---------- small pieces */
const BA = 'M842,196 L882,240 C910,324 924,396 906,460 C886,526 800,568 690,595 C600,617 500,629 410,627 C240,623 118,566 96,452 C82,380 112,296 172,226 L194,244 C164,306 156,352 170,388 C194,452 300,494 430,498 C560,502 712,476 800,438 C842,420 850,398 840,358 C831,318 814,288 796,262 Z', DOT = 'M516,690 L612,760 L540,858 L444,788 Z';
const mark = '<svg class="mark" viewBox="80 184 846 686" aria-hidden="true"><path class="ba" d="' + BA + '"/><path class="dot" d="' + DOT + '"/></svg>';
const dia = (c = '') => '<svg class="dia ' + c + '" viewBox="440 686 176 176" aria-hidden="true"><path d="' + DOT + '"/></svg>';
const rich = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[\[(\w+)\]\]/g, (_, id) => link(id)).replace(/ﷺ/g, '<span class="saw" lang="ar">ﷺ</span>');
const link = (id, t) => '<a href="#p-' + id + '">' + esc(t || PAGE[id].title) + '</a>';
const val = k => typeof S[k] === 'string' ? S[k] : '';
const tick = (k, t, o = {}) => '<label class="tick ' + (o.c || '') + '"><input type="checkbox" data-k="' + k + '"' + (S[k] ? ' checked' : '') + (o.aria ? ' aria-label="' + esc(o.aria) + '"' : '') + '><span>' + (o.html || rich(t)) + '</span></label>';
const box = (k, label, o = {}) => '<label class="box">' + (label ? '<b>' + esc(label) + '</b>' : '') + (o.line ? '<input type="text" autocomplete="off" data-k="' + k + '" value="' + esc(val(k)) + '"' + (o.num ? ' inputmode="numeric"' : '') + (label ? '' : ' aria-label="' + esc(o.aria || 'Write here') + '"') + '>' : '<textarea rows="' + (o.rows || 3) + '" data-k="' + k + '"' + (label ? '' : ' aria-label="' + esc(o.aria || 'Write here') + '"') + '>' + esc(val(k)) + '</textarea>') + '</label>';
const card = (kind, [ar, en, ref]) => '<figure class="card ' + kind + '"><p class="ar" lang="ar" dir="rtl">' + esc(ar) + '</p><blockquote>' + esc(en) + '</blockquote><figcaption>' + esc(ref) + '</figcaption></figure>';
const lines = a => a.map(l => '<li>' + esc(l.t) + (l.quote ? '<q>' + esc(l.quote) + '</q>' : '') + (l.page ? ' <a href="#p-' + l.page + '">Open the page</a>' : '') + (l.act === 'owe' ? ' <button class="text" data-do="owe">Add it to my list</button>' : '') + '</li>').join('');
const JP = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];
const NIGHT = ['Prayer', 'Qur’an', 'Du’a', 'Charity', 'Family'];
const NUM = new Set(['owe_n', 'qt1', 'qt2', 'qt3', 'k3', 'sh_owe']);

/* ---------- one workbook page */
const B = {
  p: b => '<p>' + rich(b[1]) + '</p>', sub: b => '<h2>' + rich(b[1]) + '</h2>',
  num: b => '<div class="num"><i>' + b[1] + '</i><p>' + rich(b[2]) + '</p></div>',
  li: b => '<div class="li">' + dia() + '<p>' + rich(b[1]) + '</p></div>',
  q: b => card('q', b.slice(1)), h: b => card('h', b.slice(1)),
  check: b => '<div class="job">' + tick(b[1], b[2]) + (b[3] ? '<a class="go" href="#p-' + b[3] + '" aria-label="Open ' + esc(PAGE[b[3]].title) + '">Open</a>' : '') + '</div>',
  line: b => box(b[1], b[2], { line: 1, num: NUM.has(b[1]) }), words: b => box(b[1], b[2]),
  row: b => '<div class="row n' + (b.length - 1) + '">' + b.slice(1).map(f => box(f[0], f[1], { line: 1, num: NUM.has(f[0]) })).join('') + '</div>',
  grid: b => '<div class="grid">' + Array.from({ length: b[3] }, (_, i) => tick(b[1] + (b[2] + i), String(i + 1), { c: 'sq', aria: b[4] + ' ' + (i + 1) })).join('') + '</div>',
  table: b => '<div class="table">' + b[2].map((r, i) => '<label><b>' + esc(r[0]) + (r[1] ? '<small>' + esc(r[1]) + '</small>' : '') + '</b><textarea rows="2" data-k="' + b[1] + (i + 1) + '">' + esc(val(b[1] + (i + 1))) + '</textarea></label>').join('') + '</div>',
  pair: b => '<div class="pair"><b>' + rich(b[1]) + '</b><p>' + rich(b[2]) + '</p></div>',
  tickfield: b => '<div class="tf">' + tick(b[1], '', { c: 'sq', aria: b[3] || 'Done', html: '' }) + box(b[2], '', { line: 1, aria: b[3] || 'Write here' }) + '</div>',
  copy: b => '<div class="copy"><p id="msg">' + esc(b[1]) + '</p><button class="btn" data-do="copy">Copy the message</button></div>',
  juz: () => '<div class="juz">' + JP.map((p, i) => tick('jz' + i, '', { html: '<b>' + (i + 1) + '</b><small>page ' + p + '</small>', aria: 'Juz ' + (i + 1) })).join('') + '</div>',
  index: () => '<div class="idx">' + C.days.map(d => '<div>' + tick('ix' + (d.n - 1), '', { c: 'sq', html: '', aria: 'I know ' + d.q[2] }) + '<a href="#day-' + d.n + '"><b>' + d.n + '</b> ' + esc(d.q[2].replace(/^(From )?Surah /, '')) + '</a></div>').join('') + '</div>',
  nights: () => '<div class="nights"><div class="nh"><span></span>' + NIGHT.map(t => '<span>' + t + '</span>').join('') + '</div>' + Array.from({ length: 10 }, (_, i) => nightRow(21 + i)).join('') + '</div>',
  dates: () => {
    const f = first(), e = S.eid && isDate(S.eid);
    return '<div class="row n2"><label class="box"><b>The first fast</b><input type="date" id="first" value="' + f + '"></label><label class="box"><b>Eid, once it’s announced</b><input type="date" id="eid" value="' + (e ? S.eid : '') + '"></label></div><p id="dateNote" class="small" role="status"></p><div id="dateRows">' + dateRows() + '</div>';
  }
};
const dateRows = () => { const f = first(), W = ['Week 1 of preparing', 'Week 2', 'Week 3', 'Week 4'];
  return W.map((t, i) => [short(add(f, 7 * i - 28)), t]).concat([[short(f), '**The first fast,** if the moon is seen the evening before'], [short(add(f, 19)), 'Night 21 begins at Maghrib'], S.eid ? [short(eid()), '**Eid al-Fitr**'] : [short(add(f, 29)) + ' or ' + short(add(f, 30)), '**Eid al-Fitr**']]).map(r => B.pair(['', ...r])).join(''); };
const nightRow = n => '<div class="nr' + (n % 2 ? ' odd' : '') + '"><b>' + (n % 2 ? dia() : '') + 'Night ' + n + '</b>' + NIGHT.map((t, i) => tick('n' + n + '_' + i, '', { c: 'sq', html: '', aria: 'Night ' + n + ', ' + t })).join('') + '</div>';

/* ---------- the parts that change as they tick */
const LIVE = {
  dayfb: r => { const n = +r.dataset.n; return S['d' + n + '_open'] ? fbCard(F.day(S, n), 'For you today') : '<button class="btn big" data-do="feedback" data-n="' + n + '">Get today’s feedback</button>'; },
  prepfb: r => { const w = where(r.dataset.d); return S['p' + r.dataset.d + '_open'] ? fbCard(F.prep(S, r.dataset.d, w.left, w.w, jobs(w.w)), 'For you today') : '<button class="btn big" data-do="prepfeedback">Get today’s feedback</button>'; },
  afterfb: r => fbCard(F.after(S, +r.dataset.i), 'For you today'),
  week: r => weekHTML(+r.dataset.w),
  quran: () => { const m = F.int(S.qt1) * F.int(S.qt2); return m ? 'That’s ' + F.plural(m, 'minute') + ' a day, or about ' + F.plural(Math.max(1, Math.round(m / 5)), 'minute') + ' after each prayer.' : ''; },
  owed: () => F.int(S.owe_n) ? F.plural(F.owedLeft(S), 'day') + ' left to make up.' : ''
};
const live = (name, attrs = '') => '<div data-live="' + name + '" ' + attrs + '></div>';
const refresh = () => $$('[data-live]').forEach(r => { const h = LIVE[r.dataset.live](r); if (r.html !== h) { r.html = h; r.innerHTML = h; } });
const fbCard = (a, title) => '<section class="fb" aria-live="polite"><h2>' + title + '</h2><ul>' + lines(a) + '</ul></section>';
const jobs = w => PAGE.weeks.blocks.filter(b => b[0] === 'check').slice(w * 3, w * 3 + 3).map(b => ({ id: b[1], t: b[2], page: b[3] }));
const WEEKS = PAGE.weeks.blocks.filter(b => b[0] === 'sub').map(b => b[1]);

/* ---------- screens. Each returns { hero, body, night } */
const hero = (big, small, o = {}) => ({ big, small, ...o });
function dots(n) { return '<div class="dots" role="img" aria-label="Day ' + n + ' of 30">' + Array.from({ length: 30 }, (_, i) => dia(i < n ? 'in' : 'out')).join('') + '</div>'; }

function dayScreen(n, isToday) {
  const d = C.days[n - 1], k = x => 'd' + n + '_' + x, y = n > 1 ? val('d' + (n - 1) + '_note').trim() : '', sm = [1, 2, 3].filter(i => val('sm' + i).trim());
  const date = add(first(), n - 1); let h = '';
  if (isToday && n === 1 && !S.sure) h += askStart('Today is set as the first fast. Is that right where you live?', 'Yes, we’re fasting', 'No, it starts tomorrow');
  h += card('q', d.q);
  if (isToday && y) h += '<p class="yest"><b>Yesterday you wrote:</b> <q>' + esc(y) + '</q></p>';
  h += '<h2>Do this today</h2><p class="todo">' + rich(d.todo) + '</p>' + tick(k('do'), 'I did it') + box(k('note'), d.ask, { rows: n === 14 ? 6 : 3 });
  h += '<h2>Today’s check</h2><div class="five">' + F.PRAYERS.map((t, i) => tick(k('s' + i), t)).join('') + '</div><div class="four">' + F.EXTRAS.map((t, i) => tick(k('x' + i), t)).join('') + '</div>';
  if (n >= 20 && n < 30) h += '<h2>Tonight is night ' + (n + 1) + '</h2><p>It begins at Maghrib. ' + link('ten') + ' and ' + link('afuw', 'the du’a') + ' are here when you need them.</p><div class="nights"><div class="nh"><span></span>' + NIGHT.map(t => '<span>' + t + '</span>').join('') + '</div>' + nightRow(n + 1) + '</div>';
  h += live('dayfb', 'data-n="' + n + '"');
  if (isToday && n % 7 === 0) h += '<p>' + '<a class="btn line" href="#month">See your last seven days</a></p>';
  h += '<details' + (sm.some(i => S[k('m' + i)]) ? ' open' : '') + '><summary>A hard day? Use my smallest good day</summary>' + (sm.length ? '<p>The five prayers, and:</p>' + sm.map(i => tick(k('m' + i), S['sm' + i])).join('') : '<p>You haven’t written it yet. It’s three small things you’ll still do on your worst day.</p>') + '<p>' + link('small', sm.length ? 'Change it' : 'Write it now') + '</p></details>';
  h += '<details' + (S[k('nf')] ? ' open' : '') + '><summary>Not fasting today?</summary>' + tick(k('nf'), 'I’m not fasting today') + '<p>You don’t have to say why. ' + link('notfast', 'See what’s still open to you') + '.</p></details>';
  if (isToday && n >= 29 && !S.eid) h += '<section class="ask"><p><b>Has Eid been announced where you live?</b></p><button class="btn" data-do="eidtomorrow">Eid is tomorrow</button>' + (n === 29 ? ' <button class="btn line" data-do="eid30">We fast one more day</button>' : '') + '</section>';
  h += '<nav class="pn" aria-label="Other days">' + (n > 1 ? '<a href="#day-' + (n - 1) + '">Day ' + (n - 1) + '</a>' : '<span></span>') + (n < 30 ? '<a href="#day-' + (n + 1) + '">Day ' + (n + 1) + '</a>' : link('eid')) + '</nav>';
  return { hero: hero('Day ' + n, 'Juz ' + n + ' · ' + nice(date), { extra: dots(n) }), body: h, night: n > 20 };
}
const askStart = (q, yes, no) => '<section class="ask"><p><b>' + q + '</b></p><button class="btn" data-do="sure">' + yes + '</button> <button class="btn line" data-do="later">' + no + '</button></section>';

function todayScreen() {
  const w = where(), t = today();
  if (w.at === 'day') return dayScreen(w.n, true);
  if (w.at === 'eid') return { ...pageScreen('eid'), hero: hero('Eid al-Fitr', nice(t)) };
  if (w.at === 'after') {
    const on = w.i < 49;
    const f = '<h2>Today</h2>' + (F.has(S, 'k1') ? (on ? tick('kd' + w.i, S.k1.trim() + (F.has(S, 'k2') ? ', after ' + S.k2.trim() : '')) : '<p>Seven weeks are done. Keep going without the ticks.</p>') : '<p>You kept something going for a month. Choose one deed to carry on with.</p><p><a class="btn" href="#p-keep">Choose my one deed</a></p>') + live('afterfb', 'data-i="' + w.i + '"') + '<h2>Pages for after Ramadan</h2>' + pageList(C.pages.filter(p => p.part === 'After Ramadan'));
    return { hero: hero('After Ramadan', on ? 'Day ' + (w.i + 1) + ' of keeping one deed' : nice(t)), body: f };
  }
  if (w.at === 'early') {
    const start = add(first(), -28);
    return { hero: hero(F.plural(w.left, 'day'), 'until the first fast, expected on ' + nice(first())), body: '<p class="lead">Preparing starts on ' + nice(start) + ', four weeks before. If you’d like to begin now, these two help the most.</p><a class="tile" href="#p-owed"><b>Fasts I still owe</b><span>Count them, and choose the days you’ll make them up.</span></a><a class="tile" href="#p-why"><b>Why am I fasting?</b><span>One sentence that you’ll come back to when the month gets heavy.</span></a><p><a class="btn line" href="#options">Set a daily reminder</a></p><p>' + link('how') + '. ' + link('dates') + '.</p>' };
  }
  const k = x => 'p' + t + '_' + x, J = jobs(w.w), left = J.filter(j => !S[j.id]); let h = '';
  if (w.left === 1 && !S.sure) h += askStart('The first fast is set for tomorrow. Has the moon been sighted where you live?', 'Yes, it’s tomorrow', 'No, one day later');
  if (w.left <= 7 && jobsDone(S) < 6) h += '<p class="yest">Short of time? ' + link('late', 'Do these seven things first') + '.</p>';
  h += '<h2>' + esc(WEEKS[w.w]) + '</h2>' + J.map(j => B.check(['', j.id, j.t, j.page])).join('');
  if (openBefore(S, w.w)) h += '<p class="small">' + F.plural(openBefore(S, w.w), 'earlier job') + ' still open. ' + link('weeks', 'See all four weeks') + '.</p>';
  h += '<h2>Today’s check</h2>' + tick(k('a'), 'I worked on this week’s jobs') + tick(k('b'), 'I read some Qur’an') + (F.int(S.owe_n) ? tick(k('c'), 'I fasted a day I owed') : '') + box(k('note'), 'Where I got to', { rows: 2 });
  h += live('prepfb', 'data-d="' + t + '"') + '<p class="small">' + link('dates') + '. ' + link('example') + '.</p>';
  return { hero: hero(F.plural(w.left, 'day'), 'until the first fast · ' + nice(t), { extra: '<div class="dots wk" role="img" aria-label="Week ' + (w.w + 1) + ' of 4">' + Array.from({ length: 28 }, (_, i) => dia(i <= 28 - w.left ? 'in' : 'out')).join('') + '</div>' }), body: h };
}
/* how many of the twelve jobs are done, and how many from earlier weeks are still open */
const jobsDone = s => [0, 1, 2, 3].flatMap(jobs).filter(j => s[j.id]).length;
const openBefore = (s, w) => [0, 1, 2, 3].slice(0, w).flatMap(jobs).filter(j => !s[j.id]).length;

function pageScreen(id) {
  const p = PAGE[id]; let h = p.blocks.map(b => B[b[0]](b)).join('');
  if (id === 'notfast' || id === 'shawwal') h = h.replace(/(<div class="tf">.*?<\/div>)+/s, m => '<div class="two">' + m + '</div>');
  if (id === 'quran') h = h.replace(/(<div class="row n3">.*?<\/div>)(?=<h2>)/s, '$1' + live('quran', 'class="small"'));
  if (id === 'owed') h = h.replace('<h2>Two things to know</h2>', live('owed', 'class="small"') + '<h2>Two things to know</h2>');
  const L = C.pages.filter(q => !['src', 'privacy'].includes(q.id)), i = L.findIndex(q => q.id === id);
  h += '<nav class="pn" aria-label="Other pages">' + (i > 0 ? link(L[i - 1].id) : '<span></span>') + (i >= 0 && i < L.length - 1 ? link(L[i + 1].id) : '<a href="#pages">All pages</a>') + '</nav>';
  return { hero: { page: 1, big: p.title, small: p.part }, body: h, night: p.dark };
}
const pageKeys = p => p.blocks.flatMap(b => b[0] === 'row' ? b.slice(1).map(f => f[0]) : ['check', 'line', 'words'].includes(b[0]) ? [b[1]] : b[0] === 'tickfield' ? [b[1], b[2]] : b[0] === 'table' ? b[2].map((_, i) => b[1] + (i + 1)) : b[0] === 'grid' ? Array.from({ length: b[3] }, (_, i) => b[1] + (b[2] + i)) : b[0] === 'juz' ? JP.map((_, i) => 'jz' + i) : b[0] === 'index' ? C.days.map((_, i) => 'ix' + i) : b[0] === 'nights' ? Array.from({ length: 50 }, (_, i) => 'n' + (21 + (i / 5 | 0)) + '_' + i % 5) : []);
const pageList = a => '<ul class="list">' + a.map(p => { const on = pageKeys(p).some(k => F.has(S, k)); return '<li><a href="#p-' + p.id + '">' + dia(on ? 'in' : 'out') + '<span>' + esc(p.title) + '</span>' + (on ? '<small>started</small>' : '') + '</a></li>'; }).join('') + '</ul>';
function pagesScreen() {
  const parts = ['Start here', 'Before Ramadan', 'During Ramadan', 'After Ramadan'], w = where();
  return { hero: { page: 1, big: 'All pages', small: 'The whole workbook' }, body: parts.map(t => '<h2>' + t + '</h2>' + (t === 'During Ramadan' ? '<div class="thirty">' + C.days.map(d => '<a href="#day-' + d.n + '"' + (w.n === d.n ? ' aria-current="date"' : '') + ' aria-label="Day ' + d.n + '">' + d.n + '</a>').join('') + '</div>' : '') + pageList(C.pages.filter(p => p.part === t))).join('') };
}

/* ---------- my month */
let weekAt = 0;
const SPAN = [[1, 7], [8, 14], [15, 21], [22, 28], [29, 30]];
function weekHTML(i) {
  const [a, b] = SPAN[i], w = F.week(S, a, b), key = 'r' + (i + 1) + '_change', prev = i ? val('r' + i + '_change').trim() : '';
  return (prev ? '<p class="yest"><b>Last week you chose:</b> <q>' + esc(prev) + '</q></p>' : '') +
    '<div class="wk" style="--n:' + w.days.length + '"><div class="wr"><b></b>' + w.days.map(d => '<a href="#day-' + d + '" aria-label="Day ' + d + '">' + d + '</a>').join('') + '</div>' + w.rows.map(r => '<div class="wr"><b>' + esc(r.name) + '</b>' + r.days.map((on, j) => '<span aria-label="Day ' + w.days[j] + (on ? ' ticked' : ' no tick') + '" role="img">' + dia(on ? 'in' : 'out') + '</span>').join('') + '</div>').join('') + '</div>' +
    fbCard(w.lines, 'Your week') + (w.words.length ? '<h2>What you wrote</h2><ul class="said">' + w.words.map(x => '<li><small>Day ' + x.n + ': ' + esc(x.ask) + '</small><q>' + esc(x.t) + '</q></li>').join('') + '</ul>' : '');
}
function monthScreen() {
  const w = where(), started = w.at === 'day' || w.at === 'eid' || w.at === 'after' || C.days.some(d => F.touched(S, d.n)); let h = '';
  if (started) {
    if (!weekAt) weekAt = 1 + (w.at === 'day' ? Math.min(4, Math.floor((w.n - 1) / 7)) : 4);
    const i = weekAt - 1;
    h += '<div class="tabs" role="group" aria-label="Choose the days">' + SPAN.map(([a, b], j) => '<button data-do="week" data-w="' + (j + 1) + '" aria-pressed="' + (j === i) + '">' + a + ' to ' + b + '</button>').join('') + '</div>' + live('week', 'data-w="' + i + '"') + box('r' + (i + 1) + '_change', C.say.weekQuestion, { rows: 2 });
    h += '<h2>Keep in view</h2>' + pageList(['juz', 'nights', 'notfast', 'c10'].map(id => PAGE[id]));
  } else {
    h += '<p class="lead">Your days will show here once Ramadan begins. For now, this is where your preparing stands.</p>' + [0, 1, 2, 3].map(j => '<h2>' + esc(WEEKS[j]) + '</h2>' + jobs(j).map(x => B.check(['', x.id, x.t, x.page])).join('')).join('') + live('owed', 'class="small"');
  }
  return { hero: { page: 1, big: started ? 'My month' : 'Getting ready', small: started ? 'Only you see this' : F.plural(jobsDone(S), 'job') + ' of 12 done' }, body: h };
}

/* ---------- options */
const url = () => TRIAL ? '' : location.origin + location.pathname;
const elsewhere = () => '<p><b>Open this in ' + (P.install.ios ? 'Safari' : 'Chrome') + ' before you begin writing.</b> You’re inside another app’s browser, and it may not keep what you write. Look for “Open in browser” in its menu, or copy the link.</p><p><button class="btn line" data-do="link">Copy the link</button></p>';
function optionsScreen() {
  const I = P.install, time = S.time || '21:00', n = Math.max(1, diff(today(), eid()) + 1), from = today();
  let h = '<h2>The dates</h2><p>The first fast is set for <b>' + nice(first()) + '</b>. ' + link('dates', 'Change the dates') + '</p>';
  h += '<h2>A daily reminder</h2><p>This puts a repeating event in your phone’s calendar, from today until Eid. It works even when you’re offline, and you can delete it there at any time.</p><label class="box"><b>Remind me at</b><input type="time" id="time" value="' + esc(time) + '"></label><p class="btns"><a class="btn" id="gcal" target="_blank" rel="noopener" href="' + esc(P.remind.google(from, time, n, url())) + '">Add to Google Calendar</a> <button class="btn line" data-do="ics">Add to iPhone calendar</button></p><p class="small">Google Calendar alerts you the way it does for your other events, so check that its notifications are on.</p>';
  if (!TRIAL) h += '<h2>On your home screen</h2>' + (I.installed() ? '<p>It’s on your home screen, and it opens without internet.</p>' : I.inapp ? elsewhere() : I.can() ? '<p>It will open like an app, and work without internet.</p><button class="btn" data-do="install">Add to home screen</button>' : I.ios ? '<p><b>Do this before you begin writing.</b> In Safari, tap the Share button, then “Add to Home Screen”. From then on, open it from there.</p><p>Safari can clear what a website has saved after seven days without a visit. The home screen copy isn’t cleared that way. It keeps its own entries, so anything you wrote in Safari needs a saved copy to move across.</p>' : '<p>Open your browser’s menu and choose “Install app” or “Add to Home screen”. It will open like an app, and work without internet.</p>');
  h += '<h2>Your words</h2><p>' + (TRIAL ? 'In this trial, what you write is kept in this browser, with a copy in the private part of this page on your Claude account. In the public version it stays on the person’s own phone.' : 'What you write stays on this phone. There’s no account, and nobody else can see it, including us. That also means that nobody can get it back for you if the phone is lost.') + '</p><p>Save a copy now and then, and before you change phones. The copy isn’t locked, so keep it somewhere private.</p><p class="btns"><button class="btn" data-do="backup">Save a copy</button> <label class="btn line file">Open a saved copy<input type="file" id="restore" accept=".json,application/json"></label></p><p class="small" id="copyNote" role="status">' + (S.copied ? 'Last copy: ' + nice(S.copied) + '.' : 'No copy saved yet.') + '</p>';
  h += '<h2>The look</h2>' + tick('dark', 'Dark pages all the time') + '<p class="small">The last ten nights are always dark.</p>';
  h += '<h2>About</h2><p>' + link('how') + '<br>' + link('src') + '<br>' + link('privacy') + '</p><p class="small">One Ayah a Day, by Even One Ayah. Version ' + C.version + '. Free.</p>';
  h += '<h2>Start again</h2><p>This deletes everything you’ve ticked and written here.</p><button class="btn line" data-do="erase">Delete my entries</button>';
  return { hero: { page: 1, big: 'Options', small: 'Dates, reminder and your words' }, body: h };
}

function welcome() {
  return '<div class="welcome">' + mark + '<h1>One Ayah<br>a Day</h1><p>Four weeks to prepare for Ramadan, thirty days to live it, and a plan to keep it. Ten minutes a day is enough.</p>' + (!TRIAL && P.install.inapp ? elsewhere() : '') + '<label class="box"><b>The first fast where you live</b><input type="date" id="wfirst" value="' + first() + '"></label><p>Astronomers expect Monday 8 February. The moon decides, and you can change it later.</p><button class="btn ink big" data-do="start">Begin</button><p>' + (TRIAL ? 'This is a private trial. Only you can open it.' : 'There’s no account. What you write stays on this phone.' + (P.install.ios && !P.install.inapp && !P.install.installed() ? ' On an iPhone, first tap Share, then “Add to Home Screen”, and begin from there.' : '')) + '</p></div>';
}

/* ---------- show the right screen */
let shown = '';
function show(keep) {
  shown = today(); const h = location.hash.slice(1), y = scrollY, m = h.match(/^(p|day)-(\w+)$/);
  document.body.classList.toggle('first', !S.started);
  if (!S.started) { $('#hero').innerHTML = welcome(); $('#main').innerHTML = ''; document.body.classList.remove('night'); return; }
  let tab = 'today', v;
  if (m && m[1] === 'p' && PAGE[m[2]]) { v = pageScreen(m[2]); tab = 'pages'; }
  else if (m && m[1] === 'day' && C.days[m[2] - 1]) { const w = where(); v = dayScreen(+m[2], w.n === +m[2]); tab = w.n === +m[2] ? 'today' : 'pages'; }
  else if (h === 'pages') { v = pagesScreen(); tab = h; } else if (h === 'month') { v = monthScreen(); tab = h; } else if (h === 'options') { v = optionsScreen(); tab = h; }
  else v = todayScreen();
  document.body.classList.toggle('night', !!(v.night || S.dark));
  $('#hero').innerHTML = '<div class="' + (v.hero.page ? 'title' : 'day') + '">' + (v.hero.page ? '<p>' + dia() + esc(v.hero.small) + '</p><h1>' + rich(v.hero.big) + '</h1>' + mark : mark + '<h1' + (v.hero.big.length > 8 ? ' class="long"' : '') + '>' + esc(v.hero.big) + '</h1><p>' + esc(v.hero.small) + '</p>' + (v.hero.extra || '')) + '</div>';
  $('#main').innerHTML = (failed ? '<p class="yest" role="alert">This browser isn’t letting the app save. If you’re in a private window, open it in a normal one.</p>' : '') + v.body;
  $$('#tabs a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + tab)); $$('#tabs a[aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
  refresh(); $$('textarea').forEach(grow); if (keep) scrollTo(0, y); else scrollTo(0, 0);
}
const grow = t => { if (!t.scrollHeight) return; t.style.height = 'auto'; t.style.height = Math.min(420, t.scrollHeight + 4) + 'px'; };

/* ---------- what they press and type */
document.addEventListener('input', e => { const t = e.target, k = t.dataset.k; if (k && t.type !== 'checkbox') { set(k, t.value); if (t.tagName === 'TEXTAREA') grow(t); refresh(); } });
document.addEventListener('change', e => {
  const t = e.target, k = t.dataset.k;
  if (k && t.type === 'checkbox') {
    set(k, t.checked, true);
    if (/^p[\d-]+_c$/.test(k)) {                                    /* a fast made up while preparing also ticks the owed page */
      if (t.checked) { for (let i = 1; i <= 30; i++) if (!S['mk' + i]) { S['mk' + i] = true; S[k + 'i'] = String(i); break; } }
      else if (S[k + 'i']) { delete S['mk' + S[k + 'i']]; delete S[k + 'i']; }
      save(true);
    }
    if (k === 'dark') return show(true);
    refresh();
  }
  if (t.id === 'first') { if (isDate(t.value)) { set('first', t.value, true); delete S.sure; if (S.eid && diff(S.first, S.eid) !== 29 && diff(S.first, S.eid) !== 30) delete S.eid; save(true); $('#dateRows').innerHTML = dateRows(); $('#eid').value = S.eid || ''; $('#dateNote').textContent = 'Changed. Day 1 is now ' + nice(first()) + '. What you wrote stays on the same day number.'; } else t.value = first(); }
  if (t.id === 'eid') { if (!t.value) { set('eid', '', true); $('#dateNote').textContent = ''; } else { const n = diff(first(), t.value); if (n === 29 || n === 30) { set('eid', t.value, true); $('#dateNote').textContent = 'Eid is set for ' + nice(t.value) + '.'; } else { t.value = S.eid || ''; $('#dateNote').textContent = 'A month is 29 or 30 days, so Eid falls on ' + nice(add(first(), 29)) + ' or ' + nice(add(first(), 30)) + '. Check the first fast.'; } } $('#dateRows').innerHTML = dateRows(); }
  if (t.id === 'time' && t.value) { set('time', t.value, true); $('#gcal').href = P.remind.google(today(), t.value, Math.max(1, diff(today(), eid()) + 1), url()); }
  if (t.id === 'restore' && t.files[0]) restore(t.files[0]).finally(() => { t.value = ''; });
});
async function restore(file) {
  const say = t => { $('#copyNote').textContent = t; };
  let d; try { d = JSON.parse(await file.text()); } catch { return say('That file can’t be read. Choose the file called one-ayah-a-day.'); }
  if (d?.app !== 'one-ayah-a-day' || !d.entries || typeof d.entries !== 'object') return say('That isn’t a saved copy from this app.');
  const clean = {}; for (const [k, v] of Object.entries(d.entries)) if (/^[\w-]{1,40}$/.test(k) && k !== '__proto__' && (v === true || typeof v === 'string' || typeof v === 'number')) clean[k] = v;
  await sure('Replace what’s here with the copy from ' + (isDate(d.saved) ? nice(d.saved) : 'that file') + '? What’s here now will be gone.', 'Replace it') && (S = clean, S.started = true, view === 'own' && (own = S), save(true), show(), location.hash = 'today');
}
function sure(text, yes) {
  return new Promise(done => { const d = $('#sure'); $('p', d).textContent = text; $('.yes', d).textContent = yes; d.onclose = () => done(d.returnValue === 'yes'); d.returnValue = ''; if (d.showModal) d.showModal(); else { d.setAttribute('open', ''); $$('button', d).forEach(b => b.onclick = () => { d.removeAttribute('open'); done(b.value === 'yes'); }); } });
}
const DO = {
  start() { const v = $('#wfirst').value; S.started = true; if (isDate(v)) S.first = v; save(true); P.store.ask(); location.hash === '#today' ? show() : location.hash = 'today'; show(); },
  feedback(b) { set('d' + b.dataset.n + '_open', true, true); refresh(); $('.fb')?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  prepfeedback() { set('p' + today() + '_open', true, true); refresh(); $('.fb')?.scrollIntoView({ block: 'nearest' }); },
  owe() { const n = where().n || +(location.hash.match(/day-(\d+)/) || [])[1], m = location.hash.match(/day-(\d+)/), day = m ? +m[1] : n; for (let i = 0; i < 12; i++) if (!F.has(S, 'mi' + i)) { S['mi' + i] = nice(add(first(), day - 1), false); break; } set('d' + day + '_owed', true, true); refresh(); },
  sure() { set('sure', true, true); show(); }, later() { set('first', add(first(), 1), true); if (S.eid) set('eid', '', true); show(); },
  eidtomorrow() { set('eid', add(today(), 1), true); show(true); note('Eid is set for tomorrow'); }, eid30() { set('eid', add(first(), 30), true); show(true); note('Eid is set for ' + nice(eid())); },
  week(b) { weekAt = +b.dataset.w; show(true); },
  async copy(b) { try { await navigator.clipboard.writeText($('#msg').textContent); b.textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents($('#msg')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected. Now copy it'; } },
  async link(b) { try { await navigator.clipboard.writeText(url()); b.textContent = 'Copied. Now open your browser'; } catch { b.textContent = url().replace(/^https?:\/\//, ''); } },
  async backup() { flush(); const ok = await P.saveFile('one-ayah-a-day ' + today() + '.json', JSON.stringify({ app: 'one-ayah-a-day', version: C.version, saved: today(), entries: S }, null, 1), 'application/json').catch(() => false); if (ok) { set('copied', today(), true); $('#copyNote').textContent = 'Check that the file is saved somewhere private.'; } else $('#copyNote').textContent = 'The copy wasn’t saved.'; },
  async ics() { const t = $('#time').value || '21:00', ok = await P.saveFile('one-ayah-a-day.ics', P.remind.ics(today(), t, Math.max(1, diff(today(), eid()) + 1), url()), 'text/calendar').catch(() => false); note(ok ? 'Open the file to add it' : 'The file wasn’t saved'); },
  async install() { await P.install.ask(); show(true); },
  async erase() { if (await sure('Delete everything you’ve ticked and written? This can’t be undone.', 'Delete it all')) { clearTimeout(timer); timer = 0; if (view === 'own') { P.store.clear(); own = S = {}; } else S = {}; weekAt = 0; location.hash = 'today'; show(); } }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && DO[b.dataset.do]) DO[b.dataset.do](b); });
addEventListener('hashchange', () => show()); addEventListener('can-install', () => location.hash === '#options' && show(true));
setInterval(() => { if (!document.hidden && shown !== today()) show(true); }, 60000);
P.store.onOther(s => { if (view === 'own') { own = S = s; if (!document.activeElement?.dataset.k) show(true); } });

/* the private trial uses this to look at other dates with sample entries, and to load the copy kept with the page */
window.APP = { look(v) { if (timer) flush(); view = v; weekAt = 0; S = v === 'own' ? own : TRIAL.sample(v, C, F); location.hash === '#today' ? show() : location.hash = 'today'; show(); }, use(s) { own = s; P.store.save(own); if (view === 'own') { S = own; show(true); } }, get: () => own };
if (S.at && iso(new Date(S.at)) !== iso(new Date())) P.store.keepOld(S);
if (view === 'own' && !S.started && TRIAL) document.body.classList.add('trial');
show();
}
