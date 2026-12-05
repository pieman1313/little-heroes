import { theme } from '@kit';
import type { Emblem, HairStyle, HeroLook, MaskShape } from './heroes';

const { ink, cloud, berry, orange, coral } = theme.colors;

const line = {
  stroke: ink,
  strokeWidth: 4.5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

/** Where the waving arm meets the body, in the drawing's 120 × 150 box (the CSS pivots on it). */
export const SHOULDER = { x: 77, y: 84 };

/** A point at `radius` and `angle` (radians) from the middle of the 24 × 24 emblem box. */
const polar = (radius: number, angle: number) =>
  `${(12 + radius * Math.cos(angle)).toFixed(2)} ${(12 + radius * Math.sin(angle)).toFixed(2)}`;
const deg = (degrees: number) => (degrees * Math.PI) / 180;

/** The outline of an eight-toothed gear. */
const GEAR = Array.from({ length: 32 }, (_, i) => {
  const corner = i % 4;
  const offset = [-14, -8, 8, 14][corner] ?? 0;
  const radius = corner === 0 || corner === 3 ? 8.2 : 11.2;
  return polar(radius, deg(Math.floor(i / 4) * 45 + offset));
}).join(' ');

/** Sun rays: eight short spokes. */
const RAYS = Array.from(
  { length: 8 },
  (_, i) => `M${polar(8.2, deg(i * 45))}L${polar(11.4, deg(i * 45))}`,
).join('');

/** Snowflake: six spokes with a small V near each end. */
const FLAKE = Array.from({ length: 6 }, (_, i) => {
  const a = deg(i * 60 - 90);
  return `M12 12L${polar(10.5, a)}M${polar(6.2, a)}L${polar(9.6, a + 0.5)}M${polar(6.2, a)}L${polar(9.6, a - 0.5)}`;
}).join('');

/**
 * A chest emblem, drawn in a 24 × 24 box. Every hero has their own, so heroes are told apart
 * by shape as well as color.
 */
export function EmblemShape({ emblem, color }: { emblem: Emblem; color: string }) {
  const shape = { fill: color, stroke: ink, strokeWidth: 2.2, strokeLinejoin: 'round' } as const;
  const spokes = (d: string) => (
    <>
      <path d={d} fill="none" stroke={ink} strokeWidth="5.4" strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </>
  );
  switch (emblem) {
    case 'star':
      return (
        <path
          d="M12 1.5L15.1 8.3L22.5 9.1L17 14.1L18.5 21.5L12 17.8L5.5 21.5L7 14.1L1.5 9.1L8.9 8.3Z"
          {...shape}
        />
      );
    case 'moon':
      return <path d="M11.7 2A10 10 0 1 0 21.1 16.2A8.5 8.5 0 0 1 11.7 2Z" {...shape} />;
    case 'leaf':
      return (
        <>
          <path d="M3.5 20.5C3 10 10 3.5 21 3C20.5 14 14 20.5 3.5 20.5Z" {...shape} />
          <path d="M5 19L14.5 9.5" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'drop':
      return (
        <path
          d="M12 1.5C14.5 6.5 19.5 11 19.5 15.5A7.5 7.5 0 0 1 4.5 15.5C4.5 11 9.5 6.5 12 1.5Z"
          {...shape}
        />
      );
    case 'bolt':
      return <path d="M14.5 1L5 13.5L11 13.5L9 23L19 9.5L13 9.5Z" {...shape} />;
    case 'heart':
      return (
        <path
          d="M12 21C5.5 16.5 2.5 12.5 2.5 8.5A4.8 4.8 0 0 1 12 6.6A4.8 4.8 0 0 1 21.5 8.5C21.5 12.5 18.5 16.5 12 21Z"
          {...shape}
        />
      );
    case 'snowflake':
      return spokes(FLAKE);
    case 'flame':
      return (
        <>
          <path
            d="M12 22.5C6.5 22.5 4 18.5 4.5 14.5C5 10.5 8 9 8.5 5C11 7 12 9.5 12 11.5C13.5 9.5 14.5 6.5 13.5 1.5C18 4.5 20.5 10 20 14.5C19.5 19.5 16.5 22.5 12 22.5Z"
            {...shape}
          />
          <path
            d="M12 21C9.6 21 8.6 19.2 9 17.2C9.4 15.4 10.9 14.6 11.4 12.8C13 14.2 15 15.6 15 17.6C15 19.6 14 21 12 21Z"
            fill={coral}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </>
      );
    case 'gear':
      return (
        <>
          <polygon points={GEAR} {...shape} />
          <circle cx="12" cy="12" r="3.4" fill="none" stroke={ink} strokeWidth="2.2" />
        </>
      );
    case 'flower':
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => {
            const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
            return (
              <circle
                key={i}
                cx={(12 + 6.4 * Math.cos(a)).toFixed(2)}
                cy={(12 + 6.4 * Math.sin(a)).toFixed(2)}
                r="5"
                {...shape}
              />
            );
          })}
          <circle cx="12" cy="12" r="4" fill={orange} stroke={ink} strokeWidth="2.2" />
        </>
      );
    case 'cloud':
      return (
        <path
          d="M6.8 19.5C2.8 19.5 1.8 13.8 5.8 12.8C5.6 8.2 10.8 6.2 13.6 8.8C15.6 5.2 21.8 6.4 21.2 11.4C24.2 12.6 23.6 19.5 19.6 19.5Z"
          {...shape}
        />
      );
    case 'sun':
      return (
        <>
          {spokes(RAYS)}
          <circle cx="12" cy="12" r="6" {...shape} />
        </>
      );
  }
}

/** Hair drawn behind the head (puffs, a bun, the back of a bob). */
function HairBack({ hair, color }: { hair: HairStyle; color: string }) {
  switch (hair) {
    case 'puffs':
      return (
        <>
          <circle cx="33" cy="25" r="12" fill={color} {...line} />
          <circle cx="87" cy="25" r="12" fill={color} {...line} />
        </>
      );
    case 'bun':
      return <circle cx="60" cy="15" r="11" fill={color} {...line} />;
    case 'bob':
      return <path d="M28 62C23 36 37 14 60 14C83 14 97 36 92 62Z" fill={color} {...line} />;
    default:
      return null;
  }
}

/** Hair drawn over the top of the head. */
function HairFront({ hair, color }: { hair: HairStyle; color: string }) {
  const cap =
    'M32.5 44C31 27 44 17 60 17C76 17 89 27 87.5 44C80 36 70 32 60 32C50 32 40 36 32.5 44Z';
  switch (hair) {
    case 'tuft':
      return (
        <>
          <path d="M55 19C52 10 60 4 67 8C62 9.5 61 13 62 18Z" fill={color} {...line} />
          <path d={cap} fill={color} {...line} />
        </>
      );
    case 'spiky':
      return (
        <path
          d="M32.5 44L28.5 30L39 31L39.5 17.5L50 25L58 10.5L66 24L77 16L80 30L91.5 29L87.5 44C79 35 70 32 60 32C50 32 41 35 32.5 44Z"
          fill={color}
          {...line}
        />
      );
    case 'curly':
      return (
        <path
          d="M32 46C25 40 27 30 35 28C33 19 43 14 50 18C53 11 64 10 68 16C75 12 86 17 85 26C93 29 94 40 88 46C82 37 71 32 60 32C49 32 38 37 32 46Z"
          fill={color}
          {...line}
        />
      );
    case 'bob':
      return (
        <path
          d="M33 43C33 26 45 17 60 17C75 17 87 26 87 43C79 36 70 33 60 34C50 33 41 36 33 43Z"
          fill={color}
          {...line}
        />
      );
    case 'puffs':
    case 'bun':
      return <path d={cap} fill={color} {...line} />;
  }
}

/** The eye mask, in the hero's mask color. */
function Mask({ mask, color }: { mask: MaskShape; color: string }) {
  switch (mask) {
    case 'band':
      return (
        <>
          <path d="M31 46L20 40.5L21.5 51.5Z" fill={color} {...line} strokeWidth="3.5" />
          <path d="M30 42C46 36 74 36 90 42L90 55C74 50 46 50 30 55Z" fill={color} {...line} />
        </>
      );
    case 'wings':
      return (
        <path
          d="M40 45C46 39 54 40 60 44C66 40 74 39 80 45L91 35L88 52C82 59 70 58 60 53C50 58 38 59 32 52L29 35Z"
          fill={color}
          {...line}
        />
      );
    case 'goggles':
      return (
        <>
          <path d="M31 47L89 47L89 54L31 54Z" fill={color} {...line} strokeWidth="3.5" />
          <circle cx="49" cy="50" r="11" fill={color} {...line} />
          <circle cx="71" cy="50" r="11" fill={color} {...line} />
        </>
      );
    case 'visor':
      return (
        <path
          d="M34 40L86 40C89 47 87 55 81 58L67 58L60 52L53 58L39 58C33 55 31 47 34 40Z"
          fill={color}
          {...line}
        />
      );
  }
}

type Pair = readonly [number, number];

/** One arm: a sleeve from the shoulder and a round hand. */
function Arm({ from, to, sleeve, hand }: { from: Pair; to: Pair; sleeve: string; hand: string }) {
  const d = `M${from[0]} ${from[1]}L${to[0]} ${to[1]}`;
  return (
    <>
      <path d={d} stroke={ink} strokeWidth="16" strokeLinecap="round" />
      <path d={d} stroke={sleeve} strokeWidth="7" strokeLinecap="round" />
      <circle cx={to[0]} cy={to[1]} r="6.5" fill={hand} {...line} />
    </>
  );
}

export interface HeroProps {
  look: HeroLook;
  className?: string;
  /** Placement when the hero is drawn inside another SVG. */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

/**
 * A hero friend in the sticker style, standing and saying hi: a big round head, a mask
 * across the eyes, a cape, an emblem on the chest and one arm raised (it waves with the
 * `mp-hero__arm` class). Drawn in a 120 × 150 box.
 */
export function Hero({ look, className, x, y, width, height }: HeroProps) {
  const { suit, accent, skin } = look;
  return (
    <svg
      viewBox="0 0 120 150"
      className={className ? `mp-hero ${className}` : 'mp-hero'}
      x={x}
      y={y}
      width={width}
      height={height}
      aria-hidden="true"
    >
      {/* Cape, then legs and boots */}
      <path d="M44 78L76 78L97 139Q60 147 23 139Z" fill={accent} {...line} />
      <rect x="46" y="108" width="12" height="26" rx="5" fill={suit} {...line} />
      <rect x="62" y="108" width="12" height="26" rx="5" fill={suit} {...line} />
      <path
        d="M42.5 127H59.5V136A5 5 0 0 1 54.5 141H47.5A5 5 0 0 1 42.5 136Z"
        fill={accent}
        {...line}
      />
      <path
        d="M60.5 127H77.5V136A5 5 0 0 1 72.5 141H65.5A5 5 0 0 1 60.5 136Z"
        fill={accent}
        {...line}
      />
      {/* Body with the emblem, and the arm at his side */}
      <Arm from={[44, 84]} to={[32, 107]} sleeve={suit} hand={skin} />
      <path d="M41 80Q60 73 79 80L82 114Q60 120 38 114Z" fill={suit} {...line} />
      <g transform="translate(46.4 83.2) scale(1.15)">
        <EmblemShape emblem={look.emblem} color={look.emblemColor} />
      </g>
      {/* The arm that waves */}
      <g className="mp-hero__arm">
        <Arm from={[SHOULDER.x, SHOULDER.y]} to={[97, 60]} sleeve={suit} hand={skin} />
      </g>
      {/* Head, hair, mask and a smile */}
      <HairBack hair={look.hair} color={look.hairColor} />
      <circle cx="60" cy="46" r="28" fill={skin} {...line} />
      <HairFront hair={look.hair} color={look.hairColor} />
      <Mask mask={look.mask} color={look.maskColor} />
      <ellipse cx="49" cy="50" rx="5.6" ry="6.2" fill={cloud} />
      <ellipse cx="71" cy="50" rx="5.6" ry="6.2" fill={cloud} />
      <circle cx="50" cy="51" r="3.1" fill={ink} />
      <circle cx="72" cy="51" r="3.1" fill={ink} />
      <circle cx="42" cy="63" r="4.5" fill={berry} opacity="0.35" />
      <circle cx="78" cy="63" r="4.5" fill={berry} opacity="0.35" />
      <path
        d="M52 64Q60 71 68 64"
        fill="none"
        stroke={ink}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
