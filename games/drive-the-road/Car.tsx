import { theme } from '@kit';

/** The hero's car, shared by the game and its home-screen tile. */

const { ink, sun, sky, coral, orange } = theme.colors;

export const CAR_COLORS = {
  body: '#22307a',
  roof: '#2f45a8',
  stripe: '#3d54c4',
  headlight: '#fff3b0',
} as const;

/**
 * A crescent moon, open to the right, inside a circle of radius `r` around (cx, cy): two arcs
 * between tips on the outer circle.
 */
export function crescent(cx: number, cy: number, r: number): string {
  const tipX = cx + 0.35 * r;
  const top = cy - 0.94 * r;
  const bottom = cy + 0.94 * r;
  return `M ${tipX} ${top} A ${r} ${r} 0 1 0 ${tipX} ${bottom} A ${r} ${r} 0 0 1 ${tipX} ${top} Z`;
}

const outline = { stroke: ink, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

const WHEELS: readonly [number, number][] = [
  [-27, -24],
  [27, -24],
  [-27, 24],
  [27, 24],
];

const CORNERS: readonly [number, number][] = [
  [-45, -21],
  [-45, 21],
  [44, -23],
  [44, 23],
];

/**
 * The hero's car seen from above, facing right, 100 long and 56 wide around the origin: low and
 * rounded, midnight blue, a yellow moon on the hood and big round headlights.
 */
export function CarArt({ beams = true, hazards = false }: { beams?: boolean; hazards?: boolean }) {
  return (
    <g>
      {beams && (
        <path
          d="M 44 -18 L 118 -44 L 118 44 L 44 18 Z"
          fill={CAR_COLORS.headlight}
          opacity="0.26"
        />
      )}
      <ellipse cx="4" cy="7" rx="52" ry="28" fill="#05081a" opacity="0.4" />
      {WHEELS.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x - 11}
          y={y - 6}
          width="22"
          height="12"
          rx="5"
          fill="#0b1029"
          {...outline}
          strokeWidth="3"
        />
      ))}
      <path
        d="M -40 -24 Q -50 -24 -50 -14 L -50 14 Q -50 24 -40 24 L 26 24 Q 50 23 50 8 L 50 -8 Q 50 -23 26 -24 Z"
        fill={CAR_COLORS.body}
        {...outline}
        strokeWidth="4.5"
      />
      <path
        d="M -40 -16 L 22 -17"
        stroke={CAR_COLORS.stripe}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M -26 -16 Q -31 -16 -31 -11 L -31 11 Q -31 16 -26 16 L 8 15 Q 15 14 15 8 L 15 -8 Q 15 -14 8 -15 Z"
        fill={CAR_COLORS.roof}
        {...outline}
        strokeWidth="3.5"
      />
      <path d="M 6 -13 Q 16 0 6 13 L 0 12 Q 6 0 0 -12 Z" fill={sky} {...outline} strokeWidth="3" />
      <path d="M -24 -11 Q -28 0 -24 11 L -20 10 Q -23 0 -20 -10 Z" fill={sky} opacity="0.8" />
      <path d={crescent(31, 0, 8.5)} fill={sun} {...outline} strokeWidth="2" />
      <circle cx="44" cy="-15" r="5.5" fill={CAR_COLORS.headlight} {...outline} strokeWidth="2.5" />
      <circle cx="44" cy="15" r="5.5" fill={CAR_COLORS.headlight} {...outline} strokeWidth="2.5" />
      <rect x="-52" y="-19" width="5" height="9" rx="2" fill={coral} />
      <rect x="-52" y="10" width="5" height="9" rx="2" fill={coral} />
      {hazards && (
        <g className="dtr-hazards">
          {CORNERS.map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r="17" fill={orange} opacity="0.4" />
              <circle cx={x} cy={y} r="9" fill={orange} {...outline} strokeWidth="2.5" />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}
