// Everything that happens to a lead card: a tool used, questions answered, a call booked, and the daily run.
import { takeSide } from './pathway.ts';
import { SIDE_NAMES, type Pathway } from '../../content/pathways.ts';
import { dailyInvoices } from './billing.ts';
import { dailyPapers } from './paperwork.ts';
import { CONTACT_ASK, CONTACT_OPTIONS, TIPS_ASK, WHATSAPP_ASK, WORDING_VERSION, type Answers } from '../../../tools/free-tools/src/questions/data.v1.ts';
import { dayBefore, hourBefore, missed as missedMail, type CallWords } from '../../content/lead-emails.ts';
import { PATHWAYS } from '../../content/pathways.ts';
import { deliver, takeBack, tellIsmail, leaveNewsletter } from './email.ts';
import { iso, log, move, refresh, summary, whenText, type Section } from './card.ts';
import { todayOf } from './today.ts';
import { DAY, lagosDay, service, track } from './score.ts';
import { recordsOf } from './business.ts';
import { clearOld, prospectsOf } from './prospects.ts';
import { fridayNote, isFriday, type Friday } from './friday.ts';
import { checkPayments, officialRate, paymentsReady, unsettled } from './pay.ts';
import { careNews } from './care-plan.ts';
import { resultNews } from './results-plan.ts';
import { dailyPages } from './watch.ts';
import { projectLooks } from './work-plan.ts';
import { dueEmail } from './sequences.ts';
import type { CheckId } from '../website-check/read.ts';
import { wordsFor } from './check.ts';
import { check, pathwayOf, type Answers as CheckAnswers, type Headline } from '../../../tools/free-tools/src/lost-patient-check/model.ts';
import { checkSummary } from './check.ts';
import { allLeads, businessDocs, changeBusiness, changeLead, findByEmail, getLead, getSettings, saveSettings, upsertLead } from './store.ts';
import type { Place } from '../../content/business.ts';
import { DEALS, RESTING, SALES, TOOL_NAMES, type Call, type Lead, type Settings, type Tool } from './types.ts';

const HOUR = 3_600_000;
const stopped = (lead: Lead) => lead.stage === 'stop';

// ---------- the free tools ----------

export async function toolStarted(o: { name: string; email: string; tool: Tool; tips: boolean; place?: Place; /** The side their version of the tool was written for. */ pathway?: Pathway }): Promise<void> {
  const now = iso();
  await upsertLead(o, TOOL_NAMES[o.tool], (lead, isNew) => {
    const known = lead.tools[o.tool];
    const loose = !lead.pathway; takeSide(lead, o.pathway, o.tool);
    if (known && !o.tips && !(loose && lead.pathway)) return false;
    if (!known) { lead.tools[o.tool] = { startedAt: now }; log(lead, 'tool', `Started ${TOOL_NAMES[o.tool]}`, now); }
    if (!isNew) lead.source.latest = TOOL_NAMES[o.tool]; else if (o.place) lead.source.place = o.place;
    delete lead.imported;
    // A tick on the form never undoes a stop, because anyone could type their address. Ismail can, once they ask him.
    if (o.tips && !stopped(lead) && (!lead.may.tips || lead.may.tips.stoppedAt)) lead.may.tips = { at: now, wording: `“${TIPS_ASK}” (${WORDING_VERSION})` };
    if (lead.stage === 'quiet') move(lead, 'nurturing', now);
    lead.lastActivityAt = now;
    refresh(lead);
  });
}

/** What the Website Check couldn't find on someone's page. */
export interface Found { website: string; missing: CheckId[] }
const MISSING: Record<CheckId, string> = { says: 'a clear heading', whatsapp: 'a WhatsApp link', next: 'a clear next step', proof: 'reviews', reach: 'contact details', phone: 'a page that fits phones', speed: 'a quick answer', safe: 'a secure address', google: 'words for Google', share: 'a share picture' };
/** Anyone can type any address, so a card only ever notes a few. */
const MOST_CHECKS = 5;

/** Marks a tool as finished. Only for someone who already has a card: this never starts one. */
export async function toolFinished(email: string, tool: Tool, seen?: Found, wait = 2500): Promise<void> {
  let found = await findByEmail(email);
  // The Website Check is so quick that their new card may still be on its way.
  for (let i = 0; !found && seen && i < 2; i++) { await new Promise((r) => setTimeout(r, wait)); found = await findByEmail(email); }
  if (!found || (found.tools[tool]?.finishedAt && !seen)) return;
  const now = iso();
  const checked = seen && `Checked ${seen.website}. ${seen.missing.length ? `Not found: ${seen.missing.map((id) => MISSING[id]).join(', ')}` : 'Nothing missing'}`;
  await changeLead(found.id, (lead) => {
    const first = !lead.tools[tool]?.finishedAt;
    const note = checked && !lead.history.some((x) => x.text === checked) && lead.history.filter((x) => x.kind === 'tool' && x.text.startsWith('Checked ')).length < MOST_CHECKS;
    if (!first && !note) return false;
    if (first) {
      lead.tools[tool] = { startedAt: lead.tools[tool]?.startedAt ?? now, finishedAt: now };
      log(lead, 'tool', `Finished ${TOOL_NAMES[tool]}`, now);
    }
    if (note) { log(lead, 'tool', checked, now); lead.business.website ||= seen!.website; }
    lead.lastActivityAt = now;
    refresh(lead);
  });
}

// ---------- the seven questions ----------

export interface Given { name: string; email: string; from: string; answers: Answers; contact: 'talk' | 'email'; /** The version of the notice about points that was above the questions. */ notice?: string; phone?: string; whatsapp: boolean; /** The side their version of the tool was written for. */ pathway?: Pathway; /** The place in the link they came through, in the same visit. */ place?: Place }

export async function answered(given: Given): Promise<void> {
  const now = iso();
  let hot = false;
  let back = false;
  const lead = await upsertLead(given, given.from, (card, isNew) => {
    if (isNew && given.place) card.source.place = given.place;
    hot = false;
    back = stopped(card);
    // New answers replace old ones. A question they skipped this time keeps its earlier answer.
    card.answers = { ...card.answers, ...given.answers };
    takeSide(card, given.pathway);
    card.answeredAt = now;
    card.contact = given.contact;
    if (given.notice) card.pointsNotice = { at: now, version: given.notice }; else delete card.pointsNotice;
    card.source.latest = given.from;
    delete card.imported;
    // Someone who stopped everything stays stopped until Ismail has checked that it is really them.
    if (!back) card.may.contact = { at: now, wording: `“${CONTACT_ASK}” ${CONTACT_OPTIONS.find((o) => o.value === given.contact)!.label} (${WORDING_VERSION})` };
    if (given.phone) card.phone = given.phone;
    if (given.phone && given.whatsapp && !back) card.may.whatsapp = { at: now, wording: `“${WHATSAPP_ASK}” (${WORDING_VERSION})` };
    delete card.repliedAt;
    delete card.next;
    log(card, 'answers', `${summary(card)}\nNotice about points: ${given.notice ? `shown (${given.notice})` : 'not shown'}`, now);
    if (['new', 'nurturing', 'quiet', 'closed', 'later', 'lost', 'notfit'].includes(card.stage)) move(card, 'qualifying', now);
    card.lastActivityAt = now;
    hot = refresh(card);
  });
  if (back) {
    await tellReturned(lead, now, 'answered your questions with that address and said you may contact them');
  } else if (hot) await hotAlert(await getSettings(), lead);
}

// ---------- the Lost Patient Check and the Lost Customer Check ----------

export interface Checked { name: string; email: string; phone: string; answers: CheckAnswers; whatsapp: boolean; headline?: Headline; place?: Place }

/** Someone asked for the five messages. Their counts, and what they come to, go on their card. */
export async function checkDone(given: Checked): Promise<void> {
  const now = iso(), pathway = pathwayOf(given.answers), words = wordsFor(pathway), tool = words.TOOL, name = TOOL_NAMES[tool];
  let hot = false, back = false;
  const lead = await upsertLead(given, name, (card, isNew) => {
    if (isNew && given.place) card.source.place = given.place;
    hot = false;
    back = stopped(card);
    // Each check has its own two headlines, so the first one stays only while they do the same check again.
    const headline = (card.check?.pathway === pathway ? card.check.headline : undefined) ?? given.headline;
    card.pathway = pathway;
    card.check = { at: now, pathway, answers: given.answers, ...(headline && { headline }) };
    card.tools[tool] = { startedAt: card.tools[tool]?.startedAt ?? now, finishedAt: now };
    if (!isNew) card.source.latest = name;
    delete card.imported;
    card.phone = given.phone;
    // Someone who stopped everything stays stopped until Ismail has checked that it is really them.
    if (!back) {
      card.may.contact = { at: now, wording: `They asked for the five messages, and the form said: “${words.FORM.notice}” (${WORDING_VERSION})` };
      if (given.whatsapp) card.may.whatsapp = { at: now, wording: `“${WHATSAPP_ASK}” (${WORDING_VERSION})` };
    }
    log(card, 'answers', `Finished ${name}\n${checkSummary(given.answers, check(given.answers))}`, now);
    delete card.repliedAt;
    delete card.next;
    if (['quiet', 'closed', 'later', 'lost', 'notfit'].includes(card.stage)) move(card, 'qualifying', now);
    card.lastActivityAt = now;
    hot = refresh(card);
  });
  if (back) await tellReturned(lead, now, `done the ${name} with that address`);
  else if (hot) await hotAlert(await getSettings(), lead);
}

async function tellReturned(lead: Lead, now: string, how: string): Promise<void> {
  await tellIsmail(await getSettings(), `${lead.name} stopped your emails before, and now asks for help`, [
    `**${lead.name}** (${lead.email}) once stopped all emails. Someone has now ${how}.`, '',
    ...summary(lead).split('\n'), '', 'The website will not write to them. If you believe it is them, reply yourself and move the card out of Do not contact.',
  ], `back-${lead.id}-${now}`, ['Open their card', `/admin-olaiya/leads?open=${lead.id}`]);
}

const pathLine = (lead: Lead) => `Pathway: ${lead.pathway ? PATHWAYS[lead.pathway] : 'not set yet. Choose it on the card, and your words for them follow'}`;
async function hotAlert(settings: Settings, lead: Lead): Promise<void> {
  await tellIsmail(settings, `Hot lead: ${lead.name}, ${lead.score} points`, [
    `**${lead.name}** has turned hot with ${lead.score} points. Please reply yourself this working day.`, '',
    ...summary(lead).split('\n'), '',
    pathLine(lead), `Service to discuss: ${service(lead)}`,
    `Email: ${lead.email || 'not given'}`,
    `WhatsApp: ${lead.phone ? `${lead.phone}${lead.may.whatsapp ? '' : ' (they did not agree to WhatsApp messages)'}` : 'not given'}`,
    '', 'A message you can copy is on the lead card.',
  ], `hot-${lead.id}-${lead.hotAt}`, ['Open their card', `/admin-olaiya/leads?open=${lead.id}`]);
}

// ---------- Growth Calls ----------

export interface Booking { event: string; name: string; email: string; start: string; end: string; join?: string; reschedule?: string; cancel?: string; answers: Answers; phone?: string; zone?: string; bookedAt: string; place?: Place }

export async function callBooked(b: Booking): Promise<void> {
  const now = iso();
  let old: Call | undefined;
  let fresh = false;
  const lead = await upsertLead(b, 'Growth Call', (card, isNew) => {
    old = undefined; fresh = false;
    if (card.call?.event === b.event) return false; // Calendly sometimes tells us twice.
    // News can arrive late or out of order. An older booking never replaces a newer one.
    if (card.call?.status === 'booked' && card.call.bookedAt && card.call.bookedAt > b.bookedAt) return false;
    old = card.call;
    card.call = { event: b.event, start: b.start, end: b.end, status: 'booked', bookedAt: b.bookedAt, ...(b.join && { join: b.join }), ...(b.reschedule && { reschedule: b.reschedule }), ...(b.cancel && { cancel: b.cancel }), ...(b.zone && { zone: b.zone }) };
    card.answers = { ...b.answers, ...card.answers };
    if (b.phone && !card.phone) card.phone = b.phone;
    if (!isNew) card.source.latest = 'Growth Call'; else if (b.place) card.source.place = b.place;
    // Booking asks us to contact them about the call. It is not a yes to tips or WhatsApp messages.
    delete card.repliedAt;
    delete card.imported;
    delete card.next;
    card.lastActivityAt = now;
    log(card, 'call', `Booked a Growth Call for ${whenText(b.start)}`, now);
    if (!DEALS.includes(card.stage)) move(card, 'booked', now);
    refresh(card);
    fresh = true;
  });
  if (!fresh) return;
  if (old?.waiting) await stopReminders(old);
  const settings = await getSettings();
  await holdReminders(settings, lead.id);
  await tellIsmail(settings, `Growth Call booked: ${lead.name}`, [
    `**${lead.name}** booked a Growth Call for ${whenText(b.start)}.`, '', ...summary(lead).split('\n'), '', pathLine(lead), `Service to discuss: ${service(lead)}`,
  ], `booked-${b.event.split('/').pop()}`, ['Open their card', `/admin-olaiya/leads?open=${lead.id}`]);
}

export async function callCancelled(email: string, event: string, moved: boolean): Promise<void> {
  const found = await findByEmail(email);
  if (!found || found.call?.event !== event || found.call.status !== 'booked') return;
  const now = iso();
  let waiting: Call | undefined;
  await changeLead(found.id, (lead) => {
    waiting = undefined;
    if (lead.call?.event !== event || lead.call.status !== 'booked') return false;
    waiting = { ...lead.call };
    lead.call.status = 'cancelled';
    delete lead.call.waiting;
    lead.lastActivityAt = now;
    log(lead, 'call', moved ? 'Moved their Growth Call to another time' : 'Cancelled their Growth Call', now);
    if (!moved && !DEALS.includes(lead.stage)) move(lead, 'qualified', now);
    refresh(lead);
  });
  if (waiting) await stopReminders(waiting);
}

async function stopReminders(call: Call): Promise<number> {
  const ids = Object.values(call.waiting ?? {}).filter((id): id is string => Boolean(id));
  const done = await Promise.all(ids.map(takeBack));
  return done.filter((ok) => !ok).length;
}

/** Resend holds an email for up to 30 days. Calls further away are picked up by the daily run. */
const FURTHEST = 29 * DAY;
const MARGIN = 10 * 60_000;

/** Hands the two reminders to the email service, which sends each at its exact time. Safe to run again. */
export async function holdReminders(settings: Settings, id: string, now = Date.now()): Promise<void> {
  if (settings.sending === 'off') return;
  const lead = await getLead(id);
  if (!lead?.call || lead.call.status !== 'booked' || stopped(lead)) return;
  const start = Date.parse(lead.call.start);
  const words: CallWords = { when: whenText(lead.call.start, lead.call.zone), join: lead.call.join, reschedule: lead.call.reschedule, cancel: lead.call.cancel };
  const tag = lead.call.event.split('/').pop();
  for (const [name, before, mail] of [['day', DAY, dayBefore(words)], ['hour', HOUR, hourBefore(words)]] as const) {
    const time = start - before;
    if (lead.call.waiting?.[name] || time < now + MARGIN || time > now + FURTHEST) continue;
    const held = await deliver(settings, { lead, mail, key: `call-${name}-${tag}`, marketing: false, at: new Date(time) });
    if (!held) continue;
    const event = lead.call.event;
    let kept = false;
    await changeLead(id, (card) => {
      kept = false;
      if (card.call?.event !== event || card.call.status !== 'booked' || card.call.waiting?.[name] || stopped(card)) return false;
      card.call.waiting = { ...card.call.waiting, [name]: held };
      kept = true;
    });
    // They cancelled, or another request held the same one, in the same second. Take this one back.
    if (!kept) await takeBack(held);
  }
}

/** Turning sending off (or into test) takes back every reminder still waiting. Returns how many could not be stopped. */
export async function takeBackAllReminders(): Promise<number> {
  let failed = 0;
  const now = Date.now();
  for (const lead of await allLeads()) {
    if (!lead.call?.waiting || Date.parse(lead.call.start) < now) continue;
    failed += await stopReminders(lead.call);
    await changeLead(lead.id, (card) => { if (!card.call?.waiting) return false; delete card.call.waiting; });
  }
  return failed;
}

/** Ismail marks a call as missed. The message goes only if sending is on. */
export async function callMissed(id: string): Promise<boolean> {
  const now = iso();
  const lead = await changeLead(id, (card) => {
    if (!card.call) return false;
    card.call.status = 'missed';
    log(card, 'call', 'Missed the Growth Call', now);
    if (!DEALS.includes(card.stage)) move(card, 'qualified', now);
    refresh(card);
  });
  if (!lead?.call || stopped(lead)) return false;
  const key = `missed-${lead.call.event.split('/').pop()}`;
  if (lead.sent[key]) return false;
  const settings = await getSettings();
  const sent = await deliver(settings, { lead, mail: missedMail(track(lead)), key, marketing: false });
  if (sent && settings.sending === 'on') await changeLead(id, (card) => { card.sent[key] = now; log(card, 'email', 'Missed call message sent', now); });
  return Boolean(sent);
}

// ---------- stop ----------

/** One yes to stop ends everything: tips, follow-ups, WhatsApp, reminders and the newsletter. */
export async function stopAll(id: string, how: string): Promise<boolean> {
  const now = iso();
  let waiting: Call | undefined;
  const lead = await changeLead(id, (card) => {
    waiting = card.call?.status === 'booked' ? { ...card.call } : undefined;
    for (const p of Object.values(card.may)) if (p && !p.stoppedAt) p.stoppedAt = now;
    if (card.call) delete card.call.waiting;
    log(card, 'stop', how, now);
    move(card, 'stop', now);
    refresh(card);
  });
  if (!lead) return false;
  if (waiting) await stopReminders(waiting);
  if (lead.email) await leaveNewsletter(lead.email);
  return true;
}

// ---------- once a day ----------

export interface Report { sent: { name: string; what: string }[]; closed: number; hot: number; skipped: number; note: string }

/** The most automatic emails in one run. Resend's free plan allows 100 a day, and results and replies need room too. */
export const MOST = 60;

/** Reads everything once more, after the morning's changes, and works out the Friday numbers. */
async function fridayPart(settings: Settings, now: number): Promise<Friday | undefined> {
  if (settings.sending === 'off') return undefined;
  const [leads, docs, rate] = await Promise.all([allLeads(), businessDocs(), officialRate(settings, now).catch(() => null)]);
  return fridayNote(leads, recordsOf(docs), now, rate?.value);
}

/** Clears the businesses that never answered, and gives the ones that stay. */
async function dailyProspects(now: number) {
  let { list } = prospectsOf((await businessDocs()).prospects);
  if (clearOld({ list: [...list] }, now)) list = prospectsOf(await changeBusiness('prospects', (d) => { clearOld(d, now); })).list;
  return list;
}

export async function dailyRun(now = Date.now()): Promise<Report> {
  const settings = await getSettings();
  const report: Report = { sent: [], closed: 0, hot: 0, skipped: 0, note: '' };
  const list: Lead[] = [];

  const test = settings.sending === 'test';

  /** What the passing of a day changes on a card. False when nothing did. */
  const age = (card: Lead): { hot: boolean; closed: boolean } | false => {
    const state = () => JSON.stringify([card.score, card.group, card.stage, card.next?.what]);
    const before = state();
    // A week after "I'll stop these emails", with no answer, the card closes and the tips end.
    const said = card.sent.quiet;
    const closed = Boolean(said) && !RESTING.includes(card.stage) && !SALES.includes(card.stage) && !card.repliedAt && now - Date.parse(said) > 7 * DAY - HOUR && card.lastActivityAt < said;
    if (closed) { if (card.may.tips) card.may.tips.stoppedAt = iso(now); move(card, 'quiet', iso(now)); }
    const hot = refresh(card, now);
    return state() === before && !hot ? false : { hot, closed };
  };

  for (let lead of await allLeads()) {
    try {
      if (age(structuredClone(lead))) {
        let result: ReturnType<typeof age> = false;
        lead = await changeLead(lead.id, (card) => { result = age(card); return result ? undefined : false; }) ?? lead;
        const did = result as { hot: boolean; closed: boolean } | false;
        if (did && did.closed) report.closed++;
        if (did && did.hot) { report.hot++; await hotAlert(settings, lead); }
      }
      if (lead.call?.status === 'booked') await holdReminders(settings, lead.id, now);
      if (paymentsReady() && lead.deal?.payments.some((p) => unsettled(p, now))) lead = (await checkPayments(lead.id, settings, now)).lead ?? lead;

      // In test mode the emails come to Ismail, and are counted apart from the real ones.
      const seen = (card: Lead) => (test ? { ...card, sent: card.tested ?? {} } : card);
      const due = settings.sending !== 'off' && report.sent.length < MOST ? dueEmail(seen(lead), now) : null;
      if (due) {
        // The card is marked first. If anything then goes wrong they miss one email, and never get two.
        let clear = false;
        const marked = await changeLead(lead.id, (card) => {
          clear = dueEmail(seen(card), now)?.key === due.key; // Asked again on the newest card, in case they just stopped or replied.
          if (!clear) return false;
          if (test) card.tested = { ...card.tested, [due.key]: iso(now) };
          else { card.sent[due.key] = iso(now); log(card, 'email', `Sent: ${due.label}. “${due.mail.subject}”`, iso(now)); }
        });
        if (marked && clear) {
          lead = marked;
          const id = await deliver(settings, { lead, mail: due.mail, key: due.key, marketing: due.marketing }).catch(() => null);
          if (id) report.sent.push({ name: lead.name, what: due.label });
          else if (!test) await changeLead(lead.id, (card) => { log(card, 'email', `“${due.mail.subject}” may not have been delivered`, iso(now)); });
        }
      }
    } catch (error) {
      console.error('Leads: a card was skipped today', error instanceof Error ? error.message : 'error');
      report.skipped++;
    }
    list.push(lead);
  }

  // Each side has its own part of the email. What needs the whole list is done once, and the rest side by side.
  const meet = await dailyProspects(now).catch((error) => { console.error('Prospects: the daily look failed', error instanceof Error ? error.message : 'error'); return []; });
  const papers = { sent: 0 }, bills = { sent: 0 }, parts: { name: string; sections: Section[] }[] = [], split = (look: string[], other: string) => look.map((l) => { const [name, ...rest] = l.split(': '); return { id: '', name, text: rest.join(': ') || other }; });
  const sides = todayOf(list, meet, now), on = (side: (typeof sides)[number]) => (l: Lead) => (l.pathway ?? 'none') === side.key, more = new Map<string, [string, Section['items']][]>();
  for (const side of sides) {
    const mine = list.filter(on(side));
    const paper = await dailyPapers(mine, now).catch((error) => { console.error('Papers: the daily check failed', error instanceof Error ? error.message : 'error'); return { sent: 0, look: ['The papers check: it didn’t finish today. Open your papers to see what is waiting'] }; });
    const bill = await dailyInvoices(mine, now).catch((error) => { console.error('Invoices: the daily check failed', error instanceof Error ? error.message : 'error'); return { sent: 0, look: ['The invoice check: it didn’t finish today. Open your invoices to see what is waiting'] }; });
    papers.sent += paper.sent; bills.sent += bill.sent;
    more.set(side.key, [['Invoices to look at', split(bill.look, 'look at your invoices')], ['Proposals and agreements to look at', split(paper.look, '')]]);
  }
  if (settings.sales) {
    const { leads: newest, fell } = await dailyPages(await Promise.all(list.map(async (l) => (l.deal?.signedAt || l.deal?.past.length ? await getLead(l.id) ?? l : l))), now);
    // Trouble with a client's page gets an email of its own, on the first morning only. After that it stays on the list below.
    if (fell.length) await tellIsmail(settings, fell.length === 1 ? `A client’s page has a problem: ${fell[0].name}` : `${fell.length} clients’ pages have a problem`, ['This morning’s check found this. It tried each page twice.', '', ...fell.map((f) => `**${f.name}:** ${f.why}. ${f.url}`), '', 'Open the page yourself first. If it’s broken, start the fix today and tell them you’re on it.'], `pages-${lagosDay(now)}`, ['Open Monthly Care', '/admin-olaiya/care']);
    for (const side of sides) { const mine = newest.filter(on(side)); more.get(side.key)!.push(['Projects to look at', projectLooks(mine, now)], ['Monthly Care to look at', careNews(mine, now)], ['After the work', resultNews(mine, now)]); }
  }
  for (const side of sides) {
    const sections = [...side.people, ...[...more.get(side.key)!, ['New businesses to contact', side.meet] as [string, Section['items']]].filter(([, items]) => items.length).map(([title, items]) => ({ title, items }))];
    if (sections.length) parts.push({ name: side.name, sections });
  }
  const things = (p: (typeof parts)[number]) => p.sections.reduce((n, s) => n + s.items.length, 0), all = parts.reduce((n, p) => n + things(p), 0);
  const rows = parts.length ? [`**For today: ${all}.** ${parts.map((p) => `${p.name}: ${things(p)}`).join('. ')}.`, '', ...parts.flatMap((p) => [`**${p.name.toUpperCase()}**`, ...(p.name === SIDE_NAMES.none ? ['Choose their side under To Sort in your admin.'] : []), '', ...p.sections.flatMap((s) => [`**${s.title}**`, ...s.items.map((i) => `${i.name}: ${i.text}`), ''])])] : [];
  // On Fridays the email always comes, with the week's numbers on top. If they can't be worked out, he still gets his list.
  const friday = isFriday(now) ? await fridayPart(settings, now).catch((error) => { console.error('Friday numbers: not made today', error instanceof Error ? error.message : 'error'); return undefined; }) : undefined;
  if (friday) await tellIsmail(settings, friday.subject, [...friday.lines, ...rows], `friday-${lagosDay(now)}`, ['Open your numbers', '/admin-olaiya']);
  else if (rows.length) await tellIsmail(settings, `Your leads for ${new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Lagos' }).format(now)}`, rows, `morning-${lagosDay(now)}`);
  report.note = settings.sending === 'off' ? 'Sending is off, so nothing was sent.' : `${report.sent.length} ${report.sent.length === 1 ? 'email' : 'emails'} sent${settings.sending === 'test' ? ' to you as a test' : ''}.`;
  if (bills.sent) report.note += ` ${bills.sent} ${bills.sent === 1 ? 'invoice' : 'invoices'} sent.`;
  if (papers.sent) report.note += ` ${papers.sent} ${papers.sent === 1 ? 'paper' : 'papers'} sent.`;
  if (report.skipped) report.note += ` ${report.skipped} ${report.skipped === 1 ? 'card was' : 'cards were'} skipped because of an error.`;
  await saveSettings({ lastRun: iso(now), lastRunNote: report.note });
  return report;
}
