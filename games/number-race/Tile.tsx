import { theme } from '@kit';
import { NinjaFigure, Pips, PizzaShape, WORLD } from './figures';

const { ink } = theme.colors;
const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

const ROOFS = [
  { x: 14, color: WORLD.roofA },
  { x: 72, color: WORLD.roofB },
  { x: 130, color: WORLD.roofA },
  { x: 188, color: WORLD.roofB },
];
const ROOF_TOP = 140;

/**
 * Number Race (Pizza Rooftop Race): a ninja kid hops along a row of rooftops, marked one, two
 * and three dots, toward a giant pizza at sunset.
 */
export function Tile() {
  return (
    <svg
      viewBox="0 0 280 200"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="280" height="200" fill={WORLD.skyTop} />
      <rect y="58" width="280" height="142" fill={WORLD.skyMid} />
      <rect y="88" width="280" height="112" fill={WORLD.skyLow} />
      <circle cx="140" cy="112" r="44" fill={theme.colors.sun} />
      <path
        d="M0 140L0 98L22 98L22 86L44 86L44 106L64 106L64 80L90 80L90 112L118 112L118 94L150 94L150 104L176 104L176 76L204 76L204 100L232 100L232 88L258 88L258 106L280 106L280 140Z"
        fill={WORLD.skyline}
      />
      {ROOFS.map((roof, i) => (
        <g key={roof.x}>
          <rect x={roof.x} y={ROOF_TOP} width="52" height="80" rx="6" fill={roof.color} {...line} />
          <rect
            x={roof.x - 4}
            y={ROOF_TOP - 6}
            width="60"
            height="12"
            rx="5"
            fill={WORLD.ledgeA}
            {...line}
            strokeWidth={4}
          />
          {i < 3 && (
            <Pips
              count={i + 1}
              x={roof.x + 26}
              y={ROOF_TOP + 30}
              step={9}
              r={4.5}
              color={WORLD.numeral}
            />
          )}
        </g>
      ))}
      {/* The giant pizza on the last roof */}
      <g transform="translate(184 92) scale(0.48)">
        <PizzaShape />
      </g>
      {/* The hop from roof 1 to roof 2 */}
      <path
        d="M40 128Q68 66 98 118"
        fill="none"
        stroke={theme.colors.cloud}
        strokeWidth="4"
        strokeDasharray="2 9"
        strokeLinecap="round"
      />
      <g transform="translate(76 56) scale(0.5)">
        <NinjaFigure ninja="green" pose="hop" />
      </g>
    </svg>
  );
}
