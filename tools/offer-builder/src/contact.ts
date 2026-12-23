// How visitors reach Ismail. Shared by every tool, so each detail is set once here.
export const CONTACT = {
  /** Paste the Calendly link between quotes to switch booking on, e.g. 'https://calendly.com/...'. */
  booking: 'https://calendly.com/scalewitholaiya/20-minute-discovery-call' as string | null,
  /** Country code first, digits only, as wa.me needs. */
  whatsapp: '2348100985574',
};

/** Opens a WhatsApp chat with the message typed in. The visitor still has to press send. */
export const whatsappLink = (message: string) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(message)}`;
