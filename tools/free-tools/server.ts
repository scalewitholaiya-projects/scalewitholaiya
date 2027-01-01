// Local preview only. Listens on this computer, serves the page and the
// TypeScript modules with their types removed. No dependencies.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

const root = new URL('./', import.meta.url);
const HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  // The page can only talk to this site, for the name and email form and emailed results.
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'",
};

export const server = createServer(async (req, res) => {
  const send = (status: number, type: string, body: string | Uint8Array, extra = {}) => {
    res.writeHead(status, { ...HEADERS, 'Content-Type': type.startsWith('font/') ? type : `${type}; charset=utf-8`, ...extra });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  try {
    // The real one saves to the website's admin. The preview only says yes.
    if (req.method === 'POST' && req.url === '/api/tool-lead') { req.resume(); return send(200, 'application/json', '{"ok":true}'); }
    if (req.method === 'GET' && req.url === '/api/tool-result') return send(200, 'application/json', '{"on":false}');
    if (req.method === 'POST' && (req.url === '/api/lead' || req.url === '/api/check')) { req.resume(); return send(200, 'application/json', '{"ok":true}'); }
    // Start the preview with QUESTIONS=1 to see the seven questions after a result.
    if (req.method === 'GET' && req.url === '/api/lead') return send(200, 'application/json', JSON.stringify({ on: process.env.QUESTIONS === '1', cards: false }));
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'Not allowed');
    const path = (req.url ?? '/').split('?')[0];
    if (path === '/') {
      res.writeHead(302, { ...HEADERS, Location: '/offer' });
      return res.end();
    }
    for (const [tool, page] of [['/website-check/dental', 'website-check-dental.html'], ['/prompts/dental', 'prompts-dental.html'], ['/assessment/dental', 'assessment-dental.html'], ['/lost-patient-check', 'lost-patient-check.html'], ['/lost-customer-check', 'lost-customer-check.html'], ['/offer', 'offer.html'], ['/assessment', 'assessment.html'], ['/calculator', 'calculator.html'], ['/checklist', 'checklist.html'], ['/prompts', 'prompts.html'], ['/diagnostic', 'diagnostic.html'], ['/website-check', 'website-check.html'], ['/questions', 'questions.html']]) {
      if (path === tool || path.startsWith(`${tool}/`)) return send(200, 'text/html', await readFile(new URL(page, root), 'utf8'));
    }
    if (/^\/src\/fonts\/[a-z-]+\.woff2$/.test(path)) return send(200, 'font/woff2', await readFile(new URL(`.${path}`, root)));
    // Only plain names under /src, so nothing else in the folder can be read.
    if (/^\/src\/(?:[a-z0-9-]+\/)*[a-z0-9.-]+\.(ts|css|svg)$/.test(path) && !path.includes('..')) {
      const body = await readFile(new URL(`.${path}`, root), 'utf8');
      if (path.endsWith('.svg')) {
        // Browsers ask for the tab icon again on every screen change unless it is cached.
        return send(200, 'image/svg+xml', body, { 'Cache-Control': 'max-age=3600' });
      }
      return path.endsWith('.css') ? send(200, 'text/css', body) : send(200, 'text/javascript', stripTypeScriptTypes(body));
    }
    send(404, 'text/plain', 'Not found');
  } catch (error) {
    const missing = (error as NodeJS.ErrnoException).code === 'ENOENT';
    if (!missing) console.error(error);
    send(missing ? 404 : 500, 'text/plain', missing ? 'Not found' : 'Preview error. See the terminal.');
  }
});

if (import.meta.main) {
  const port = Number(process.env.PORT) || 4173;
  server.on('error', (error: NodeJS.ErrnoException) => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. The preview may already be open at http://localhost:${port}/offer` : error);
    process.exit(1);
  });
  server.listen(port, '127.0.0.1', () => console.log(`Local preview: http://localhost:${port}/offer\nPress Ctrl+C to stop.`));
}
