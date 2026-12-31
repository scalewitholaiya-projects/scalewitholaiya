import type { ReactNode } from 'react';

// Drawings for the fun facts, in the same style as the homepage steps. The lower third stays
// quiet because the title sits on it. They stand still for visitors who ask to reduce motion.
const NAVY = '#0F1B2D', PANEL = 'var(--art-panel)', LINE = 'var(--art-line)', EMERALD = '#0E7C66', MINT = '#7FD8BE', GOLD = '#C9A227', IVORY = '#FAF8F3', MIST = '#B9C4D0';

const Art = ({ id, glow = EMERALD, children }: { id: string; glow?: string; children: ReactNode }) => (
  <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="fact-art absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105">
    <defs>
      <pattern id={`${id}-dots`} width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill={LINE} opacity="0.6" /></pattern>
      <radialGradient id={`${id}-glow`} cx="50%" cy="36%" r="55%"><stop offset="0" stopColor={glow} stopOpacity="0.45" /><stop offset="1" stopColor={glow} stopOpacity="0" /></radialGradient>
    </defs>
    <rect width="400" height="400" fill="var(--art-bg)" />
    <rect width="400" height="400" fill={`url(#${id}-dots)`} />
    <rect width="400" height="400" fill={`url(#${id}-glow)`} />
    {children}
  </svg>
);

/** A fan of colour cards, with the white one in front. */
export const WhiteArt = () => (
  <Art id="fa1" glow={MIST}>
    {[{ r: -52, f: PANEL }, { r: -34, f: EMERALD }, { r: -16, f: MINT }, { r: 2, f: GOLD }].map((c) => (
      <rect key={c.r} x="164" y="60" width="78" height="182" rx="12" fill={c.f} stroke={NAVY} strokeWidth="3" transform={`rotate(${c.r} 203 224)`} />
    ))}
    <g className="fa-tilt" style={{ transformOrigin: '203px 224px' }}>
      <g transform="rotate(24 203 224)">
        <rect x="156" y="40" width="94" height="202" rx="14" fill={IVORY} />
        <rect x="156" y="40" width="94" height="132" rx="14" fill="#FFFFFF" />
        <path d="M172 192h44M172 206h28" stroke={MIST} strokeWidth="5" strokeLinecap="round" />
      </g>
    </g>
    <circle cx="203" cy="224" r="8" fill={NAVY} stroke={GOLD} strokeWidth="4" />
  </Art>
);

const chain = [[200, 62], [142, 104], [258, 104], [104, 148], [176, 148], [232, 148], [296, 148]];
const links = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];

/** An open book, with a chain of narrators rising from its pages. */
export const HadithArt = () => (
  <Art id="fa2" glow={GOLD}>
    <path d="M200 190V62" stroke={LINE} strokeWidth="3" strokeDasharray="3 8" strokeLinecap="round" />
    {links.map(([a, b]) => <path key={`${a}${b}`} d={`M${chain[a].join(' ')}L${chain[b].join(' ')}`} stroke={GOLD} strokeWidth="3" opacity="0.75" />)}
    {chain.map(([x, y], i) => (
      <g key={i}>
        <circle cx={x} cy={y} r={i ? 10 : 15} fill={i ? NAVY : GOLD} stroke={GOLD} strokeWidth="3.5" />
        {i > 0 && <circle cx={x} cy={y} r="4" fill={MINT} className="fa-pulse" style={{ animationDelay: `${i * 0.4}s` }} />}
      </g>
    ))}
    <path d="M200 206c-26-20-66-24-104-16v68c38-8 78-4 104 16 26-20 66-24 104-16v-68c-38-8-78-4-104 16z" fill={EMERALD} transform="translate(0 7)" />
    <path d="M200 204c-26-20-64-24-98-17v62c34-7 72-3 98 17z" fill={IVORY} />
    <path d="M200 204c26-20 64-24 98-17v62c-34-7-72-3-98 17z" fill="#EFEADD" />
    <path d="M120 202c22-3 44 0 64 11M120 217c22-3 44 0 64 11M120 232c22-3 44 0 64 11M280 202c-22-3-44 0-64 11M280 217c-22-3-44 0-64 11M280 232c-22-3-44 0-64 11" fill="none" stroke={MIST} strokeWidth="4" strokeLinecap="round" />
  </Art>
);

/** One small table with four cups. Everyone else is a faint dot. */
export const FriendsArt = () => (
  <Art id="fa3">
    {[[38, 60], [70, 190], [30, 250], [96, 36], [350, 48], [372, 150], [334, 230], [300, 30], [60, 122], [366, 268]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill={LINE} />)}
    <circle cx="200" cy="146" r="104" fill="none" stroke={MINT} strokeWidth="2" strokeDasharray="4 10" className="fa-spin" style={{ transformOrigin: '200px 146px' }} />
    <circle cx="200" cy="146" r="84" fill={PANEL} stroke={LINE} strokeWidth="3" />
    <path d="M200 94L252 146L200 198L148 146Z" fill="none" stroke={GOLD} strokeWidth="3" />
    <path d="M200 94V198M148 146H252" stroke={GOLD} strokeWidth="3" opacity="0.5" />
    {[[200, 94], [252, 146], [200, 198], [148, 146]].map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y})`}>
        <circle r="25" fill={IVORY} />
        <path d="M21 9c12 3 12-15 2-16" fill="none" stroke={IVORY} strokeWidth="5" strokeLinecap="round" />
        <circle r="17" fill={i % 2 ? GOLD : EMERALD} />
        <path d="M-9-5a11 11 0 0 1 8-7" fill="none" stroke={IVORY} strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      </g>
    ))}
  </Art>
);

const ideas = [[200, 74], [166, 98], [234, 98], [156, 136], [200, 124], [244, 136], [180, 162], [220, 162]];
const thoughts = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [4, 6], [4, 7], [5, 7], [6, 7]];

/** A light bulb full of connected ideas, with the switch stuck on. */
export const BrainArt = () => (
  <Art id="fa4" glow={GOLD}>
    <path d="M200 30a82 82 0 0 0-50 147c12 10 17 20 18 33h64c1-13 6-23 18-33a82 82 0 0 0-50-147z" fill={PANEL} stroke="var(--art-stroke)" strokeWidth="5" />
    {thoughts.map(([a, b]) => <path key={`${a}-${b}`} d={`M${ideas[a].join(' ')}L${ideas[b].join(' ')}`} stroke={MINT} strokeWidth="2.5" opacity="0.7" />)}
    {ideas.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill={i % 3 ? MINT : GOLD} className="fa-pulse" style={{ animationDelay: `${i * 0.35}s` }} />)}
    <path d="M172 222h56M177 235h46" stroke={MIST} strokeWidth="7" strokeLinecap="round" />
    <g transform="translate(316 206)">
      <rect x="-34" y="-18" width="68" height="36" rx="18" fill={EMERALD} />
      <circle cx="16" r="13" fill={IVORY} />
      <text x="-22" y="5" fill="#FAF8F3" fontSize="13" fontWeight="700">ON</text>
    </g>
  </Art>
);

/** One straight path, lit all the way to the horizon. */
export const PathArt = () => (
  <Art id="fa5" glow={GOLD}>
    <circle cx="200" cy="146" r="50" fill={GOLD} className="fa-glow" />
    <circle cx="200" cy="146" r="38" fill="#E3C158" />
    <path d="M0 176c50-34 92-40 140-22 20 7 40 9 60 9s40-2 60-9c48-18 90-12 140 22v224H0z" fill={PANEL} />
    <path d="M0 226c70-34 130-50 200-50s130 16 200 50v174H0z" fill="#16304A" />
    <path d="M193 166h14l118 234H75z" fill={IVORY} opacity="0.92" />
    <path d="M200 176V400" stroke={GOLD} strokeWidth="5" strokeDasharray="16 18" className="fa-walk" />
    {[[158, 206, 0.6], [242, 206, 0.6], [128, 244, 0.95], [272, 244, 0.95]].map(([x, y, k]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
        <path d="M0 0v-34" stroke={LINE} strokeWidth="6" strokeLinecap="round" /><circle cy="-40" r="9" fill={MINT} />
      </g>
    ))}
  </Art>
);

/** A puzzle, with the last gold piece dropping into place. */
export const OwnerArt = () => {
  const piece = 'M0 0H30a13 13 0 1 1 20 0H80V30a13 13 0 1 1 0 20V80H50a13 13 0 1 0-20 0H0V50a13 13 0 1 0 0-20Z';
  return (
    <Art id="fa6">
      {[[40, 144, EMERALD], [120, 144, PANEL], [200, 144, EMERALD], [40, 64, PANEL], [120, 64, EMERALD]].map(([x, y, f]) => (
        <path key={`${x}-${y}`} d={piece} transform={`translate(${x} ${y})`} fill={f as string} stroke={MIST} strokeWidth="2.5" />
      ))}
      <g className="fa-drop">
        <path d={piece} transform="translate(200 64)" fill={GOLD} stroke={IVORY} strokeWidth="3" />
        <path d="M225 104l10 11 21-24" fill="none" stroke={NAVY} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </Art>
  );
};
