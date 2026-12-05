// The hero of Hello Hero: an original grown-up hero in a teal suit, a coral cape, a mask and
// a headset microphone, with a speech bubble on her chest. She has no name.
import { theme } from '@kit';
import type { CSSProperties } from 'react';
import { HERO_VIEW } from './layout';

export type Pose = 'stand' | 'wave' | 'ask' | 'point' | 'cheer' | 'thumbs';
type Hand = 'fist' | 'open' | 'point' | 'thumb';

const INK = theme.colors.ink;
export const HERO_COLORS = {
  suit: '#1fa3a3',
  suitDark: '#137a7a',
  cape: theme.colors.coral,
  skin: '#e9b58f',
  hair: '#4a2f23',
  glove: '#fff8ec',
  gold: '#ffc83d',
};
const C = HERO_COLORS;
const o = {
  stroke: INK,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

/** Arm angles (degrees from hanging straight down) and hands, for each pose. */
const POSES: Record<Pose, { left: [number, Hand]; right: [number, Hand] }> = {
  stand: { left: [14, 'fist'], right: [-14, 'fist'] },
  wave: { left: [150, 'open'], right: [-14, 'fist'] },
  ask: { left: [165, 'open'], right: [-14, 'fist'] },
  point: { left: [14, 'fist'], right: [-96, 'point'] },
  cheer: { left: [145, 'open'], right: [-145, 'open'] },
  thumbs: { left: [14, 'fist'], right: [-145, 'thumb'] },
};

function HandShape({ hand }: { hand: Hand }) {
  return (
    <g>
      {hand === 'open' && (
        <path
          d="M-12 76 L-14 96 M-4 80 L-5 100 M4 80 L5 100 M12 76 L14 96"
          stroke={INK}
          strokeWidth={13}
          strokeLinecap="round"
        />
      )}
      {hand === 'open' && (
        <path
          d="M-12 76 L-14 96 M-4 80 L-5 100 M4 80 L5 100 M12 76 L14 96"
          stroke={C.glove}
          strokeWidth={5}
          strokeLinecap="round"
        />
      )}
      {(hand === 'point' || hand === 'thumb') && (
        <>
          <path d="M0 80 L0 104" stroke={INK} strokeWidth={15} strokeLinecap="round" />
          <path d="M0 80 L0 104" stroke={C.glove} strokeWidth={6} strokeLinecap="round" />
        </>
      )}
      <circle cx={0} cy={74} r={hand === 'open' ? 15 : 16} fill={C.glove} {...o} />
    </g>
  );
}

function Arm({ x, angle, hand, wave }: { x: number; angle: number; hand: Hand; wave?: boolean }) {
  return (
    <g transform={`translate(${x} 160) rotate(${angle})`}>
      <g className={wave ? 'ew-hero__wave' : undefined}>
        <path d="M0 0 L0 60" stroke={INK} strokeWidth={36} strokeLinecap="round" />
        <path d="M0 0 L0 60" stroke={C.suit} strokeWidth={25} strokeLinecap="round" />
        <path d="M0 52 L0 60" stroke={C.cape} strokeWidth={25} />
        <HandShape hand={hand} />
      </g>
    </g>
  );
}

/** The hero drawing as an SVG group, in a 240 × 340 box. */
export function HeroArt({ pose }: { pose: Pose }) {
  const { left, right } = POSES[pose];
  return (
    <g>
      <ellipse cx="120" cy="326" rx="78" ry="10" fill={INK} opacity={0.14} />
      {/* The cape, one simple shape behind her. */}
      <path
        d="M86 148 L154 148 C176 196 190 250 196 304 C176 296 160 306 142 300 L98 300 C80 306 64 296 44 304 C50 250 64 196 86 148 Z"
        fill={C.cape}
        {...o}
      />
      <Arm x={84} angle={left[0]} hand={left[1]} wave={pose === 'wave'} />
      <Arm x={156} angle={right[0]} hand={right[1]} />
      {/* Legs and boots. */}
      <rect x="95" y="236" width="24" height="76" rx="10" fill={C.suit} {...o} />
      <rect x="121" y="236" width="24" height="76" rx="10" fill={C.suit} {...o} />
      <path
        d="M90 298 L120 298 L120 318 L86 318 C86 306 88 300 90 298 Z"
        fill={C.suitDark}
        {...o}
      />
      <path
        d="M150 298 L120 298 L120 318 L154 318 C154 306 152 300 150 298 Z"
        fill={C.suitDark}
        {...o}
      />
      {/* The suit, belt and speech-bubble emblem. */}
      <path
        d="M84 154 C84 146 92 142 100 142 L140 142 C148 142 156 146 156 154 L152 246 L88 246 Z"
        fill={C.suit}
        {...o}
      />
      <rect x="86" y="232" width="68" height="16" rx="5" fill={C.gold} {...o} strokeWidth={4} />
      <rect
        x="112"
        y="232"
        width="16"
        height="16"
        rx="4"
        fill={C.suitDark}
        {...o}
        strokeWidth={4}
      />
      <path
        d="M104 170 L136 170 C142 170 146 174 146 180 L146 196 C146 202 142 206 136 206 L118 206 L108 216 L110 206 L104 206 C98 206 94 202 94 196 L94 180 C94 174 98 170 104 170 Z"
        fill="#fff8ec"
        {...o}
        strokeWidth={4}
      />
      <circle cx="108" cy="188" r="3.6" fill={C.cape} />
      <circle cx="120" cy="188" r="3.6" fill={C.cape} />
      <circle cx="132" cy="188" r="3.6" fill={C.cape} />
      <rect x="108" y="128" width="24" height="20" fill={C.skin} {...o} strokeWidth={4} />
      {/* Hair: a bun on top and a fringe. */}
      <circle cx="120" cy="34" r="21" fill={C.hair} {...o} />
      <circle cx="120" cy="90" r="60" fill={C.hair} {...o} />
      <circle cx="120" cy="94" r="51" fill={C.skin} {...o} />
      <path
        d="M70 84 C72 52 98 36 124 38 C150 40 170 58 170 84 C152 70 128 62 104 64 C90 66 78 72 70 84 Z"
        fill={C.hair}
        {...o}
        strokeWidth={4}
      />
      {/* The mask across her eyes. */}
      <path
        d="M74 92 C74 78 92 74 104 78 C112 80 116 84 120 84 C124 84 128 80 136 78 C148 74 166 78 166 92 C166 104 152 110 140 106 C130 103 126 98 120 98 C114 98 110 103 100 106 C88 110 74 104 74 92 Z"
        fill={C.suitDark}
        {...o}
        strokeWidth={4}
      />
      <g className="ew-hero__eyes">
        <ellipse cx="100" cy="92" rx="11" ry="9" fill="#ffffff" />
        <ellipse cx="140" cy="92" rx="11" ry="9" fill="#ffffff" />
        <circle cx="102" cy="93" r="5.4" fill={INK} />
        <circle cx="142" cy="93" r="5.4" fill={INK} />
        <circle cx="104" cy="91" r="1.8" fill="#ffffff" />
        <circle cx="144" cy="91" r="1.8" fill="#ffffff" />
      </g>
      <path
        d="M118 104 Q121 110 124 104"
        fill="none"
        stroke={INK}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx="90" cy="114" r="7" fill="#ff8f8f" opacity={0.45} />
      <circle cx="150" cy="114" r="7" fill="#ff8f8f" opacity={0.45} />
      <path
        className="ew-hero__smile"
        d="M106 118 Q121 131 136 118"
        fill="none"
        stroke={INK}
        strokeWidth={4.5}
        strokeLinecap="round"
      />
      <g className="ew-hero__open">
        <path d="M107 116 Q121 140 135 116 Z" fill="#a83a48" {...o} strokeWidth={4} />
        <path d="M113 126 Q121 122 129 126 Q121 134 113 126 Z" fill="#ff8f8f" />
      </g>
      {/* The headset: band, ear pieces and the microphone by her mouth. */}
      <path
        d="M66 96 C62 50 88 26 120 26 C152 26 178 50 174 96"
        fill="none"
        stroke={INK}
        strokeWidth={10}
        strokeLinecap="round"
      />
      <path
        d="M66 96 C62 50 88 26 120 26 C152 26 178 50 174 96"
        fill="none"
        stroke={C.suitDark}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <rect x="168" y="80" width="16" height="30" rx="7" fill={C.cape} {...o} strokeWidth={4} />
      <path
        d="M66 104 C70 124 84 128 100 124"
        fill="none"
        stroke={INK}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <circle cx="102" cy="124" r="6" fill={INK} />
      <rect x="56" y="80" width="16" height="30" rx="7" fill={C.cape} {...o} strokeWidth={4} />
    </g>
  );
}

export interface HeroProps {
  pose: Pose;
  talking: boolean;
  className?: string;
  style?: CSSProperties;
}

/** The hero as her own picture; her mouth moves while she talks. */
export function Hero({ pose, talking, className, style }: HeroProps) {
  return (
    <svg
      className={className ? `ew-hero ${className}` : 'ew-hero'}
      viewBox={`0 0 ${HERO_VIEW.w} ${HERO_VIEW.h}`}
      data-talking={talking}
      data-pose={pose}
      style={style}
      aria-hidden="true"
    >
      <HeroArt pose={pose} />
    </svg>
  );
}
