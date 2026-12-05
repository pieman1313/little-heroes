import { theme } from '@kit';

const { ink, cloud, sun, skyDeep, grass, stone, mint, coral, grape } = theme.colors;
const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;
const letter = {
  fill: 'none',
  stroke: ink,
  strokeWidth: 4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function Tower({ x, top }: { x: number; top: number }) {
  return (
    <g>
      <rect x={x - 16} y={top} width="32" height={150 - top} fill={stone} {...line} />
      <path
        d={`M${x - 21} ${top + 2}L${x} ${top - 30}L${x + 21} ${top + 2}Z`}
        fill={skyDeep}
        {...line}
      />
      <path d={`M${x} ${top - 30}L${x} ${top - 44}`} {...line} strokeWidth="3" />
      <path
        d={`M${x} ${top - 44}L${x + 14} ${top - 39}L${x} ${top - 34}Z`}
        fill={sun}
        {...line}
        strokeWidth="3"
      />
      <rect x={x - 5} y={top + 14} width="10" height="14" rx="5" fill={ink} />
    </g>
  );
}

/** Letters of My Name (Power Name): glowing letter stones on a golden sword, by a castle. */
export function Tile() {
  return (
    <svg
      viewBox="0 0 280 200"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="280" height="200" fill="#8fd5ff" />
      <path
        d="M0 150C70 132 140 140 200 146C240 150 262 142 280 138L280 200L0 200Z"
        fill={grass}
        {...line}
      />
      {/* A friendly castle */}
      <rect x="112" y="78" width="96" height="72" fill={stone} {...line} />
      <path
        d="M112 78L112 66L126 66L126 78M140 78L140 66L154 66L154 78M168 78L168 66L182 66L182 78M196 78L196 66L208 66L208 78"
        fill={stone}
        {...line}
      />
      <path d="M146 150L146 120A14 14 0 0 1 174 120L174 150Z" fill="#a0683f" {...line} />
      <Tower x={104} top={64} />
      <Tower x={216} top={58} />
      {/* The golden sword, with letter stones along its blade */}
      <g transform="translate(0 164)">
        <path d="M44 -12L236 -12L262 0L236 12L44 12Z" fill={sun} {...line} />
        <rect x="30" y="-24" width="14" height="48" rx="5" fill="#e0a72e" {...line} />
        <rect x="6" y="-7" width="26" height="14" rx="5" fill="#a0683f" {...line} />
        <circle cx="4" cy="0" r="8" fill={sun} {...line} />
        <circle cx="96" cy="0" r="17" fill={mint} {...line} />
        <circle cx="146" cy="0" r="17" fill={coral} {...line} />
        <circle cx="196" cy="0" r="17" fill={grape} {...line} />
        <path d="M89 9L96 -9L103 9M91.5 3L100.5 3" {...letter} />
        <circle cx="146" cy="0" r="8" {...letter} />
        <path d="M188 -8L204 -8M196 -8L196 9" {...letter} />
        <path
          d="M86 -9A13 13 0 0 1 94 -14"
          fill="none"
          stroke={cloud}
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.7"
        />
      </g>
    </svg>
  );
}
