/* Keeps the whole app on the phone, so it opens without internet. build.py fills in the address, the list and the version.
   It shares the address with the rest of the website, so it answers only for its own page and folder, and removes only its own old copies. */
const NAME = 'one-ayah-a-day-56b860711d', PAGE = new URL('/ramadan', location).pathname, DIR = new URL('./', location).pathname, FILES = ["/ramadan", "/ramadan/app.css", "/ramadan/app.js", "/ramadan/content.js", "/ramadan/feedback.js", "/ramadan/fonts/alegreya-800.woff2", "/ramadan/fonts/alegreya-sans-500.woff2", "/ramadan/fonts/alegreya-sans-700.woff2", "/ramadan/fonts/amiri-quran.woff2", "/ramadan/fonts/amiri.woff2", "/ramadan/icons/apple-touch-icon.png", "/ramadan/icons/icon-192.png", "/ramadan/icons/icon-512.png", "/ramadan/icons/maskable-512.png", "/ramadan/manifest.webmanifest", "/ramadan/offline.js", "/ramadan/platform.js", "/ramadan/privacy.html"];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('one-ayah-a-day-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !(u.pathname === PAGE || u.pathname.startsWith(DIR))) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request.mode === 'navigate' && !u.pathname.endsWith('privacy.html') ? PAGE : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
