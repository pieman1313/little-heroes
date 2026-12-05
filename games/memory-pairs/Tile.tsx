import { theme } from '@kit';
import { TeamBadge } from './CardBack';
import { Hero } from './Hero';
import { HEROES, palette } from './heroes';

const { ink, cloud, paper, sun, skyDeep } = theme.colors;
const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

/** A face-down card: the team badge on every card back. */
function CardBack({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <rect x="-32" y="-43" width="64" height="86" rx="11" fill={skyDeep} {...line} />
      <rect
        x="-24"
        y="-35"
        width="48"
        height="70"
        rx="7"
        fill="none"
        stroke={cloud}
        strokeWidth="3"
        opacity="0.5"
      />
      <g transform="scale(0.72)">
        <TeamBadge />
      </g>
    </g>
  );
}

const STAR_HERO = HEROES[0];

/** Memory Pairs (Hero Friends): two face-down cards and one turned over to show a hero. */
export function Tile() {
  return (
    <svg
      viewBox="0 0 280 200"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="280" height="200" fill={palette.park} />
      <circle cx="236" cy="38" r="20" fill={sun} {...line} />
      <path
        d="M0 160C60 146 120 152 170 162C210 170 250 158 280 152L280 200L0 200Z"
        fill={palette.meadow}
        {...line}
      />
      <CardBack x={78} y={108} angle={-14} />
      <CardBack x={202} y={108} angle={14} />
      {/* The face-up card: a hero friend saying hi */}
      <g transform="translate(140 98)">
        <rect x="-38" y="-50" width="76" height="100" rx="12" fill={paper} {...line} />
        {STAR_HERO && (
          <>
            <circle cx="0" cy="-10" r="27" fill={STAR_HERO.suit} opacity="0.3" />
            <Hero look={STAR_HERO} x={-36} y={-46} width={72} height={90} />
          </>
        )}
      </g>
    </svg>
  );
}
