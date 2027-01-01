'use client';

import Image from 'next/image';
import { BRANDS_BUILT } from '@/content/brands-built';
import { useAutoStep } from '@/hooks/use-auto-step';
import { leanBy } from '@/lib/lean';
import { cn } from '@/lib/utils';

const brands = BRANDS_BUILT.slice(0, 4), COUNT = brands.length;
const places = ['is-front', 'is-next', 'is-back', 'is-last'];

/** The first brands as boards standing in 3D, one in front at a time. The full gallery is further down the page. */
export const BrandFan = () => {
  const { ref, step, choose } = useAutoStep<HTMLDivElement>(3600);
  const front = ((step % COUNT) + COUNT) % COUNT;

  return (
    <div ref={ref}>
      <div className="fan-3d" aria-hidden="true" {...leanBy(24, 14)}>
        <div className="fan-3d-room">
          {brands.map((brand, i) => (
            <div key={brand.id} className={cn('fan-3d-board', places[(i - front + COUNT) % COUNT])} onClick={() => choose((now) => now + ((i - front + COUNT) % COUNT))}>
              <Image src={brand.shots[0].src} alt="" width={1600} height={1200} sizes="(min-width: 1024px) 30rem, 80vw" priority={i === 0} draggable={false} className="h-full w-full object-cover" />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex justify-center gap-1" role="group" aria-label="Choose a brand to see">
        {brands.map((brand, i) => (
          <button key={brand.id} type="button" onClick={() => choose((now) => now + ((i - front + COUNT) % COUNT))} aria-pressed={front === i} aria-label={`Show ${brand.name}`} className="grid h-10 w-10 place-items-center">
            <span className={cn('h-2.5 rounded-full transition-all', front === i ? 'w-7 bg-[#C9A227]' : 'w-2.5 bg-foreground/40')} />
          </button>
        ))}
      </div>
    </div>
  );
};
