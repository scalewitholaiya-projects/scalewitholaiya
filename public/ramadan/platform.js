/* The three things that differ between the web, the private trial and a store app: saving, copies and reminders.
   A store build replaces only what is marked STORE. */
window.PLATFORM = (() => {
  const KEY = 'one-ayah-a-day', OLD = KEY + '-before';
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const ok = (() => { try { localStorage.setItem(KEY + '-test', '1'); localStorage.removeItem(KEY + '-test'); return true; } catch { return false; } })();
  const valid = s => s && typeof s === 'object' && !Array.isArray(s);
  const hooks = { mirror: null, save: null };                 /* the private trial fills these in */

  const store = {
    works: () => ok,
    load() { const s = read(KEY); if (valid(s)) return s; const b = read(OLD); return valid(b) ? b : null; },
    save(s) {
      let done = false;
      try { localStorage.setItem(KEY, JSON.stringify(s)); done = true; } catch { /* full or blocked: the page says so */ }
      if (hooks.mirror) hooks.mirror(s);
      return done || !!hooks.mirror;
    },
    /* once a day, keep yesterday's entries too, in case today's are damaged */
    keepOld(s) { try { localStorage.setItem(OLD, JSON.stringify(s)); } catch { /* not needed to carry on */ } },
    clear() { try { localStorage.removeItem(KEY); localStorage.removeItem(OLD); } catch { /* nothing stored */ } if (hooks.mirror) hooks.mirror(null); },
    onOther(fn) { addEventListener('storage', e => { if (e.key === KEY) { const s = read(KEY); if (valid(s)) fn(s); } }); },
    ask() { try { navigator.storage?.persist?.().catch(() => {}); } catch { /* older phones */ } }
  };

  async function saveFile(name, text, type) {                 /* STORE: use the share sheet plugin */
    if (hooks.save) return hooks.save(name, text, type);
    const file = new File([text], name, { type });
    if (type !== 'text/calendar' && navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
  }

  /* STORE: replace with notifications the phone sets for itself, which need no server */
  const remind = {
    text: 'One Ayah a Day: open today’s page',
    stamp: (d, t) => d.replace(/-/g, '') + 'T' + t.replace(':', '') + '00',
    google(from, time, count, url) {
      const [h, m] = time.split(':').map(Number), e = String(Math.min(23, h)).padStart(2, '0') + ':' + String(Math.min(59, m + 10)).padStart(2, '0');
      const q = new URLSearchParams({ action: 'TEMPLATE', text: this.text, dates: this.stamp(from, time) + '/' + this.stamp(from, e), recur: 'RRULE:FREQ=DAILY;COUNT=' + count });
      if (url) q.set('details', url);
      return 'https://calendar.google.com/calendar/render?' + q;
    },
    ics(from, time, count, url) {
      return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Even One Ayah//One Ayah a Day//EN', 'BEGIN:VEVENT', 'UID:one-ayah-a-day-' + from + '-' + time.replace(':', ''), 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
        'DTSTART:' + this.stamp(from, time), 'DURATION:PT10M', 'RRULE:FREQ=DAILY;COUNT=' + count, 'SUMMARY:' + this.text, ...(url ? ['URL:' + url] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + this.text, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    }
  };

  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  /* TikTok and other apps open links in a browser of their own, which has no home screen button and may not keep what's written */
  const inapp = !window.Capacitor && /musical_ly|BytedanceWebview|TikTok|Instagram|FBAN|FBAV|FB_IAB|WhatsApp|; wv\)/i.test(ua);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let prompt = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; dispatchEvent(new Event('can-install')); });
  const install = { ios, inapp, installed, can: () => !!prompt, async ask() { if (!prompt) return; const p = prompt; prompt = null; p.prompt(); await p.userChoice.catch(() => {}); } };
  return { store, saveFile, remind, install, hooks };
})();
