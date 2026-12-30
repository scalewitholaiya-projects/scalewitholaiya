// Stand-ins for Google, Resend, Calendly, Paystack and the rate service, so the tests never touch a real service, person or key.
import { generateKeyPairSync } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';

export interface Sent { id: string; to: string[]; subject: string; html: string; text: string; scheduled_at?: string; headers?: Record<string, string>; cancelled?: boolean; key: string }

export async function fakes() {
  const docs = new Map<string, { fields: any; updateTime: string }>();
  const sent: Sent[] = [];
  const contacts: Record<string, any> = {};
  const hooks: any[] = [];
  const state = { refuseEmail: 0, clash: 0, calls: 0, rate: { rate: 1400, date: '' } as any, rateCalls: 0, noDollars: false, /** Records that Firebase counts and doesn't give. */ hidden: 0, paystackDown: false };
  /** What Paystack knows about each payment that was opened. */
  const money = new Map<string, any>();
  let tick = 0;
  const stamp = () => new Date(1_700_000_000_000 + ++tick * 1000).toISOString();
  const read = async (req: IncomingMessage) => { let s = ''; for await (const c of req) s += c; return s; };

  const server = createServer(async (req, res) => {
    const url = new URL(req.url!, 'http://x');
    const raw = await read(req);
    const json = (status: number, body?: unknown) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)); };
    const path = decodeURIComponent(url.pathname);
    state.calls++;

    if (path === '/token') return json(200, { access_token: 'fake', expires_in: 3600 });

    // ---- Firestore ----
    const base = '/v1/projects/made-up/databases/(default)/documents';
    if (path.startsWith(base)) {
      if (req.headers.authorization !== 'Bearer fake') return json(403, { error: { status: 'PERMISSION_DENIED' } });
      const rest = path.slice(base.length);
      const out = (key: string) => ({ name: `${base.slice(4)}${key}`, ...docs.get(key)! });
      if (rest === ':runQuery') {
        const f = JSON.parse(raw).structuredQuery;
        const hit = [...docs.keys()].find((k) => k.startsWith(`/${f.from[0].collectionId}/`) && docs.get(k)!.fields[f.where.fieldFilter.field.fieldPath]?.stringValue === f.where.fieldFilter.value.stringValue);
        return json(200, hit ? [{ document: out(hit) }] : [{ readTime: stamp() }]);
      }
      if (rest === ':commit') {
        // Firebase saves every one of these or none of them.
        const writes = JSON.parse(raw).writes as any[];
        const at = (w: any) => w.update.name.slice(base.length - 4);
        if (state.clash > 0) { state.clash--; for (const w of writes) if (docs.has(at(w))) docs.get(at(w))!.updateTime = stamp(); }
        for (const w of writes) {
          const now = docs.get(at(w)), want = w.currentDocument ?? {};
          if (want.exists === false && now) return json(409, { error: { status: 'ALREADY_EXISTS' } });
          if (want.updateTime && now?.updateTime !== want.updateTime) return json(400, { error: { status: 'FAILED_PRECONDITION' } });
        }
        for (const w of writes) {
          const fields = w.updateMask ? { ...docs.get(at(w))?.fields, ...w.update.fields } : w.update.fields;
          for (const t of w.updateTransforms ?? []) fields[t.fieldPath] = { integerValue: String(Number(fields[t.fieldPath]?.integerValue ?? 0) + Number(t.increment.integerValue)) };
          docs.set(at(w), { fields, updateTime: stamp() });
        }
        return json(200, { writeResults: writes.map(() => ({})) });
      }
      const parts = rest.split('/').filter(Boolean), names = [...new Set([...docs.keys()].map((k) => k.split('/')[1]))].sort();
      // Two names at a time, so reading the next page is tried too.
      if (rest === ':listCollectionIds') { const from = Number(JSON.parse(raw).pageToken ?? 0); return json(200, { collectionIds: names.slice(from, from + 2), ...(from + 2 < names.length && { nextPageToken: String(from + 2) }) }); }
      if (rest === ':runAggregationQuery') { const list = JSON.parse(raw).structuredAggregationQuery.structuredQuery.from[0].collectionId; return json(200, [{ result: { aggregateFields: { n: { integerValue: String([...docs.keys()].filter((k) => k.startsWith(`/${list}/`)).length + state.hidden) } } } }]); }
      if (req.method === 'GET' && parts.length === 1) { const all = [...docs.keys()].filter((k) => k.startsWith(`/${parts[0]}/`)), from = Number(url.searchParams.get('pageToken') ?? 0), to = from + Number(url.searchParams.get('pageSize') ?? 300); return json(200, { documents: all.slice(from, to).map(out), ...(to < all.length && { nextPageToken: String(to) }) }); }
      if (req.method === 'GET') return docs.has(rest) ? json(200, out(rest)) : json(404, { error: { status: 'NOT_FOUND' } });
      if (req.method === 'DELETE') { docs.delete(rest); return json(200, {}); }
      if (req.method === 'PATCH') {
        const now = docs.get(rest);
        const want = url.searchParams.get('currentDocument.updateTime');
        if (want && state.clash > 0) { state.clash--; if (now) now.updateTime = stamp(); }
        if (url.searchParams.get('currentDocument.exists') === 'false' && now) return json(409, { error: { status: 'ALREADY_EXISTS' } });
        if (want && !now) return json(404, { error: { status: 'NOT_FOUND' } });
        if (want && now!.updateTime !== want) return json(400, { error: { status: 'FAILED_PRECONDITION' } });
        const fields = JSON.parse(raw).fields ?? {};
        const mask = url.searchParams.getAll('updateMask.fieldPaths');
        const merged = { ...now?.fields, ...fields };
        for (const k of mask) if (!(k in fields)) delete merged[k];
        docs.set(rest, { fields: mask.length ? merged : fields, updateTime: stamp() });
        return json(200, out(rest));
      }
    }

    // ---- Resend ----
    if (path === '/resend/emails') {
      if (state.refuseEmail > 0) { state.refuseEmail--; return json(500, {}); }
      const key = String(req.headers['idempotency-key'] ?? '');
      const again = sent.find((s) => s.key === key);
      if (again) return json(200, { id: again.id });
      const mail = { ...JSON.parse(raw), id: `mail-${sent.length + 1}`, key };
      sent.push(mail);
      return json(200, { id: mail.id });
    }
    const cancel = /^\/resend\/emails\/([^/]+)\/cancel$/.exec(path);
    if (cancel) { const mail = sent.find((s) => s.id === cancel[1]); if (!mail) return json(404, {}); mail.cancelled = true; return json(200, { id: mail.id }); }
    if (path.startsWith('/resend/contacts/')) { contacts[path.split('/').pop()!] = JSON.parse(raw); return json(200, {}); }

    // ---- Paystack ----
    if (state.paystackDown && path.startsWith('/paystack/')) return json(503, {});
    if (path === '/paystack/transaction/initialize') {
      const ask = JSON.parse(raw);
      if (state.noDollars && ask.currency === 'USD') return json(403, { status: false, message: 'Currency not supported by merchant' });
      if (money.has(ask.reference)) return json(400, { status: false, message: 'Duplicate Transaction Reference' });
      money.set(ask.reference, { ...ask, status: 'abandoned' });
      return json(200, { status: true, data: { authorization_url: `https://checkout.paystack.com/${ask.reference}`, reference: ask.reference } });
    }
    if (path.startsWith('/paystack/transaction/verify/')) {
      const m = money.get(path.split('/').pop()!);
      return m ? json(200, { status: true, data: { status: m.status, reference: m.reference, amount: m.got ?? Number(m.amount), currency: m.currency, paid_at: new Date().toISOString() } }) : json(400, { status: false, message: 'Transaction reference not found' });
    }

    // ---- the rate ----
    if (path === '/rate') { state.rateCalls++; return state.rate ? json(200, { base: 'USD', quote: 'NGN', ...state.rate }) : json(503, {}); }

    // ---- Calendly ----
    if (path === '/calendly/users/me') return json(200, { resource: { uri: 'u', current_organization: 'o' } });
    if (path === '/calendly/webhook_subscriptions' && req.method === 'GET') return json(200, { collection: hooks });
    if (path === '/calendly/webhook_subscriptions') { const h = JSON.parse(raw); hooks.push({ ...h, callback_url: h.url, uri: `https://api.calendly.com/webhook_subscriptions/h${hooks.length}` }); return json(201, {}); }
    if (path.startsWith('/calendly/webhook_subscriptions/')) { hooks.splice(hooks.findIndex((h) => h.uri.endsWith(path.split('/').pop()!)), 1); return json(204); }
    return json(404, { path });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  const at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  Object.assign(process.env, {
    FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: 'made-up', client_email: 'robot@made-up', private_key: privateKey, token_uri: `${at}/token` }),
    CRON_SECRET: 'test-secret', RESEND_API_KEY: 'test', RESEND_CONTACTS_KEY: 'test-full', CALENDLY_TOKEN: 'test',
    LEADS_FIRESTORE_URL: `${at}/v1`, LEADS_RESEND_URL: `${at}/resend`, LEADS_CALENDLY_URL: `${at}/calendly`, LEADS_PAYSTACK_URL: `${at}/paystack`, LEADS_RATE_URL: `${at}/rate`, PAYSTACK_SECRET_KEY: 'sk_live_made-up',
  });
  return { docs, sent, contacts, hooks, state, money, close: () => { server.close(); server.closeAllConnections(); }, clear: () => { docs.clear(); sent.length = 0; money.clear(); } };
}
