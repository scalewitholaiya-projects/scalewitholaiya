import { useId, type ReactNode } from 'react';
import type { ArtName } from '@/content/series';

// Drawings for the Diary, in the same style as the homepage and the fun facts.
const NAVY = '#0F1B2D', PANEL = 'var(--art-panel)', LINE = 'var(--art-line)', EMERALD = '#0E7C66', MINT = '#7FD8BE', GOLD = '#C9A227', IVORY = '#FAF8F3', MIST = '#B9C4D0';

const Shop = ({ x, w, h, color, lit }: { x: number; w: number; h: number; color: string; lit?: boolean }) => {
  const stripe = w / 6;
  return (
    <g transform={`translate(${x} ${236 - h})`}>
      <rect width={w} height={h} rx="6" fill={PANEL} stroke={LINE} strokeWidth="2" />
      <rect x="12" y={h - 66} width={w - 56} height="42" rx="4" fill={lit ? GOLD : LINE} opacity={lit ? 0.85 : 1} />
      <rect x={w - 34} y={h - 66} width="24" height="66" rx="3" fill={LINE} />
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${i * stripe} ${h - 98}h${stripe}v18a${stripe / 2} ${stripe / 2} 0 0 1-${stripe} 0z`} fill={i % 2 ? IVORY : color} />)}
    </g>
  );
};

/** A street of shops, and a microphone with one question. */
const Streets = () => (
  <>
    <Shop x={-14} w={132} h={150} color={EMERALD} lit />
    <Shop x={126} w={132} h={122} color={GOLD} />
    <Shop x={362} w={132} h={142} color={EMERALD} lit />
    <rect y="236" width="480" height="64" fill={PANEL} />
    <path d="M0 268h480" stroke={GOLD} strokeWidth="4" strokeDasharray="22 12" className="fa-walk" />
    <g className="fa-tilt" style={{ transformOrigin: '304px 290px' }}>
      <rect x="291" y="164" width="26" height="126" rx="11" fill={IVORY} />
      <rect x="285" y="150" width="38" height="24" rx="6" fill={EMERALD} />
      <circle cx="304" cy="116" r="38" fill={MIST} />
      <path d="M272 98h64M267 116h74M272 134h64M288 82v68M304 78v76M320 82v68" stroke={NAVY} strokeWidth="2.5" opacity="0.45" />
    </g>
    <path d="M104 26h124a16 16 0 0 1 16 16v38a16 16 0 0 1-16 16h-16l12 22-34-22h-86a16 16 0 0 1-16-16v-38a16 16 0 0 1 16-16z" fill={IVORY} />
    <text x="166" y="69" textAnchor="middle" fontSize="22" fontWeight="700" fill={NAVY}>Using AI?</text>
    {[0, 1, 2].map((i) => <circle key={i} cx={382 + i * 20} cy="62" r="6" fill={MINT} className="fa-pulse" style={{ animationDelay: `${i * 0.4}s` }} />)}
  </>
);

/** A lesson about a job that follows the owner home: it’s 10 PM, and the answer goes out by itself. */
const School = () => (
  <>
    <rect x="112" y="72" width="256" height="160" rx="14" fill={PANEL} stroke={MIST} strokeWidth="5" />
    <path d="M80 238h320l-14 20a10 10 0 0 1-8 4H102a10 10 0 0 1-8-4z" fill={MIST} />
    <circle cx="240" cy="152" r="34" fill={EMERALD} className="fa-pulse" style={{ animationDuration: '5s' }} />
    <path d="M230 135l28 17-28 17z" fill={IVORY} />
    <path d="M134 208h212" stroke={LINE} strokeWidth="6" strokeLinecap="round" />
    <path d="M134 208h84" stroke={GOLD} strokeWidth="6" strokeLinecap="round" /><circle cx="218" cy="208" r="7" fill={GOLD} />
    <g className="fa-tilt" style={{ transformOrigin: '240px 60px' }}>
      <path d="M200 52v24c0 12 80 12 80 0V52z" fill={EMERALD} />
      <path d="M240 14l84 32-84 32-84-32z" fill={IVORY} stroke={MIST} strokeWidth="1.5" />
      <path d="M240 46l66 10v30" fill="none" stroke={GOLD} strokeWidth="4" strokeLinecap="round" /><circle cx="306" cy="92" r="7" fill={GOLD} />
    </g>
    <path d="M44 118h92a14 14 0 0 1 14 14v34a14 14 0 0 1-14 14H76l-20 18v-18H44a14 14 0 0 1-14-14v-34a14 14 0 0 1 14-14z" fill={IVORY} stroke={MIST} strokeWidth="2" />
    <path d="M58 138a12 12 0 1 0 12 17 13 13 0 0 1-12-17z" fill={GOLD} />
    <text x="78" y="156" fontSize="18" fontWeight="700" fill={NAVY}>10 PM</text>
    <rect x="336" y="136" width="104" height="44" rx="14" fill={EMERALD} />
    {[0, 1, 2].map((i) => <circle key={i} cx={366 + i * 22} cy="158" r="6" fill={IVORY} className="fa-pulse" style={{ animationDelay: `${i * 0.4}s` }} />)}
  </>
);

/** A customer's question on the left, and the parts of its answer being put together on the right. */
const Building = () => (
  <>
    <rect x="70" y="40" width="340" height="214" rx="16" fill={PANEL} stroke={LINE} strokeWidth="3" />
    <path d="M70 76h340" stroke={LINE} strokeWidth="3" />
    {[0, 1, 2].map((i) => <circle key={i} cx={92 + i * 18} cy="58" r="5" fill={MIST} opacity="0.6" />)}
    <circle cx="160" cy="58" r="6" fill={GOLD} className="fa-pulse" />
    <text x="172" y="63" fontSize="14" fontWeight="700" fill="var(--art-ink)">REC</text>
    <path d="M100 94h84a12 12 0 0 1 12 12v28a12 12 0 0 1-12 12h-64l-16 14v-14h-4a12 12 0 0 1-12-12v-28a12 12 0 0 1 12-12z" fill={IVORY} stroke={MIST} strokeWidth="2" />
    <text x="142" y="126" textAnchor="middle" fontSize="17" fontWeight="700" fill={NAVY}>How much?</text>
    <path d="M120 174h76a12 12 0 0 1 12 12v24a12 12 0 0 1-12 12v14l-16-14h-60a12 12 0 0 1-12-12v-24a12 12 0 0 1 12-12z" fill={EMERALD} />
    <path d="M124 190h66M124 206h44" stroke={IVORY} strokeWidth="6" strokeLinecap="round" />
    <path d="M226 92v146" stroke={LINE} strokeWidth="3" />
    <rect x="246" y="98" width="66" height="60" rx="10" fill={EMERALD} /><path d="M264 116h30a7 7 0 0 1 7 7v11a7 7 0 0 1-7 7h-14l-10 8v-8h-6a7 7 0 0 1-7-7v-11a7 7 0 0 1 7-7z" fill={IVORY} />
    <rect x="246" y="170" width="66" height="60" rx="10" fill={IVORY} stroke={MIST} strokeWidth="2" />
    <path d="M264 200l10 10 20-22" fill="none" stroke={EMERALD} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="324" y="98" width="66" height="60" rx="10" fill={LINE} />
    <circle cx="357" cy="128" r="18" fill="none" stroke={MIST} strokeWidth="5" /><path d="M357 118v11l8 5" fill="none" stroke={MIST} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="324" y="170" width="66" height="60" rx="10" fill="none" stroke={GOLD} strokeWidth="3" strokeDasharray="6 6" />
    <g className="fa-drop">
      <rect x="324" y="170" width="66" height="60" rx="10" fill={GOLD} />
      <path d="M357 186v28M343 200h28" stroke={NAVY} strokeWidth="6" strokeLinecap="round" />
    </g>
  </>
);

/** One business, before and after. */
const Makeover = () => (
  <>
    <rect x="240" width="240" height="300" fill={EMERALD} opacity="0.35" />
    <path d="M96 236V120h144v116z" fill={LINE} /><path d="M240 236V120h144v116z" fill={IVORY} />
    <path d="M84 120l16-44h140v44z" fill="#4A5B70" /><path d="M240 120V76h140l16 44z" fill={GOLD} />
    <path d="M116 160h52v44h-52z" fill={PANEL} /><path d="M116 160l52 44M168 160l-52 44" stroke="#4A5B70" strokeWidth="4" />
    <path d="M196 156h44v80h-44z" fill={PANEL} /><path d="M240 156h40v80h-40z" fill={EMERALD} /><circle cx="270" cy="198" r="4" fill={GOLD} />
    <rect x="308" y="160" width="52" height="44" rx="4" fill={MINT} /><path d="M334 160v44M308 182h52" stroke={IVORY} strokeWidth="4" />
    <path d="M40 236h400" stroke={MIST} strokeWidth="5" strokeLinecap="round" />
    {[[42, 60, -14], [60, 104, 10], [34, 150, -6]].map(([x, y, r]) => (
      <g key={y} transform={`rotate(${r} ${x} ${y})`}><rect x={x - 18} y={y - 14} width="40" height="28" rx="5" fill="#4A5B70" /><path d={`M${x - 10} ${y}h22`} stroke={PANEL} strokeWidth="5" strokeLinecap="round" /></g>
    ))}
    {[60, 104, 148].map((y, i) => (
      <g key={y} className="fa-pulse" style={{ animationDelay: `${i * 0.5}s`, animationDuration: '5s' }}><circle cx="430" cy={y} r="15" fill={EMERALD} /><path d={`M423 ${y}l5 5 9-10`} fill="none" stroke={IVORY} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></g>
    ))}
    <path d="M240 24v244" stroke={IVORY} strokeWidth="4" />
    <circle cx="240" cy="46" r="20" fill={IVORY} /><path d="M234 38l-7 8 7 8M246 38l7 8-7 8" fill="none" stroke={NAVY} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

const star = 'M0-15l4.4 9.6 10.4 1.2-7.7 7.1 2.1 10.3L0 8.1l-9.2 5.1 2.1-10.3-7.7-7.1 10.4-1.2z';
const ReviewsScene = () => (
  <>
    <rect x="196" y="40" width="210" height="110" rx="18" fill={EMERALD} />
    <path d="M222 76h120M222 98h154M222 120h86" stroke={MINT} strokeWidth="7" strokeLinecap="round" opacity="0.7" />
    <path d="M92 104h224a18 18 0 0 1 18 18v84a18 18 0 0 1-18 18H172l-36 32v-32H92a18 18 0 0 1-18-18v-84a18 18 0 0 1 18-18z" fill={IVORY} />
    <text x="96" y="166" fontSize="72" fontWeight="700" fill={GOLD} fontFamily="Georgia, serif">“</text>
    <path d="M140 138h164M140 160h122M96 188h208M96 206h120" stroke={MIST} strokeWidth="7" strokeLinecap="round" />
    <g transform="translate(372 208)"><circle r="42" fill={GOLD} /><path d={star} transform="scale(1.6)" fill={IVORY} className="fa-pulse" style={{ animationDuration: '5s' }} /></g>
  </>
);

const scenes: Record<ArtName, { Scene: () => ReactNode; glow: string }> = {
  'ai-on-the-streets': { Scene: Streets, glow: GOLD },
  'ai-business-school': { Scene: School, glow: EMERALD },
  'building-ai-in-public': { Scene: Building, glow: EMERALD },
  'ai-business-makeover': { Scene: Makeover, glow: EMERALD },
  reviews: { Scene: ReviewsScene, glow: GOLD },
};

/** Decorative: the title always sits beside it in words. */
const SeriesArt = ({ name, className = '' }: { name: ArtName; className?: string }) => {
  const id = `sa${useId().replace(/[^\w]/g, '')}`;
  const { Scene, glow } = scenes[name];
  return (
    <svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={`fact-art block ${className}`} fontFamily="inherit">
      <defs>
        <pattern id={`${id}d`} width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill={LINE} opacity="0.6" /></pattern>
        <radialGradient id={`${id}g`} cx="50%" cy="45%" r="60%"><stop offset="0" stopColor={glow} stopOpacity="0.38" /><stop offset="1" stopColor={glow} stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="480" height="300" fill="var(--art-bg)" /><rect width="480" height="300" fill={`url(#${id}d)`} /><rect width="480" height="300" fill={`url(#${id}g)`} />
      <Scene />
    </svg>
  );
};

/** The tabs of the diary, [name, colour, ink], and what its page says. The 3D diary uses them too. */
export const diaryTabs = [['Streets', GOLD, NAVY], ['School', EMERALD, IVORY], ['Building', MINT, NAVY], ['Makeover', '#4A5B70', IVORY]];
export const diaryHabits = ['Start with the owner', 'One job at a time', 'Show what changed', 'Be honest about it'];

/** The open diary at the top of the Diary page, with a tab for each series. */
export const DiaryBook = () => (
  <svg viewBox="0 0 600 500" role="img" aria-label="An open diary with a photo of Ismail Olaiya and a tab for each series" className="fact-art block h-auto w-full" fontFamily="inherit">
    <defs><clipPath id="diary-photo"><rect x="-74" y="-84" width="148" height="140" /></clipPath></defs>
    {diaryTabs.map(([t, c, ink], i) => (
      <g key={t} transform={`translate(${508 - (i % 2) * 4} ${96 + i * 80})`}><rect width="90" height="54" rx="10" fill={c} /><text x="82" y="32" textAnchor="end" fontSize="11.5" fontWeight="700" fill={ink}>{t}</text></g>
    ))}
    <rect x="22" y="50" width="506" height="404" rx="20" fill={EMERALD} />
    <path d="M275 72c-60-24-150-26-233-16v380c83-10 173-8 233 16z" fill={IVORY} /><path d="M275 72c60-24 150-26 233-16v380c-83-10-173-8-233 16z" fill="#F1ECDF" />
    <path d="M275 72v380" stroke={MIST} strokeWidth="2" />
    <g transform="translate(156 184) rotate(-5)">
      <rect x="-86" y="-96" width="172" height="194" rx="4" fill="#FFFFFF" stroke={MIST} strokeWidth="1.5" />
      <image href="/images/about-smile.jpg" x="-84" y="-84" width="168" height="168" clipPath="url(#diary-photo)" />
      <text y="82" textAnchor="middle" fontSize="20" fontWeight="600" fill={NAVY} className="font-display">Ismail</text>
      <rect x="-30" y="-108" width="60" height="22" rx="2" fill={GOLD} opacity="0.75" />
    </g>
    {[322, 348, 374, 400].map((y, i) => <path key={y} d={`M70 ${y}q90-6 ${[172, 156, 166, 104][i]} 6`} fill="none" stroke={MIST} strokeWidth="4" strokeLinecap="round" opacity="0.7" />)}
    <text x="304" y="118" fontSize="23" fontWeight="600" fill={NAVY} className="font-display">In every episode</text>
    {diaryHabits.map((t, i) => (
      <g key={t} transform={`translate(318 ${164 + i * 52})`}>
        <circle r="12" fill={EMERALD} /><path d="M-5 0l4 4 7-8" fill="none" stroke={IVORY} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <text x="22" y="6" fontSize="15.5" fontWeight="500" fill={NAVY}>{t}</text><path d="M24 20h142" stroke={MIST} strokeWidth="1.5" opacity="0.7" />
      </g>
    ))}
    <g className="fa-tilt" style={{ transformOrigin: '392px 424px' }}>
      <g transform="translate(0 12)">
      <path d="M392 412l10-22 74-74 14 14-74 74z" fill={GOLD} /><path d="M392 412l10-22 12 12z" fill={NAVY} /><path d="M464 328l14 14" stroke={NAVY} strokeWidth="4" /></g>
    </g>
    <path d="M306 426q40-14 76-2" fill="none" stroke={NAVY} strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export default SeriesArt;
