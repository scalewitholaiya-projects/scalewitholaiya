import type { ReactNode } from 'react';

// Animated drawings for the three steps. Each loops every 8 seconds and stands still, finished,
// for visitors who ask their device to reduce motion.
const NAVY = '#0F1B2D', PANEL = '#1B2C43', LINE = '#2C4059', EMERALD = '#0E7C66', MINT = '#7FD8BE', GOLD = '#C9A227', IVORY = '#FAF8F3', MIST = '#B9C4D0';

const Frame = ({ label, id, children }: { label: string; id: string; children: ReactNode }) => (
  <svg viewBox="0 0 480 340" role="img" aria-label={label} className="process-scene block w-full rounded-2xl border border-white/10 shadow-xl" fontFamily="inherit">
    <defs>
      <pattern id={`${id}-grid`} width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill={LINE} opacity="0.55" /></pattern>
      <radialGradient id={`${id}-glow`} cx="50%" cy="40%" r="65%"><stop offset="0" stopColor={EMERALD} stopOpacity="0.3" /><stop offset="1" stopColor={EMERALD} stopOpacity="0" /></radialGradient>
    </defs>
    <rect width="480" height="340" fill={NAVY} />
    <rect width="480" height="340" fill={`url(#${id}-grid)`} />
    <rect width="480" height="340" fill={`url(#${id}-glow)`} />
    {children}
  </svg>
);

const Tick = ({ x, y, className, r = 10 }: { x: number; y: number; className?: string; r?: number }) => (
  <g transform={`translate(${x} ${y})`}><g className={`ps-pop ${className ?? ''}`}>
    <circle r={r} fill={EMERALD} />
    <path d="M-4.5 0.5l3 3 6-6.5" fill="none" stroke={IVORY} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </g></g>
);

/** Enquiries run along a pipe. Two slip out, and the glass finds where. */
export const FindLeaks = () => (
  <Frame id="ps1" label="Animation: enquiries flow through a pipe, some leak out, and a magnifying glass finds each leak">
    <text x="36" y="66" fill={MIST} fontSize="14" fontWeight="600">Enquiries</text>
    <text x="444" y="66" fill={MIST} fontSize="14" fontWeight="600" textAnchor="end">Customers</text>
    <rect x="24" y="86" width="432" height="56" rx="28" fill={PANEL} stroke={LINE} strokeWidth="2" />
    {[164, 316].map((x) => (
      <g key={x}>
        <rect x={x - 17} y="138" width="34" height="8" fill={NAVY} />
        <path d={`M${x - 17} 142l-5 7M${x + 17} 142l5 7`} stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      </g>
    ))}
    {[0, 1, 2, 3].map((i) => <circle key={i} cx="46" cy="114" r="10" fill={MINT} className="ps-flow" style={{ animationDelay: `${-i * 2}s` }} />)}
    {[0, 1].map((i) => <circle key={i} cx="46" cy="114" r="10" fill={GOLD} className="ps-leak-a" style={{ animationDelay: `${-1 - i * 4}s` }} />)}
    {[0, 1].map((i) => <circle key={i} cx="46" cy="114" r="10" fill={GOLD} className="ps-leak-b" style={{ animationDelay: `${-3 - i * 4}s` }} />)}
    {[{ x: 164, t: 'Slow reply', c: 'ps-card-a' }, { x: 316, t: 'No follow-up', c: 'ps-card-b' }].map((c) => (
      <g key={c.t} transform={`translate(${c.x} 262)`}><g className={`ps-pop ${c.c}`}>
        <rect x="-72" y="-20" width="144" height="40" rx="12" fill={IVORY} />
        <circle cx="-52" r="6" fill={GOLD} />
        <text x="-38" y="5" fill={NAVY} fontSize="14" fontWeight="700">{c.t}</text>
      </g></g>
    ))}
    <g className="ps-glass">
      <path d="M198 184l26 28" stroke={IVORY} strokeWidth="11" strokeLinecap="round" />
      <circle cx="164" cy="150" r="46" fill={MINT} fillOpacity="0.1" stroke={IVORY} strokeWidth="6" />
      <path d="M136 132a34 34 0 0 1 22-16" fill="none" stroke={IVORY} strokeOpacity="0.6" strokeWidth="4" strokeLinecap="round" />
    </g>
  </Frame>
);

const steps = [
  { x: 118, y: 92, title: 'New enquiry', sub: 'Any time of day', c: 'ps-t1', icon: 'M-9-7h18v12h-10l-5 5v-5h-3z' },
  { x: 362, y: 92, title: 'AI reply', sub: 'In your own voice', c: 'ps-t2', icon: 'M2-10l-9 12h6l-1 8 9-12h-6z' },
  { x: 362, y: 214, title: 'Follow-up', sub: 'Never forgotten', c: 'ps-t3', icon: 'M8-3a8.5 8.5 0 1 0 1 6M9-9v7h-7' },
  { x: 118, y: 214, title: 'Booking', sub: 'You take over', c: 'ps-t4', icon: 'M-9-6h18v15h-18zM-9-1h18M-4-9v5M4-9v5' },
];

/** The system is wired together, a test enquiry runs through it, and each part is ticked. */
export const BuildTest = () => (
  <Frame id="ps2" label="Animation: a test enquiry runs through an AI reply, a follow-up and a booking, and each step is ticked">
    <path d="M118 92H362V214H118" fill="none" stroke={LINE} strokeWidth="4" strokeLinejoin="round" />
    <path d="M118 92H362V214H118" pathLength="1" fill="none" stroke={MINT} strokeWidth="4" strokeLinejoin="round" className="ps-wire" />
    {steps.map((s) => (
      <g key={s.title} transform={`translate(${s.x} ${s.y})`}>
        <rect x="-86" y="-34" width="172" height="68" rx="16" fill={PANEL} stroke={LINE} strokeWidth="2" />
        <circle cx="-56" r="19" fill={NAVY} />
        <path d={s.icon} transform="translate(-56 0)" fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <text x="-28" y="-3" fill={IVORY} fontSize="15" fontWeight="700">{s.title}</text>
        <text x="-28" y="15" fill={MIST} fontSize="11.5">{s.sub}</text>
        <Tick x={80} y={-30} className={s.c} r={12} />
      </g>
    ))}
    <g transform="translate(240 296)"><g className="ps-pop ps-t5">
      <rect x="-92" y="-18" width="184" height="36" rx="18" fill={GOLD} />
      <text y="5" fill={NAVY} fontSize="14" fontWeight="700" textAnchor="middle">Tested before launch</text>
    </g></g>
  </Frame>
);

/** The finished system is handed to the client's team, and the weekly report carries on. */
export const HandOver = () => (
  <Frame id="ps3" label="Animation: the checklist is completed, the key passes to your team, and a weekly report fills in">
    <rect x="40" y="34" width="400" height="172" rx="18" fill={PANEL} stroke={LINE} strokeWidth="2" />
    <path d="M40 66h400" stroke={LINE} strokeWidth="2" />
    {[60, 76, 92].map((x, i) => <circle key={x} cx={x} cy="50" r="4.5" fill={[GOLD, MINT, MIST][i]} />)}
    {['Team trained', 'Guide written', 'System live'].map((t, i) => (
      <g key={t}>
        <circle cx="72" cy={96 + i * 36} r="10" fill="none" stroke={LINE} strokeWidth="2" />
        <Tick x={72} y={96 + i * 36} className={`ps-t${i + 1}`} />
        <text x="94" y={101 + i * 36} fill={IVORY} fontSize="15" fontWeight="600">{t}</text>
      </g>
    ))}
    <text x="258" y="92" fill={MIST} fontSize="12" fontWeight="600">Weekly report</text>
    <path d="M258 186h160" stroke={LINE} strokeWidth="2" />
    {[44, 62, 38, 70, 56].map((height, i) => (
      <rect key={i} x={262 + i * 32} y={185 - height} width="20" height={height} rx="4" fill={i === 3 ? GOLD : EMERALD} className="ps-bar" style={{ animationDelay: `${i * 0.12}s` }} />
    ))}
    <path d="M116 268h248" stroke={LINE} strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" />
    {[{ x: 92, t: 'Olaiya', f: EMERALD }, { x: 388, t: 'Your team', f: GOLD }].map((p) => (
      <g key={p.t} transform={`translate(${p.x} 262)`}>
        <circle r="25" fill={PANEL} stroke={p.f} strokeWidth="3" />
        <circle cy="-6" r="7.5" fill={IVORY} /><path d="M-13 14a13 11 0 0 1 26 0" fill={IVORY} />
        <text y="46" fill={MIST} fontSize="13" fontWeight="600" textAnchor="middle">{p.t}</text>
      </g>
    ))}
    <g className="ps-key"><g transform="translate(148 268)">
      <circle r="20" fill={IVORY} />
      <circle cx="-6" r="5" fill="none" stroke={NAVY} strokeWidth="3" /><path d="M-1 0h13M8 0v5M12 0v4" stroke={NAVY} strokeWidth="3" strokeLinecap="round" />
    </g></g>
  </Frame>
);
