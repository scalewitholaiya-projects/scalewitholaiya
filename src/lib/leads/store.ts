// Reads and writes lead cards in Firebase, as the website itself. The public never can: these two
// collections have no rule that lets a visitor or a browser in, so only this code reaches them.
import { createHash, createSign, randomUUID } from 'node:crypto';
import { env } from './config.ts';
import { DEFAULT_SETTINGS, type Lead, type Settings } from './types.ts';

type Value = Record<string, unknown>;
interface Doc { name: string; fields?: Record<string, Value>; updateTime: string }

const LEADS = 'crmLeads';
const SETTINGS = 'crmSettings/main';

// ---------- signing in as the website ----------

let token: { value: string; until: number; for: string } | null = null;
const b64 = (data: string | Buffer) => Buffer.from(data).toString('base64url');

function account(): { project_id: string; client_email: string; private_key: string; token_uri?: string } {
  const raw = env.serviceAccount();
  // Vercel keeps line breaks, but some people paste it encoded. Both work.
  return JSON.parse(raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8'));
}

async function signIn(): Promise<string> {
  const raw = env.serviceAccount();
  if (token && token.for === raw && token.until > Date.now() + 60_000) return token.value;
  const a = account();
  const uri = a.token_uri ?? 'https://oauth2.googleapis.com/token';
  const now = Math.floor(Date.now() / 1000);
  const head = `${b64('{"alg":"RS256","typ":"JWT"}')}.${b64(JSON.stringify({ iss: a.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: uri, iat: now, exp: now + 3600 }))}`;
  const signature = createSign('RSA-SHA256').update(head).sign(a.private_key.replace(/\\n/g, '\n'));
  const response = await fetch(uri, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, cache: 'no-store', signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${b64(signature)}` }),
  });
  if (!response.ok) throw new Error(`Leads: Google did not accept the service account (${response.status})`);
  const got = await response.json();
  token = { value: got.access_token, until: Date.now() + got.expires_in * 1000, for: raw };
  return token.value;
}

const root = () => `projects/${account().project_id}/databases/(default)/documents`;
async function call(method: string, path: string, query = '', body?: unknown): Promise<Response> {
  const host = process.env.LEADS_FIRESTORE_URL ?? 'https://firestore.googleapis.com/v1';
  return fetch(`${host}/${root()}${path}${query}`, {
    method, cache: 'no-store', signal: AbortSignal.timeout(9000),
    headers: { Authorization: `Bearer ${await signIn()}`, 'Content-Type': 'application/json' },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
}

/** Adds one record to a list the public can't add to. */
export async function saveAsWebsite(collection: 'toolLeads', fields: Record<string, Value>): Promise<boolean> {
  const response = await call('POST', `/${collection}`, '', { fields });
  if (!response.ok) console.error(`Free tools: could not save to ${collection} (${response.status})`);
  return response.ok;
}

// ---------- Firebase's way of writing values ----------

export function toValue(v: unknown): Value {
  if (v === null) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue) } };
  return { mapValue: { fields: toFields(v as object) } };
}
const toFields = (o: object) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, toValue(v)]));
export function fromValue(v: Value): unknown {
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return ((v.arrayValue as { values?: Value[] }).values ?? []).map(fromValue);
  if ('mapValue' in v) return fromFields((v.mapValue as { fields?: Record<string, Value> }).fields ?? {});
  return null;
}
const fromFields = (fields: Record<string, Value>) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, fromValue(v)]));

// ---------- cards ----------

const idOf = (name: string) => name.split('/').pop()!;
const toLead = (doc: Doc) => ({ ...fromFields(doc.fields ?? {}), id: idOf(doc.name) }) as unknown as Lead;

export async function allLeads(): Promise<Lead[]> {
  const leads: Lead[] = [];
  let page = '';
  do {
    const response = await call('GET', `/${LEADS}`, `?pageSize=300${page && `&pageToken=${encodeURIComponent(page)}`}`);
    if (!response.ok) throw new Error(`Leads: could not read the list (${response.status})`);
    const got = await response.json();
    leads.push(...(got.documents ?? []).map(toLead));
    page = got.nextPageToken ?? '';
  } while (page);
  return leads;
}

async function read(id: string): Promise<{ lead: Lead; version: string } | null> {
  const response = await call('GET', `/${LEADS}/${id}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Leads: could not read a card (${response.status})`);
  const doc = await response.json() as Doc;
  return { lead: toLead(doc), version: doc.updateTime };
}
export const getLead = async (id: string) => (await read(id))?.lead ?? null;

async function find(field: 'email' | 'phone', value: string): Promise<Lead | null> {
  const response = await call('POST', ':runQuery', '', { structuredQuery: { from: [{ collectionId: LEADS }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: value } } }, limit: 1 } });
  if (!response.ok) throw new Error(`Leads: could not search (${response.status})`);
  const doc = (await response.json() as { document?: Doc }[]).find((r) => r.document)?.document;
  return doc ? toLead(doc) : null;
}
export const findByEmail = (email: string) => find('email', email.trim().toLowerCase());
export const findByPhone = (phone: string) => find('phone', phone);

const LONGEST = 300;
/** Saves only if nobody else changed the card since it was read. */
async function write(lead: Lead, version: string | null): Promise<boolean> {
  const { id, ...rest } = lead;
  const guard = version ? `currentDocument.updateTime=${encodeURIComponent(version)}` : 'currentDocument.exists=false';
  const response = await call('PATCH', `/${LEADS}/${id}`, `?${guard}`, { fields: toFields({ ...rest, history: rest.history.slice(-LONGEST) }) });
  if (response.ok) return true;
  const text = await response.text();
  if (response.status === 409 || response.status === 404 || /FAILED_PRECONDITION|ALREADY_EXISTS/.test(text)) return false;
  throw new Error(`Leads: could not save a card (${response.status})`);
}

/**
 * The only way a card is changed. If two things happen at once, the second reads the card again and
 * tries again, so neither is lost. Return false from "change" to leave the card alone.
 */
export async function changeLead(id: string, change: (lead: Lead) => void | false): Promise<Lead | null> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const found = await read(id);
    if (!found) return null;
    if (change(found.lead) === false) return found.lead;
    found.lead.updatedAt = new Date().toISOString();
    if (await write(found.lead, found.version)) return found.lead;
    await new Promise((r) => setTimeout(r, 40 * 2 ** attempt * Math.random()));
  }
  throw new Error('Leads: a card kept changing while it was being saved');
}

export function blankLead(who: { name: string; email?: string; phone?: string }, source: string, now = new Date().toISOString()): Lead {
  return {
    id: randomUUID(), name: who.name, email: (who.email ?? '').trim().toLowerCase(), ...(who.phone && { phone: who.phone }),
    business: {}, answers: {}, tools: {}, source: { first: source, latest: source }, may: {},
    stage: 'new', stageAt: now, readiness: {}, checks: { problem: false, number: false, decider: false, realistic: false },
    sent: {}, followUps: 0, lastActivityAt: now, createdAt: now, updatedAt: now, stopKey: randomUUID(), history: [],
  };
}

/** Finds the person's card or starts one, then changes it. One card for each email address. */
export async function upsertLead(who: { name: string; email: string }, source: string, change: (lead: Lead, isNew: boolean) => void | false): Promise<Lead> {
  const email = who.email.trim().toLowerCase();
  for (let attempt = 0; attempt < 4; attempt++) {
    const found = await findByEmail(email);
    if (found) {
      const changed = await changeLead(found.id, (lead) => change(lead, false));
      if (changed) return changed;
      continue; // It was deleted a moment ago. Start again.
    }
    const lead = { ...blankLead(who, source), id: emailId(email) };
    if (change(lead, true) === false) return lead;
    if (await write(lead, null)) return lead;
    // Another request made the same card first. Use that one.
    if (await getLead(lead.id)) { const changed = await changeLead(lead.id, (l) => change(l, false)); if (changed) return changed; }
  }
  throw new Error('Leads: could not save this person');
}
/** The same address always gives the same card number, so two requests at once can't make two cards. */
const emailId = (email: string) => createHash('sha256').update(email).digest('hex').slice(0, 32);
export async function addLead(lead: Lead): Promise<Lead> {
  if (lead.email) lead.id = emailId(lead.email);
  if (!(await write(lead, null))) throw new Error('Leads: this person already has a card');
  return lead;
}

/** Deletes the card and everything on it. There is no way back. */
export async function deleteLead(id: string): Promise<void> {
  const response = await call('DELETE', `/${LEADS}/${id}`);
  if (!response.ok) throw new Error(`Leads: could not delete a card (${response.status})`);
}

export async function getSettings(): Promise<Settings> {
  const response = await call('GET', `/${SETTINGS}`);
  if (response.status === 404) return { ...DEFAULT_SETTINGS };
  if (!response.ok) throw new Error(`Leads: could not read the settings (${response.status})`);
  return { ...DEFAULT_SETTINGS, ...fromFields((await response.json() as Doc).fields ?? {}) } as Settings;
}
export async function saveSettings(change: Partial<Settings>): Promise<Settings> {
  const mask = Object.keys(change).map((k) => `updateMask.fieldPaths=${k}`).join('&');
  const response = await call('PATCH', `/${SETTINGS}`, `?${mask}`, { fields: toFields(change) });
  if (!response.ok) throw new Error(`Leads: could not save the settings (${response.status})`);
  return getSettings();
}

/** The older list of names from the free tools, read once when Ismail brings them over. */
export async function oldToolLeads(): Promise<{ name: string; email: string; tool: string; tips: boolean; createdAt: string }[]> {
  const rows: Record<string, unknown>[] = [];
  let page = '';
  do {
    const response = await call('GET', '/toolLeads', `?pageSize=300${page && `&pageToken=${encodeURIComponent(page)}`}`);
    if (!response.ok) throw new Error(`Leads: could not read the older list (${response.status})`);
    const got = await response.json();
    rows.push(...(got.documents ?? []).map((d: Doc) => fromFields(d.fields ?? {})));
    page = got.nextPageToken ?? '';
  } while (page);
  return rows as never;
}
