import { theme } from '@kit';

const { ink, cloud, sun, coral, grass } = theme.colors;
const teal = '#1fa3a3';
const cream = '#fff3df';
const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

/** English Words (Hello Hero): a speech bubble with a cat and a ball, at a bright hero HQ. */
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
      {/* A round window onto green hills */}
      <circle cx="214" cy="78" r="52" fill="#9fdcf7" {...line} />
      <path
        d="M164 92C182 80 204 82 222 90C238 96 254 92 266 86L266 100A52 52 0 0 1 164 96Z"
        fill={grass}
      />
      <circle cx="214" cy="78" r="52" fill="none" {...line} />
      {/* The console along the bottom */}
      <path d="M-10 164L290 164L290 210L-10 210Z" fill={teal} {...line} />
      <circle cx="176" cy="182" r="9" fill={coral} {...line} strokeWidth="4" />
      <circle cx="206" cy="182" r="9" fill={sun} {...line} strokeWidth="4" />
      <circle cx="236" cy="182" r="9" fill={cloud} {...line} strokeWidth="4" />
      {/* A speech bubble holding a cat and a ball */}
      <path
        d="M36 26H150Q170 26 170 46V114Q170 134 150 134H82L56 158L60 134H36Q16 134 16 114V46Q16 26 36 26Z"
        fill={cloud}
        {...line}
      />
      <g transform="translate(62 82)">
        <path d="M-24 -10L-20 -34L-6 -20Z" fill="#f2a65a" {...line} strokeWidth="4" />
        <path d="M24 -10L20 -34L6 -20Z" fill="#f2a65a" {...line} strokeWidth="4" />
        <circle cx="0" cy="0" r="25" fill="#f2a65a" {...line} strokeWidth="4" />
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
      <g transform="translate(126 86)">
        <circle cx="0" cy="0" r="22" fill={coral} {...line} strokeWidth="4" />
        <path
          d="M-21 -4C-8 4 8 4 21 -4"
          fill="none"
          stroke={cloud}
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
