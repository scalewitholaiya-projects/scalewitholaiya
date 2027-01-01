import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandMark';
import Lean from '@/components/Lean';
import NetField from '@/components/NetField';
import { BOOKING_LINK } from '@/content/booking';
import { MAIN, OTHER } from '@/content/tool-state';
import { cn } from '@/lib/utils';

// The page the link in a profile opens. It has one question and two doors. The place someone came from, such as /from/tiktok/start, travels on with them (FoundBy).
const title = 'Which one are you? | Scale with Olaiya', description = 'See what last month cost you in people who asked, then went quiet. One check for dental practices, and one for every other business. Free, two minutes each.';
export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, type: 'website', url: 'https://www.scalewitholaiya.com/start', images: [{ url: 'https://www.scalewitholaiya.com/share.png', width: 1200, height: 630, alt: 'Scale with Olaiya. Practical AI. Principled growth.' }] },
};

/** One chat: their question, and the answer that never came. */
const Chat = ({ ask, className }: { ask: string; className?: string }) => (
  <svg viewBox="0 0 320 120" className={className} aria-hidden="true" fontFamily="inherit">
    <path d="M26 6H212A16 16 0 0 1 228 22V44A16 16 0 0 1 212 60H44L24 76V60A16 16 0 0 1 10 44V22A16 16 0 0 1 26 6Z" fill="#FAF8F3" />
    <text x="119" y="39" textAnchor="middle" fontSize="17" fontWeight="600" fill="#0F1B2D">{ask}</text>
    <path d="M140 72H294A15 15 0 0 1 309 87V103A15 15 0 0 1 294 118H140A15 15 0 0 1 125 103V87A15 15 0 0 1 140 72Z" fill="none" stroke="#E0B93A" strokeWidth="2.4" strokeDasharray="7 6" />
    {[0, 1, 2].map((n) => <circle key={n} cx={197 + n * 20} cy="95" r="4.5" fill="#E0B93A" opacity="0.85" />)}
  </svg>
);

const doors = [
  { href: `/${MAIN}`, name: 'I run a dental practice', text: 'They asked about braces, aligners or implants. Then they went quiet.', look: 'bg-[#0E7C66] text-white', soft: 'text-[#E3F3EE]', ask: 'How much are braces?' },
  { href: `/${OTHER}`, name: 'I run another business', text: 'They asked your price. Then they went quiet.', look: 'bg-[#1B2C43] text-white ring-1 ring-inset ring-[#C9A227]/60', soft: 'text-[#D5DCE4]', ask: 'How much is it?' },
];

export default function StartPage() {
  return (
    <main className="dark top-band relative flex min-h-[100svh] flex-col overflow-hidden">
      <NetField />
      <div className="container relative mx-auto flex max-w-4xl flex-grow flex-col px-5 py-7 sm:py-10">
        <p className="mx-auto"><BrandLogo className="h-12 w-auto text-foreground sm:h-14" /></p>
        <div className="my-auto py-7">
          <h1 className="text-balance text-center text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">What did last month <span className="font-accent font-medium italic text-primary">cost you?</span></h1>
          <p className="mx-auto mt-4 max-w-xl text-balance text-center text-lg text-soft">Some people asked you, and never heard back. Choose your door. Two minutes later, you’ll see the number.</p>
          <div className="mt-7 grid gap-4 md:grid-cols-2 md:gap-6">
            {doors.map(({ href, name, text, look, soft, ask }, i) => (
              <Lean key={href} turn={i ? -7 : 7} tip={2} across={16} down={10} className="grid">
              <a href={href} className={cn('group flex flex-col rounded-[2rem] p-6 shadow-[0_30px_50px_-20px_rgba(0,0,0,0.6)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#C9A227] sm:p-8', look)}>
                <Chat ask={ask} className="mx-auto h-24 w-full max-w-[17rem] sm:h-28" />
                <span className="mt-4 font-display text-3xl font-semibold leading-tight">{name}</span>
                <span className={cn('mt-2', soft)}>{text}</span>
                <span className="mt-auto pt-6"><span className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#FAF8F3] px-6 font-semibold text-[#0F1B2D]">See my number<ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span></span>
              </a>
              </Lean>
            ))}
          </div>
          <p className="mt-5 text-center text-sm text-soft">Both are free. You see your number before we ask who you are.</p>
        </div>
        <p className="text-center text-sm text-soft">Already know us? <a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer" className="inline-block py-1 font-semibold text-foreground underline underline-offset-4">Book a Growth Call</a></p>
      </div>
    </main>
  );
}
