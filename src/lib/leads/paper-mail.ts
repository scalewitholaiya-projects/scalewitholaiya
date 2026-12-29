// The emails that go with a proposal, a quotation and an agreement, in the brand's own look.
import { SITE } from './config.ts';
import { dateText } from './deal.ts';
import type { Made } from './email.ts';
import { lay } from './invoice-mail.ts';
import type { Paper, PaperRef } from './types.ts';

export const paperLink = (card: string, key: string) => `${SITE}/papers/${card}/${key}`;
const ASK = 'If anything isn’t clear, reply to this email and ask me.';

export function paperMail(p: Paper, ref: PaperRef, total: string, service: string, again = false): Made {
  const link = paperLink(p.card, ref.key), re = again ? ' again' : '', until = dateText(ref.until!);
  if (p.kind === 'agreement') return lay({
    subject: `Your agreement${re} from Scale with Olaiya, ${p.no}`, name: p.to.name, title: 'Your agreement is ready to sign', first: `Thank you for saying yes. Here’s the agreement for ${service}. I’ve signed it, so it only needs you.`,
    rows: [['Agreement', p.no], ['For', p.to.legal], ['Please sign by', until]], button: ['Read and sign it', link],
    after: ['Please read it before you sign. You type your name, and we email you a code to confirm that it’s you. It takes a few minutes.', 'As soon as you’ve signed, you get a signed copy as a PDF, and your first invoice follows in its own email.', ASK],
  });
  const quote = p.kind === 'quotation';
  return lay({
    subject: `Your ${p.kind}${re} from Scale with Olaiya, ${p.no}`, name: p.to.name, title: quote ? 'The price we discussed' : 'Your proposal, as promised',
    first: quote ? `Here’s the quotation for ${service}. It says what you get, what it costs and what isn’t included.` : `Here’s the proposal we talked about. It says what you’d get, what it costs, how long it takes and what it won’t do.`,
    figure: ['The price', total], rows: [[quote ? 'Quotation' : 'Proposal', p.no], ['For', service], ['The price holds until', until]], button: [`Open your ${p.kind}`, link],
    after: [quote ? 'If you’re happy with it, press “Yes, go ahead” on its page. Your invoice with the bank details then comes by email.' : 'If you’d like to go ahead, press “Yes, go ahead” on its page. You owe nothing at that point. Your agreement comes next, to read and sign online.', ASK],
  });
}
export const codeMail = (p: Paper, ref: PaperRef, code: string): Made => lay({
  subject: `${code} is your code to sign ${p.no}`, name: p.to.name, title: 'Your code to sign', first: `Type this code on the page of agreement ${p.no} to sign it. It works for 15 minutes.`,
  figure: ['Your code', code], rows: [['Agreement', p.no], ['Who signs', p.to.name]], button: ['Go back to the agreement', paperLink(p.card, ref.key)],
  after: ['Only use it if you’re signing this agreement yourself. If you didn’t ask for a code, ignore this email and tell me. We’ll never ask you for it by phone or message.'],
});
export const copiesMail = (p: Paper, ref: PaperRef, pdf: Buffer): Made => ({
  ...lay({
    subject: `Your signed agreement ${p.no}`, name: p.to.name, title: 'Signed. Thank you', first: 'We’ve both signed the agreement, and your copy is attached as a PDF. Please keep it. Your first invoice comes in its own email.',
    rows: [['Agreement', p.no], ['Signed by', `${p.theirs!.name}, ${p.theirs!.role}`], ['And by', `${p.ours!.name}, ${p.ours!.role}`]], button: ['Open the signed agreement', paperLink(p.card, ref.key)],
    after: ['The last page of the PDF shows who signed, when and how. We start once your first payment and the things I need have arrived.', ASK],
  }),
  attachments: [{ filename: `Signed agreement ${p.no}.pdf`, content: pdf.toString('base64') }],
});
