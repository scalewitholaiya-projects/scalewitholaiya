import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage, { Gap, LegalSection, legalLink, legalList } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Terms of Service | Scale with Olaiya',
  description: 'The terms for using the Scale with Olaiya website, resources and services.',
};

const TermsPage = () => (
  <LegalPage
    title="Terms of Service"
    intro="These terms explain what you can expect from us, and what we ask of you, when you use our website or services."
  >
    <LegalSection title="1. Who we are">
      <p>
        Scale with Olaiya is run by Ismail Olaiya from Lagos, Nigeria. Our registered business name is{' '}
        <Gap>registered business name and number, if any</Gap>. By using this website or buying from us, you agree to these terms.
        If you do not agree, please do not use them.
      </p>
    </LegalSection>

    <LegalSection title="2. What we offer">
      <p>
        We offer AI training and workshops, growth audits, strategy sessions, AI growth systems, managed AI services, events and
        business resources. What is included in your service is what we describe on this website or agree with you in writing.
        A written agreement signed with you comes first if it differs from these terms.
      </p>
    </LegalSection>

    <LegalSection title="3. Prices and payment">
      <ul className={legalList}>
        <li>We confirm the price with you before you pay.</li>
        <li>Some payments go through Paystack. Shop orders are finalised with us on WhatsApp.</li>
        <li>We may change our prices, but a change will not affect an order you have already paid for.</li>
        <li>Monthly retainers are billed automatically each month. You can cancel at any time before the next billing date.</li>
      </ul>
    </LegalSection>

    <LegalSection title="4. Refunds, cancellations and rescheduling">
      <p><Gap>your refund rules for sessions, workshops, events and digital products</Gap></p>
      <p><Gap>how much notice a client must give to cancel or reschedule</Gap></p>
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
        Our website links to services we do not run, such as WhatsApp, Calendly and Paystack. Their own terms apply when you use them.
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
