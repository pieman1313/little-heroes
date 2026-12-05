import { theme } from '@kit';
import type { NinjaId } from './race';

// The drawings the home-screen tile shares with the game: the ninja kids, the pizza, dice pips
// and the world's palette. Kept apart from art.tsx so the tile, which loads with the home
// screen, doesn't bring the rest of the game's art with it.

const { ink, cloud } = theme.colors;
export const line = {
  stroke: ink,
  strokeWidth: 4.5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

/** The world's palette, on top of the kit's theme. */
export const WORLD = {
  skyTop: '#ffbf69',
  skyMid: '#ffa15e',
  skyLow: '#ff8b78',
  sunGlow: '#ffe08a',
  cloud: '#ffe2b8',
  skylineFar: '#ab86dd',
  skyline: '#7d5ab5',
  window: '#ffd27a',
  roofA: '#5c6b8a',
  roofB: '#48566f',
  ledgeA: '#8592ad',
  ledgeB: '#717f9b',
  platform: '#b8644a',
  platformLedge: '#d98262',
  numeral: theme.colors.paper,
  crust: '#e9a443',
  crustDark: '#c2762f',
  cheese: '#ffd25e',
  pepperoni: '#d9483b',
  basil: '#4caf50',
};

export type Pose = 'idle' | 'hop' | 'win' | 'munch';
type EmblemShape = 'star' | 'moon' | 'heart' | 'flower' | 'gear';

interface NinjaLook {
  hood: string;
  dark: string;
  skin: string;
  sash: string;
  emblem: EmblemShape;
  emblemColor: string;
}

/** Hood colors that are not the blue/red/orange/purple set, and a different emblem each. */
export const NINJA_LOOKS: Record<NinjaId, NinjaLook> = {
  green: {
    hood: '#5dc25b',
    dark: '#3b8f43',
    skin: '#f3c9a1',
    sash: theme.colors.sun,
    emblem: 'star',
    emblemColor: '#ffb703',
  },
  yellow: {
    hood: '#ffd23f',
    dark: '#d19a12',
    skin: '#8a5a3c',
    sash: theme.colors.grape,
    emblem: 'moon',
    emblemColor: '#7a5af0',
  },
  pink: {
    hood: '#f070ad',
    dark: '#c44786',
    skin: '#c98d63',
    sash: theme.colors.sky,
    emblem: 'heart',
    emblemColor: '#ff4f81',
  },
  teal: {
    hood: '#2dbfca',
    dark: '#178f9a',
    skin: '#5f3b28',
    sash: theme.colors.orange,
    emblem: 'flower',
    emblemColor: '#ff9f43',
  },
};

function star(x: number, y: number, outer: number, inner: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outer : inner;
    return `${(x + r * Math.cos(angle)).toFixed(1)},${(y + r * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');
}

/** A chest badge: a white disc with a shape, so ninjas differ by more than color. */
export function Emblem({
  shape,
  color,
  x,
  y,
}: {
  shape: EmblemShape;
  color: string;
  x: number;
  y: number;
}) {
  const outline = { stroke: ink, strokeWidth: 1.6, strokeLinejoin: 'round' } as const;
  let mark;
  switch (shape) {
    case 'star':
      mark = <polygon points={star(x, y, 7.6, 3.3)} fill={color} {...outline} />;
      break;
    case 'heart':
      mark = (
        <path
          d={`M${x} ${y + 6.5}C${x - 10} ${y} ${x - 6} ${y - 8} ${x} ${y - 3.2}C${x + 6} ${y - 8} ${x + 10} ${y} ${x} ${y + 6.5}Z`}
          fill={color}
          {...outline}
        />
      );
      break;
    case 'moon':
      mark = (
        <>
          <circle cx={x - 0.5} cy={y} r={7} fill={color} {...outline} />
          <circle cx={x + 3.4} cy={y - 2.2} r={5.6} fill={cloud} />
        </>
      );
      break;
    case 'flower':
      mark = (
        <>
          {[0, 1, 2, 3, 4].map((i) => {
            const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
            return (
              <circle
                key={i}
                cx={x + 4.3 * Math.cos(a)}
                cy={y + 4.3 * Math.sin(a)}
                r={3.4}
                fill={color}
                {...outline}
              />
            );
          })}
          <circle cx={x} cy={y} r={2.8} fill={theme.colors.sun} {...outline} strokeWidth={1.2} />
        </>
      );
      break;
    case 'gear':
      mark = (
        <>
          <circle
            cx={x}
            cy={y}
            r={5.4}
            fill={color}
            stroke={color}
            strokeWidth={3.6}
            strokeDasharray="2.6 1.9"
          />
          <circle cx={x} cy={y} r={2.2} fill={cloud} />
        </>
      );
      break;
  }
  return (
    <g>
      <circle cx={x} cy={y} r={10.5} fill={cloud} />
      {mark}
      <circle cx={x} cy={y} r={10.5} fill="none" stroke={ink} strokeWidth={3} />
    </g>
  );
}

/** Arms as outlined capsules: down, up (hop and win) or one holding a slice (munch). */
export function Arms({ color, hand, pose }: { color: string; hand: string; pose: Pose }) {
  const paths =
    pose === 'hop' || pose === 'win'
      ? ['M41 80 Q29 70 26 57', 'M79 80 Q91 70 94 57']
      : pose === 'munch'
        ? ['M41 82 Q30 92 30 104', 'M79 82 Q93 80 90 66']
        : ['M41 82 Q30 92 30 104', 'M79 82 Q90 92 90 104'];
  const ends =
    pose === 'hop' || pose === 'win'
      ? [
          [26, 57],
          [94, 57],
        ]
      : pose === 'munch'
        ? [
            [30, 104],
            [90, 66],
          ]
        : [
            [30, 104],
            [90, 104],
          ];
  return (
    <g>
      {paths.map((d) => (
        <path key={`o${d}`} d={d} fill="none" stroke={ink} strokeWidth={15} strokeLinecap="round" />
      ))}
      {paths.map((d) => (
        <path
          key={`c${d}`}
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={7}
          strokeLinecap="round"
        />
      ))}
      {ends.map(([x = 0, y = 0]) => (
        <circle key={`${x}`} cx={x} cy={y} r={6} fill={hand} stroke={ink} strokeWidth={3.5} />
      ))}
    </g>
  );
}

/** A pizza slice held up to munch, in token coordinates. */
export function HeldSlice() {
  return (
    <g className="nr-munch-slice">
      <path d="M84 50 L104 40 L100 68 Z" fill={WORLD.cheese} {...line} strokeWidth={3.5} />
      <path d="M84 50 L104 40" stroke={WORLD.crust} strokeWidth={6} strokeLinecap="round" />
      <path d="M84 50 L104 40" stroke={ink} strokeWidth={2} strokeLinecap="round" opacity={0.6} />
      <circle cx="96" cy="52" r="3.2" fill={WORLD.pepperoni} />
      <circle cx="99" cy="61" r="2.4" fill={WORLD.pepperoni} />
    </g>
  );
}

function Eyes({ happy }: { happy: boolean }) {
  if (happy) {
    return (
      <g fill="none" stroke={ink} strokeWidth={3.4} strokeLinecap="round">
        <path d="M45 45 Q50 39 55 45" />
        <path d="M65 45 Q70 39 75 45" />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx="50" cy="43.5" rx="5.2" ry="5.8" fill={cloud} />
      <ellipse cx="70" cy="43.5" rx="5.2" ry="5.8" fill={cloud} />
      <circle cx="51" cy="44.5" r="2.9" fill={ink} />
      <circle cx="69" cy="44.5" r="2.9" fill={ink} />
      <circle cx="52.2" cy="43.2" r="1" fill={cloud} />
      <circle cx="70.2" cy="43.2" r="1" fill={cloud} />
    </g>
  );
}

function Mouth({ pose }: { pose: Pose }) {
  if (pose === 'munch') {
    return <ellipse className="nr-chew" cx="60" cy="58" rx="5" ry="4.2" fill={ink} />;
  }
  return (
    <path
      d={pose === 'win' ? 'M52 55 Q60 65 68 55 Z' : 'M53 56 Q60 62 67 56'}
      fill={pose === 'win' ? ink : 'none'}
      stroke={ink}
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** One of the four ninja kids in a 120 × 150 box, feet at the bottom. */
export function NinjaFigure({ ninja, pose = 'idle' }: { ninja: NinjaId; pose?: Pose }) {
  return <Ninja look={NINJA_LOOKS[ninja]} pose={pose} />;
}

/** A ninja kid in a 120 × 150 box, feet at the bottom. */
export function Ninja({ look, pose }: { look: NinjaLook; pose: Pose }) {
  return (
    <g>
      <path
        className="nr-sash-tail"
        d="M80 107 C92 103 101 109 107 117 L101 123 C97 116 90 113 82 115 Z"
        fill={look.sash}
        {...line}
        strokeWidth={3.5}
      />
      <rect x="42" y="114" width="15" height="32" rx="7.5" fill={look.dark} {...line} />
      <rect x="63" y="114" width="15" height="32" rx="7.5" fill={look.dark} {...line} />
      <Arms color={look.hood} hand={look.dark} pose={pose} />
      <path d="M38 76 Q60 68 82 76 L86 119 Q60 127 34 119 Z" fill={look.hood} {...line} />
      <path
        d="M35 103 Q60 109 85 103 L86 114 Q60 120 34 114 Z"
        fill={look.sash}
        {...line}
        strokeWidth={3.5}
      />
      <Emblem shape={look.emblem} color={look.emblemColor} x={60} y={89} />
      <circle cx="60" cy="42" r="31" fill={look.hood} {...line} />
      <path
        d="M39 25 Q47 15 59 14"
        fill="none"
        stroke={cloud}
        strokeWidth={4}
        strokeLinecap="round"
        opacity={0.45}
      />
      <ellipse cx="60" cy="47" rx="22" ry="18" fill={look.skin} {...line} strokeWidth={3.5} />
      {/* A domino mask across the eyes */}
      <path
        d="M38 43 C40 34 52 33 60 38 C68 33 80 34 82 43 C82 50 74 53 67 50 C64 48 62 46 60 46 C58 46 56 48 53 50 C46 53 38 50 38 43 Z"
        fill={look.dark}
        stroke={ink}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Eyes happy={pose === 'win' || pose === 'munch'} />
      <Mouth pose={pose} />
      <circle cx="44.5" cy="56" r="3.6" fill="#ff8f8f" opacity={0.5} />
      <circle cx="75.5" cy="56" r="3.6" fill="#ff8f8f" opacity={0.5} />
      {pose === 'munch' && <HeldSlice />}
    </g>
  );
}

/** The robot-ninja: the computer player. A happy screen face and a gear emblem. */
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

/** The pips of one die face centered on (x, y); `step` is the distance between pips. */
export function Pips({
  count,
  x,
  y,
  step,
  r,
  color = ink,
  dimFrom = Infinity,
}: {
  count: number;
  x: number;
  y: number;
  step: number;
  r: number;
  color?: string;
  /** Pips from this index on are dimmed (hops already used). */
  dimFrom?: number;
}) {
  return (
    <g>
      {(PIPS[count] ?? []).map(([dx = 0, dy = 0], i) => (
        <circle
          key={`${dx},${dy}`}
          cx={x + dx * step}
          cy={y + dy * step}
          r={r}
          fill={color}
          opacity={i >= dimFrom ? 0.25 : 1}
        />
      ))}
    </g>
  );
}

/** Dots for a rooftop at level 1, as wide as `width` px. */
/** The giant pizza drawing, in a 150 × 62 box with steam rising above it (to y = −46). */
export function PizzaShape() {
  const pepperoni: [number, number, number][] = [
    [48, 22, 7],
    [76, 16, 6.5],
    [102, 24, 7],
    [64, 32, 6],
    [90, 34, 6.5],
    [118, 18, 5],
    [34, 30, 5],
  ];
  return (
    <g>
      <g className="nr-steam" fill="none" stroke={cloud} strokeWidth={5} strokeLinecap="round">
        <path d="M54 -6 C46 -14 62 -22 54 -32" />
        <path d="M78 -10 C70 -18 86 -28 78 -40" />
        <path d="M100 -6 C92 -14 108 -22 100 -32" />
      </g>
      <path d="M6 26 L6 40 A69 22 0 0 0 144 40 L144 26 Z" fill={WORLD.crustDark} {...line} />
      <ellipse cx="75" cy="26" rx="69" ry="22" fill={WORLD.crust} {...line} />
      <ellipse cx="75" cy="25" rx="58" ry="16.5" fill={WORLD.cheese} />
      {pepperoni.map(([x, y, r]) => (
        <ellipse key={`${x}`} cx={x} cy={y} rx={r} ry={r * 0.7} fill={WORLD.pepperoni} />
      ))}
      {[
        [60, 18],
        [86, 26],
        [112, 30],
        [42, 24],
      ].map(([x = 0, y = 0]) => (
        <path
          key={`${x}`}
          d={`M${x - 3} ${y} q3 -4 6 0 q-3 3 -6 0z`}
          fill={WORLD.basil}
          stroke={ink}
          strokeWidth={1.2}
        />
      ))}
      <path
        d="M22 18 Q40 8 62 6"
        fill="none"
        stroke={cloud}
        strokeWidth={3.5}
        strokeLinecap="round"
        opacity={0.5}
      />
    </g>
  );
}

/** The giant pizza on the last rooftop, steaming gently. */
