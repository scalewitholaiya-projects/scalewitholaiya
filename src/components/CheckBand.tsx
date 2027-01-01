import { Button } from '@/components/ui/button';
import { OTHER } from '@/content/tool-state';

/** Every Diary page leads here: the free Lost Customer Check. */
const CheckBand = ({ text, label = 'While you wait', className = '' }: { text: string; label?: string; className?: string }) => (
  <div className={`flex flex-col items-start gap-6 rounded-2xl border border-primary/40 bg-card p-6 text-left shadow-xl md:flex-row md:items-center md:justify-between md:p-10 ${className}`}>
    <div>
      <p className="text-sm font-medium text-primary">{label}</p>
      <h2 className="mt-1 text-2xl font-semibold md:text-3xl">The 2-Minute Lost Customer Check</h2>
      <p className="mt-2 max-w-xl text-quiet">{text}</p>
    </div>
    <Button asChild size="lg" className="h-auto min-h-11 flex-shrink-0 whitespace-normal py-3"><a href={`/${OTHER}`}>See What Last Month Cost You</a></Button>
  </div>
);

export default CheckBand;
