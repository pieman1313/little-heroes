import { theme } from '@kit';

const { ink, sun, sky } = theme.colors;
const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

const ROAD = 'M-10 176C60 176 70 122 140 122C206 122 214 160 290 154';

/** Drive the Road (Night City Drive): a sleek car on a glowing road under a big moon. */
export function Tile() {
  const windows = [
    [14, 108],
    [30, 120],
    [62, 98],
    [74, 112],
    [118, 104],
    [186, 96],
    [200, 110],
    [238, 114],
    [254, 100],
  ] as const;
  return (
    <svg
      viewBox="0 0 280 200"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="280" height="200" fill="#1f2a5c" />
      <circle cx="220" cy="46" r="28" fill="#ffe27a" {...line} />
      <circle cx="210" cy="40" r="5" fill="#f2cf5b" />
      <circle cx="228" cy="56" r="4" fill="#f2cf5b" />
      <path
        d="M0 150L0 100L24 100L24 112L52 112L52 88L84 88L84 116L110 116L110 96L132 96L132 128L172 128L172 86L214 86L214 104L232 104L232 92L268 92L268 112L280 112L280 150Z"
        fill="#141b3d"
      />
      {windows.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="6" height="7" rx="1" fill={sun} opacity="0.85" />
      ))}
      {/* The road glows, with a dashed center line */}
      <path
        d={ROAD}
        fill="none"
        stroke="#ffd84a"
        strokeWidth="44"
        opacity="0.25"
        strokeLinecap="round"
      />
      <path d={ROAD} fill="none" stroke={ink} strokeWidth="34" strokeLinecap="round" />
      <path d={ROAD} fill="none" stroke="#3b4a8f" strokeWidth="26" strokeLinecap="round" />
      <path d={ROAD} fill="none" stroke="#ffd84a" strokeWidth="3" strokeDasharray="10 10" />
      {/* The car, seen from above, headlights on */}
      <g transform="translate(140 122)">
        <path d="M30 -8L74 -22L74 22L30 8Z" fill="#fff3b0" opacity="0.45" />
        <rect x="-32" y="-15" width="64" height="30" rx="13" fill="#2f45a8" {...line} />
        <path d="M2 -11Q14 0 2 11L-8 11Q-2 0 -8 -11Z" fill={sky} {...line} strokeWidth="3.5" />
        <path d="M-18 -6A7 7 0 1 0 -18 6A5.5 5.5 0 1 1 -18 -6Z" fill={sun} />
        <circle cx="29" cy="-9" r="4" fill="#fff3b0" stroke={ink} strokeWidth="2.5" />
        <circle cx="29" cy="9" r="4" fill="#fff3b0" stroke={ink} strokeWidth="2.5" />
      </g>
    </svg>
  );
}
