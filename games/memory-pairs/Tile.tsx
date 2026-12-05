import { theme } from '@kit';

const { ink, cloud, coral, sun, skyDeep, grass } = theme.colors;
const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

/** The team badge on every card back: a rounded shield with a star. */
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
      <path
        d="M0 -20C7 -15 14 -14 19 -14L19 0C19 11 11 18 0 23C-11 18 -19 11 -19 0L-19 -14C-14 -14 -7 -15 0 -20Z"
        fill={coral}
        {...line}
        strokeWidth="4"
      />
      <path
        d="M0 -10L3.2 -3.2L10.5 -2.6L5 2.2L6.6 9.4L0 5.6L-6.6 9.4L-5 2.2L-10.5 -2.6L-3.2 -3.2Z"
        fill={sun}
        stroke={ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </g>
  );
}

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
      <rect width="280" height="200" fill="#8fd6ff" />
      <circle cx="236" cy="38" r="20" fill={sun} {...line} />
      <path
        d="M0 160C60 146 120 152 170 162C210 170 250 158 280 152L280 200L0 200Z"
        fill={grass}
        {...line}
      />
      <CardBack x={78} y={108} angle={-14} />
      <CardBack x={202} y={108} angle={14} />
      {/* The face-up card: a hero friend with a mask */}
      <g transform="translate(140 98)">
        <rect x="-36" y="-48" width="72" height="96" rx="12" fill={cloud} {...line} />
        <circle cx="0" cy="-2" r="24" fill="#f6cba4" {...line} />
        <path
          d="M-24 -6C-22 -26 -4 -34 12 -28C20 -25 25 -18 25 -10C14 -18 -4 -18 -24 -6Z"
          fill="#6b4430"
          {...line}
          strokeWidth="4"
        />
        <path
          d="M-25 -4C-12 -12 12 -12 25 -4L24 8C12 2 -12 2 -24 8Z"
          fill={coral}
          {...line}
          strokeWidth="4"
        />
        <ellipse cx="-9" cy="1" rx="4.5" ry="5" fill={cloud} />
        <ellipse cx="9" cy="1" rx="4.5" ry="5" fill={cloud} />
        <circle cx="-8.5" cy="2" r="2.4" fill={ink} />
        <circle cx="9.5" cy="2" r="2.4" fill={ink} />
        <path
          d="M-8 12Q0 19 8 12"
          fill="none"
          stroke={ink}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M0 30L3 36L10 36.6L4.8 41L6.4 47.6L0 44L-6.4 47.6L-4.8 41L-10 36.6L-3 36Z"
          fill={sun}
          stroke={ink}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
