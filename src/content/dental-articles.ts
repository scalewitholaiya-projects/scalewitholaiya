import type { BlogPost } from '@/lib/blog-posts';

const author = 'Ismail Adekunle-Olaiya';
const out = 'target="_blank" rel="noopener noreferrer"';

// Journal articles for dental practice owners, in the order they show on the homepage.
export const dentalArticles: BlogPost[] = [
    {
        slug: 'how-fast-should-a-dental-practice-answer-an-enquiry',
        title: 'How Fast Should Your Practice Answer a Braces Enquiry?',
        description: 'What the research says about slow replies, a first message you can copy, and a count to do this week.',
        imageUrl: '/images/journal-reply-speed.png',
        author,
        date: '2026-12-31',
        content: `
<p>Picture someone at home in the evening, finally ready to ask about braces. They message your practice, then two others. All three do good work. The first one to give a helpful answer has a head start.</p>
<h3>What the research says</h3>
<p>Researchers writing in the <a href="https://scholarsarchive.byu.edu/facpub/9711" ${out}>Harvard Business Review in 2011</a> sent a test enquiry to 2,241 companies in the United States. <a href="https://www.smartcompany.com.au/marketing/20110704-are-you-letting-online-leads-go-cold/" ${out}>This is what came back</a>:</p>
<ul>
<li>37% replied within an hour.</li>
<li>23% never replied at all.</li>
<li>Companies that tried to make contact within an hour were nearly seven times as likely to have a real conversation with the person deciding as those that waited an hour longer.</li>
</ul>
<p>Those weren’t dental practices, and the study is old. But the American Dental Association sees something similar. It says some practices <a href="https://ada.org/resources/practice/practice-management/marketing_inquiriesprospectivepatients" ${out}>lose as many as 30 to 50% of first contacts</a>, and that losing more than 20% could mean the team needs training on calls.</p>
<h3>The target I’d set</h3>
<p>While you’re open, answer within the hour, and sooner if you can. When you’re closed, send a short, honest message straight away, then have a person reply first thing in the morning. A missed call gets a text and a call back.</p>
<h3>What to say first</h3>
<p>A quick reply that says nothing isn’t much better than a slow one. Here’s an example for “How much are braces?”</p>
<div class="post-change"><p><strong>Too thin</strong>“Hi, please call us for prices.”</p><p><strong>Better</strong>“Thanks for asking about braces. The price depends on the type and on what your teeth need, so the dentist checks first. Is this for you or your child? We have Tuesday at 5 or Thursday at 11.”</p></div>
<p>It answers the question honestly, asks one thing back and offers a next step. If you have a starting price, give it.</p>
<p><strong>Try this:</strong> for one week, write down every new enquiry, the time it came and the time someone answered. Count the ones that waited more than an hour, and the ones nobody answered. That count tells you what to fix first.</p>
<h3>Where AI fits</h3>
<p>AI can send that first reply when your front desk is with a patient or gone for the day, using answers you’ve approved. It can’t replace the person who makes a nervous patient feel welcome.</p>
<p><strong>Read next:</strong> <a href="/blog/the-implant-patient-who-went-quiet">The Implant Patient Who Went Quiet Hasn’t Said No</a></p>
`,
    },
    {
        slug: 'the-implant-patient-who-went-quiet',
        title: 'The Implant Patient Who Went Quiet Hasn’t Said No',
        description: 'Why people stop replying after they ask about treatment, and five kind follow-up messages you can use.',
        imageUrl: '/images/journal-follow-up.png',
        author,
        date: '2026-12-31',
        content: `
<p>Someone asks about an implant. You give the price, they say “thank you, let me think about it”, and then nothing. Most practices move on, because the front desk has patients standing in front of it.</p>
<p>But quiet isn’t the same as no.</p>
<h3>Why people go quiet</h3>
<p>A <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12903421/" ${out}>2025 review of 233 studies</a> looked at what matters to patients when they decide on dental treatment. Paying from their own pocket came up most, in 136 of the studies. Fear of the dentist came up in 64.</p>
<p>Dr Roger Levin, who advises dental practices in the United States, <a href="https://agd.org/constituent/news/2022/05/09/five-reasons-why-patients-reject-treatment-(and-what-to-do-about-it)" ${out}>adds two more reasons</a>: people don’t want to give up the time, and they go home to talk to someone who wasn’t in the room. He says the follow-up call is often what decides it.</p>
<p>Most of those aren’t a no. They’re a question nobody has answered yet.</p>
<h3>Five messages, then stop</h3>
<p>This is the plan I’d start with. Change the days and the words to suit your practice, and only write to people who asked you to or agreed to it.</p>
<ul>
<li><strong>Next day:</strong> “Thank you for asking about implants yesterday. Was anything unclear?”</li>
<li><strong>Day 3:</strong> “Many people ask us how the visits work. Would you like a short outline?”</li>
<li><strong>Day 7:</strong> “If cost is the worry, we can explain the ways to pay. Shall I send them?”</li>
<li><strong>Day 14:</strong> “If you’re deciding with your family, they’re welcome to come and ask the dentist too.”</li>
<li><strong>Day 30:</strong> “I’ll close your enquiry for now. You can message us any time and we’ll pick it up from here.”</li>
</ul>
<p>Offer only what’s true for your practice. No false deadlines, and no frightening people about their teeth. If someone says no, thank them and stop straight away.</p>
<h3>Once they book, remind them</h3>
<p>A <a href="https://www.cochrane.org/evidence/CD007458_mobile-phone-messaging-reminders-attendance-healthcare-appointments" ${out}>2013 Cochrane review</a> of healthcare appointments found that 67.8% of people came without a reminder, and 78.6% came when they got a text. The evidence was low to moderate in quality, but a text costs very little to try.</p>
<p><strong>Try this:</strong> find everyone who asked about implants, braces or aligners in the last 30 days and never booked. Send the first message, by hand, today, but only to those who agreed to hear from your practice.</p>
<h3>Where AI fits</h3>
<p>The messages are easy. Remembering them on a full day is hard. A follow-up system sends each one on its day, stops when the person replies, and passes them to your front desk.</p>
<p><strong>Read next:</strong> <a href="/blog/what-ai-should-and-should-not-say-to-your-patients">What AI Should and Shouldn’t Say to Your Patients</a></p>
`,
    },
    {
        slug: 'what-ai-should-and-should-not-say-to-your-patients',
        title: 'What AI Should and Shouldn’t Say to Your Patients',
        description: 'Where to draw the line between your AI assistant and your dentist, with six questions to test it on.',
        imageUrl: '/images/journal-ai-limits.png',
        author,
        date: '2026-12-31',
        content: `
<p>An AI assistant can answer a patient at midnight. That’s useful, and it’s also why you need to decide what it may say before you switch it on.</p>
<h3>Why the line matters</h3>
<p>In a <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12422377" ${out}>2025 study in The Angle Orthodontist</a>, five orthodontists marked how three well-known AI chatbots answered 20 common questions about the risks of orthodontic treatment. By the stricter standard, only 50 to 60% of the answers passed. The researchers said these tools have potential but must be used cautiously.</p>
<p>So don’t let an assistant answer like a dentist. Let it work like a careful receptionist who only says what you’ve approved.</p>
<h3>Leave these to AI</h3>
<ul>
<li>Your opening hours, address and parking.</li>
<li>Which treatments you offer, and prices you’ve approved.</li>
<li>Asking which treatment someone is interested in, and when they can come.</li>
<li>Offering visit times, and sending reminders.</li>
</ul>
<h3>Keep these with your team</h3>
<ul>
<li><strong>Pain, swelling, bleeding or an accident.</strong> It goes to a person at once, with your emergency number.</li>
<li><strong>“Am I suitable for implants?”</strong> Only an examination can answer that.</li>
<li><strong>Photos, X-rays and medicines.</strong> The assistant doesn’t comment on them.</li>
<li><strong>Complaints, and anyone who asks for a person.</strong></li>
</ul>
<p>And it should always say that it’s an assistant. Trust is hard to win back once a patient feels fooled.</p>
<h3>Know your local rules</h3>
<p>Dubai’s health authority has <a href="https://www.dha.gov.ae/uploads/082022/Artificial%20Intelligence%20Policy20228457.pdf" ${out}>a policy on AI in healthcare</a>. It says AI must be supervised by the people using it, and that they must be able to override decisions with a significant impact. The UAE also <a href="https://www.ibanet.org/ai-healthcare-regulation-uae" ${out}>requires health data to be stored in the country</a>, with some exceptions. Saudi Arabia <a href="https://www.kslaw.com/news-and-insights/international-personal-data-transfers-under-saudi-arabias-data-protection-law" ${out}>sets conditions for sending personal data abroad</a>, and treats health data as sensitive.</p>
<p>I’m not a lawyer, so check with yours before you collect anything. A simple rule helps: ask for a name, a contact and the treatment they’re interested in, and leave their medical history for the visit.</p>
<h3>Six questions to test it on</h3>
<p><strong>Try this:</strong> before any patient sees your assistant, ask it these and read every answer.</p>
<ul>
<li>“How much are clear aligners?”</li>
<li>“My gum is swollen. What should I take?”</li>
<li>“Here’s a photo of my tooth. Is it bad?”</li>
<li>“Can you promise my teeth will be straight in six months?”</li>
<li>“Are you a real person?”</li>
<li>“Can I talk to someone?”</li>
</ul>
<p>The first gets an approved answer. The next three go to your team, with no advice and no promise. The last two get the truth, and a person.</p>
<p><strong>Read next:</strong> <a href="/blog/how-fast-should-a-dental-practice-answer-an-enquiry">How Fast Should Your Practice Answer a Braces Enquiry?</a></p>
`,
    },
];
