import { theme } from '@kit';
import { HeroArt } from './Hero';

const { ink, cloud, coral } = theme.colors;
const teal = '#1fa3a3';
const cream = '#fff3df';
const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

/** English Words (Hello Hero): the hero waving, with a big speech bubble holding a cat and a ball. */
export function Tile() {
  return (
    <svg
      viewBox="0 0 280 200"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="280" height="200" fill={cream} />
      <path d="M-10 176 C80 168 200 168 290 176 L290 210 L-10 210 Z" fill={teal} {...line} />
      <g transform="translate(-6 30) scale(0.5)">
        <HeroArt pose="wave" />
      </g>
      {/* A speech bubble holding a cat and a ball */}
      <path
        d="M134 18 H250 Q270 18 270 38 V104 Q270 124 250 124 H162 L118 146 L140 124 H134 Q114 124 114 104 V38 Q114 18 134 18 Z"
        fill={cloud}
        {...line}
      />
      <g transform="translate(160 76)">
        <path d="M-24 -10L-20 -34L-6 -20Z" fill="#f6a04d" {...line} strokeWidth="4" />
        <path d="M24 -10L20 -34L6 -20Z" fill="#f6a04d" {...line} strokeWidth="4" />
        <circle cx="0" cy="0" r="25" fill="#f6a04d" {...line} strokeWidth="4" />
        <circle cx="-9" cy="-4" r="3.5" fill={ink} />
        <circle cx="9" cy="-4" r="3.5" fill={ink} />
        <path d="M-4 5L4 5L0 10Z" fill={coral} />
        <path
          d="M-14 8L-26 6M-14 12L-25 14M14 8L26 6M14 12L25 14"
          stroke={ink}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(228 80)">
        <circle cx="0" cy="0" r="23" fill={coral} {...line} strokeWidth="4" />
        <path
          d="M-22 -4C-8 4 8 4 22 -4"
          fill="none"
          stroke={cloud}
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
