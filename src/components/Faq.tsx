'use client';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import MotionWrap from "./MotionWrap";

const faqs = [
    {
        question: "What kind of businesses do you work with?",
        answer: "Small and medium businesses, usually with 3 to 50 staff, that already sell but lose enquiries to slow replies and manual follow-up. That includes real estate, clinics, schools, beauty, shops and professional firms, whether you sell a service, a product or both. I work with businesses of every background."
    },
    {
        question: "What does 'principled growth' mean for my business?",
        answer: "My faith as a Muslim shapes how I work: your data and money are handled with care, results are reported honestly, scope and prices are clear, and every system is tested and handed over properly. I also turn down work that conflicts with these principles, such as gambling or deceptive products."
    },
    {
        question: "Do I need to understand AI before we start?",
        answer: "No. You bring what you know about your business and your customers. We choose the tools, set them up, train your team in plain language and write down how everything works."
    },
    {
        question: "Will AI replace my staff?",
        answer: "That isn’t the aim. AI handles the repeated work, such as first replies, reminders and keeping records. Your team handles the conversations and decisions that need a person."
    },
    {
        question: "How do I prepare for the free 20-minute growth call?",
        answer: "Think about how enquiries reach you, who answers them and what happens next. A rough idea is enough. We’ll look at where enquiries slip away and whether AI is the right fix."
    },
    {
        question: "What makes your approach different from other AI agencies?",
        answer: "Most AI agencies sell tools. I start from the business problem, teach before I sell, and only then build. Every engagement follows the GROWTH Framework: Generate, Receive, Organize, Win, Transform and Harvest."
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
