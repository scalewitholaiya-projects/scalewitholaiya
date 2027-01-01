import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage, { LegalSection, legalLink, legalList } from '@/components/LegalPage';
import { GENERAL_NAMES, SESSION_NAME, bare } from '@/content/names';

export const metadata: Metadata = {
  title: 'Terms of Service | Scale with Olaiya',
  description: 'The terms for using the Scale with Olaiya website, resources and services.',
};

const TermsPage = () => (
  <LegalPage
    title="Terms of Service"
    updated="1 January 2027"
    intro="These terms explain what you can expect from us, and what we ask of you, when you use our website or services."
  >
    <LegalSection title="1. Who we are">
      <p>
        This website is run by Scale with Olaiya Limited, a company registered in Nigeria (RC 8910856), based in Lagos and led by Ismail Olaiya. When these terms say “we” or “us”, they mean
        Scale with Olaiya Limited. By using this website or buying from us, you agree to these terms.
        If you do not agree, please do not use them.
      </p>
    </LegalSection>

    <LegalSection title="2. What we offer">
      <p>
        We offer AI training and workshops, the Lost Patient Audit for dental practices and the {bare(GENERAL_NAMES.audit)} for every other business, one-to-one sessions such as
        the {bare(SESSION_NAME)} and the {bare(GENERAL_NAMES.session)}, websites, AI growth systems, Monthly Care, events and business resources.
        Some services have one name for dental practices and another for every other business. The prices and these terms are the same for both. What is included in your service is what we describe on this website or agree with you in writing.
        A written agreement signed with you comes first if it differs from these terms.
      </p>
    </LegalSection>

    <LegalSection title="3. Prices and payment">
      <ul className={legalList}>
        <li>We confirm the price with you before you pay.</li>
        <li>For now, you pay by bank transfer, using the details on the invoice we send you. Shop orders are finalised with us on WhatsApp.</li>
        <li>Some clients pay less for a website. Who gets this, and how much comes off, is on our <Link className={legalLink} href="/services/websites#client-prices">Websites page</Link>.</li>
        <li>We may change our prices, but a change will not affect an order you have already paid for.</li>
        <li>Monthly retainers, such as Monthly Care, are not charged automatically. We email you an invoice before each month begins, and nothing leaves your account unless you pay it. The care carries on month by month until you stop. You can stop on any day before the new month begins, on the page of any invoice or by writing to us.</li>
      </ul>
    </LegalSection>

    <LegalSection title="4. Refunds, cancellations and rescheduling">
      <p>We want this to be fair to both sides. To cancel, reschedule or ask for a refund, email or WhatsApp us using the details below.</p>
      <h3 className="text-lg font-semibold text-foreground">One-to-one sessions, such as the {bare(SESSION_NAME)} and the {bare(GENERAL_NAMES.session)}</h3>
      <ul className={legalList}>
        <li>Cancel at least 48 hours before your session and we will refund you in full.</li>
        <li>With less than 48 hours’ notice, we do not normally give a refund, but you can move your session once at no extra cost.</li>
        <li>If you miss a session without telling us beforehand, it is not refundable. If there was an emergency, please talk to us.</li>
      </ul>
      <h3 className="text-lg font-semibold text-foreground">Workshops and events</h3>
      <ul className={legalList}>
        <li>Cancel at least 7 days before and we will refund you, less any travel or venue costs you agreed to that we cannot recover.</li>
        <li>With less than 7 days’ notice, we do not normally give a refund. You can send someone in your place, or ask us about another date.</li>
      </ul>
      <h3 className="text-lg font-semibold text-foreground">Products</h3>
      <ul className={legalList}>
        <li>Digital products are not refundable once you have downloaded or opened them, unless one of the problems below applies.</li>
        <li>If a product is faulty, damaged, not as described or not what you ordered, tell us within 7 days of receiving it. We will correct it, replace it or refund you.</li>
        <li>If you were charged twice or by mistake, we will refund the extra payment.</li>
      </ul>
      <h3 className="text-lg font-semibold text-foreground">Monthly retainers and project work</h3>
      <ul className={legalList}>
        <li>Cancelling a retainer stops future payments. We do not normally refund a month that has already started.</li>
        <li>The Lost Patient Audit and {GENERAL_NAMES.audit} each have the same money-back guarantee. If we can’t show you at least the price you paid slipping away in a normal month, we send that money back. Your quotation has the full rule, including your part in it.</li>
        <li>For audits, websites, AI systems and managed services, the refund terms in your written agreement or quotation apply.</li>
      </ul>
      <h3 className="text-lg font-semibold text-foreground">If we cancel or fall short</h3>
      <ul className={legalList}>
        <li>If we cancel, you can choose a new date or a full refund.</li>
        <li>If we did not deliver what we agreed, tell us within 7 days. We will put it right or give you a fair refund.</li>
      </ul>
      <p>We send approved refunds to the original payment method where possible. How soon the money arrives depends on your bank or payment provider.</p>
      <p>Nothing here takes away any refund or other right the law gives you.</p>
    </LegalSection>

    <LegalSection title="5. Results">
      <p>
        We work with care and give you our honest advice, but we do not promise particular results, sales or income. Results depend on
        many things we do not control, including your market, your offer and how you apply the work. Examples and client stories
        show what happened for those clients, not what will happen for you.
      </p>
    </LegalSection>

    <LegalSection title="6. Using AI">
      <p>
        AI tools can make mistakes. Please check anything important that an AI tool produces before you rely on it. You remain
        responsible for your business decisions and for using AI lawfully. Our content is general business guidance, not legal, tax or
        financial advice.
      </p>
    </LegalSection>

    <LegalSection title="7. What we ask of you">
      <ul className={legalList}>
        <li>Give us accurate information, and have permission to share any customer details you pass to us.</li>
        <li>Do not misuse this website, try to break into it or send harmful or false submissions.</li>
        <li>Treat our team and other participants with respect.</li>
      </ul>
    </LegalSection>

    <LegalSection title="8. Our content">
      <p>
        The content, branding and resources on this website belong to us or to the people who allowed us to use them. You may use
        resources you download or buy in your own business. Please do not resell, republish or share them as your own without our
        written permission.
      </p>
    </LegalSection>

    <LegalSection title="9. Other services">
      <p>
        Our website links to services we do not run, such as WhatsApp and Calendly. Their own terms apply when you use them.
      </p>
    </LegalSection>

    <LegalSection title="10. Our responsibility to you">
      <p>
        We are responsible for providing our services with reasonable care and skill. As far as the law allows, we are not responsible
        for indirect losses, such as lost profit, or for problems caused by services we do not control. Nothing in these terms limits
        any responsibility that the law does not allow us to limit.
      </p>
    </LegalSection>

    <LegalSection title="11. Your details">
      <p>Our <Link className={legalLink} href="/privacy-policy">Privacy Policy</Link> explains how we handle personal details.</p>
    </LegalSection>

    <LegalSection title="12. Law and disagreements">
      <p>
        If something goes wrong, please contact us first so we can try to put it right. These terms follow the laws of the Federal
        Republic of Nigeria.
      </p>
    </LegalSection>

    <LegalSection title="13. Changes and contact">
      <p>
        We may update these terms. The latest version will be on this page, with the date at the top. The terms in place when you
        bought a service apply to that purchase.
      </p>
      <p>
        Questions? Email <a className={legalLink} href="mailto:info@scalewitholaiya.com">info@scalewitholaiya.com</a> or message us on{' '}
        <a className={legalLink} href="https://wa.me/2348100985574" target="_blank" rel="noopener noreferrer">WhatsApp</a>.
      </p>
    </LegalSection>
  </LegalPage>
);

export default TermsPage;
