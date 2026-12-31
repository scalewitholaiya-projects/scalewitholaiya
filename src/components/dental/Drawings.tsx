import type { SVGProps } from 'react';
import { cn } from '@/lib/utils';
import { alignerOutline, onArch, TEETH, type ToothKind } from './arch';

// Flat dental drawings for the website, in the brand's own colours. All of them are decoration: the words sit beside them.

/** A tooth seen from the front, with its neck at 0,0 and its biting edge below. */
export function toothFace(kind: ToothKind, w: number, h: number): string {
  const n = (v: number) => v.toFixed(1);
  const edge = kind === 'canine'
    ? `C${n(-0.43 * w)} ${n(h * 0.86)} ${n(-0.14 * w)} ${n(h)} 0 ${n(h)}C${n(0.14 * w)} ${n(h)} ${n(0.43 * w)} ${n(h * 0.86)} ${n(0.48 * w)} ${n(h * 0.72)}`
    : `C${n(-0.47 * w)} ${n(h * 0.93)} ${n(-0.4 * w)} ${n(h)} ${n(-0.26 * w)} ${n(h)}Q0 ${n(h * 0.985)} ${n(0.26 * w)} ${n(h)}C${n(0.4 * w)} ${n(h)} ${n(0.47 * w)} ${n(h * 0.93)} ${n(0.48 * w)} ${n(h * 0.72)}`;
  return `M${n(-0.41 * w)} ${n(h * 0.1)}C${n(-0.45 * w)} ${n(h * 0.3)} ${n(-0.5 * w)} ${n(h * 0.5)} ${n(-0.48 * w)} ${n(h * 0.72)}${edge}C${n(0.5 * w)} ${n(h * 0.5)} ${n(0.45 * w)} ${n(h * 0.3)} ${n(0.41 * w)} ${n(h * 0.1)}C${n(0.3 * w)} ${n(-h * 0.08)} ${n(-0.3 * w)} ${n(-h * 0.08)} ${n(-0.41 * w)} ${n(h * 0.1)}Z`;
}

/** The soft light on a flat tooth. Use it as fill="url(#id)". */
export const Pearl = ({ id }: { id: string }) => (
  <defs><linearGradient id={id} x1="0" x2="1" y1="0" y2="0.35"><stop offset="0" stopColor="#D9D3C6" /><stop offset=".2" stopColor="#FBF9F4" /><stop offset=".62" stopColor="#FFFFFF" /><stop offset="1" stopColor="#D3CDBF" /></linearGradient></defs>
);

/** A brace bracket around 0,0, about 12 wide. */
export const Bracket = ({ tie = '#0E7C66', metal = '#DDE4E7' }: { tie?: string; metal?: string }) => (
  <g>
    <rect x="-6" y="-6" width="12" height="12" rx="3.4" fill="none" stroke={tie} strokeWidth="2.6" />
    {[-1, 1].flatMap((x) => [-1, 1].map((y) => <rect key={`${x}${y}`} x={x * 3.1 - 2.2} y={y * 3.3 - 2.3} width="4.4" height="4.6" rx="1.2" fill={metal} />))}
  </g>
);

type SmileProps = { className?: string; /** Which tooth to leave out, counted from the left. */ gap?: number };
const ROW = TEETH.slice(2, 12);
const place = (() => {
  let x = 0;
  const all = ROW.reduce((sum, t) => sum + t.width, 0);
  return ROW.map((t) => { const middle = x + t.width / 2 - all / 2; x += t.width; return { ...t, middle: middle * 4.1, drop: -((middle / (all / 2)) ** 2) * 20 }; });
})();
/** A row of teeth in braces, following a smile. */
export const SmileRow = ({ className, gap }: SmileProps) => (
  <svg viewBox="-160 -34 320 92" className={cn('smile-row', className)} aria-hidden="true">
    <Pearl id="smile-pearl" />
    {place.map((t, i) => {
      const d = toothFace(t.kind, t.width * 4.1, t.height * 4.2);
      return i === gap
        ? <path key={i} d={d} transform={`translate(${t.middle} ${t.drop})`} fill="none" stroke="#C9A227" strokeWidth="1.8" strokeDasharray="4 4" />
        : <path key={i} d={d} transform={`translate(${t.middle} ${t.drop})`} fill="url(#smile-pearl)" />;
    })}
    <path d={`M${place.map((t) => `${t.middle} ${t.drop + 21}`).join('L')}`} fill="none" stroke="#C9A227" strokeWidth="2.4" strokeLinejoin="round" />
    {place.map((t, i) => i !== gap && <g key={i} transform={`translate(${t.middle} ${t.drop + 21})`}><Bracket /></g>)}
  </svg>
);

const OUTLINE = alignerOutline();
/** The clear aligner seen from above, drawn once and then used by every tray in the stack. */
export const AlignerShape = ({ id }: { id: string }) => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <symbol id={id} viewBox="-40 -40 80 72" overflow="visible"><path d={OUTLINE} /></symbol>
    <symbol id={`${id}-teeth`} viewBox="-40 -40 80 72" overflow="visible">
      {TEETH.map((t) => {
        const p = onArch(t.at), turn = (Math.atan2(-p.nx, p.nz) * 180) / Math.PI;
        return <ellipse key={t.at} rx={(t.width * 0.4).toFixed(1)} ry={(t.depth * (t.kind === 'incisor' ? 0.2 : 0.34)).toFixed(1)} transform={`translate(${p.x.toFixed(1)} ${p.z.toFixed(1)}) rotate(${turn.toFixed(0)})`} />;
      })}
    </symbol>
  </svg>
);

/** A small smile of wire and brackets, for under a heading. The wire draws itself as it comes into view. */
export const SmileWire = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 168 30" className={cn('smile-wire mx-auto h-[1.9rem] w-[10.5rem] text-primary', className)} aria-hidden="true">
    <path d="M4 5Q84 41 164 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" pathLength="1" />
    {[0.14, 0.32, 0.5, 0.68, 0.86].map((t) => {
      const x = 4 + 160 * t, y = 5 + 72 * t * (1 - t), turn = (Math.atan2(72 * (1 - 2 * t), 160) * 180) / Math.PI;
      return <g key={t} transform={`translate(${x} ${y}) rotate(${turn})`}><rect x="-4.6" y="-4.6" width="9.2" height="9.2" rx="2.4" className="fill-background" stroke="currentColor" strokeWidth="1.6" /><path d="M-2.4 -4.6v-2M2.4 -4.6v-2M-2.4 4.6v2M2.4 4.6v2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></g>;
    })}
  </svg>
);

const Icon = ({ children, ...rest }: SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...rest}>{children}</svg>;
type IconProps = SVGProps<SVGSVGElement>;
/** A mouth mirror: a closer look. */
export const MirrorIcon = (p: IconProps) => <Icon {...p}><circle cx="15" cy="8.5" r="5.5" /><path d="M11 12.4 3.5 20M12.4 7.6a2.8 2.8 0 0 1 2.3-2" /></Icon>;
/** Three brackets on one wire: everything connected. */
export const BracesIcon = (p: IconProps) => <Icon {...p}><path d="M1.5 9.5Q12 17.5 22.5 9.5" /><rect x="8.6" y="9.7" width="6.8" height="6.8" rx="1.7" fill="currentColor" stroke="none" /><rect x="1.7" y="7.2" width="5.2" height="5.8" rx="1.5" fill="currentColor" stroke="none" transform="rotate(22 4.3 10)" /><rect x="17.1" y="7.2" width="5.2" height="5.8" rx="1.5" fill="currentColor" stroke="none" transform="rotate(-22 19.7 10)" /><path d="M10 7.8h.8M13.2 7.8h.8M10 18.4h.8M13.2 18.4h.8" strokeWidth="2.2" /></Icon>;
/** A clear aligner from above: kept in place, month after month. */
export const AlignerIcon = (p: IconProps) => <Icon {...p}><path d="M2.6 6.2C2.6 14.5 6.3 20 12 20s9.4-5.5 9.4-13.8c0-2.9-4.6-2.9-4.6 0C16.8 11.7 15 15 12 15s-4.8-3.3-4.8-8.8c0-2.9-4.6-2.9-4.6 0z" /><path d="M12 15v5M8.9 13.4 6.2 17M15.1 13.4l2.7 3.6M7.6 10.2l-4.2 1.4M16.4 10.2l4.2 1.4" strokeWidth="1.3" /></Icon>;
/** An implant with its crown: the finished visit. */
export const ImplantIcon = (p: IconProps) => <Icon {...p}><path d="M7.2 9.5C5.3 7 6 3.2 9 3.2c1.2 0 1.9.7 3 .7s1.8-.7 3-.7c3 0 3.7 3.8 1.8 6.3zM10 9.5v9.3l2 2.2 2-2.2V9.5M8.8 13l6.4-1M8.8 16.2l6.4-1" /></Icon>;

/** An implant in three parts. Each part drops into place as "built" goes from 0 to 3. */
export const ImplantBuild = ({ built, className }: { built: number; className?: string }) => {
  const part = (n: number) => cn('implant-part', built >= n && 'is-in');
  return (
    <svg viewBox="0 0 120 210" className={cn('implant-build', built === 3 && 'is-whole', className)} aria-hidden="true">
      <defs>
        <linearGradient id="ib-steel" x1="0" x2="1"><stop offset="0" stopColor="#8D9DA8" /><stop offset=".35" stopColor="#F5F8F9" /><stop offset=".7" stopColor="#B7C3CA" /><stop offset="1" stopColor="#6F818D" /></linearGradient>
        <linearGradient id="ib-gold" x1="0" x2="1"><stop offset="0" stopColor="#8C6F14" /><stop offset=".4" stopColor="#F6E3A1" /><stop offset="1" stopColor="#A8861B" /></linearGradient>
        <radialGradient id="ib-pearl" cx=".38" cy=".28" r=".9"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".6" stopColor="#F4EFE4" /><stop offset="1" stopColor="#CFC8B8" /></radialGradient>
      </defs>
      <g fill="none" stroke="#5B7088" strokeWidth="1.8" strokeDasharray="4 5"><path d={CROWN} /><path d={POST} /></g>
      <g className={part(1)}><path d={POST} fill="url(#ib-steel)" />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${39 + i * 1.5} ${126 + i * 11}L${81 - i * 1.5} ${120 + i * 11}`} stroke="#DCE5E9" strokeWidth="4.5" strokeLinecap="round" />)}{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${41 + i * 1.5} ${129.5 + i * 11}L${79 - i * 1.5} ${123.5 + i * 11}`} stroke="#6F818D" strokeWidth="1.6" strokeLinecap="round" />)}</g>
      <g className={part(2)}><path d="M42 108l5-9 3-22h20l3 22 5 9z" fill="url(#ib-gold)" /></g>
      <g className={part(3)}><path d={CROWN} fill="url(#ib-pearl)" /><path d="M42 27q6 13 18 12t18-12" fill="none" stroke="#D8D0BF" strokeWidth="2.2" strokeLinecap="round" /></g>
    </svg>
  );
};
const CROWN = 'M34 92C20 74 12 50 18 32 23 17 38 13 48 20c5 3.5 8 5 12 5s7-1.5 12-5c10-7 25-3 30 12 6 18-2 42-16 60-8 8-44 8-52 0z';
const POST = 'M42 110h36v10l-8 70q-2 12-10 12t-10-12l-8-70z';
