import type { Metadata } from 'next';
import { resultsEmailOn } from '@/lib/results-email';
import { newsletterOn } from '@/lib/newsletter';
import { leadsOn, practice } from '@/lib/leads/config';
import Link from 'next/link';
import LegalPage, { LegalSection, legalLink, legalList } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy Policy | Scale with Olaiya',
  description: 'What personal details Scale with Olaiya collects, why, who handles them and the choices you have.',
};

// The wording follows whether results are really being emailed.
const emailed = resultsEmailOn();
// The lead cards, questions, follow-ups and reminders. This wording appears when they are connected and the site is redeployed.
const leads = leadsOn() || practice();

const PrivacyPolicyPage = () => (
  <LegalPage updated={leads ? '31 December 2026' : '25 December 2026'}
    title="Privacy Policy"
    intro="This page explains, in plain words, what personal details we collect, why we collect them and the choices you have."
  >
    <LegalSection title="1. Who we are">
      <p>
        This website is run by Scale with Olaiya Limited, a company registered in Nigeria (RC 8910856), based in Lagos and led by Ismail Olaiya. When this page says “we” or “us”, it means
        Scale with Olaiya Limited.
      </p>
      <p>
        For any privacy question, email <a className={legalLink} href="mailto:info@scalewitholaiya.com">info@scalewitholaiya.com</a>{' '}
        or message us on{' '}
        <a className={legalLink} href="https://wa.me/2348100985574" target="_blank" rel="noopener noreferrer">WhatsApp</a>.
      </p>
    </LegalSection>

    <LegalSection title="2. What we collect">
      <ul className={legalList}>
        <li><strong>Newsletter and contact form:</strong> your email address and, on the contact form, your name.</li>
        <li><strong>Waitlist:</strong> your email address.</li>
        <li><strong>Free tools:</strong> your name, email address, which free tools you use{leads && ' and finish'} and whether you asked for tips. {emailed ? 'When you finish, your result is sent through our website so we can email you a copy. We do not save it in our own records.' : 'The answers you give inside a tool stay on your device. We do not receive them.'}</li>
        <li><strong>Website Check:</strong> the web address you type. Our website opens that page once to look at it. {leads && 'We keep the address and what the check found with your other details, so we can help you with it. '}We only look at what anyone can see on the page.</li>
        {leads && <li><strong>Lost Patient Check and Lost Customer Check:</strong> your answers stay in your browser until you ask for the five messages. Then we keep your name, email address, WhatsApp number, your answers and the number they came to. The answers are counts, and we never ask for a patient’s name or details, or a customer’s. If you choose “No, thank you”, none of it is sent to us.</li>}
        {leads && <li><strong>Questions about your business (optional):</strong> what your business does, its size, what you want help with, how often the problem happens, when you want it fixed, who decides, and the kind of help you prefer. We also keep how you said we may contact you and, if you give it, your WhatsApp number. If you choose “No, thank you”, nothing you answered is sent to us.</li>}
        {leads && <li><strong>Build My Brand registration:</strong> your name, email address, WhatsApp number if you give it, and what you tell us about your business and your brand: the kind of business, what you sell and charge, how you work, what you can show people, who your customers are and what they worry about in general, the look you want, your files link, the contact details and prices to print, and who approves the design. We save your answers each time you move to the next step, even if you don’t finish. Please leave out the names and private details of your customers or patients.</li>}
        <li><strong>2x Revenue Roadmap registration (now closed):</strong> your name, email address, amount paid and payment reference.</li>
        <li><strong>Page to Purpose registration (now closed):</strong> your name, email address, phone or WhatsApp number, details about your business and goals, your reading habits, and your answers about faith and values.</li>
        <li><strong>SME Grant bootcamp registration (now closed):</strong> name, email address, phone or WhatsApp number, gender, location, business details, and answers about grants, loans and funding.</li>
        <li><strong>Calls and messages:</strong> what you share when you book a call, email us, send a WhatsApp message or work with us.</li>
        <li><strong>Shop orders:</strong> when you check out, WhatsApp opens with your order details filled in. We receive them, along with your WhatsApp number, only if you send the message.</li>
        <li><strong>Button clicks:</strong> we count clicks on some buttons. We store only the totals, not who clicked.</li>
        {leads && <li><strong>Links we share:</strong> some of our links carry the name of the place we posted them, such as TikTok or a flyer. We count how often each one is opened, as a total only. If you use a free tool, register a brand or book a call in the same visit, we note that place with your details, so we know where people find us. We store nothing on your device for this.</li>}
        {leads && <li><strong>Two headlines:</strong> the Lost Patient Check and the Lost Customer Check each open with one of two headlines, so we can learn which one helps more. We count how many people see each one, start a check and reach their number, as totals only. If you leave your details, we note which headline you saw.</li>}
      </ul>
      <p>Please do not send us passwords, card numbers or other people’s private details.</p>
    </LegalSection>

    <LegalSection title="3. Answers about your faith">
      <p>
        The old Page to Purpose form asked about faith and values. The law treats this as sensitive information. We use those answers only
        to run that programme, and only with your consent. You can withdraw your consent at any time by contacting us.
      </p>
      {leads && <p>Build My Brand doesn’t ask about your faith. If you mention it because it shapes your designs, we use it only for those designs, with your consent, and you can withdraw that at any time.</p>}
    </LegalSection>

    <LegalSection title="4. Why we use your details">
      <ul className={legalList}>
        <li>To reply to you and provide what you asked for, including paid services. We need your details to do this.</li>
        <li>To send the newsletter or waitlist updates you signed up for. We rely on your consent. You can stop at any time by using the unsubscribe link in a newsletter or by contacting us.</li>
        <li>To give you access to our free tools and follow up with you about them. This is our legitimate interest in helping people who use them, and you can ask us to stop. We only email you general tips if you tick the box, which relies on your consent.</li>
        {emailed && <li>To email you a copy of your free tool result, because you asked for the result and gave us your email address.</li>}
        {leads && <>
          <li>To contact you about the answers you sent us. We do this only if you say yes, and you can take that yes back at any time.</li>
          <li>To decide who to help first and which service may fit. Fixed rules give your answers points. They look at your problem, timing, who decides, the help you want and what you do next. In the two checks they look at how many people ask, who decides, what one patient or customer is worth and what slipped away, and they choose which next step you see. A person reads your answers and decides what happens. The points never change a price or whether you get a reply. This is our legitimate interest in answering people in a sensible order, and you can object to it.</li>
          <li>To plan, price and design the brand you registered, to work out how it can best present what you sell, and to contact you about it, because you asked us to. We give those answers points in the same way.</li>
          <li>To send reminders about a call you booked, because you asked for the call.</li>
          <li>To message you on WhatsApp about your answers, only if you tick the box for it or write to us there first.</li>
        </>}
        <li>To keep payment and business records, where the law requires it.</li>
        <li>To protect and improve our website and services. This is our legitimate interest in running the business well.</li>
      </ul>
      <p>We do not sell your personal details.</p>
    </LegalSection>

    <LegalSection title="5. Who helps us handle your details">
      <p>We use these services, and each one handles details under its own privacy policy:</p>
      <ul className={legalList}>
        <li><strong>Google Firebase</strong> stores the details sent through our forms.</li>
        <li><strong>Vercel</strong> hosts this website and may record technical details such as your IP address.</li>
        <li><strong>Stripe</strong> provides code that our shopping cart loads in your browser. We do not currently take payments through Stripe.</li>
        <li><strong>Calendly</strong> handles call bookings.{leads && ' It tells our website when you book, move or cancel a call, so we can remind you.'}</li>
        <li><strong>Google Fonts and Spline</strong> supply some fonts and visual effects, and may see your IP address when those load.</li>
        <li><strong>WhatsApp</strong> carries messages you send us there.{leads && ' An AI assistant from Meta, the owner of WhatsApp, may answer first. Meta handles those messages and may use them to improve its AI. You can ask for a person at any time.'}</li>
        <li>
          <strong>Resend</strong> {emailed && 'sends free tool results by email. It handles your name, email address and result, and may keep a copy of the email for a time. It '}
          {leads && 'sends our follow-up emails and call reminders. It '}
          {newsletterOn() ? 'stores newsletter subscribers’ names and email addresses, and sends our newsletter.' : 'will store newsletter subscribers’ names and email addresses, and send our newsletter once it launches.'}
        </li>
      </ul>
      <p>We may also share details when the law requires it.</p>
      <p>
        Some of these companies may store details outside Nigeria. When that happens, we rely on the safeguards the law allows,
        such as the data protection terms those companies provide.
      </p>
    </LegalSection>

    <LegalSection title="6. Information kept in your browser">
      <p>
        This website uses your browser’s storage to remember things such as your light or dark theme, the items in your cart, {leads && 'your Build My Brand answers until you clear them, which headline of a check you saw, '}and your name and email address for the free tools. Services
        like Stripe and Calendly may set their own cookies when you use them. You can clear these at any time in your browser settings.
      </p>
    </LegalSection>

    <LegalSection title="7. How long we keep your details">
      <p>
        We keep newsletter and waitlist details until you ask us to stop. We keep free tool details, {leads && 'your answers, our notes about how we can help you, '}other enquiries and registrations for 24 months, and payment records for as long as the law requires.
      </p>
    </LegalSection>

    <LegalSection title="8. How we protect your details">
      <p>
        Only our administrator account can view the details stored from our website forms. No website can promise perfect security.
        If a breach puts you at high risk, we will tell you and the regulator as the law requires.
      </p>
    </LegalSection>

    <LegalSection title="9. Your rights">
      <p>Under the Nigeria Data Protection Act 2023, you can ask us to:</p>
      <ul className={legalList}>
        <li>show you the details we hold about you, or give you a copy;</li>
        <li>correct anything that is wrong;</li>
        <li>delete your details, where we have no legal reason to keep them;</li>
        <li>stop or limit how we use them;</li>
        <li>stop sending you marketing{leads ? ';' : '.'}</li>
        {leads && <li>explain the points we gave your answers, and have a person look at them again.</li>}
      </ul>
      <p>
        Contact us using the details above. We may need to confirm who you are first. If you are unhappy with our reply, you can
        complain to the Nigeria Data Protection Commission.
      </p>
    </LegalSection>

    <LegalSection title="10. Children">
      <p>Our services are for business owners and other adults. We do not knowingly collect details from anyone under 18.</p>
    </LegalSection>

    <LegalSection title="11. Changes to this policy">
      <p>
        If we change this policy, we will update this page and the date at the top. See also our{' '}
        <Link className={legalLink} href="/terms">Terms of Service</Link>.
      </p>
    </LegalSection>
  </LegalPage>
);

export default PrivacyPolicyPage;
