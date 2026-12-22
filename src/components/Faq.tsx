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
        answer: "Mostly service businesses with 3 to 50 staff that already sell but lose enquiries to slow replies and manual follow-up: schools, beauty, real estate, clinics and professional firms. I work with businesses of every background."
    },
    {
        question: "What does 'principled growth' mean for my business?",
        answer: "My faith as a Muslim shapes how I work: your data and money are handled with care, results are reported honestly, scope and prices are clear, and every system is tested and handed over properly. I also turn down work that conflicts with these principles, such as gambling or deceptive products."
    },
    {
        question: "Are your mentorship sessions only for businesses?",
        answer: "While many of my clients are business owners seeking a business developer, my mentorship is also for individuals. Whether you're a student or a professional, I provide brand strategist insights to help you monetize your expertise and build a strong, authentic personal brand."
    },
    {
        question: "How do I prepare for a session with a growth strategist?",
        answer: "To maximize our time, come prepared with specific challenges you're facing. Sharing business plans or metrics beforehand helps me, as your business consultant, dive right into providing tailored, actionable solutions."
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
                                    <AccordionTrigger className="text-left font-medium hover:no-underline p-4">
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
