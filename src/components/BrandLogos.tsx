import Image from 'next/image';
import { cn } from '@/lib/utils';

// "dark" logos have white or gold lettering, so they need a navy card. The rest are drawn for a white one.
const brandLogos = [
  { name: 'Peritus Engineering', logo: '/images/Peritus-Engineering-logo.svg' },
  { name: 'Pilgrim Prive', logo: '/images/pilgrimprive.svg' },
  { name: 'EasyReside LTD', logo: '/images/EasyReside-Logo.png' },
  { name: 'ResearchGains', logo: '/images/researchgains.jpg' },
  { name: 'Haamz Variety Store', logo: '/images/Haamzvarietystore.png', card: 'dark' },
  { name: 'Sccentaura', logo: '/images/sccentaura.png', card: 'dark' },
  { name: 'Brime Drinks', logo: '/images/brimedrinks.png' },
  { name: 'The Muslimah Linguist', logo: '/images/themuslimlinguist.png' },
  // This file has a solid black background. "lighten" lets the navy card show through it.
  { name: 'The Rehla Academy', logo: '/images/therehla.jpg', card: 'dark', image: 'brightness-[1.8] mix-blend-lighten' },
  { name: 'Tides & Design', logo: '/images/tides&design.jpg' },
];

const fade = 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)';

const BrandLogos = ({ className }: { className?: string }) => (
  <div className={cn('relative w-full overflow-hidden', className)} style={{ maskImage: fade, WebkitMaskImage: fade }}>
    <div className="flex w-max animate-marquee">
      {[...brandLogos, ...brandLogos].map((brand, index) => (
        <div key={index} className="flex-shrink-0 px-4" aria-hidden={index >= brandLogos.length}>
          <div className={cn(
            'flex h-20 w-44 items-center justify-center rounded-xl border px-5 py-3',
            brand.card === 'dark' ? 'border-white/15 bg-[#16263E]' : 'border-black/5 bg-white',
          )}>
            <Image src={brand.logo} alt={index < brandLogos.length ? brand.name : ''} width={140} height={56} className={cn('max-h-full w-auto object-contain', brand.image)} />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default BrandLogos;
