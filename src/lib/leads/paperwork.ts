// Sends proposals, quotations and agreements, and takes a client's yes or signature. Everything passes the switch in the papers settings.
import { createHash, createHmac, randomInt } from 'node:crypto';
import { AGREE, AGREE_FREE, SIGNER, YES_WORDS } from '../../content/papers.ts';
import { SERVICES, isFree } from '../../content/sales.ts';
import { sendDue } from './billing.ts';
import { iso, log } from './card.ts';
import { env, leadsOn } from './config.ts';
import { Refused, money, priceOf, saleName } from './deal.ts';
import { handOver, tellIsmail } from './email.ts';
import { same } from './guard.ts';
import { sampleLead, unsure } from './invoice.ts';
import { codeMail, copiesMail, paperLink, paperMail, printMail } from './paper-mail.ts';
import { paperPdf } from './paper-pdf.ts';
import { SIGN_DAYS, claimMail, draw, findRef, freeFull, freeGiven, moreDays, noteOf, paperRows, paperView, plainName, previewPaper, recordPen, savePlan, sayYes, sendPapers, signPaper, smallTotal, takeBack, wantPaper, type PaperView } from './papers.ts';
import { scanDone, scanLost, scanOf, scanPiece, scanRead, scanStart } from './scans.ts';
import { DAY, lagosDay } from './score.ts';
import { allLeads, changeLead, getLead, getPaper, getSettings, numberLead } from './store.ts';
import type { Lead, Paper, PaperRef, Settings, Signature } from './types.ts';

const OPEN = (id: string): [string, string] => ['Open their papers', `/admin-olaiya/papers?open=${id}`];
type Body = Record<string, any>;
const text = (v: unknown, most = 200) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, most) : '');
const need = <T>(v: T | null | undefined, words = 'That card no longer exists.'): T => { if (!v) throw new Refused(words); return v; };
export const print = (words: string) => createHash('sha256').update(words).digest('hex');

/** Why nothing can go right now, if so. */
export const papersBlocked = (s: Settings) => (!s.papers ? 'Online papers are switched off in the papers settings.' : s.sending !== 'on' ? 'Sending is not on, so no paper can go. Turn it on under Leads, Settings.' : undefined);

// ---------- sending ----------

/** What the price comes to, for the email. */
const totalOf = (lead: Lead, sale: number) => { const d = lead.deal!, s = [d, ...d.past].find((x) => x.sale === sale)!, cur = s.currency ?? 'USD'; return money(Math.round((smallTotal(s, priceOf(s) ?? 0, s.plan) - (s.service && SERVICES[s.service].paper && !SERVICES[s.service].monthly ? s.auditOff ?? 0 : 0)) * 100) / 100, cur); };

/** Sends every paper and signed copy whose moment has come, each one once. Safe to run again. */
export async function mailPapers(id: string, settings?: Settings): Promise<string[]> {
  const s = settings ?? await getSettings();
  if (papersBlocked(s)) return [];
  const said: string[] = [];
  for (let i = 0; i < 6; i++) {
    let due: ReturnType<typeof claimMail>;
    const lead = await changeLead(id, (card) => { due = claimMail(card); return due ? undefined : false; });
    if (!lead || !due) break;
    said.push(await mail(s, lead, due.ref, due.what));
  }
  return said;
}
async function mail(settings: Settings, lead: Lead, ref: PaperRef, what: 'paper' | 'copies' | 'print', again = false): Promise<string> {
  const paper = await getPaper(ref.id), sale = findRef(lead, (r) => r.id === ref.id)!.sale;
  let sent = false;
  if (paper) try {
    const service = saleName([lead.deal!, ...lead.deal!.past].find((x) => x.sale === sale));
    // A copy that was signed by hand goes with the record, so both sides hold the handwriting too.
    const scans = what === 'copies' && paper.scan ? await scanOf(paper).catch(async () => { await scanLost(lead.id, ref.no); return []; }) : [];
    const made = what === 'paper' ? paperMail(paper, ref, totalOf(lead, sale), service, again) : what === 'print' ? printMail(paper, ref, await paperPdf(paper, true)) : copiesMail(paper, ref, await paperPdf(paper), scans.map((s, i) => ({ filename: `Signed by hand ${ref.no}${scans.length > 1 ? `, ${i + 1}` : ''}.${s.file.type === 'application/pdf' ? 'pdf' : s.file.type === 'image/png' ? 'png' : 'jpg'}`, content: s.data.toString('base64') })));
    sent = Boolean(await handOver(settings, { id: lead.id, to: paper.to.email, who: paper.to.name, made, key: `${what}-${ref.id}-${what === 'copies' ? ref.signed!.copies!.tried : what === 'print' ? ref.pen!.tried : ref.tries}` }));
    // Ismail gets the signed copy too, so there are always two, each in its own mailbox.
    if (what === 'copies') await tellIsmail(settings, `Signed: agreement ${ref.no}, ${paper.to.legal}`, [`**${paper.theirs!.name}** signed agreement ${ref.no} for ${paper.to.legal}${ref.signed!.pen ? ' on paper' : ''}. The signed copy is attached, so please keep this email.`, sent ? `Their copy went to ${paper.to.email}.` : `Their copy may not have gone to ${paper.to.email}. Open the card to send it again.`, ...(paper.theirs!.ticks?.care ? ['', 'They ticked Monthly Care. After handover, start another sale for it.'] : [])], `signed-${ref.id}-${ref.signed!.copies!.tried}`, OPEN(lead.id), made.attachments).catch(() => false);
  } catch (error) { console.error('Papers: an email could not be made', error instanceof Error ? error.message : 'error'); }
  const name = what === 'copies' ? `The signed copy of ${ref.no}` : what === 'print' ? `The paper copy of ${ref.no}` : `${ref.kind === 'agreement' ? 'Agreement' : ref.kind === 'proposal' ? 'Proposal' : 'Quotation'} ${ref.no}`;
  await changeLead(lead.id, (card) => {
    const mine = findRef(card, (r) => r.id === ref.id)?.ref;
    if (!mine) return false;
    if (sent) { if (what === 'copies') mine.signed!.copies!.mailed = iso(); else if (what === 'print') { if (mine.pen) mine.pen.mailed = iso(); } else mine.mailed = iso(); }
    log(card, 'email', sent ? `${name} went to ${ref.to.email}` : `${name}: the email may not have gone. Check before you send it again`);
  });
  return sent ? `${name} has gone to ${ref.to.email}.` : `${name} is ready, but its email may not have gone. Open it to send it again.`;
}

/** The daily run sends what a press couldn't, and names what needs a look. */
export async function dailyPapers(leads: Lead[], now = Date.now()): Promise<{ sent: number; look: string[] }> {
  const settings = await getSettings(), look: string[] = [];
  let sent = 0;
  if (papersBlocked(settings)) return { sent, look };
  for (const lead of leads) if (lead.deal?.papers?.length || lead.deal?.past.some((p) => p.papers?.length)) {
    try {
      if (claimMail(structuredClone(lead), now)) sent += (await mailPapers(lead.id, settings)).filter((s) => s.includes('has gone')).length;
      for (const { ref, state } of paperRows([await getLead(lead.id) ?? lead], now)) {
        const who = `${lead.business.name || lead.name}: `, days = ref.until ? Math.round((Date.parse(ref.until) - Date.parse(lagosDay(now))) / DAY) : 99;
        if (['open', 'agreed'].includes(state) && unsure({ tried: ref.tried, mailed: ref.mailed }, now)) look.push(`${who}the email with ${ref.no} may not have gone`);
        if (ref.signed?.copies && unsure(ref.signed.copies, now)) look.push(`${who}the signed copy of ${ref.no} may not have gone`);
        if (['open', 'late'].includes(state) && ref.pen?.sent) { look.push(`${who}a signed copy of ${ref.no} has come back. Check it and record it`); continue; }
        if (state === 'open' && ref.pen && unsure(ref.pen, now)) look.push(`${who}the paper copy of ${ref.no} may not have gone`);
        if (state === 'open' && ref.kind === 'agreement' && days <= 3) look.push(`${who}agreement ${ref.no} isn’t signed yet${ref.pen ? ', and they chose paper' : ''}, and its last day is ${days === 0 ? 'today' : `in ${days} ${days === 1 ? 'day' : 'days'}`}`);
        if (state === 'late' && ref.kind === 'agreement' && lead.stage === 'agreed') look.push(`${who}the days to sign ${ref.no} have passed. Give them more days, or take it back`);
      }
    } catch (error) { console.error('Papers: a card was skipped today', error instanceof Error ? error.message : 'error'); look.push(`${lead.name}: something went wrong with a paper, so look at the card`); }
  }
  return { sent, look };
}

// ---------- what Ismail can press ----------

const ready = async () => { const s = await getSettings(), stop = papersBlocked(s); if (stop) throw new Refused(stop); return s; };
const mine = (lead: Lead, b: Body) => need(findRef(lead, (r) => r.id === b.paper), 'That paper is not on this card.');
const DOUBLE = 60_000;
const samplePath = () => createHmac('sha256', env.cronSecret()).update('paper-sample').digest('hex').slice(0, 32);

export const PAPER_ACTIONS: Record<string, (b: Body) => Promise<unknown>> = {
  async paperPlan(b) { return need(await changeLead(b.id, (lead) => { savePlan(lead, b); })); },
  /** Exactly what the client sees, or will see. */
  async paperSee(b) {
    const lead = need(await getLead(b.id));
    if (!b.paper) return previewPaper(lead, b.kind);
    const { ref } = mine(lead, b);
    return { view: paperView(lead, ref, need(await getPaper(ref.id), 'That paper could not be found.')) };
  },
  /** He read them, and he signs the agreement himself in the same press. "by" is his own sign-in, and never comes from the page. */
  async paperSend(b) {
    const settings = await ready();
    // The number of free audits is his own limit, so the newest count decides, and not what his screen shows.
    if (isFree((await getLead(b.id))?.deal?.service)) { const given = freeGiven((await allLeads()).filter((l) => l.id !== b.id)); if (given >= settings.freeAudits) throw new Refused(freeFull(given, settings.freeAudits)); }
    const lead = need(await numberLead(b.id, (card, take, papers) => {
      for (const p of sendPapers(card, b, { how: `Signed in to the company’s own admin as ${b.by?.email ?? settings.alertTo}, typed their name, ticked the box and pressed “Sign and send”`, email: b.by?.email ?? settings.alertTo, ...(b.by?.ip && { ip: b.by.ip }), ...(b.by?.agent && { agent: b.by.agent }) }, take, print)) papers[p.id] = p;
    }));
    const said = await mailPapers(lead.id, settings);
    return { lead: await getLead(b.id), said: said.join(' ') };
  },
  async paperAgain(b) {
    const settings = await ready();
    const lead = need(await changeLead(b.id, (card) => {
      const { ref } = mine(card, b), last = b.copies ? ref.signed?.copies?.tried : ref.tried;
      if (b.copies ? !ref.signed : ref.waits || ref.stopped || ref.yes || ref.signed) throw new Refused('Only a paper that waits for an answer can be sent again.');
      if (Date.now() - Date.parse(last ?? '') < DOUBLE) throw new Refused('It went less than a minute ago. Wait a moment, then try again if they still don’t have it.');
      if (b.copies) ref.signed!.copies = { tried: iso() }; else { ref.tries++; ref.tried = iso(); }
    }));
    const said = await mail(settings, lead, mine(lead, b).ref, b.copies ? 'copies' : 'paper', !b.copies);
    return { lead: await getLead(b.id), said };
  },
  async paperBack(b) { return need(await changeLead(b.id, (lead) => { takeBack(lead); })); },
  /** They told him that they'd rather sign by hand. The same as pressing it on their page. */
  async penWant(b) {
    const settings = await ready();
    await changeLead(b.id, (lead) => wantPaper(lead, mine(lead, b).ref, 'you'));
    const said = await mailPapers(b.id, settings);
    return { lead: need(await getLead(b.id)), said: said.join(' ') };
  },
  async penStart(b) { return scanStart(b.id, b.paper, b.files, 'you'); },
  async penPiece(b) { const p = need(await getPaper(b.paper), 'That paper could not be found.'); if (p.card !== b.id) throw new Refused('That paper is not on this card.'); await scanPiece(p, b); return { ok: true }; },
  async penDone(b) { await scanDone(b.id, b.paper, b.set, 'you'); return { lead: need(await getLead(b.id)), said: 'The signed copy is on the card. Check it, then record the signature.' }; },
  /** What came back, for his own screen only: the list of files, or one piece of one of them. */
  async penSee(b) {
    const p = need(await getPaper(b.paper), 'That paper could not be found.');
    if (p.card !== b.id) throw new Refused('That paper is not on this card.');
    return b.file === undefined ? { files: p.scan?.files ?? [], items: JSON.parse(p.text).blocks.flatMap((x: any) => (x.t === 'ticks' ? x.items : [])) } : { data: await scanRead(p, Number(b.file), Number(b.n)) };
  },
  /** He checked the handwriting himself, and says so. Everything then follows as it does after a signature online. */
  async penRecord(b) {
    const settings = await ready();
    need(await numberLead(b.id, (card, _take, papers) => { recordPen(card, mine(card, b).ref, need(papers[b.paper], 'That paper could not be found.'), b, { email: b.by?.email ?? settings.alertTo }); }, [String(b.paper)]));
    const said = [...await mailPapers(b.id, settings), ...await sendDue(b.id, Date.now(), true)];
    return { lead: await getLead(b.id), said: said.join(' ') || (need(await getPaper(b.paper)).free ? 'Recorded. No invoice follows, because this audit is free.' : 'Recorded. No invoice went, because invoices are off or this one is held back.') };
  },
  async paperDays(b) { return need(await changeLead(b.id, (lead) => { moreDays(lead, mine(lead, b).ref, b); })); },
  /** The same emails a client gets, to himself, with made-up pages to try. Nothing is saved, and no number is used. */
  async paperSample() {
    const settings = await getSettings();
    if (settings.sending === 'off') throw new Refused('Turn on test mode or sending first. While sending is off, nothing leaves the website.');
    const { papers, refs } = samplePapers(), test = { ...settings, sending: 'test' as const };
    const ok = await handOver(test, { id: 'sample', to: settings.alertTo, who: 'a made-up client', made: paperMail(papers[0], refs[0], totalOf(sampleLead(), 1), SERVICES.starter.name), key: `paper-sample-${Date.now()}` });
    if (!ok) throw new Refused('The email service did not accept it.');
    return { said: `A sample has gone to ${settings.alertTo}. Open it and try the whole thing, from the yes to the signature.` };
  },
};

/** Made up, for the sample and nothing else. */
export function samplePapers(now = Date.now()): { lead: Lead; papers: Paper[]; refs: PaperRef[] } {
  const lead = sampleLead(now), d = lead.deal!, start = lagosDay(now + 21 * DAY);
  delete d.agreedAt; delete d.paperAt; delete d.sentAt; lead.stage = 'ready';
  Object.assign(d, { startOn: start, sheet: { enquiries: 40, missed: 12, bought: 7, worth: 280_000, software: 70_000, fit: 'A customer can ask for a person at any point, and your team gets an alert.' }, naira: { ...d.naira!, on: lagosDay(now) } });
  savePlan(lead, { client: { legal: 'Bright Rooms Cleaning (made up)', address: 'Yaba, Lagos, Nigeria', role: 'Founder' }, plan: { told: 'You run a cleaning company with 12 staff. People ask for prices by WhatsApp, Instagram and phone. Replies depend on who is free, and nobody has a list of who still needs an answer.', tools: 'WhatsApp Business and the AI service that writes replies, both made-up figures', keeper: 'Bisi, your office manager' } });
  const papers = sendPapers(lead, { name: SIGNER.name, agree: true }, { how: 'A sample, so nobody signed anything', email: 'info@scalewitholaiya.com' }, () => 0, print, now);
  const refs = d.papers!;
  refs.forEach((r) => { r.key = r.kind === 'agreement' ? `a${samplePath().slice(1)}` : samplePath(); r.no = r.no.replace('000', 'SAMPLE'); });
  papers.forEach((p) => { p.card = 'sample'; p.no = p.no.replace('000', 'SAMPLE'); p.text = p.text.replaceAll('-000', '-SAMPLE'); });
  return { lead, papers, refs };
}

// ---------- what a client can open and press ----------

const KEY = /^[0-9a-f]{32}$/, CARD = /^[\w-]{8,64}$/;
/** The long key is the only way in, and it opens this one paper and nothing else. */
async function open(id: unknown, key: unknown): Promise<{ lead: Lead; ref: PaperRef; now: boolean; paper: Paper } | null> {
  if (!leadsOn() || typeof id !== 'string' || typeof key !== 'string' || !KEY.test(key) || !CARD.test(id)) return null;
  const lead = await getLead(id), found = lead && findRef(lead, (r) => r.key === key && !r.waits);
  const paper = found && await getPaper(found.ref.id);
  return lead && found && paper && paper.card === id ? { lead, ref: found.ref, now: found.now, paper } : null;
}
export type Page = { view: PaperView; sample?: PaperView };
export async function viewPaper(id: string, key: string): Promise<Page> {
  if (id === 'sample' && leadsOn() && same(key, samplePath())) {
    const { lead, papers, refs } = samplePapers();
    return { view: sampleView(lead, papers, refs, 0), sample: sampleView(lead, papers, refs, 1) };
  }
  const got = await open(id, key);
  return { view: got ? paperView(got.lead, got.ref, got.paper) : { state: 'gone' } };
}
const sampleView = (lead: Lead, papers: Paper[], refs: PaperRef[], i: number): PaperView => { delete refs[i].waits; refs[i].until ??= refs[0].until; return paperView(lead, refs[i], papers[i]); };

/** "pen": the copy to print and sign by hand, for as long as it waits for a signature. */
export async function paperFile(id: string, key: string, pen = false): Promise<{ name: string; file: Buffer } | null> {
  if (pen && id === 'sample' && leadsOn() && same(key, samplePath())) { const p = samplePapers().papers[1]; return { name: `Paper copy ${p.no}.pdf`, file: await paperPdf(p, true) }; }
  const got = await open(id, key);
  if (!got || got.ref.stopped) return null;
  if (pen) return got.ref.kind === 'proposal' || got.ref.signed || got.ref.yes ? null : { name: `Paper copy ${got.ref.no}.pdf`, file: await paperPdf(got.paper, true) };
  return { name: `${got.ref.signed ? 'Signed agreement' : got.paper.title} ${got.ref.no}.pdf`, file: await paperPdf(got.paper) };
}

export interface From { ip?: string; agent?: string }
const CODE = { minutes: 15, wrong: 5, hour: 4, day: 10 };
const seal = (paper: Paper, code: string) => createHmac('sha256', env.cronSecret()).update(`${paper.id}.${paper.hash}.${code}`).digest('hex');
const nameOf = (b: Body) => { const n = text(b.name, 80); if (n.length < 3 || !/\p{L}.*\s.*\p{L}/u.test(n)) throw new Refused('Please type your full name.'); return n; };
const sureOn = (s: Settings) => { if (papersBlocked(s)) throw new Refused('Signing online is paused right now. Please message Ismail.'); };

/** Everything a client's page can ask for. Nothing here works without the key, and each paper only answers for itself. */
export async function clientPaper(b: Body, from: From): Promise<{ view?: PaperView; sent?: string; set?: string }> {
  const got = await open(b.card, b.key);
  if (!got) throw new Refused('This link isn’t open. Message Ismail and he’ll send you the right one.');
  const { ref } = got, id = got.lead.id, settings = await getSettings();
  const again = async () => ({ view: (await viewPaper(id, b.key)).view });

  if (b.do === 'seen') {
    // Only a page that really ran in a browser says this, so an email scanner never counts as the client.
    if (!ref.opened) await changeLead(id, (card) => { const r = findRef(card, (x) => x.id === ref.id)?.ref; if (!r || r.opened) return false; r.opened = iso(); log(card, 'reply', `Opened ${r.kind} ${r.no}`); });
    return {};
  }
  if (!got.now) throw new Refused('This page can’t be answered any more. Message Ismail if that’s a surprise.');
  sureOn(settings);

  if (b.do === 'yes') {
    const name = nameOf(b);
    if (b.hash !== got.paper.hash) throw new Refused('This page has changed since you opened it. Please load it again.');
    need(await numberLead(id, (card, _take, papers) => {
      const r = findRef(card, (x) => x.id === ref.id)!.ref, paper = papers[ref.id];
      sayYes(card, r, paper, { name, email: paper.to.email, at: iso(), how: 'Opened the private link sent to this email address, typed their name and pressed “Yes, go ahead”', words: [YES_WORDS[r.kind as 'proposal'], ...noteOf(paper)].join(' '), hash: paper.hash, ...from });
    }, [ref.id]));
    await mailPapers(id, settings);
    const bills = ref.kind === 'quotation' ? await sendDue(id) : [];
    await tellIsmail(settings, `They said yes: ${ref.no}, ${got.paper.to.legal}`, [`**${name}** said yes to ${ref.kind} ${ref.no}, for ${got.paper.to.legal}.`, ref.kind === 'proposal' ? `The agreement you signed is on its way to ${got.paper.to.email}. You’ll hear when they’ve signed it.` : bills.join(' ') || 'No invoice went, because invoices are off or waiting for something. Open the card to look.'], `yes-${ref.id}`, OPEN(id)).catch(() => false);
    return again();
  }

  // Anyone may choose to sign by hand, for an agreement or a quotation. Signing online stays open until one of the two is done.
  if (b.do === 'pen') {
    let chose = false;
    await changeLead(id, (card) => { const no = wantPaper(card, findRef(card, (x) => x.id === ref.id)!.ref, 'them'); chose = no !== false; return no; });
    if (chose) {
      await mailPapers(id, settings);
      await tellIsmail(settings, `They chose paper: ${ref.no}, ${got.paper.to.legal}`, [`**${got.paper.to.name}** would rather sign ${ref.kind} ${ref.no} on paper. The copy to print has gone to ${got.paper.to.email}.`, '', 'When it comes back signed, open their card, check it and record it. Everything then follows by itself, the same as online.'], `pen-${ref.id}`, OPEN(id)).catch(() => false);
    }
    return again();
  }
  if (b.do === 'scan') { const { set } = await scanStart(id, ref.id, b.files, 'them'); return { set }; }
  if (b.do === 'piece') { await scanPiece(got.paper, b); return {}; }
  if (b.do === 'scanned') {
    await scanDone(id, ref.id, b.set, 'them');
    await tellIsmail(settings, `Signed on paper, for you to check: ${ref.no}, ${got.paper.to.legal}`, [`**${got.paper.to.name}** sent back a signed copy of ${ref.kind} ${ref.no}.`, '', 'Open their card, look at every page and record it. Nothing counts as signed, and no invoice goes, until you do.'], `scan-${ref.id}-${b.set}`, OPEN(id)).catch(() => false);
    return again();
  }

  if (ref.kind !== 'agreement') throw new Refused('This page has nothing to sign.');
  if (b.do === 'code') {
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    let n = 0;
    await numberLead(id, (card, _take, papers) => {
      const r = findRef(card, (x) => x.id === ref.id)!.ref, paper = papers[ref.id], now = Date.now();
      if (paperView(card, r, paper).state !== 'open') throw new Refused('This agreement can’t be signed any more. Message Ismail if that’s a surprise.');
      const at = (paper.code?.at ?? []).filter((t) => now - Date.parse(t) < DAY);
      if (at.length >= CODE.day || at.filter((t) => now - Date.parse(t) < 3_600_000).length >= CODE.hour) throw new Refused('You’ve asked for a few codes already. Please wait an hour, or message Ismail.');
      n = at.length;
      paper.code = { hash: seal(paper, code), until: iso(now + CODE.minutes * 60_000), wrong: 0, at: [...at, iso(now)] };
    }, [ref.id]);
    const sent = await handOver(settings, { id, to: got.paper.to.email, who: got.paper.to.name, made: codeMail(got.paper, ref, code), key: `code-${ref.id}-${Date.now()}-${n}` }).catch(() => null);
    if (!sent) throw new Refused('The code didn’t go. Please try again in a minute.');
    return { sent: got.paper.to.email };
  }

  if (b.do === 'sign') {
    const name = nameOf(b), code = text(b.code, 12).replace(/\D/g, '');
    if (b.agree !== true) throw new Refused('Please tick the box to say that you agree.');
    if (plainName(name) !== plainName(got.paper.to.name)) throw new Refused(`This agreement is for ${got.paper.to.name} to sign. If someone else should sign it, message Ismail and he’ll change it.`);
    const ticks = Object.fromEntries((JSON.parse(got.paper.text).blocks as { t: string; items?: { key: string }[] }[]).flatMap((x) => (x.t === 'ticks' ? x.items! : [])).map(({ key }) => [key, b.ticks?.[key] === true]));
    let wrong = '';
    await numberLead(id, (card, _take, papers) => {
      wrong = '';
      const r = findRef(card, (x) => x.id === ref.id)!.ref, paper = papers[ref.id], c = paper.code;
      if (r.signed) return false;
      if (!c || c.wrong >= CODE.wrong || Date.parse(c.until) < Date.now()) throw new Refused('That code has run out. Ask for a new one.');
      if (!same(seal(paper, code), c.hash)) { c.wrong++; wrong = c.wrong >= CODE.wrong ? 'That code isn’t right, and it has run out now. Ask for a new one.' : 'That code isn’t right. Check the newest email from us.'; return; }
      signPaper(card, r, paper, { name: paper.to.name, role: paper.to.role, email: paper.to.email, at: iso(), how: 'Opened the private link sent to this email address, typed their name, ticked the box, and typed the 6-digit code we sent to the same address', words: paper.free ? AGREE_FREE : AGREE, hash: String(b.hash), ticks, ...from });
    }, [ref.id]);
    if (wrong) throw new Refused(wrong);
    await mailPapers(id, settings);
    const bills = await sendDue(id);
    // The client expects an invoice now, so he hears straight away when none went.
    if (got.paper.free) await tellIsmail(settings, `A free audit is yours to start: ${got.paper.to.legal}`, [`**${got.paper.to.name}** signed agreement ${ref.no}. No invoice follows, because this audit is free.`, '', 'Write to them today, and choose the time of your first working call.'], `free-${ref.id}`, OPEN(id)).catch(() => false);
    else if (!bills.some((s) => s.startsWith('Invoice'))) await tellIsmail(settings, `Signed, but no invoice went: ${ref.no}, ${got.paper.to.legal}`, [`**${got.paper.to.name}** signed agreement ${ref.no}, and their first invoice hasn’t gone. ${bills.join(' ') || 'Invoices are switched off, or this one is held back.'}`, '', 'Open their card to send it.'], `no-invoice-${ref.id}`, ['Open their invoices', `/admin-olaiya/invoices?open=${id}`]).catch(() => false);
    return again();
  }
  throw new Refused('That is not something this page can do.');
}

export { paperLink, SIGN_DAYS };
export const paperMissing = (lead: Lead) => draw(lead).missing;
export type { Signature };
