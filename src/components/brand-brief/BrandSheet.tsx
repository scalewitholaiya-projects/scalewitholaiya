import { COLOURS, QUESTIONS, words, type BrandAnswers } from '@/content/brand-brief';
import { cn } from '@/lib/utils';

const list = (a: BrandAnswers, id: string) => (Array.isArray(a[id]) ? (a[id] as string[]) : []);
const Corner = ({ className }: { className: string }) => <span className={cn('absolute h-4 w-4 border-[#0F1B2D]/40', className)} />;

/** A sheet of paper that fills up with their own answers. It is always paper, in dark mode too. */
export function BrandSheet({ answers, className }: { answers: BrandAnswers; className?: string }) {
  const name = (answers.brand as string)?.trim();
  const colours = list(answers, 'love').map((v) => COLOURS.find((c) => c.value === v)).filter((c) => c !== undefined);
  const say = (answers.say as string)?.trim();
  const items = QUESTIONS.find((q) => q.id === 'items')!;
  // Long names get smaller, so they stay on the paper.
  const size = !name || name.length < 12 ? 'text-5xl' : name.length < 22 ? 'text-4xl' : 'text-2xl';
  return (
    <figure className={cn('text-[#0F1B2D]', className)}>
      <div className="relative bg-[#FAF8F3] p-8 shadow-[0_30px_60px_-24px_rgba(0,0,0,0.55)]" aria-hidden="true">
        <Corner className="left-3 top-3 border-l border-t" /><Corner className="right-3 top-3 border-r border-t" /><Corner className="bottom-3 left-3 border-b border-l" /><Corner className="bottom-3 right-3 border-b border-r" />
        <p className={cn('hyphens-auto break-words font-display font-semibold leading-[1.05]', size, !name && 'text-[#0F1B2D]/25')}>{name || 'Your brand'}</p>
        <p className={cn('mt-3 line-clamp-3 break-words text-sm leading-relaxed', answers.does ? 'text-[#0F1B2D]/80' : 'text-[#0F1B2D]/35')}>{(answers.does as string) || 'What you do, in one sentence.'}</p>
        <div className="mt-7 flex h-24">
          {colours.length ? colours.map((c) => <span key={c.value} className="flex-1 border-y border-r border-[#0F1B2D]/10 first:border-l" style={{ backgroundColor: c.colour }} />)
            : <span className="grid flex-1 place-items-center border border-dashed border-[#0F1B2D]/25 text-sm text-[#5B6B7C]">{list(answers, 'love').includes('choose') ? 'We’ll choose your colours' : 'The colours you love'}</span>}
        </div>
        <p className={cn('mt-6 line-clamp-2 break-words font-display text-2xl italic', say ? 'text-[#0E7C66]' : 'text-[#0F1B2D]/30')}>{say || 'Three words people use'}</p>
        {list(answers, 'items').length > 0 && <p className="mt-6 border-t border-[#0F1B2D]/15 pt-4 text-sm leading-relaxed text-[#0F1B2D]/80">{words(items, answers)}</p>}
      </div>
      <figcaption className="mt-4 text-center text-sm text-muted-foreground">Your own answers at a glance. The real design comes later.</figcaption>
    </figure>
  );
}
