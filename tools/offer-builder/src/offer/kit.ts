// Ready-to-send words. Each one uses only the approved customer page, and adds no facts.
import { lintPublic } from './lint.ts';
import type { Allowed } from './lint.ts';
import type { PublicOffer } from './model.ts';

export type Shareable = Pick<PublicOffer, 'title' | 'buyerLine' | 'benefit'> & Partial<PublicOffer>;
const join = (parts: (string | undefined | false)[], gap = '\n\n') => parts.filter(Boolean).join(gap);
const small = (t: string) => (/^(?:[A-Z][A-Z0-9]|I\b)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const bullets = (items: string[] = []) => items.slice(0, 3).map((i) => `• ${i}`).join('\n');
/** Short plain things fit in one sentence. Longer ones each get their own. */
const get = (items: string[] = []) => (!items.length ? '' : items.length <= 3 && !items.some((i) => /[,.]|^(We|You|Our|Your)\b/.test(i)) ? `You get ${list(items.map(small))}.` : '');
const stop = (t: string) => (/[.!?”"]$/.test(t) ? t : `${t}.`);
/** Turns "Reply to see how it works." into a soft question. */
const ask = (next = '') => { const m = /^(?:Reply to|To) (.+?)(?:\.|, contact us: .*)$/.exec(next); return m ? `Would you like to ${m[1]}?` : next; };

export function whatsappText(p: Shareable): string {
  const terms = join([p.priceOrQuote, p.payment], ' ');
  const write = (more: number) => join([`*${p.title}*\n${p.buyerLine}`, join([p.headline, p.benefit], '\n'), bullets(p.included), more > 0 && p.firstMilestone, terms, more > 1 && p.approvedExtras?.[0], p.nextStep]);
  return [write(2), write(1)].find((t) => t.length <= 700) ?? write(0);
}
export const directText = (p: Shareable, price: boolean) => join([`${stop(p.buyerLine)} ${p.headline ?? p.benefit}`, price && p.priceOrQuote, p.nextStep], ' ');
export const emailText = (p: Shareable) => join([
  `Subject: ${p.title}`, 'Hello [first name],', join([stop(p.buyerLine), p.headline, p.benefit], ' '), p.included?.length ? `You get:\n${bullets(p.included)}` : '',
  join([p.firstMilestone, p.completion, p.buyerDuties, p.excluded], ' '), p.unseen, join([itsPrice(p.priceOrQuote), p.payment], ' '), p.approvedExtras?.length ? p.approvedExtras.join('\n') : '', p.approvedRemedy, p.nextStep, `[Your name]${p.sellerDisplayName ? `\n${p.sellerDisplayName}` : ''}`, p.honest && `P.S. ${p.honest}`]);
/** "USD 95 for one session." reads better out loud with "It's" in front. */
const itsPrice = (p?: string) => (p && /^[A-Z]{3} \d/.test(p) ? `It’s ${p}` : p);
const gift = (p: Shareable) => p.approvedExtras?.find((x) => x.startsWith('Bonus: '))?.replace(/^Bonus: /, '').replace(/ It’s included\.$/, '');
/** One person, one message. No list, so it reads like you typed it. */
export const helloText = (p: Shareable) => join([`Hi [first name]. ${p.headline ?? p.benefit} It’s called ${p.title}.`, p.unseen, itsPrice(p.priceOrQuote), ask(p.nextStep)], ' ');
export const howMuchText = (p: Shareable) => join([itsPrice(p.priceOrQuote), p.included?.length ? `For that, you get:\n${bullets(p.included)}` : '', gift(p) && `And one small thing from us: ${gift(p)}`, ask(p.nextStep)]);
export const quietText = (p: Shareable) => join([`Hi [first name]. One last note about ${p.title}, then I’ll leave you in peace.`, p.honest ?? p.unseen, 'Would you still like it, or is now not the time? Either answer is fine.'], ' ');
/** The full story, in the order a careful customer asks for it. */
export const letterText = (p: Shareable) => join([
  p.headline ?? p.benefit, join([stop(p.buyerLine), p.headline && p.benefit], ' '), `So we made ${p.title}. ${p.madeFor ?? ''}`.trim(),
  p.included?.length ? `What do you get?\n${p.included.map((i) => `• ${i}`).join('\n')}` : '', p.howItWorks?.length ? `How does it go?\n${p.howItWorks.join(' ')}` : '',
  join([p.unseen, ...(p.approvedProof ?? [])], ' ') && `How do you know we’ll do it well?\n${join([p.unseen, ...(p.approvedProof ?? [])], ' ')}`,
  join([p.firstMilestone, p.completion], ' ') && `How soon?\n${join([p.firstMilestone, p.completion], ' ')}`, join([p.buyerDuties, ...(p.ease ?? [])], ' ') && `What do you have to do?\n${join([p.buyerDuties, ...(p.ease ?? [])], ' ')}`,
  p.priceOrQuote && `What does it cost?\n${join([itsPrice(p.priceOrQuote), p.payment, p.excluded], ' ')}`, gift(p) && `And a little extra\n${p.approvedExtras!.map((x) => x.replace(/^Bonus: /, '').replace(/ (It’s included|Included)\.$/, '')).map(stop).join('\n')}`,
  p.approvedRemedy && `What if something goes wrong?\n${p.approvedRemedy}`, p.honest && `Should you buy it?\n${p.honest}`, ...(p.approvedConstraint ?? []), `What now?\n${p.nextStep ?? ''}`, p.sellerDisplayName, p.ease?.length ? `P.S. ${p.ease.at(-1)}` : '']);
export const pitchText = (p: Shareable) => join([stop(p.buyerLine), `That’s why we made ${p.title}.`, p.headline, p.benefit, get(p.included) || (p.included ?? []).slice(0, 3).map((i, n) => stop(n === 0 ? `Here’s what you get: ${small(i)}` : i)).join(' '), p.firstMilestone, ask(p.nextStep)], ' ');
export const captionText = (p: Shareable) => join([p.headline ?? p.benefit, join([stop(p.buyerLine), p.headline && p.benefit], ' '), get(p.included) || (p.included?.length ? `You get:\n${bullets(p.included)}` : ''), p.nextStep]);
export const pageText = (p: Shareable) => join([
  p.title.toUpperCase(), p.buyerLine, p.headline, p.benefit, p.madeFor, p.included?.length ? `WHAT YOU GET\n${p.included.map((i) => `• ${i}`).join('\n')}` : '', p.howItWorks?.length ? `HOW IT WORKS\n${p.howItWorks.join('\n')}` : '',
  p.ease?.length ? `HOW WE MAKE IT EASY\n${p.ease.join('\n')}` : '', join(['WHEN', join([p.firstMilestone, p.completion, p.acceptanceTest], '\n')], '\n'), join(['WHAT WE NEED FROM YOU', p.buyerDuties], '\n'), p.excluded, p.approvedProof?.length ? `SEE FOR YOURSELF\n${join([p.unseen, ...p.approvedProof, p.honest], '\n')}` : join([p.unseen, p.honest], '\n'),
  join(['PRICE', p.priceOrQuote, p.payment, ...(p.levels ?? [])], '\n'), p.approvedExtras?.length ? `BONUSES\n${p.approvedExtras.join('\n')}` : '', p.approvedRemedy && `IF SOMETHING GOES WRONG\n${p.approvedRemedy}`, ...(p.approvedConstraint ?? []), join(['NEXT STEP', p.nextStep, p.validity], '\n')]);
export const quoteText = (p: Shareable) => join(['Hello [first name],', `Here is your price for ${p.title}. ${p.included?.length ? (get(p.included) ? `It includes ${list(p.included.map(small))}.` : `It includes:\n${p.included.map((i) => `• ${i}`).join('\n')}\n`) : ''} ${p.excluded ?? ''}`.trim(), join([p.buyerDuties, p.firstMilestone, p.completion, p.nextStep], ' ')]);

/** The same offer with the other opening first. Nothing else changes. */
export const otherVersion = (p: PublicOffer): PublicOffer | null => (p.headline ? { ...p, headline: p.benefit, benefit: p.headline } : null);

export interface KitItem { id: string; title: string; note: string; text: string }
export function kit(p: PublicOffer, price: boolean): KitItem[] {
  const b = otherVersion(p);
  return [
    { id: 'whatsapp', title: 'WhatsApp message', note: 'The stars make your title bold in WhatsApp.', text: whatsappText(p) },
    { id: 'hello', title: 'WhatsApp to one person', note: 'Add their name, and one line about them. Send it only to people who know you.', text: helloText(p) },
    { id: 'howmuch', title: 'When they ask “how much?”', note: 'The price first, then what it covers, then the gift.', text: howMuchText(p) },
    { id: 'quiet', title: 'When they go quiet', note: 'Send it once, a few days later. Then leave them alone.', text: quietText(p) },
    { id: 'direct', title: 'Short message', note: 'For Instagram, LinkedIn or a text.', text: directText(p, price) },
    { id: 'email', title: 'Email', note: 'Add their name and yours, then attach your PDF.', text: emailText(p) },
    { id: 'pitch', title: 'What to say out loud', note: 'About 30 seconds. Say it in your own voice.', text: pitchText(p) },
    { id: 'caption', title: 'Social media post', note: 'Add your own photo.', text: captionText(p) },
    { id: 'letter', title: 'Full sales page, like a letter', note: 'It asks what your customer would ask, in the order they’d ask it.', text: letterText(p) },
    { id: 'page', title: 'Words for a web page', note: 'In the right order, ready for your website.', text: pageText(p) },
    { id: 'quote', title: 'Note to send with a price', note: 'Goes at the top of a quote.', text: quoteText(p) },
    ...(b ? [{ id: 'versionb', title: 'Version B, to test', note: 'Same offer, but it starts with the other line. Send A to some people and B to others.', text: whatsappText(b) }] : []),
  ];
}
/** The release checks again, on the finished words. */
export const kitProblems = (text: string, allowed: Allowed) => lintPublic(text, allowed);
export const allText = (items: KitItem[]) => items.map((i) => `${i.title.toUpperCase()}\n\n${i.text}`).join(`\n\n${'-'.repeat(40)}\n\n`);
