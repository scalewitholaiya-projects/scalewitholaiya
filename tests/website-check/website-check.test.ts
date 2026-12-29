import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { gzipSync } from 'node:zlib';
import { after, before, describe, test } from 'node:test';
import { CouldNotOpen, isPublic, openPage, readAddress } from '../../src/lib/website-check/open.ts';
import { readPage } from '../../src/lib/website-check/read.ts';

describe('addresses people type', () => {
  test('ordinary ones work, with or without https', () => {
    for (const [typed, want] of [['example.com', 'https://example.com/'], [' www.shop.com.ng/home ', 'https://www.shop.com.ng/home'], ['http://a-b.co', 'http://a-b.co/']]) assert.equal(readAddress(typed)?.href, want);
  });
  test('anything that isn’t a public website is refused', () => {
    for (const bad of ['', 'hello', 'my shop.com', 'localhost', 'http://localhost:3000', '127.0.0.1', '0x7f.1', '2130706433', 'http://[::1]/', '169.254.169.254', 'https://user:pass@example.com', 'example.com:8080', 'ftp://example.com', 'file:///etc/passwd', 'javascript:alert(1)', 'metadata.google.internal', 'printer.local', 'x'.repeat(400) + '.com']) assert.equal(readAddress(bad), null, bad);
  });
  test('private and reserved numbers are never public', () => {
    for (const bad of ['10.0.0.1', '127.0.0.1', '169.254.169.254', '172.31.0.1', '192.168.1.1', '100.64.0.1', '0.0.0.0', '224.0.0.1', '255.255.255.255', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1', '64:ff9b::7f00:1', '2002:7f00:1::', 'nonsense']) assert.equal(isPublic(bad), false, bad);
    for (const good of ['8.8.8.8', '172.32.0.1', '104.16.0.1', '2606:4700::1111']) assert.equal(isPublic(good), true, good);
  });
});

describe('opening a page', () => {
  let server: Server, base: string;
  before(async () => {
    server = createServer((req, res) => {
      const html = (body: string | Buffer, status = 200, extra = {}) => { res.writeHead(status, { 'Content-Type': 'text/html', ...extra }); res.end(body); };
      if (req.url === '/') return html('<h1>Hello there you</h1>');
      if (req.url === '/moved') return html('', 302, { Location: '/' });
      if (req.url === '/loop') return html('', 302, { Location: '/loop' });
      if (req.url === '/inside') return html('', 302, { Location: 'http://169.254.169.254/latest' });
      if (req.url === '/gzip') return html(gzipSync('<h1>Small and packed</h1>'), 200, { 'Content-Encoding': 'gzip' });
      if (req.url === '/huge') return html(gzipSync(Buffer.alloc(30_000_000, 'a')), 200, { 'Content-Encoding': 'gzip' });
      if (req.url === '/file') { res.writeHead(200, { 'Content-Type': 'application/pdf' }); return res.end('x'); }
      if (req.url === '/slow') return;
      if (req.url === '/blocked') return html('no', 403);
      return html('gone', 404);
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
    base = `http://localhost:${(server.address() as AddressInfo).port}`;
  });
  after(() => { server.close(); server.closeAllConnections(); });
  const here = { allow: () => true, ok: (u: URL) => u.hostname === 'localhost', time: 1500 };
  const fails = (path: string, why: string, ways: object = here) => assert.rejects(openPage(new URL(base + path), ways), (e: unknown) => e instanceof CouldNotOpen && e.why === why, `${path} should be ${why}`);

  test('reads a page, a redirect and a packed page', async () => {
    assert.match((await openPage(new URL(base), here)).html, /Hello there/);
    assert.match((await openPage(new URL(`${base}/moved`), here)).html, /Hello there/);
    assert.match((await openPage(new URL(`${base}/gzip`), here)).html, /packed/);
  });
  test('a name that leads to a private address is refused when connecting', () => fails('/', 'refused', { ok: () => true, time: 1500 }));
  test('a redirect to a private address is refused', () => fails('/inside', 'refused'));
  test('explains the usual problems', async () => {
    await fails('/none', 'not-found'); await fails('/blocked', 'refused'); await fails('/file', 'not-a-page'); await fails('/loop', 'no-answer'); await fails('/slow', 'no-answer', { ...here, time: 300 });
  });
  test('stops reading a page that never ends', async () => { assert.ok((await openPage(new URL(`${base}/huge`), here)).html.length < 2_200_000); });
});

const GOOD = `<!doctype html><html><head><title>Office cleaning in Lekki | Bright</title><meta name="description" content="We clean small offices in Lekki after closing time."><meta content="width=device-width, initial-scale=1" name="viewport"><meta property="og:image" content="https://x.com/a.jpg"></head>
<body><script>var a="<h1>not this</h1>"</script><h1>Walk into a clean office <span>every&nbsp;Monday</span></h1><p>We clean small offices in Lekki after closing time, so your team starts fresh. Tell us the size of your office and we will send you a price today.</p>
<a class="b" href="https://wa.me/2340000000000">Get a price</a><h2>What our clients say</h2><p>They are always on time.</p><a href="tel:+2340000000000">Phone us</a></body></html>`;
const POOR = `<html><head><title>Home</title></head><body><h1>Welcome to our website</h1><p>${'We are a leading company with many years of quality service in the sector. '.repeat(5)}</p><a href="/about">Learn more</a></body></html>`;

describe('what a customer would notice', () => {
  test('a helpful page passes everything', () => {
    const r = readPage(GOOD, 'https://x.com/', 400);
    assert.deepEqual([...new Set(Object.values(r.checks))], ['yes']);
    assert.equal(r.seen.headline, 'Walk into a clean office every Monday');
    assert.equal(r.seen.action, 'Get a price');
  });
  test('a vague page shows what is missing', () => {
    const r = readPage(POOR, 'http://x.com/', 5000);
    assert.deepEqual([...new Set(Object.values(r.checks))], ['no']);
  });
  test('a page that builds itself later is "unsure", never "no", for its words', () => {
    const r = readPage('<html><head><title>Shop</title></head><body><div id="root"></div><script src="a.js"></script></body></html>', 'https://x.com', 2000);
    for (const id of ['says', 'whatsapp', 'next', 'proof', 'reach', 'speed'] as const) assert.equal(r.checks[id], 'unsure', id);
    assert.equal(r.readable, false);
  });
  test('very long or broken pages are read quickly', () => {
    const began = Date.now();
    for (const bad of ['<a '.repeat(300_000), '<h1>'.repeat(200_000), '<script>'.repeat(100_000), '<!--'.repeat(200_000), `<form>${'<form '.repeat(100_000)}`, '<meta '.repeat(200_000), '<title>'.repeat(100_000), `<a href="x">${' '.repeat(500_000)}`, '"@type":'.repeat(100_000)]) readPage(bad, 'https://x.com', 1);
    assert.ok(Date.now() - began < 5000, `${Date.now() - began} ms`);
  });
});
