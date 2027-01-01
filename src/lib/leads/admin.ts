// What Ismail can do from his admin. Every request is checked against his own sign-in first (see the route).
import { videoId } from '../../content/win-back.ts';
import { randomUUID } from 'node:crypto';
import { cleanAnswers } from '../../../tools/free-tools/src/questions/data.v1.ts';
import { maskBilling } from './invoice.ts';
import { INVOICE_ACTIONS, sendDue, sendReceipts, tellCancelled } from './billing.ts';
import { byHand, refsOf } from './papers.ts';
import { dropScans } from './scans.ts';
import { PAPER_ACTIONS, mailPapers } from './paperwork.ts';
import { SITE, env } from './config.ts';
import { deliver } from './email.ts';
import { calendlyKey, cleanPhone, validEmail } from './guard.ts';
import { iso, log, move, refresh } from './card.ts';
import { CARE_ACTIONS, careStep } from './care.ts';
import { WORK_ACTIONS, workStep } from './work.ts';
import { RESULT_ACTIONS, resultStep } from './results.ts';
import { findCare } from './care-plan.ts';
import { lookAt, savePage } from './watch.ts';
import { DEAL_ACTIONS, Refused, dealStep, wroteBack, wroteTo } from './deal.ts';
import { checkPayments, officialRate, paymentsReady, testKey } from './pay.ts';
import { callMissed, dailyRun, holdReminders, stopAll, takeBackAllReminders } from './run.ts';
import { samples, samplesFor } from './samples.ts';
import { BUSINESS_ACTIONS, businessStep } from './business.ts';
import { cardsOf, linkOf, prospectAnswered, prospectsOf, storyOf } from './prospects.ts';
import { isPlace } from '../../content/business.ts';
import { PATHWAYS, isPathway } from '../../content/pathways.ts';
import { addLead, allLeads, blankLead, businessDocs, changeBusiness, changeLead, deleteLead, findByEmail, findByPhone, getBilling, getLead, getNumbers, getSettings, oldToolLeads, saveSettings } from './store.ts';
import { DEALS, GROUPS, SALES, STAGES, TOOL_NAMES, isTool, type Lead, type Permission, type Settings } from './types.ts';

export { Refused };
type Body = Record<string, any>;
const text = (v: unknown, most = 200) => (typeof v === 'string' ? v.trim().slice(0, most) : '');
const need = (lead: Lead | null) => { if (!lead) throw new Refused('That card no longer exists.'); return lead; };

/** His own next step, with its date. */
const stepOf = (n: Body) => { if (!text(n.what) || Number.isNaN(Date.parse(n.due))) throw new Refused('A next step needs words and a date.'); return { what: text(n.what), who: text(n.who, 60) || 'Ismail', due: iso(Date.parse(n.due)), own: true }; };
/** Someone he adds himself: the name, and at least one way to reach them that they gave him. */
const reached = async (b: Body) => {
  const name = text(b.name, 80), email = text(b.email, 254).toLowerCase(), phone = cleanPhone(b.phone);
  if (b.phone && !phone) throw new Refused('Please check the phone number.');
  if (!name || (!email && !phone)) throw new Refused('A card needs a name, and an email address or a phone number.');
  if (email && !validEmail(email)) throw new Refused('Please check the email address.');
  return { name, email, phone, known: (email && await findByEmail(email)) || (phone && await findByPhone(phone)) || null };
};

/** Steps an invoice may be waiting for, and steps that bring money in. */
const SENDS = ['paperSent', 'signed', 'agreed', 'reached', 'invEdit'];
const RECEIPTS = ['payByHand', 'payFine'];

const ACTIONS: Record<string, (b: Body) => Promise<unknown>> = {
  async load() {
    const [settings, leads, billing, numbers] = await Promise.all([getSettings(), allLeads(), getBilling(), getNumbers()]);
    // The stop key is only for email links, so the browser never needs it.
    return { settings, billing: maskBilling(billing), numbers, leads: leads.map(({ stopKey: _, ...lead }) => lead), ready: { email: Boolean(env.resend()), takeBack: Boolean(process.env.RESEND_CONTACTS_KEY), calendly: Boolean(env.calendly()), pay: paymentsReady() ? (testKey() ? 'test' : 'live') : '' } };
  },

  /** Details, stage, next step, checks: whatever the form on the card changed. */
  async update(b) {
    const c: Body = b.change ?? {};
    if (SALES.includes(c.stage)) {
      if (!(await getSettings()).sales) throw new Refused('Turn on the sales steps in Settings first.');
      if (c.stage === 'won') throw new Refused('A card moves to Won by itself, once the agreement is signed and the first payment has arrived.');
      if (!['scoping', 'deciding'].includes(c.stage)) throw new Refused(`Use the buttons under Sale to move a card to ${STAGES[c.stage as 'later']}, so its date or reason is kept.`);
    }
    if (c.stage === 'stop') { await stopAll(b.id, 'You moved them to Do not contact'); return need(await getLead(b.id)); }
    return need(await changeLead(b.id, (lead) => {
      for (const key of ['name', 'role', 'language'] as const) if (key in c) lead[key] = text(c[key], 80) || (key === 'name' ? lead.name : '');
      if ('phone' in c) { const phone = cleanPhone(c.phone); if (c.phone && !phone) throw new Refused('Please check the phone number.'); if (phone) lead.phone = phone; else delete lead.phone; }
      if (c.business) for (const key of ['name', 'sector', 'website'] as const) if (key in c.business) lead.business[key] = text(c.business[key], 120);
      if ('place' in c) { if (isPlace(c.place)) lead.source.place = c.place; else delete lead.source.place; }
      if ('pathway' in c) {
        const path = isPathway(c.pathway) ? c.pathway : undefined;
        if (path !== lead.pathway) { if (path) lead.pathway = path; else delete lead.pathway; log(lead, 'change', path ? `You set the pathway: ${PATHWAYS[path]}` : 'You cleared the pathway'); }
      }
      if ('greet' in c) { if (c.greet === 'hello') lead.greet = 'hello'; else delete lead.greet; }
      if (c.answers) lead.answers = cleanAnswers({ ...lead.answers, ...c.answers });
      if (c.readiness) lead.readiness = { enquiries: Boolean(c.readiness.enquiries), owner: Boolean(c.readiness.owner) };
      if (c.checks) {
        for (const key of ['problem', 'number', 'decider', 'realistic'] as const) if (key in c.checks) lead.checks[key] = Boolean(c.checks[key]);
        if (Object.values(lead.checks).every(Boolean) && lead.stage === 'held') move(lead, 'ready');
      }
      if ('manual' in c) {
        if (c.manual) {
          if (!Object.hasOwn(GROUPS, c.manual.group) || !text(c.manual.reason)) throw new Refused('Please give a short reason for moving this lead.');
          lead.manual = { group: c.manual.group, reason: text(c.manual.reason), at: iso() };
          log(lead, 'change', `You set the group to ${GROUPS[lead.manual.group]}: ${lead.manual.reason}`);
        } else if (lead.manual) { delete lead.manual; log(lead, 'change', 'You went back to the score'); }
      }
      if (c.stage && Object.hasOwn(STAGES, c.stage) && c.stage !== lead.stage) {
        if (c.stage === 'closed' && !text(c.closedReason)) throw new Refused('Please give a reason for closing this card.');
        // Only here can someone leave Do not contact. Their earlier permissions stay withdrawn.
        lead.closedReason = c.stage === 'closed' ? text(c.closedReason) : undefined;
        if (c.stage === 'nurturing') delete lead.repliedAt;
        move(lead, c.stage);
        delete lead.next;
      }
      if (c.next) lead.next = stepOf(c.next);
      if (c.nextDone && lead.next) { log(lead, 'note', `Done: ${lead.next.what}`); delete lead.next; }
      refresh(lead);
    }));
  },

  async note(b) {
    if (!text(b.text)) throw new Refused('The note is empty.');
    return need(await changeLead(b.id, (lead) => { log(lead, 'note', text(b.text, 4000)); }));
  },
  /** Ismail sent them a message himself. */
  async wrote(b) {
    return need(await changeLead(b.id, (lead) => { wroteTo(lead, b); }));
  },
  /** They wrote back. Every automatic email to them stops here. */
  async replied(b) {
    return need(await changeLead(b.id, (lead) => { wroteBack(lead, b); }));
  },
  async stopped(b) { if (!(await stopAll(b.id, 'They asked to stop, and you recorded it'))) throw new Refused('That card no longer exists.'); return need(await getLead(b.id)); },
  /** They said yes to WhatsApp or tips in a message or on a call. The words they used are kept. */
  async permission(b) {
    if (!['tips', 'whatsapp', 'contact'].includes(b.kind) || !text(b.words)) throw new Refused('Please write what they said, so you can show it later.');
    return need(await changeLead(b.id, (lead) => {
      lead.may[b.kind as 'tips'] = { at: iso(), wording: `They told you: “${text(b.words, 300)}”` };
      log(lead, 'change', `Recorded a yes to ${b.kind === 'contact' ? 'follow-up' : b.kind === 'tips' ? 'tips by email' : 'WhatsApp messages'}`);
      refresh(lead);
    }));
  },
  async held(b) {
    return need(await changeLead(b.id, (lead) => {
      if (!lead.call) throw new Refused('There is no call on this card.');
      lead.call.status = 'held'; lead.lastActivityAt = iso();
      log(lead, 'call', 'The Growth Call took place');
      if (!DEALS.includes(lead.stage)) move(lead, 'held');
      delete lead.next; refresh(lead);
    }));
  },
  async missed(b) { const sent = await callMissed(b.id); return { lead: need(await getLead(b.id)), sent }; },

  /** Someone from WhatsApp, an event or a referral. */
  async add(b) {
    const { name, email, phone, known } = await reached(b);
    if (known) throw new Refused(`${known.name} already has a card with that ${email && known.email === email ? 'email address' : 'number'}.`);
    const lead = blankLead({ name, email, phone }, text(b.source, 60) || 'Added by you');
    lead.answers = cleanAnswers(b.answers);
    if (isPathway(b.pathway)) lead.pathway = b.pathway;
    if (Object.keys(lead.answers).length) { lead.answeredAt = lead.createdAt; lead.stage = 'qualifying'; }
    if (b.contact === 'talk' || b.contact === 'email') lead.contact = b.contact;
    if (b.next?.what || b.next?.due) lead.next = stepOf(b.next);
    log(lead, 'change', 'You added this card');
    refresh(lead);
    return addLead(lead);
  },

  /** Joins two cards for the same person. The first one stays. */
  async join(b) {
    const other = need(await getLead(b.other));
    if (b.id === b.other) throw new Refused('Choose a different card to join.');
    // Payment links belong to one card, so that card has to be the one that stays.
    if (other.deal?.payments.length) throw new Refused(`${other.name}’s other card has payments on it. Open that card, and join this one into it.`);
    if ([other.deal, ...(other.deal?.past ?? [])].some((s) => refsOf(s).length)) throw new Refused(`${other.name}’s other card has proposals or agreements on it, and their links belong to that card. Open it, and join this one into it.`);
    if ([other.deal, ...(other.deal?.past ?? [])].some((s) => s?.work)) throw new Refused(`${other.name}’s other card has a project on it. Open that card, and join this one into it.`);
    if ([other.deal, ...(other.deal?.past ?? [])].some((s) => s?.care)) throw new Refused(`${other.name}’s other card has Monthly Care on it. Open that card, and join this one into it.`);
    if (other.deal?.sentAt && (await getLead(b.id))?.deal?.sentAt) throw new Refused('Both cards have a sale on them. Copy what you need into a note first, then finish one of them as Not a fit.');
    const joined = need(await changeLead(b.id, (lead) => {
      lead.email ||= other.email; lead.phone ||= other.phone; lead.role ||= other.role; lead.language ||= other.language;
      lead.business = { ...other.business, ...lead.business };
      lead.answers = { ...other.answers, ...lead.answers };
      lead.answeredAt ??= other.answeredAt; lead.contact ??= other.contact; lead.pointsNotice ??= other.pointsNotice; lead.call ??= other.call;
      if (other.proofs?.length) lead.proofs = [...(lead.proofs ?? []), ...other.proofs];
      lead.sentBy ??= other.sentBy;
      const early = other.createdAt < lead.createdAt ? [other, lead] : [lead, other], found = early.map((l) => l.source.place).find(Boolean);
      if (found) lead.source.place = found;
      lead.pathway ??= other.pathway;
      if (other.check && (!lead.check || other.check.at > lead.check.at)) { lead.check = other.check; lead.pathway = other.check.pathway; }
      if (other.brands?.length) lead.brands = [...(lead.brands ?? []), ...other.brands];
      lead.tools = { ...other.tools, ...lead.tools };
      if (other.deal) {
        // The card whose sale has gone further keeps it. The call notes and doubts from both stay.
        const mine = lead.deal, main = mine && (mine.sentAt || mine.payments.length || !other.deal.sentAt) ? mine : other.deal;
        lead.deal = { ...main, sheet: { ...other.deal.sheet, ...mine?.sheet }, doubts: [...other.deal.doubts, ...(mine?.doubts ?? [])].sort((x, y) => x.at.localeCompare(y.at)) };
      }
      lead.sent = { ...other.sent, ...lead.sent };
      // A stop on either card wins.
      for (const kind of ['tips', 'contact', 'whatsapp'] as const) {
        const both = [lead.may[kind], other.may[kind]].filter((p): p is Permission => Boolean(p));
        const pick = both.find((p) => p.stoppedAt) ?? both[0];
        if (pick) lead.may[kind] = pick;
      }
      if (other.stage === 'stop') move(lead, 'stop');
      if (other.createdAt < lead.createdAt) { lead.createdAt = other.createdAt; lead.source.first = other.source.first; }
      if (other.lastActivityAt > lead.lastActivityAt) lead.lastActivityAt = other.lastActivityAt;
      lead.history = [...other.history, ...lead.history].sort((x, y) => x.at.localeCompare(y.at));
      log(lead, 'change', `Joined with the card for ${other.name}`);
      refresh(lead);
    }));
    await deleteLead(other.id);
    return joined;
  },
  async remove(b) {
    // The law asks a company to keep its invoices, and a missing one would leave a gap in the numbers.
    const lead = need(await getLead(b.id)), papers = [lead.deal, ...(lead.deal?.past ?? [])].flatMap((s) => refsOf(s));
    if (lead.deal?.payments.some((p) => p.bill)) throw new Refused('This client has invoices, and you need to keep those. Move the card to Closed or Do not contact instead.');
    if (papers.some((p) => p.signed || (p.yes && p.kind === 'quotation'))) throw new Refused('This client agreed to something in writing, and you need to keep that. Move the card to Closed or Do not contact instead.');
    if ([lead.deal, ...(lead.deal?.past ?? [])].some((s) => s?.work)) throw new Refused('This client has a project, and you may need its record. Move the card to Closed or Do not contact instead.');
    if ([lead.deal, ...(lead.deal?.past ?? [])].some((s) => s?.care)) throw new Refused('This client has a record of Monthly Care, and you may need it. Move the card to Closed or Do not contact instead.');
    if (lead.proofs?.some((p) => p.yes)) throw new Refused('This client said yes in writing to being shown, and you may need that record. Move the card to Closed or Do not contact instead.');
    for (const p of papers) if (p.pen) await dropScans(p.id);
    await deleteLead(b.id, papers.map((p) => p.id)); return { gone: b.id };
  },

  async settings(b) {
    const change: Partial<Settings> = {};
    if (['off', 'test', 'on'].includes(b.sending)) change.sending = b.sending;
    if (typeof b.questions === 'boolean') change.questions = b.questions;
    if ('alertTo' in b) { if (!validEmail(text(b.alertTo, 254))) throw new Refused('Please check the email address.'); change.alertTo = text(b.alertTo, 254); }
    if (typeof b.sales === 'boolean') change.sales = b.sales;
    if (typeof b.pay === 'boolean') change.pay = b.pay;
    if (typeof b.papers === 'boolean') change.papers = b.papers;
    if ('freeAudits' in b) { const n = Number(b.freeAudits); if (b.freeAudits === '' || !Number.isInteger(n) || n < 0 || n > 100) throw new Refused('Write a whole number from 0 to 100.'); change.freeAudits = n; }
    for (const k of ['videoDental', 'videoGeneral'] as const) if (k in b) {
      const link = text(b[k], 200);
      if (link && !videoId(link)) throw new Refused('Please paste a YouTube link, such as https://youtu.be/ and the letters after it. An unlisted video works too.');
      change[k] = link;
    }
    const before = await getSettings();
    if (b.papers === true && !before.sales) throw new Refused('Turn on the sales steps first. The papers follow them.');
    if (b.pay === true && !paymentsReady()) throw new Refused('Add PAYSTACK_SECRET_KEY in Vercel and redeploy first.');
    if (change.sending && change.sending !== 'off' && !env.resend()) throw new Refused('Emails are not connected yet, so sending can’t be turned on.');
    // Save "off" first, so nothing new can leave while the waiting reminders are taken back.
    const settings = Object.keys(change).length ? await saveSettings(change) : before;
    let failed = 0;
    if (change.sending && change.sending !== before.sending) {
      if (before.sending !== 'off') failed = await takeBackAllReminders();
      if (change.sending !== 'off') for (const lead of await allLeads()) if (lead.call?.status === 'booked') await holdReminders(settings, lead.id);
    }
    return { settings, failed };
  },
  async run() { return dailyRun(); },

  // ---------- Module 8: hours, costs, views and the numbers page ----------
  async numbers() {
    const [settings, leads, docs] = await Promise.all([getSettings(), allLeads(), businessDocs()]);
    // The rate is only for the lines marked “about”, so the page works without it.
    const rate = await officialRate(settings).catch(() => null);
    return { leads: leads.map(({ stopKey: _, ...lead }) => lead), docs, ...(rate && { rate: { value: rate.value, date: rate.date } }) };
  },
  ...Object.fromEntries(Object.keys(BUSINESS_ACTIONS).map((name) => [name, async (b: Body) => { const { doc, change } = businessStep(name, b); return { docs: { [doc]: await changeBusiness(doc, change) } }; }])),

  // ---------- Module 3: businesses he has found. None of these contacts anyone ----------
  /** Checked against the lead cards here, so a business that is known, or asked him to stop, never gets in twice. */
  ...Object.fromEntries((['prospectAdd', 'prospectEdit'] as const).map((name) => [name, async (b: Body) => { const { doc, change } = businessStep(name, { ...b, cards: cardsOf(await allLeads()) }); return { docs: { [doc]: await changeBusiness(doc, change) } }; }])),
  /** Someone there answered, so they get a lead card with his next step on it, and the business leaves the list. */
  async prospectLead(b) {
    const p = prospectsOf((await businessDocs()).prospects).list.find((x) => x.id === b.id);
    if (!p) throw new Refused('That business isn’t on the list any more. Look for it under Leads.');
    if (p.stage === 'stop') throw new Refused('They asked you to stop. Don’t contact them again.');
    const { name, email, phone, known } = await reached(b), next = stepOf(b.next ?? {}), site = linkOf(p.page);
    if (known && known.stage === 'stop') throw new Refused(`${known.name} asked you to stop before. Open their card under Leads first.`);
    const fill = (lead: Lead) => {
      lead.business = { name: p.name, ...(p.trade && { sector: p.trade }), ...(site && { website: site }), ...lead.business };
      if (b.talk) lead.contact = 'talk';
      if (!lead.pathway && p.path) { lead.pathway = p.path; log(lead, 'change', `From your ${p.path === 'dental' ? 'dental' : 'other'} prospects, so the pathway is ${PATHWAYS[p.path]}`); }
      if ((p.met?.how ?? p.reach) === 'intro' && p.by) lead.sentBy ??= { name: p.by, kind: 'friend' };
      if (text(b.said, 1000)) log(lead, 'reply', `They said: ${text(b.said, 1000)}`);
      log(lead, 'note', storyOf(p));
      lead.next = next; lead.lastActivityAt = iso(); refresh(lead);
    };
    let lead: Lead;
    if (known) lead = need(await changeLead(known.id, fill));
    else { lead = blankLead({ name, email, phone }, (p.met?.how ?? p.reach) === 'event' ? 'Event' : p.path && (p.met?.how ?? p.reach) === 'intro' ? 'Referral' : p.path === 'dental' ? 'Cold outreach' : p.path ? 'Warm outreach' : 'Found by you'); log(lead, 'change', 'You added this card'); fill(lead); await addLead(lead); }
    // The card is safe first. If this last part fails, pressing again finds the same card.
    const { stopKey: _, ...card } = lead;
    return { card, docs: { prospects: await changeBusiness('prospects', prospectAnswered(p.id)) } };
  },

  // ---------- Module 5 ----------
  ...Object.fromEntries(Object.keys(DEAL_ACTIONS).map((name) => [name, async (b: Body) => {
    if (!(await getSettings()).sales) throw new Refused('Turn on the sales steps in Settings first.');
    const lead = need(await changeLead(b.id, (card) => { dealStep(card, name, b); if (!b.undo) byHand(card, name); }));
    // Some steps are what an invoice or a receipt was waiting for. With invoices off, these answer nothing.
    // He may record a yes himself, when it came by message. The agreement he signed then goes, the same as if they had pressed it.
    const papers = name === 'agreed' ? await mailPapers(b.id) : [];
    const said = SENDS.includes(name) && !b.undo ? await sendDue(b.id, Date.now(), true) : RECEIPTS.includes(name) ? await sendReceipts(b.id) : name === 'invCancel' && b.tell ? await tellCancelled(lead, b.pay) : [];
    return said.length || papers.length ? { lead: need(await getLead(b.id)), said: [...papers, ...said].join(' ') } : lead;
  }])),
  ...INVOICE_ACTIONS,
  // ---------- Module 6: the project tracker. None of these sends anything ----------
  ...Object.fromEntries(Object.keys(WORK_ACTIONS).map((name) => [name, async (b: Body) => {
    if (!(await getSettings()).sales) throw new Refused('Turn on the sales steps in Settings first.');
    return need(await changeLead(b.id, (card) => { workStep(card, name, b); }));
  }])),
  // ---------- Module 7: Monthly Care. A step only sends what its invoices were waiting for ----------
  ...Object.fromEntries(Object.keys(CARE_ACTIONS).map((name) => [name, async (b: Body) => {
    if (!(await getSettings()).sales) throw new Refused('Turn on the sales steps in Settings first.');
    let cancelled: string[] = [];
    const lead = need(await changeLead(b.id, (card) => {
      const open = new Set((card.deal?.payments ?? []).filter((p) => p.status === 'open').map((p) => p.id));
      careStep(card, name, b);
      cancelled = (card.deal?.payments ?? []).filter((p) => p.bill && p.status === 'cancelled' && open.has(p.id)).map((p) => p.id);
    }));
    const said: string[] = [];
    // They hold an invoice they no longer owe, so they are always told.
    for (const id of cancelled) said.push(...await tellCancelled(lead, id));
    if (['careRestart', 'careStay'].includes(name)) said.push(...await sendDue(b.id, Date.now(), true));
    return said.length ? { lead: need(await getLead(b.id)), said: said.join(' ') } : lead;
  }])),
  /** Opens a client's page now, the same way the morning check does. */
  async carePageNow(b) {
    const lead = need(await getLead(b.id)), page = findCare(lead, b.sale)?.sale.care?.page;
    if (!page) throw new Refused('Add the address of their page first.');
    const why = await lookAt(page), { lead: after } = await savePage(b.id, b.sale, page.url, why);
    return { lead: need(after), said: why ? `There’s a problem. ${why}.` : `It opens${page.form ? ', and the form is on it' : ''}.` };
  },
  // ---------- after the work: a written yes, the year in review and who sent whom. None of these sends anything ----------
  ...Object.fromEntries(Object.keys(RESULT_ACTIONS).map((name) => [name, async (b: Body) => {
    const settings = await getSettings();
    return need(await changeLead(b.id, (card) => { resultStep(card, name, b); }));
  }])),
  ...PAPER_ACTIONS,
  /** Asks Paystack now, for when a client says they have paid. */
  async payCheck(b) {
    if (!paymentsReady()) throw new Refused('Paystack is not connected yet.');
    need(await getLead(b.id));
    const { lead, unsure } = await checkPayments(b.id, await getSettings());
    if (unsure) throw new Refused('Paystack hasn’t given a clear answer yet. Look at the payment there, or try again in a few minutes.');
    return need(lead);
  },
  /** One fixed naira price, from the Central Bank's official rate. The rate in the request is never used. */
  async naira(b) {
    if (!(await getSettings()).sales) throw new Refused('Turn on the sales steps in Settings first.');
    need(await getLead(b.id));
    const rate = await officialRate(await getSettings());
    if (!rate) throw new Refused('The rate service didn’t give a rate from the last 7 days. Try again later today.');
    return need(await changeLead(b.id, (lead) => { dealStep(lead, 'naira', { rate: rate.value, date: rate.date, moved: rate.moved }); }));
  },

  /** Sends one of the emails to Ismail, so he can read it in his own inbox. */
  async sample(b) {
    const found = (isPathway(b.side) ? samplesFor(b.side) : samples()).find((s) => s.key === b.key);
    if (!found) throw new Refused('That email was not found.');
    const settings = await getSettings();
    if (settings.sending === 'off') throw new Refused('Turn on test mode first. While sending is off, nothing leaves the website.');
    const lead = { ...blankLead({ name: 'Amina (made up)', email: settings.alertTo }, 'Sample'), id: randomUUID() };
    const id = await deliver({ ...settings, sending: 'test' }, { lead, mail: found.mail, key: `sample-${isPathway(b.side) ? `${b.side}-` : ''}${b.key}-${Date.now()}`, marketing: found.key.startsWith('series') || found.key === 'quiet' });
    if (!id) throw new Refused('The email service did not accept it.');
    return { to: settings.alertTo };
  },

  /** Brings over the people already on the Free Tools list. They get a card, and never an automatic email. */
  async bringOver() {
    const rows = (await oldToolLeads()).filter((r) => typeof r.email === 'string' && validEmail(r.email.trim())).sort((x, y) => String(x.createdAt).localeCompare(String(y.createdAt)));
    const people = new Map<string, typeof rows>();
    for (const row of rows) { const email = row.email.trim().toLowerCase(); people.set(email, [...(people.get(email) ?? []), row]); }
    const have = new Set((await allLeads()).map((l) => l.email));
    let added = 0;
    for (const [email, visits] of people) {
      if (have.has(email)) continue;
      const lead = blankLead({ name: text(visits[0].name, 80) || email.split('@')[0], email }, 'Free tools, before lead cards', visits[0].createdAt);
      for (const v of visits) if (isTool(v.tool)) { lead.tools[v.tool] ??= { startedAt: v.createdAt }; log(lead, 'tool', `Started ${TOOL_NAMES[v.tool]}`, v.createdAt); }
      const tips = visits.find((v) => v.tips === true);
      if (tips) lead.may.tips = { at: tips.createdAt, wording: 'Ticked “Also email me practical AI tips. I can stop at any time.” on the free tools form' };
      lead.lastActivityAt = visits.at(-1)!.createdAt;
      lead.imported = true;
      refresh(lead);
      await addLead(lead);
      added++;
    }
    return { added, already: people.size - added };
  },

  /** Asks Calendly to tell the website about bookings. Works on Calendly's free plan. */
  async calendly() {
    if (!env.calendly()) throw new Refused('Add CALENDLY_TOKEN in Vercel first.');
    const api = process.env.LEADS_CALENDLY_URL ?? 'https://api.calendly.com';
    const ask = async (path: string, init?: RequestInit) => {
      const response = await fetch(`${api}${path}`, { ...init, cache: 'no-store', signal: AbortSignal.timeout(9000), headers: { Authorization: `Bearer ${env.calendly()}`, 'Content-Type': 'application/json' } });
      if (!response.ok) throw new Refused(response.status === 401 || response.status === 403 ? 'Calendly did not accept the token. Check that it can read your account and manage webhooks.' : `Calendly answered with an error (${response.status}).`);
      return response.status === 204 ? null : response.json();
    };
    const { resource: me } = await ask('/users/me');
    const url = `${SITE}/api/leads/calendly`;
    const { collection } = await ask(`/webhook_subscriptions?organization=${encodeURIComponent(me.current_organization)}&user=${encodeURIComponent(me.uri)}&scope=user&count=100`);
    // An older one may have been signed with an older key, so it is replaced.
    for (const old of collection.filter((s: Body) => s.callback_url === url)) await ask(`/webhook_subscriptions/${old.uri.split('/').pop()}`, { method: 'DELETE' });
    await ask('/webhook_subscriptions', { method: 'POST', body: JSON.stringify({ url, events: ['invitee.created', 'invitee.canceled'], organization: me.current_organization, user: me.uri, scope: 'user', signing_key: calendlyKey() }) });
    await saveSettings({ calendly: iso() });
    return getSettings();
  },
};

export async function act(action: unknown, body: Body): Promise<unknown> {
  if (typeof action !== 'string' || !Object.hasOwn(ACTIONS, action)) throw new Refused('That is not something the lead desk can do.');
  return ACTIONS[action](body);
}
