// Hello Hero's world: a round, bright hero headquarters with a big window over green hills,
// and the buttons on the child's screens. Nothing in the background is a word (no sun,
// clouds, stars or trees).
import { useId } from 'react';
import { theme } from '@kit';

const INK = theme.colors.ink;

export const WORLD = {
  teal: '#1fa3a3',
  tealDark: '#137a7a',
  tealLight: '#d3f0ec',
  coral: theme.colors.coral,
  cream: '#fff3df',
  creamDark: '#f6e2c4',
  gold: '#ffc83d',
  sky: '#c6ecf8',
  hill: '#93d06c',
  hillDark: '#6fbc51',
  mint: theme.colors.mint,
};

const o = { stroke: INK, strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

/** The control room, drawn to cover the whole screen. */
export function HQ() {
  const clip = useId();
  const rivets = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2);
  return (
    <svg
      className="ew-hq"
      viewBox="0 0 1366 1024"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="1366" height="1024" fill={WORLD.cream} />
      {/* The curved wall of a round room. */}
      {[120, 330, 560, 1300].map((x, i) => (
        <path
          key={x}
          d={`M${x} 90 C${x + (i < 2 ? -30 : 30)} 400 ${x + (i < 2 ? -30 : 30)} 640 ${x} 900`}
          fill="none"
          stroke={WORLD.creamDark}
          strokeWidth={10}
        />
      ))}
      <path d="M0 0 H1366 V64 C1000 104 366 104 0 64 Z" fill={WORLD.teal} />
      <path d="M0 64 C366 104 1000 104 1366 64" fill="none" stroke={INK} strokeWidth={5} />
      {[180, 480, 880, 1180].map((x) => (
        <rect key={x} x={x} y={24} width={110} height={26} rx={13} fill="#fff8ec" opacity={0.85} />
      ))}
      {/* The hero's alcove and the platform she stands on. */}
      <path
        d="M36 1024 V300 C36 196 118 140 210 140 C302 140 384 196 384 300 V1024 Z"
        fill={WORLD.tealLight}
      />
      <ellipse cx="210" cy="880" rx="160" ry="30" fill={WORLD.teal} opacity={0.35} />
      {/* The big round window over soft green hills. */}
      <clipPath id={clip}>
        <circle cx="930" cy="420" r="300" />
      </clipPath>
      <circle cx="930" cy="420" r="300" fill={WORLD.sky} />
      <g clipPath={`url(#${clip})`}>
        <path
          d="M600 560 C700 470 820 486 930 548 C1040 610 1160 520 1280 560 V760 H600 Z"
          fill={WORLD.hill}
        />
        <path
          d="M600 640 C760 570 900 610 1010 658 C1110 700 1200 650 1280 668 V760 H600 Z"
          fill={WORLD.hillDark}
        />
      </g>
      <circle cx="930" cy="420" r="300" fill="none" stroke={INK} strokeWidth={46} />
      <circle cx="930" cy="420" r="300" fill="none" stroke={WORLD.teal} strokeWidth={34} />
      {rivets.map((a) => (
        <circle
          key={a}
          cx={930 + Math.cos(a) * 300}
          cy={420 + Math.sin(a) * 300}
          r={5}
          fill={WORLD.tealDark}
        />
      ))}
      {/* The console along the bottom: chunky buttons and a little radar. */}
      <path d="M0 892 C300 862 1066 862 1366 892 V1024 H0 Z" fill={WORLD.teal} {...o} />
      {[
        [470, WORLD.coral],
        [530, WORLD.gold],
        [590, '#fff8ec'],
        [650, WORLD.mint],
      ].map(([x, fill]) => (
        <circle
          key={String(x)}
          cx={Number(x)}
          cy={958}
          r={20}
          fill={String(fill)}
          {...o}
          strokeWidth={4}
        />
      ))}
      <circle cx="1240" cy="952" r="54" fill={WORLD.tealDark} {...o} />
      <circle
        cx="1240"
        cy="952"
        r="34"
        fill="none"
        stroke="#7fe0c8"
        strokeWidth={3}
        opacity={0.7}
      />
      <circle
        cx="1240"
        cy="952"
        r="16"
        fill="none"
        stroke="#7fe0c8"
        strokeWidth={3}
        opacity={0.7}
      />
      <path d="M1240 952 L1282 928" stroke="#7fe0c8" strokeWidth={5} strokeLinecap="round" />
      <circle cx="1262" cy="976" r="6" fill="#ffe27a" />
    </svg>
  );
}

/** The big round play button's face, in a 100 × 100 box. */
export function PlayIcon() {
  return (
    <g>
      <circle cx="50" cy="50" r="44" fill={WORLD.coral} {...o} />
      <path d="M41 30 L72 50 L41 70 Z" fill="#fff8ec" {...o} strokeWidth={4} />
      <path
        d="M22 40 C26 28 36 18 50 15"
        fill="none"
        stroke="#ffffff"
        strokeWidth={5}
        strokeLinecap="round"
        opacity={0.5}
      />
    </g>
  );
}

/** The Word Book on its stand: a book with a star on it, in a 100 × 100 box. */
export function BookIcon() {
  return (
    <g>
      <path d="M38 78 L62 78 L70 96 L30 96 Z" fill={WORLD.tealDark} {...o} strokeWidth={4} />
      <path
        d="M22 12 L74 12 C79 12 82 15 82 20 L82 74 C82 79 79 82 74 82 L22 82 Z"
        fill="#fff8ec"
        {...o}
        strokeWidth={4}
      />
      <path
        d="M18 8 L70 8 C75 8 78 11 78 16 L78 72 C78 77 75 80 70 80 L18 80 C15 80 14 78 14 76 L14 12 C14 10 15 8 18 8 Z"
        fill={WORLD.teal}
        {...o}
        strokeWidth={4}
      />
      <path d="M24 8 L24 80" stroke={INK} strokeWidth={4} />
      <path
        d="M51 22 L56 34 L69 35 L59 43 L62 56 L51 49 L40 56 L43 43 L33 35 L46 34 Z"
        fill={WORLD.gold}
        {...o}
        strokeWidth={3.5}
      />
    </g>
  );
}

/** The ear button's face: an ear with sound waves; a crossed-out speaker when the volume is 0. */
export function EarIcon({ muted }: { muted: boolean }) {
  return (
    <g>
      <circle cx="50" cy="50" r="44" fill="#fff8ec" {...o} />
      <path
        d="M30 44 C30 28 42 20 52 20 C64 20 72 30 72 42 C72 52 64 56 62 64 C60 72 56 80 46 80 C38 80 34 74 34 70"
        fill="#e9b58f"
        {...o}
      />
      <path
        d="M44 44 C44 36 50 32 56 34 C62 36 62 44 56 50 C52 54 52 58 54 60"
        fill="none"
        {...o}
        strokeWidth={4}
      />
      <path
        d="M78 36 C83 42 83 54 78 60"
        fill="none"
        stroke={WORLD.teal}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d="M86 28 C94 40 94 56 86 68"
        fill="none"
        stroke={WORLD.teal}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {muted && (
        <g data-testid="muted">
          <circle cx="78" cy="80" r="17" fill="#ffffff" {...o} strokeWidth={4} />
          <path d="M68 76 L73 76 L80 70 L80 90 L73 84 L68 84 Z" fill={INK} />
          <path d="M66 92 L92 68" stroke={WORLD.coral} strokeWidth={5} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

/** Back to the first screen: a round button with a turning-back arrow, in a 100 × 100 box. */
export function BackIcon() {
  return (
    <g>
      <circle cx="50" cy="50" r="44" fill={WORLD.mint} {...o} />
      <path
        d="M38 36 L64 36 C74 36 80 44 80 52 C80 60 74 68 64 68 L40 68"
        fill="none"
        stroke="#fff8ec"
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M40 22 L22 36 L40 50 Z"
        fill="#fff8ec"
        stroke="#fff8ec"
        strokeWidth={5}
        strokeLinejoin="round"
      />
    </g>
  );
}

/** A page-turning arrow, in a 100 × 100 box. */
export function ArrowIcon({ direction }: { direction: 'left' | 'right' }) {
  return (
    <g transform={direction === 'left' ? 'translate(100 0) scale(-1 1)' : undefined}>
      <circle cx="50" cy="50" r="44" fill={WORLD.gold} {...o} />
      <path d="M38 26 L70 50 L38 74 Z" fill="#fff8ec" {...o} strokeWidth={4} />
    </g>
  );
}

/** A small gold star, for a word he knows. */
export function GoldStar() {
  return (
    <path
      d="M50 6 L62 36 L94 38 L69 58 L77 90 L50 72 L23 90 L31 58 L6 38 L38 36 Z"
      fill={WORLD.gold}
      {...o}
    />
  );
}
