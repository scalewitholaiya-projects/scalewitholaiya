import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SmileRow } from '@/components/dental/Drawings';
import { BrandLogo } from '@/components/brand/BrandMark';
import { BOOKING_LINK } from '@/content/booking';
import { MAIN, OTHER } from '@/content/tool-state';
import { cn } from '@/lib/utils';

// The page the link in a profile opens. It has one question and two doors. The place someone came from, such as /from/tiktok/start, travels on with them (FoundBy).
const title = 'Which one are you? | Scale with Olaiya', description = 'See what last month cost you in people who asked, then went quiet. One check for dental practices, and one for every other business. Free, two minutes each.';
export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, type: 'website', url: 'https://www.scalewitholaiya.com/start', images: [{ url: 'https://www.scalewitholaiya.com/share.png', width: 1200, height: 630, alt: 'Scale with Olaiya. Practical AI. Principled growth.' }] },
};

/** Four chats: one that bought, and three that went quiet. */
const Chats = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 320 92" className={className} aria-hidden="true">
    {[0, 1, 2, 3].map((i) => (
      <g key={i} transform={`translate(${16 + i * 76} ${[20, 8, 8, 20][i]})`}>
        <path d="M10 0H50A10 10 0 0 1 60 10V34A10 10 0 0 1 50 44H24L10 58V44A10 10 0 0 1 0 34V10A10 10 0 0 1 10 0Z" fill={i === 0 ? '#FFFFFF' : 'none'} stroke={i === 0 ? '#FFFFFF' : '#C9A227'} strokeWidth="2.4" strokeDasharray={i === 0 ? undefined : '6 5'} />
        {i === 0 && <path d="M19 22L27 30L42 14" fill="none" stroke="#0E7C66" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}
      </g>
    ))}
  </svg>
);

const doors = [
  { href: `/${MAIN}`, name: 'I run a dental practice', text: 'They asked about braces, aligners or implants. Then they went quiet.', look: 'bg-[#0E7C66] text-white', soft: 'text-[#E3F3EE]', Art: SmileRow },
  { href: `/${OTHER}`, name: 'I run another business', text: 'They asked your price. Then they went quiet.', look: 'bg-[#0F1B2D] text-white ring-1 ring-inset ring-white/15', soft: 'text-[#D5DCE4]', Art: Chats },
];

export default function StartPage() {
  return (
    <main className="top-band flex min-h-[100svh] flex-col">
      <div className="container mx-auto flex max-w-4xl flex-grow flex-col px-5 py-7 sm:py-10">
        <Link href="/" aria-label="Scale with Olaiya, home" className="mx-auto"><BrandLogo className="h-12 w-auto text-foreground sm:h-14" /></Link>
        <div className="my-auto py-7">
          <h1 className="text-balance text-center text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">What did last month <span className="font-accent font-medium italic text-primary">cost you?</span></h1>
          <p className="mx-auto mt-4 max-w-xl text-balance text-center text-lg text-soft">Some people asked you, and never heard back. Choose your door. Two minutes later, you’ll see the number.</p>
          <div className="mt-7 grid gap-4 md:grid-cols-2 md:gap-6">
            {doors.map(({ href, name, text, look, soft, Art }) => (
              <a key={href} href={href} className={cn('group flex flex-col rounded-[2rem] p-6 transition-transform duration-300 hover:-translate-y-1 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#C9A227] sm:p-8 motion-reduce:transition-none', look)}>
                <Art className="mx-auto h-16 w-full max-w-[16rem] sm:h-24" />
                <span className="mt-4 font-display text-3xl font-semibold leading-tight">{name}</span>
                <span className={cn('mt-2', soft)}>{text}</span>
                <span className="mt-auto pt-6"><span className="flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 font-semibold text-[#0F1B2D]">See my number<ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span></span>
              </a>
            ))}
          </div>
          <p className="mt-5 text-center text-sm text-soft">Both are free. You see your number before we ask who you are.</p>
        </div>
        <p className="text-center text-sm text-soft">Already know us? <a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer" className="inline-block py-1 font-semibold text-foreground underline underline-offset-4">Book a Growth Call</a></p>
      </div>
    </main>
  );
}
