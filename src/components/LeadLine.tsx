/** "Booked: a ready patient gets a time" shows "Booked:" in bold. The Services page and the home page's services both use it. */
export const LeadLine = ({ text }: { text: string }) => {
  const at = text.indexOf(': ');
  return at < 0 ? <span>{text}</span> : <span><strong className="font-semibold text-foreground">{text.slice(0, at + 1)}</strong>{text.slice(at + 1)}</span>;
};
