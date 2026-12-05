import { theme } from '@kit';

const { ink, cloud, sun } = theme.colors;
const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

function Note({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse
        cx="0"
        cy="0"
        rx="7"
        ry="5.5"
        transform="rotate(-20)"
        fill={cloud}
        {...line}
        strokeWidth="3"
      />
      <path
        d="M6 -2L6 -26L16 -20"
        fill="none"
        stroke={cloud}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/** One arm of the snowflake, drawn twice: a dark outline, then white on top. */
const ARM = 'M0 0L0 -40M0 -26L-10 -34M0 -26L10 -34M0 -14L-8 -21M0 -14L8 -21';

/** Freeze Dance (Lightning Freeze): music and lightning on one side, ice on the other. */
export function Tile() {
  const angles = [0, 60, 120, 180, 240, 300];
  return (
    <svg
      viewBox="0 0 280 200"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="280" height="200" fill="#2f6bff" />
      {/* The icy half */}
      <path
        d="M150 0L280 0L280 200L130 200L162 132L136 120L170 52L146 44Z"
        fill="#bfe9ff"
        {...line}
      />
      {/* Speed streaks */}
      <path
        d="M14 46L60 46M8 150L44 150M24 176L70 176"
        stroke={cloud}
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.5"
      />
      {/* A big lightning bolt */}
      <path d="M92 16L52 104L84 104L62 184L132 82L98 82L122 16Z" fill={sun} {...line} />
      <Note x={30} y={92} />
      <Note x={130} y={176} />
      {/* A snowflake */}
      <g transform="translate(214 98)">
        <g stroke={ink} strokeWidth="11" strokeLinecap="round" fill="none">
          {angles.map((angle) => (
            <path key={angle} d={ARM} transform={`rotate(${angle})`} />
          ))}
        </g>
        <g stroke={cloud} strokeWidth="5" strokeLinecap="round" fill="none">
          {angles.map((angle) => (
            <path key={angle} d={ARM} transform={`rotate(${angle})`} />
          ))}
        </g>
      </g>
    </svg>
  );
}
