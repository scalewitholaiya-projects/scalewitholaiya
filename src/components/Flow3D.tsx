'use client';

import dynamic from 'next/dynamic';
import { MARK } from '../../tools/free-tools/src/brand';
import { FLOWS, type FlowKind } from '@/content/flow';
import Scene3D, { type SceneProps } from './Scene3D';

const NAVY = '#0F1B2D', EMERALD = '#0E7C66', GOLD = '#C9A227', IVORY = '#FAF8F3', MIST = '#B9C4D0';

// The 3D part loads after the words, so the page still opens quickly on a phone.
const FlowScene = dynamic(() => import('./FlowScene'), { ssr: false });
const scenes = Object.fromEntries((Object.keys(FLOWS) as FlowKind[]).map((kind) => [kind, (props: SceneProps) => <FlowScene kind={kind} {...props} />])) as Record<FlowKind, (props: SceneProps) => JSX.Element>;

const Card = ({ x, y, words, fill, ink, turn }: { x: number; y: number; words: string; fill: string; ink: string; turn: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <rect x="-92" y="-31" width="184" height="62" rx="18" fill={fill} stroke={MIST} strokeWidth={fill === IVORY ? 1.5 : 0} />
    <text y="6" textAnchor="middle" fontSize={words.length > 16 ? 15 : 17} fontWeight="700" fill={ink}>{words}</text>
  </g>
);

/** The same piece as a still drawing: what people ask on one side, and what happens next on the other. */
const FlowDrawing = ({ kind }: { kind: FlowKind }) => {
  const { chats } = FLOWS[kind], bad = kind === 'audit';
  const [a, b, c] = [chats[0], chats[2], chats[5]];
  return (
    <svg viewBox="0 0 600 500" className="h-auto w-full" aria-hidden="true" fontFamily="inherit">
      <ellipse cx="300" cy="440" rx="190" ry="26" fill="none" stroke={GOLD} strokeOpacity="0.45" strokeWidth="2" />
      <ellipse cx="300" cy="240" rx="165" ry="62" fill="none" stroke={GOLD} strokeWidth="5" transform="rotate(-24 300 240)" />
      <ellipse cx="300" cy="240" rx="180" ry="70" fill="none" stroke={GOLD} strokeWidth="2.5" transform="rotate(32 300 240)" />
      <circle cx="300" cy="240" r="84" fill={EMERALD} />
      <g transform={`translate(${300 - 62} ${240 - 58}) scale(${124 / MARK.width})`}><path d={MARK.letter} fill={IVORY} fillRule="evenodd" /><path d={MARK.arrow} fill="#E0B93A" fillRule="evenodd" /></g>
      {[a, b, c].map(([asked, then], i) => (
        <g key={i}>
          <Card x={108} y={95 + i * 145} words={asked} fill={IVORY} ink={NAVY} turn={-3 + i * 2} />
          <Card x={492} y={95 + i * 145} words={then} fill={bad ? '#B4452F' : i === 2 ? GOLD : EMERALD} ink={bad || i < 2 ? IVORY : NAVY} turn={3 - i * 2} />
          <circle cx="222" cy={95 + i * 145 + 34} r="4" fill={MIST} />
        </g>
      ))}
    </svg>
  );
};

/** Chats flying through our system and coming out answered, in 3D. */
const Flow3D = ({ kind, className }: { kind: FlowKind; className?: string }) => <Scene3D Scene={scenes[kind]} flat={<FlowDrawing kind={kind} />} className={className} />;

export default Flow3D;
