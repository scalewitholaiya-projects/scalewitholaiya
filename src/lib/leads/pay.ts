// The payment page, and the official naira rate. Each payment has one fixed amount in the client's own currency.
// Clients pay on Paystack's own page, so this website never sees a card. Paystack is asked before anything
// counts as paid, so a link that only says "paid" changes nothing.
import { randomUUID } from 'node:crypto';
import { SITE, env, leadsOn } from './config.ts';
import { iso, log, refresh } from './card.ts';
import { markPaid, money } from './deal.ts';
import { tellIsmail } from './email.ts';
import { DAY, lagosDay } from './score.ts';
import { changeLead, getLead, getSettings, saveSettings } from './store.ts';
import type { Lead, Payment, PayTry, Settings } from './types.ts';

export const paymentsReady = () => leadsOn() && Boolean(env.paystack());
/** With Paystack's test key everything works and no money moves. Those payments never count as paid. */
export const testKey = () => env.paystack().startsWith('sk_test_');

// ---------- the official rate ----------

const RATE_URL = () => process.env.LEADS_RATE_URL ?? 'https://api.frankfurter.dev/v2/providers/cbn/rate/USD/NGN';
const JUMP = 0.05 + 1e-9; // Five percent itself is still fine, whatever the last decimal says.
const OLD = 7;

async function askRate(): Promise<{ value: number; date: string } | null> {
  try {
    const response = await fetch(RATE_URL(), { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(String(response.status));
    const got = await response.json();
    if (typeof got?.rate !== 'number' || !(got.rate > 100 && got.rate < 100_000) || !/^\d{4}-\d\d-\d\d$/.test(got.date ?? '')) throw new Error('not a rate');
    return { value: got.rate, date: got.date };
  } catch (error) {
    console.error('Payments: the rate service did not answer', error instanceof Error ? error.message : 'error');
    return null;
  }
}

/**
 * The Central Bank of Nigeria's newest official rate, for working out one naira price. Nobody types it in. "moved" says
 * how far it is from the last one used when that is more than 5%, so Ismail checks it before the price goes to anyone.
 */
export async function officialRate(settings: Settings, now = Date.now()): Promise<{ value: number; date: string; moved?: number } | null> {
  const got = (await askRate()) ?? settings.rate ?? null;
  if (!got || Date.parse(lagosDay(now)) - Date.parse(got.date) > OLD * DAY) return null;
  const change = settings.rate ? got.value / settings.rate.value - 1 : 0;
  if (got.value !== settings.rate?.value || got.date !== settings.rate?.date) await saveSettings({ rate: { value: got.value, date: got.date } });
  return { value: got.value, date: got.date, ...(Math.abs(change) > JUMP && { moved: Math.round(change * 1000) / 10 }) };
}

// ---------- Paystack ----------

const API = () => process.env.LEADS_PAYSTACK_URL ?? 'https://api.paystack.co';
async function paystack(path: string, body?: unknown): Promise<{ ok: boolean; status: number; data?: any; message?: string }> {
  const response = await fetch(`${API()}${path}`, {
    method: body ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Bearer ${env.paystack()}`, 'Content-Type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  const got = await response.json().catch(() => ({}));
  return { ok: response.ok && got.status === true, status: response.status, data: got.data, message: typeof got.message === 'string' ? got.message : undefined };
}
const subunits = (amount: number) => Math.round(amount * 100);

type Answer = { is: 'paid' | 'odd'; at: string } | { is: 'not' } | { is: 'unsure' };
/** What Paystack says about one try. "unsure" is never read as "not paid", because then someone could pay twice. */
async function ask(p: Payment, t: PayTry, now: number): Promise<Answer> {
  const got = await paystack(`/transaction/verify/${encodeURIComponent(t.ref)}`).catch(() => null);
  if (!got) return { is: 'unsure' };
  // Paystack never heard of it: the page did not open, so nobody could have paid.
  if (!got.ok) return { is: (got.status === 400 || got.status === 404) && /not found/i.test(got.message ?? '') ? 'not' : 'unsure' };
  if (got.data?.reference !== t.ref) return { is: 'unsure' };
  const state = got.data.status;
  if (state === 'success') {
    const at = Date.parse(got.data.paid_at ?? '');
    return { is: got.data.amount === subunits(p.amount) && got.data.currency === p.currency ? 'paid' : 'odd', at: iso(Number.isNaN(at) ? now : at) };
  }
  if (state === 'ongoing') return { is: now - Date.parse(t.at) < 30 * 60_000 ? 'unsure' : 'not' };
  return { is: ['pending', 'processing', 'queued'].includes(state) ? 'unsure' : 'not' };
}

const settled = (p: Payment, t: PayTry) => t.odd || t.again || p.paid?.ref === t.ref;
/** The daily check looks at each try for two weeks. A visit to the page, or Ismail's own check, looks at all of them. */
export const unsettled = (p: Payment, now?: number) => p.tries.some((t) => !settled(p, t) && (now === undefined || now - Date.parse(t.at) < 14 * DAY));

/** Asks Paystack about every open try on this card, or on one of its payments, and records what really arrived. */
export async function checkPayments(id: string, settings: Settings, now = Date.now(), only?: string): Promise<{ lead: Lead | null; unsure: boolean }> {
  let lead = await getLead(id);
  let unsure = false;
  for (const payment of lead?.deal?.payments ?? []) {
    if (only && payment.id !== only) continue;
    const open = payment.tries.filter((t) => !settled(payment, t));
    const answers = await Promise.all(open.map((t) => ask(payment, t, now)));
    for (const [i, t] of open.entries()) {
      const answer = answers[i];
      if (answer.is === 'unsure') unsure = true;
      if (answer.is !== 'paid' && answer.is !== 'odd') continue;
      let news: 'paid' | 'again' | 'odd' | 'late' | undefined;
      lead = await changeLead(id, (card) => {
        news = undefined;
        const p = card.deal?.payments.find((x) => x.id === payment.id);
        const mine = p?.tries.find((x) => x.ref === t.ref);
        if (!p || !mine || settled(p, mine)) return false;
        if (answer.is === 'odd') { news = 'odd'; mine.odd = true; log(card, 'change', `Paystack shows a different amount for ${p.what}. Look at reference ${t.ref} in Paystack`, iso(now)); return; }
        if (p.status === 'paid') { news = 'again'; mine.again = true; log(card, 'change', `Paid twice for ${p.what}. The second reference is ${t.ref}`, iso(now)); return; }
        const late = p.status === 'cancelled';
        news = late ? 'late' : 'paid';
        markPaid(card, p.id, { at: answer.at, ref: t.ref, amount: p.amount, how: 'paystack', ...(testKey() && { test: true }), ...(late && { check: true }) }, iso(now));
        refresh(card, now);
      });
      if (!lead || !news) continue;
      const amount = money(payment.amount, payment.currency);
      // The card already holds the payment, so a note that can't be sent never hides it from the client.
      await tellIsmail(settings, news === 'paid' ? `${testKey() ? 'Test payment' : 'Payment received'}: ${lead.name}` : `Please check a payment from ${lead.name}`, [{
        paid: `**${lead.name}** paid ${amount} for ${payment.what}.${testKey() ? ' This was a test, so no money moved.' : ''}`,
        late: `**${lead.name}** paid ${amount} for ${payment.what}, after you cancelled that payment. Look at it on the card before it counts.`,
        again: `**${lead.name}** seems to have paid twice for ${payment.what}. Look at both in Paystack, and send one back.`,
        odd: `Paystack shows a different amount from the ${amount} we asked **${lead.name}** for. Look at it in Paystack before you count it.`,
      }[news]], `pay-${t.ref}`, ['Open their card', `/admin-olaiya/leads?open=${id}`]).catch(() => console.error('Payments: a note to Ismail could not be sent'));
    }
  }
  return { lead, unsure };
}

// ---------- what a client sees ----------

/** Only what the page shows. The rest of the card never leaves the server. */
export type Shown = Pick<Payment, 'what' | 'amount' | 'currency' | 'number' | 'due'> & { name: string };
export type View =
  | { state: 'gone' }
  | { state: 'stopped' }
  | { state: 'error' }
  | { state: 'checking'; shown: Shown }
  | { state: 'open'; shown: Shown; test: boolean }
  | { state: 'paid'; shown: Shown; paid: NonNullable<Payment['paid']> };

const KEY = /^[0-9a-f]{32}$/;
const find = (lead: Lead | null, key: string) => lead?.deal?.payments.find((p) => p.key === key);

/** Reads one payment link. The long key in the link is the only way in, and it opens this one payment and nothing else. */
export async function viewPayment(id: string, key: string, now = Date.now()): Promise<View> {
  if (!paymentsReady() || !/^[\w-]{8,64}$/.test(id) || !KEY.test(key)) return { state: 'gone' };
  const settings = await getSettings();
  let lead = await getLead(id);
  let payment = find(lead, key);
  if (!lead || !payment) return { state: 'gone' };
  let unsure = false;
  if (payment.status !== 'paid' && unsettled(payment)) { ({ lead, unsure } = await checkPayments(id, settings, now, payment.id)); payment = find(lead, key); }
  if (!lead || !payment) return { state: 'gone' };
  const { what, amount, currency, number, due } = payment;
  const shown: Shown = { what, amount, currency, ...(number && { number }), ...(due && { due }), name: lead.business.name || lead.name };
  if (payment.status === 'paid') return { state: 'paid', shown, paid: payment.paid! };
  if (unsure) return { state: 'checking', shown };
  if (payment.status === 'cancelled') return { state: 'gone' };
  return settings.pay && !payment.bill?.paused ? { state: 'open', shown, test: testKey() } : { state: 'stopped' };
}

export const payLink = (id: string, key: string) => `${SITE}/pay/${id}/${key}`;
const MOST_TRIES = 30;

/** The Pay button. The amount comes from the card, so nothing the browser says about money is used. */
export async function startPayment(id: string, key: string, now = Date.now()): Promise<{ go: string } | { again: true } | { problem: string }> {
  // Asks Paystack again first. If it is paid, or nobody can say, the page shows that instead of a second payment.
  if ((await viewPayment(id, key, now)).state !== 'open') return { again: true };
  const sorry = { problem: 'The payment page could not be opened just now. Nothing was charged. Please try again, or message Ismail.' };
  const t: PayTry = { ref: `swo-${randomUUID()}`, at: iso(now) };
  let ask: { email: string; amount: number; currency: string } | undefined;
  // The try is saved before Paystack hears of it, so no payment can arrive that the card doesn't know.
  await changeLead(id, (card) => {
    ask = undefined;
    const p = find(card, key);
    if (!p || p.status !== 'open' || !card.email || p.tries.length >= MOST_TRIES) return false;
    p.tries.push(t);
    ask = { email: card.email, amount: p.amount, currency: p.currency };
  });
  if (!ask) return sorry;
  const got = await paystack('/transaction/initialize', { email: ask.email, amount: String(subunits(ask.amount)), currency: ask.currency, reference: t.ref, callback_url: payLink(id, key) }).catch(() => null);
  const go = got?.ok ? String(got.data?.authorization_url ?? '') : '';
  if (!go.startsWith('https://checkout.paystack.com/')) {
    console.error(`Payments: Paystack did not open a payment (${got?.status ?? 'no answer'})`);
    return /currency/i.test(got?.message ?? '') ? { problem: 'Card payments in dollars aren’t switched on yet. Please message Ismail, and he’ll send you another way to pay.' } : sorry;
  }
  return { go };
}
