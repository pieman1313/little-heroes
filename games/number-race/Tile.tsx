import { theme } from '@kit';

const { ink, cloud, sun, berry } = theme.colors;
const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

function Dots({ x, y, count }: { x: number; y: number; count: number }) {
  const spots =
    [
      [[0, 0]],
      [
        [-8, 0],
        [8, 0],
      ],
      [
        [-11, 0],
        [0, 0],
        [11, 0],
      ],
    ][count - 1] ?? [];
  return (
    <g>
      {spots.map(([dx = 0, dy = 0]) => (
        <circle key={`${dx}`} cx={x + dx} cy={y + dy} r="4.5" fill={cloud} />
      ))}
    </g>
  );
}

/** Number Race (Pizza Rooftop Race): a ninja kid hops along numbered rooftops to a pizza. */
export function Tile() {
  const roofs = [
    { x: 12, top: 146, color: '#5c6b8a' },
    { x: 70, top: 140, color: '#46546f' },
    { x: 128, top: 146, color: '#5c6b8a' },
    { x: 186, top: 136, color: '#46546f' },
  ];
  return (
    <svg
      viewBox="0 0 280 200"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="280" height="200" fill="#ffb35c" />
      <rect y="70" width="280" height="130" fill="#ff8a7a" />
      <circle cx="140" cy="112" r="46" fill={sun} />
      <path
        d="M0 132L0 96L22 96L22 84L44 84L44 104L64 104L64 78L90 78L90 110L118 110L118 92L150 92L150 102L176 102L176 74L204 74L204 98L232 98L232 86L258 86L258 104L280 104L280 132Z"
        fill="#7d5ab5"
      />
      {roofs.map((roof, i) => (
        <g key={roof.x}>
          <rect
            x={roof.x}
            y={roof.top}
            width="52"
            height={210 - roof.top}
            rx="6"
            fill={roof.color}
            {...line}
          />
          {i < 3 && <Dots x={roof.x + 26} y={roof.top + 22} count={i + 1} />}
        </g>
      ))}
      {/* The pizza on the last roof, steaming */}
      <path
        d="M232 92C228 84 236 80 232 72M246 90C242 82 250 78 246 70"
        fill="none"
        stroke={cloud}
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.8"
      />
      <circle cx="240" cy="116" r="26" fill="#e8a33c" {...line} />
      <circle cx="240" cy="116" r="18" fill="#ffd25e" />
      <circle cx="232" cy="110" r="4.5" fill="#d94a3a" />
      <circle cx="248" cy="112" r="4.5" fill="#d94a3a" />
      <circle cx="240" cy="124" r="4.5" fill="#d94a3a" />
      {/* The hop, from roof 1 to roof 2 */}
      <path
        d="M38 132Q66 70 96 118"
        fill="none"
        stroke={cloud}
        strokeWidth="4"
        strokeDasharray="2 9"
        strokeLinecap="round"
      />
      {/* A ninja kid: hood, mask and sash */}
      <g transform="translate(96 104)">
        <path d="M-15 14L-13 30L13 30L15 14Z" fill={sun} {...line} />
        <path d="M-15 18L15 18" stroke={berry} strokeWidth="6" />
        <circle cx="0" cy="0" r="20" fill={sun} {...line} />
        <path
          d="M-15 -4C-8 -9 8 -9 15 -4L14 8C6 5 -6 5 -14 8Z"
          fill="#f6cba4"
          {...line}
          strokeWidth="4"
        />
        <path d="M-15 -2C-8 -6 8 -6 15 -2L14.5 4C6 1 -6 1 -14.5 4Z" fill={berry} />
        <circle cx="-6" cy="1" r="2.4" fill={ink} />
        <circle cx="6" cy="1" r="2.4" fill={ink} />
      </g>
    </svg>
  );
}
