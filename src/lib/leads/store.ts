// Reads and writes lead cards in Firebase, as the website itself. The public never can: these two
// collections have no rule that lets a visitor or a browser in, so only this code reaches them.
import { createHash, createSign, randomUUID } from 'node:crypto';
import { env } from './config.ts';
import { fromFields, fromValue, toFields, toValue, type Value } from './values.ts';
import { DEFAULT_BILLING, DEFAULT_SETTINGS, type Billing, type Lead, type Paper, type Settings } from './types.ts';

interface Doc { name: string; fields?: Record<string, Value>; updateTime: string }

export { fromValue, toValue };

const LEADS = 'crmLeads';
const SETTINGS = 'crmSettings/main';
/** Bank details live here and nowhere else. Kept apart, so nothing that reads the other settings carries them along. */
const BILLING = 'crmSettings/billing';
const NUMBERS = 'crmSettings/numbers';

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
const cardFields = ({ id: _, ...rest }: Lead) => toFields({ ...rest, history: rest.history.slice(-LONGEST) });
/** Saves only if nobody else changed the card since it was read. */
async function write(lead: Lead, version: string | null): Promise<boolean> {
  const { id } = lead;
  const guard = version ? `currentDocument.updateTime=${encodeURIComponent(version)}` : 'currentDocument.exists=false';
  const response = await call('PATCH', `/${LEADS}/${id}`, `?${guard}`, { fields: cardFields(lead) });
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

// ---------- invoice and receipt numbers ----------

/** The last number used, by kind and year, such as "invoice2027". */
export type Numbers = Record<string, number>;
async function readNumbers(): Promise<{ numbers: Numbers; version: string | null }> {
  const response = await call('GET', `/${NUMBERS}`);
  if (response.status === 404) return { numbers: {}, version: null };
  if (!response.ok) throw new Error(`Invoices: could not read the numbers (${response.status})`);
  const doc = await response.json() as Doc;
  return { numbers: fromFields(doc.fields ?? {}) as Numbers, version: doc.updateTime };
}
export const getNumbers = async () => (await readNumbers()).numbers;

/**
 * Changes a card and takes the next invoice or receipt number in one save. Either both are kept or neither is,
 * so a number is never skipped, and two invoices at the same moment can't get the same one.
 */
export async function numberLead(id: string, change: (lead: Lead, take: (kind: 'invoice' | 'receipt' | 'proposal' | 'quotation' | 'agreement', year: string) => number, papers: Record<string, Paper>) => void | false, ids: string[] = []): Promise<Lead | null> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const [found, { numbers, version }, ...had] = await Promise.all([read(id), readNumbers(), ...ids.map(readPaper)]);
    if (!found) return null;
    const papers: Record<string, Paper> = {}, before = new Map<string, { version: string; as: string }>();
    for (const p of had) if (p) { papers[p.paper.id] = p.paper; before.set(p.paper.id, { version: p.version, as: JSON.stringify(p.paper) }); }
    let took = false;
    const take = (kind: string, year: string) => { took = true; numbers[kind + year] = (numbers[kind + year] ?? 0) + 1; return numbers[kind + year]; };
    if (change(found.lead, take, papers) === false) return found.lead;
    const changed = Object.values(papers).filter((p) => before.get(p.id)?.as !== JSON.stringify(p));
    found.lead.updatedAt = new Date().toISOString();
    if (await commit([
      { path: `${LEADS}/${id}`, fields: cardFields(found.lead), was: { updateTime: found.version } },
      // The card and its papers are saved together, so one never says "signed" without the other.
      ...changed.map(({ id: paper, ...rest }) => ({ path: `${PAPERS}/${paper}`, fields: toFields(rest), was: before.has(paper) ? { updateTime: before.get(paper)!.version } : { exists: false } })),
      ...(took ? [{ path: NUMBERS, fields: toFields(numbers), was: version ? { updateTime: version } : { exists: false } }] : []),
    ])) return found.lead;
    await new Promise((r) => setTimeout(r, 40 * 2 ** attempt * Math.random()));
  }
  throw new Error('Invoices: a card kept changing while its invoice was being saved');
}
/** Saves all of these together, or none of them if any changed since it was read. */
async function commit(writes: { path: string; fields: Record<string, Value>; was: Value }[]): Promise<boolean> {
  const response = await call('POST', ':commit', '', { writes: writes.map((w) => ({ update: { name: `${root()}/${w.path}`, fields: w.fields }, currentDocument: w.was })) });
  if (response.ok) return true;
  const text = await response.text();
  if (response.status === 409 || response.status === 404 || /FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED/.test(text)) return false;
  throw new Error(`Invoices: could not save (${response.status})`);
}
/** Carries on after numbers he already used somewhere else. It only ever goes up. */
export async function raiseNumber(key: string, last: number): Promise<Numbers> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const { numbers, version } = await readNumbers();
    if ((numbers[key] ?? 0) >= last) return numbers;
    numbers[key] = last;
    if (await commit([{ path: NUMBERS, fields: toFields(numbers), was: version ? { updateTime: version } : { exists: false } }])) return numbers;
  }
  throw new Error('Invoices: the numbers kept changing');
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

// ---------- proposals and agreements ----------

const PAPERS = 'crmPapers';
async function readPaper(id: string): Promise<{ paper: Paper; version: string } | null> {
  const response = await call('GET', `/${PAPERS}/${id}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Papers: could not read one (${response.status})`);
  const doc = await response.json() as Doc;
  return { paper: { ...fromFields(doc.fields ?? {}), id } as unknown as Paper, version: doc.updateTime };
}
export const getPaper = async (id: string) => (await readPaper(id))?.paper ?? null;

/** One piece of a signed copy that came back. Only this website's own server can read or write these. */
const PIECES = 'crmFiles';
export async function putPiece(name: string, data: string): Promise<void> {
  const response = await call('PATCH', `/${PIECES}/${name}`, '', { fields: { data: { bytesValue: data } } });
  if (!response.ok) throw new Error(`Papers: could not keep a file (${response.status})`);
}
export async function getPiece(name: string): Promise<string | null> {
  const response = await call('GET', `/${PIECES}/${name}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Papers: could not read a file (${response.status})`);
  return String(fromFields((await response.json() as Doc).fields ?? {}).data ?? '');
}
export async function dropPiece(name: string): Promise<void> {
  const response = await call('DELETE', `/${PIECES}/${name}`);
  if (!response.ok && response.status !== 404) throw new Error(`Papers: could not delete a file (${response.status})`);
}

/** Deletes the card and everything on it, with any papers nobody signed. There is no way back. */
export async function deleteLead(id: string, papers: string[] = []): Promise<void> {
  for (const paper of papers) { const gone = await call('DELETE', `/${PAPERS}/${paper}`); if (!gone.ok) throw new Error(`Papers: could not delete one (${gone.status})`); }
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

export async function getBilling(): Promise<Billing> {
  const response = await call('GET', `/${BILLING}`);
  if (response.status === 404) return { ...DEFAULT_BILLING };
  if (!response.ok) throw new Error(`Invoices: could not read the settings (${response.status})`);
  return { ...DEFAULT_BILLING, ...fromFields((await response.json() as Doc).fields ?? {}) } as Billing;
}
/** Naming a setting with no value takes it away. */
export async function saveBilling(change: Partial<Billing>): Promise<Billing> {
  const mask = Object.keys(change).map((k) => `updateMask.fieldPaths=${k}`).join('&');
  const response = await call('PATCH', `/${BILLING}`, `?${mask}`, { fields: toFields(change) });
  if (!response.ok) throw new Error(`Invoices: could not save the settings (${response.status})`);
  return getBilling();
}

// ---------- hours, costs, views and links, Module 8 ----------

/** One small list of its own for the business records. Like the lead cards, only this website's own server reaches it. */
const BUSINESS = 'crmBusiness';
export type Docs = Record<string, Record<string, unknown>>;
export async function businessDocs(): Promise<Docs> {
  const docs: Docs = {};
  let page = '';
  do {
    const response = await call('GET', `/${BUSINESS}`, `?pageSize=300${page && `&pageToken=${encodeURIComponent(page)}`}`);
    if (!response.ok) throw new Error(`Business: could not read the records (${response.status})`);
    const got = await response.json();
    for (const d of (got.documents ?? []) as Doc[]) docs[idOf(d.name)] = fromFields(d.fields ?? {});
    page = got.nextPageToken ?? '';
  } while (page);
  return docs;
}
/** One of them, or nothing if it isn't there yet. */
export async function businessDoc(name: string): Promise<Record<string, unknown>> {
  const response = await call('GET', `/${BUSINESS}/${name}`);
  if (response.status === 404) return {};
  if (!response.ok) throw new Error(`Business: could not read a record (${response.status})`);
  return fromFields((await response.json() as Doc).fields ?? {});
}
/** Changes one of them. If two things happen at once, the second reads it again, so neither is lost. */
export async function changeBusiness(name: string, change: (doc: Record<string, unknown>) => void): Promise<Record<string, unknown>> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const response = await call('GET', `/${BUSINESS}/${name}`);
    if (!response.ok && response.status !== 404) throw new Error(`Business: could not read a record (${response.status})`);
    const was = response.status === 404 ? null : await response.json() as Doc, doc = fromFields(was?.fields ?? {});
    change(doc);
    if (await commit([{ path: `${BUSINESS}/${name}`, fields: toFields(doc), was: was ? { updateTime: was.updateTime } : { exists: false } }])) return doc;
    await new Promise((r) => setTimeout(r, 40 * 2 ** attempt * Math.random()));
  }
  throw new Error('Business: a record kept changing while it was being saved');
}
/** Adds one to a total, in one step on Firebase's side, so two people at the same moment are both counted. */
export async function addOne(name: string, field: string): Promise<void> {
  const response = await call('POST', ':commit', '', { writes: [{ update: { name: `${root()}/${BUSINESS}/${name}`, fields: {} }, updateMask: { fieldPaths: [] }, updateTransforms: [{ fieldPath: field, increment: { integerValue: '1' } }] }] });
  if (!response.ok) throw new Error(`Business: could not count a link (${response.status})`);
}

// ---------- the full copy, Module 8 ----------

export const projectName = () => account().project_id;
/** Every list in the database, whatever its name, so a new one is never forgotten. */
export async function allLists(): Promise<string[]> {
  const lists: string[] = [];
  let page = '';
  do {
    const response = await call('POST', ':listCollectionIds', '', { pageSize: 100, ...(page && { pageToken: page }) });
    if (!response.ok) throw new Error(`Copy: could not read the names of the lists (${response.status})`);
    const got = await response.json();
    lists.push(...(got.collectionIds ?? [])); page = got.nextPageToken ?? '';
  } while (page);
  return lists.sort();
}
/** How many records a list holds, counted by Firebase itself. */
export async function countList(list: string): Promise<number> {
  const response = await call('POST', ':runAggregationQuery', '', { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: list }] }, aggregations: [{ alias: 'n', count: {} }] } });
  if (!response.ok) throw new Error(`Copy: could not count a list (${response.status})`);
  return Number((await response.json() as { result?: { aggregateFields?: { n?: { integerValue?: string } } } }[]).find((r) => r.result)?.result?.aggregateFields?.n?.integerValue ?? 0);
}
/** One page of a list, with every value just as Firebase keeps it. */
export async function rawPage(list: string, page: string, size: number): Promise<{ records: { in: string; id: string; fields: Record<string, Value> }[]; next: string }> {
  const response = await call('GET', `/${encodeURIComponent(list)}`, `?pageSize=${size}${page && `&pageToken=${encodeURIComponent(page)}`}`);
  if (!response.ok) throw new Error(`Copy: could not read a list (${response.status})`);
  const got = await response.json();
  return { records: ((got.documents ?? []) as Doc[]).map((d) => ({ in: list, id: idOf(d.name), fields: d.fields ?? {} })), next: got.nextPageToken ?? '' };
}
/** Puts one record from a copy back. It never replaces one that is there: that gives false. */
export async function putBack(r: { in: string; id: string; fields: Record<string, unknown> }): Promise<boolean> {
  const response = await call('PATCH', `/${encodeURIComponent(r.in)}/${encodeURIComponent(r.id)}`, '?currentDocument.exists=false', { fields: r.fields });
  if (response.ok) return true;
  if (response.status === 409 || /ALREADY_EXISTS|FAILED_PRECONDITION/.test(await response.text())) return false;
  throw new Error(`Copy: could not put a record back (${response.status})`);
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
