'use client';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SmileWire } from './dental/Drawings';
import MotionWrap from "./MotionWrap";

const faqs = [
    {
        question: "Who is this for?",
        answer: "Owners of private dental practices in Dubai, the UAE and Saudi Arabia that sell braces, aligners or implants, usually with 20 or more enquiries a month, and lose some of them to slow replies or no follow-up. I work with owners of every background."
    },
    {
        question: "Which enquiries does the system answer?",
        answer: "The ones that come through the channels we agree in writing before we start, such as a form on your website. How many channels are covered depends on the package you choose. We can talk it through on the free call."
    },
    {
        question: "Will the AI give patients dental advice?",
        answer: "No. It only uses answers you’ve approved, such as opening hours, how a first visit works and any prices you choose to share. Questions that need a dentist go to your team, and you decide when a person steps in."
    },
    {
        question: "Do you guarantee more patients?",
        answer: "No. We commit to building and testing the system we agree with you. How many people book also depends on your prices, your diary and your team, so we don’t promise a number."
    },
    {
        question: "Will AI replace my front desk?",
        answer: "That isn’t the aim. AI handles the repeated work, such as first replies, reminders and keeping records. Your front desk handles the conversations and decisions that need a person."
    },
    {
        question: "Do I need to understand AI before we start?",
        answer: "No. You bring what you know about your treatments and your patients. We choose the tools, set them up, train your team in plain language and write down how everything works."
    },
    {
        question: "How do I prepare for the free 20-minute growth call?",
        answer: "Think about how braces, aligner and implant enquiries reach you, who answers them and what happens next. A rough idea is enough. We’ll look at where they slip away and whether AI is the right fix."
    },
    {
        question: "What does ‘principled growth’ mean for my practice?",
        answer: "My faith as a Muslim shapes how I work: your data and money are handled with care, results are reported honestly, scope and prices are clear, and every system is tested and handed over properly. I also turn down work that conflicts with these principles, such as gambling or deceptive products."
    },
    {
        question: "What makes your approach different from other AI agencies?",
        answer: "Most AI agencies sell tools. I start from the problem in your practice, and only then build. Every engagement follows the GROWTH Framework: Generate, Receive, Organize, Win, Transform and Harvest."
    },
]

const Faq = () => {
    const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": faqs.map(faq => ({
            "@type": "Question",
            "name": faq.question,
            "acceptedAnswer": {
                "@type": "Answer",
                "text": faq.answer
            }
        }))
    };

    return (
        <MotionWrap>
            <section id="faq" className="py-20" style={{'--animation-delay': '0.5s'} as React.CSSProperties}>
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
                />
                <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                    <header className="mx-auto max-w-3xl text-center">
                        <h2 className="text-3xl tracking-tight font-semibold">Frequently Asked Questions</h2>
                        <p className="mt-3 text-muted-foreground">Find answers below. If you can’t find what you’re looking for, we’re a message away.</p>
                        <SmileWire className="mt-6" />
                    </header>
                    <div className="mt-10 max-w-4xl mx-auto">
                        <Accordion type="single" collapsible className="w-full space-y-4">
                            {faqs.map((faq, index) => (
                                <AccordionItem key={index} value={`item-${index}`} className={`rounded-lg glass-card p-1 anim d-${index + 2}`}>
                                    <AccordionTrigger className="text-left text-lg font-semibold lining-nums hover:no-underline p-4">
                                        {faq.question}
                                    </AccordionTrigger>
                                    <AccordionContent className="p-4 pt-0">
                                        <p className="text-muted-foreground">{faq.answer}</p>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </div>
                </div>
            </section>
        </MotionWrap>
    );
};

export default Faq;
