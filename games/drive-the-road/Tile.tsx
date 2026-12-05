import { theme } from '@kit';
import { CarArt } from './Car';

const { ink, sun } = theme.colors;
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
      {/* The hero's car, seen from above, headlights on */}
      <g transform="translate(140 122) scale(0.62)">
        <CarArt />
      </g>
    </svg>
  );
}
