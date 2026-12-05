import { theme } from '@kit';
import { CAR_COLORS, crescent } from './Car';

/**
 * Night City Drive: original sticker-style art drawn in code. A calm night city under a big moon,
 * glowing roads, and the hero's garage with a moon on its door. The car is in Car.tsx.
 */

const { ink, sun } = theme.colors;

export const NIGHT = '#141c45';
export const COLORS = {
  road: '#33429a',
  roadWaiting: '#29346f',
  roadEdge: '#0c1233',
  /** The soft blue light round the road he's driving. */
  glow: '#6f8dff',
  /** The warm light round a finished shape. */
  goldGlow: '#ffe27a',
  /** The soft light pulsing round the car while it waits for a finger. */
  halo: '#fff3b0',
  dashes: '#ffe9a0',
  gold: '#ffc93c',
  goldLight: '#ffe58a',
  garage: '#2a3a8f',
  door: '#4656c0',
  doorSlat: '#33419a',
  inside: '#ffe9a0',
} as const;

/** A five-pointed star of radius 16 around the origin. */
export const STAR =
  'M0 -16 L4.2 -5.8 L15.2 -4.9 L6.8 2.2 L9.4 12.9 L0 7.2 L-9.4 12.9 L-6.8 2.2 L-15.2 -4.9 L-4.2 -5.8 Z';

/** A direction chevron pointing right, around the origin. */
export const CHEVRON = 'M -8 -11 L 4 0 L -8 11';

/** Buildings as [left, width, height], standing on the bottom of a 1200 × 800 picture. */
const FAR: readonly [number, number, number][] = [
  [-20, 110, 190],
  [90, 70, 245],
  [160, 110, 175],
  [270, 60, 285],
  [330, 120, 215],
  [450, 80, 265],
  [530, 100, 185],
  [630, 70, 305],
  [700, 110, 225],
  [810, 90, 255],
  [900, 120, 195],
  [1020, 80, 275],
  [1100, 120, 205],
];
const NEAR: readonly [number, number, number][] = [
  [-10, 120, 140],
  [110, 80, 190],
  [190, 130, 120],
  [320, 90, 170],
  [410, 150, 110],
  [560, 100, 200],
  [660, 120, 140],
  [780, 90, 180],
  [870, 140, 120],
  [1010, 100, 165],
  [1110, 110, 135],
];

const skyline = (buildings: readonly [number, number, number][]) =>
  buildings.map(([x, w, h]) => `M ${x} 800 V ${800 - h} H ${x + w} V 800 Z`).join(' ');

/** Lit windows on the near buildings: a fixed, irregular pattern. */
const WINDOWS = NEAR.flatMap(([x, w, h], building) => {
  const lit: { x: number; y: number }[] = [];
  for (let row = 0; 20 + row * 30 < h - 20; row++) {
    for (let col = 0; 14 + col * 24 < w - 14; col++) {
      if ((building * 7 + row * 5 + col * 3) % 4 === 0) {
        lit.push({ x: x + 12 + col * 24, y: 800 - h + 20 + row * 30 });
      }
    }
  }
  return lit;
});

/** Twinkling stars in the sky, as [x, y, size]. */
const SPARKLES: readonly [number, number, number][] = [
  [90, 90, 7],
  [240, 60, 5],
  [380, 150, 6],
  [520, 70, 8],
  [660, 130, 5],
  [800, 55, 7],
  [905, 200, 5],
  [160, 230, 6],
  [460, 250, 5],
  [730, 260, 6],
  [1160, 300, 7],
  [330, 320, 5],
];

const sparkle = (s: number) => `M 0 ${-s} Q 0 0 ${s} 0 Q 0 0 0 ${s} Q 0 0 ${-s} 0 Q 0 0 0 ${-s} Z`;

/** The night city behind the roads: dark and calm, so the roads glow. */
export function City() {
  return (
    <svg
      className="dtr-city"
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <rect y="440" width="1200" height="360" fill="#18215a" />
      {SPARKLES.map(([x, y, s], i) => (
        <path
          key={i}
          className="dtr-twinkle"
          style={{ animationDelay: `${(i * 0.7) % 4}s` }}
          d={sparkle(s)}
          transform={`translate(${x} ${y})`}
          fill={CAR_COLORS.headlight}
        />
      ))}
      <circle cx="1030" cy="150" r="118" fill="#ffe27a" opacity="0.08" />
      <circle cx="1030" cy="150" r="74" fill="#ffe27a" stroke={ink} strokeWidth="5" />
      <circle cx="1006" cy="132" r="12" fill="#f2cf5b" />
      <circle cx="1052" cy="174" r="9" fill="#f2cf5b" />
      <circle cx="1048" cy="122" r="6" fill="#f2cf5b" />
      <path d={skyline(FAR)} fill="#1c2662" />
      <path d={skyline(NEAR)} fill="#10173a" />
      {WINDOWS.map(({ x, y }) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width="10"
          height="14"
          rx="2"
          fill={sun}
          opacity="0.6"
        />
      ))}
    </svg>
  );
}

const outline = { stroke: ink, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

/**
 * The hero's garage, 100 wide around the origin: a rounded building with a roll-up door that
 * carries a moon emblem. When the door is open, a photo (if the parent added one) shows inside.
 */
export function GarageArt({
  open,
  picture,
  clipId,
}: {
  open: boolean;
  picture?: string;
  clipId: string;
}) {
  return (
    <g className="dtr-garage" data-open={open}>
      <ellipse cx="0" cy="47" rx="54" ry="9" fill="#05081a" opacity="0.45" />
      <path
        d="M -46 45 L -46 -12 Q -46 -46 0 -46 Q 46 -46 46 -12 L 46 45 Z"
        fill={COLORS.garage}
        {...outline}
        strokeWidth="5"
      />
      <circle cx="0" cy="-29" r="7" fill={sun} {...outline} strokeWidth="3" />
      <clipPath id={clipId}>
        <rect x="-32" y="-14" width="64" height="56" rx="10" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect x="-32" y="-14" width="64" height="56" fill={COLORS.inside} />
        {picture && (
          <image
            href={picture}
            x="-28"
            y="-10"
            width="56"
            height="48"
            preserveAspectRatio="xMidYMid slice"
          />
        )}
        <g className="dtr-door">
          <rect x="-32" y="-14" width="64" height="56" fill={COLORS.door} />
          {[-2, 9, 20, 31].map((y) => (
            <path key={y} d={`M -32 ${y} L 32 ${y}`} stroke={COLORS.doorSlat} strokeWidth="3" />
          ))}
          <path d={crescent(0, 14, 12)} fill={sun} {...outline} strokeWidth="2.5" />
        </g>
      </g>
      <rect
        x="-32"
        y="-14"
        width="64"
        height="56"
        rx="10"
        fill="none"
        stroke={ink}
        strokeWidth="4"
      />
    </g>
  );
}

/** A star to collect on the road. */
export function StarArt() {
  return <path d={STAR} fill={sun} {...outline} strokeWidth="3" />;
}
