'use client';

import { useEffect, useState } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

/** Questions that open when pressed. A link to one of them, such as #audit-guarantee, opens it as well. */
export const Questions = ({ faqs, className }: { faqs: { id?: string; question: string; answer: string }[]; className?: string }) => {
  const [open, setOpen] = useState('');
  useEffect(() => {
    const follow = () => { const at = faqs.findIndex((faq) => faq.id && `#${faq.id}` === window.location.hash); if (at >= 0) setOpen(`item-${at}`); };
    // Pressing the same link twice doesn't change the address, so presses are followed too.
    const press = (e: MouseEvent) => { if ((e.target as Element).closest?.('a[href^="#"]')) setTimeout(follow); };
    follow();
    window.addEventListener('hashchange', follow); document.addEventListener('click', press);
    return () => { window.removeEventListener('hashchange', follow); document.removeEventListener('click', press); };
  }, [faqs]);

  return (
    <Accordion type="single" collapsible value={open} onValueChange={setOpen} className={className}>
      {faqs.map((faq, index) => (
        <AccordionItem id={faq.id} key={faq.question} value={`item-${index}`} className="scroll-mt-24 rounded-lg border border-border bg-card p-1">
          <AccordionTrigger className="p-4 text-left text-lg font-semibold lining-nums hover:no-underline">{faq.question}</AccordionTrigger>
          <AccordionContent className="p-4 pt-0"><p className="text-base text-muted-foreground">{faq.answer}</p></AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
};
