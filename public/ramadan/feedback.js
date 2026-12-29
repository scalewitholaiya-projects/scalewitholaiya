/* The daily and weekly feedback. Plain rules, no network, no AI. Each function reads the saved entries and returns lines to show.
   A line is { t: text } or { quote: the person's own words } or { t, page } with a page to open. Wording lives in content.js under say. */
window.FEEDBACK = (() => {
  const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const EXTRAS = ['Qur’an', 'Du’a before iftar', 'Charity', 'Night prayer'];
  const ITEMS = PRAYERS.map((name, i) => ({ id: 's' + i, name })).concat(EXTRAS.map((name, i) => ({ id: 'x' + i, name })));
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const has = (s, k) => typeof s[k] === 'string' ? s[k].trim() !== '' : !!s[k];
  const say = () => window.CONTENT.say;
  const int = v => { const m = String(v || '').match(/\d+/); return m ? +m[0] : 0; };
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');

  /* anything at all entered on day n */
  const touched = (s, n) => Object.keys(s).some(k => k.startsWith('d' + n + '_') && has(s, k) && !k.endsWith('_open'));
  const small = s => [1, 2, 3].filter(i => has(s, 'sm' + i));

  function day(s, n) {
    const W = say(), k = x => 'd' + n + '_' + x, out = [];
    const nf = has(s, k('nf')), ticked = ITEMS.filter(i => has(s, k(i.id)));
    const note = has(s, k('note')), did = has(s, k('do')), step = W.dayStep[n];
    const smallKeys = small(s).map(i => k('m' + i)), smallDone = smallKeys.length > 0 && smallKeys.every(x => has(s, x)) && (nf || PRAYERS.every((_, i) => has(s, k('s' + i))));

    if (nf) {
      out.push({ t: W.notFasting });
      if (!has(s, k('owed'))) out.push({ t: W.notFastingDate, act: 'owe' });
    }
    if (!ticked.length && !note && !did && !smallKeys.some(x => has(s, x))) {
      if (!nf) {
        out.push({ t: W.nothing });
        if (smallKeys.length) out.push({ t: 'Or do your smallest good day: ' + list(small(s).map(i => s['sm' + i].trim())) + '.' });
      }
      if (step) out.push({ t: step[0], page: step[1] });
      return out;
    }
    const p = ticked.filter(i => i.id[0] === 's'), x = ticked.filter(i => i.id[0] === 'x');
    const bits = [];
    if (p.length === 5) bits.push('all five prayers'); else bits.push(...p.map(i => i.name));
    x.forEach(i => bits.push({ x0: 'Qur’an', x1: 'du’a before iftar', x2: 'charity', x3: 'the night prayer' }[i.id]));
    if (did) bits.push('the one thing for today');
    if (bits.length) out.push({ t: 'You ticked ' + list(bits) + '.' });
    if (smallDone) out.push({ t: W.smallDone });
    if (note) { out.push({ t: 'You wrote:', quote: s[k('note')].trim() }); out.push({ t: window.CONTENT.days[n - 1].next }); }

    /* one step for tomorrow */
    if (step) out.push({ t: step[0], page: step[1] });
    else if (!nf && n < 30) {
      const recent = [n, n - 1, n - 2].filter(d => d > 0 && touched(s, d) && !has(s, 'd' + d + '_nf'));
      const missing = EXTRAS.map((_, i) => 'x' + i).filter(id => !has(s, k(id)));
      const often = missing.find(id => recent.length > 1 && recent.every(d => !has(s, 'd' + d + '_' + id)));
      const pick = often || missing[0];
      if (pick === 'x0' && has(s, 'qplace')) out.push({ t: 'Your plan says you’ll read here:', quote: s.qplace.trim() }, { t: W.itemTomorrow.x0 });
      else if (pick === 'x2' && has(s, 'ch1')) out.push({ t: 'Your charity plan for each day is ' + s.ch1.trim() + '. ' + W.itemTomorrow.x2 });
      else out.push({ t: pick ? W.itemTomorrow[pick] : W.same });
    }
    return out;
  }

  /* days a to b of the month */
  function week(s, a, b) {
    const W = say(), days = []; for (let d = a; d <= b; d++) days.push(d);
    const wrote = days.filter(d => touched(s, d)), fasting = wrote.filter(d => !has(s, 'd' + d + '_nf'));
    const rows = ITEMS.map(i => ({ ...i, days: days.map(d => has(s, 'd' + d + '_' + i.id)), n: fasting.filter(d => has(s, 'd' + d + '_' + i.id)).length }));
    const lines = [];
    if (fasting.length < 3) lines.push({ t: W.tooFew });
    else {
      const of = ' of the ' + plural(fasting.length, 'day') + ' you filled in';
      const max = Math.max(...rows.map(r => r.n)), min = Math.min(...rows.map(r => r.n));
      if (max === min) lines.push({ t: 'Everything here has the same number of ticks. ' + W.same.replace('tomorrow', 'next week') });
      else {
        const top = rows.filter(r => r.n === max), low = rows.filter(r => r.n === min).slice(0, 2);
        lines.push({ t: top.length > 3 ? plural(top.length, 'thing') + ' stayed steady, on ' + max + of + '.' : list(top.map(r => r.name)) + (top.length > 1 ? ' were' : ' was') + ' steadiest, on ' + max + of + '.' });
        lines.push({ t: list(low.map(r => r.name)) + (low.length > 1 ? ' have' : ' has') + ' the fewest ticks: ' + (min || 'none') + (min ? of : ' yet') + '.' });
        low.forEach(r => lines.push({ t: (low.length > 1 ? r.name + ': ' : '') + W.itemTip[r.id] }));
        if (low.some(r => r.id[0] === 's')) lines.push({ t: W.blankPrayer });
      }
    }
    const words = days.filter(d => has(s, 'd' + d + '_note')).map(d => ({ n: d, ask: window.CONTENT.days[d - 1].ask, t: s['d' + d + '_note'].trim() }));
    return { days, wrote: wrote.length, rows, lines, words };
  }

  const owedLeft = s => Math.max(0, int(s.owe_n) - Object.keys(s).filter(k => /^mk\d+$/.test(k) && s[k]).length);

  /* one day of preparing. key: the calendar date. left: days until the first fast. w: week 0 to 3, jobs: that week's ticks */
  function prep(s, key, left, w, jobs) {
    const k = x => 'p' + key + '_' + x, out = [], bits = [];
    if (has(s, k('a'))) bits.push('work on this week’s jobs');
    if (has(s, k('b'))) bits.push('some Qur’an');
    if (has(s, k('c'))) bits.push('a fast you owed');
    if (bits.length) out.push({ t: 'You ticked ' + list(bits) + '.' });
    if (has(s, k('note'))) out.push({ t: 'You wrote:', quote: s[k('note')].trim() });
    if (!out.length) out.push({ t: 'Nothing is ticked today, and that’s fine. Ten minutes on one job is enough to move it.' });
    const open = jobs.filter(j => !has(s, j.id));
    if (open.length) out.push({ t: (open.length === jobs.length ? 'Start with this one: ' : 'Next this week: ') + open[0].t + '.', page: open[0].page });
    else out.push({ t: 'This week’s jobs are done. You can rest, or start on next week’s.' });
    const owe = owedLeft(s), days = left - 2;               /* the last two days before Ramadan are left out, as on the owed page */
    if (owe) {
      if (days <= 0) out.push({ t: 'You still have ' + plural(owe, 'day') + ' to make up. Ask your scholar what to do with them now.', page: 'ask' });
      else if (owe > days) out.push({ t: 'You have ' + plural(owe, 'day') + ' to make up and ' + plural(days, 'day') + ' left to fast them in. Ask your scholar what to do with the rest.', page: 'ask' });
      else { const wk = Math.max(1, Math.ceil(owe / Math.max(1, days / 7))); out.push({ t: 'You have ' + plural(owe, 'day') + ' to make up. ' + (days < 7 ? 'There are ' + plural(days, 'day') + ' to do it in.' : 'About ' + wk + ' a week gets it done in time.'), page: 'owed' }); }
    }
    const min = int(s.qt3) || int(s.qt1) * int(s.qt2);
    if (min && w > 0) { const part = [0, 4, 2, 1][w]; out.push({ t: 'Your Qur’an plan is ' + plural(min, 'minute') + ' a day. This week, read ' + { 4: 'a quarter of it: ', 2: 'half of it: ', 1: 'all of it: ' }[part] + plural(Math.max(1, Math.round(min / part)), 'minute') + '.' }); }
    return out;
  }

  /* day i (from 0) after Eid, keeping one deed */
  function after(s, i) {
    const out = [], done = Object.keys(s).filter(k => /^kd\d+$/.test(k) && s[k]).length;
    if (!has(s, 'k1')) return [{ t: 'Choose the one deed you’re keeping, and the prayer it comes after.', page: 'keep' }];
    if (s['kd' + i]) out.push({ t: 'Done for today. That’s ' + plural(done, 'day') + ' since Eid.' });
    else if (i > 2 && [i - 1, i - 2, i - 3].every(j => !s['kd' + j])) out.push(has(s, 'k4') ? { t: 'It’s been three days. Use the smaller version you wrote:', quote: s.k4.trim() } : { t: 'It’s been three days. Make it smaller, so it fits your busiest day.', page: 'keep' });
    else out.push({ t: 'If yesterday went by without it, carry on today.' });
    const f = [0, 1, 2, 3, 4, 5].filter(j => s['sh' + j]).length;
    if (i < 28) out.push(f === 6 ? { t: 'Your six days of Shawwal are ticked.' } : { t: 'Shawwal: ' + f + ' of 6 days ticked. If you owe days from Ramadan, ask your scholar which comes first.', page: 'shawwal' });
    if (i < 8 && !has(s, 'nx0')) out.push({ t: 'Write your note to next Ramadan this week, while you still remember.', page: 'next' });
    return out;
  }
  return { ITEMS, PRAYERS, EXTRAS, day, week, prep, after, touched, owedLeft, has, int, list, plural };
})();
