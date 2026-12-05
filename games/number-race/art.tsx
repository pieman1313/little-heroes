import { useId } from 'react';
import { theme } from '@kit';
import {
  Arms,
  Emblem,
  HeldSlice,
  NINJA_LOOKS,
  Ninja,
  Pips,
  PizzaShape,
  WORLD,
  line,
  type Pose,
} from './figures';
import { photoIndex, type NinjaId, type TokenId } from './race';

export { NINJA_LOOKS, NinjaFigure, Pips, PizzaShape, WORLD, type Pose } from './figures';

// Original sticker-style art for Pizza Rooftop Race: four ninja kids in hoods, masks and
// sashes (green, yellow, pink, teal, each with its own chest emblem), a friendly robot-ninja,
// photo pawns, a giant steaming pizza and a sunset skyline. Flat colors, thick ink outlines.

const { ink } = theme.colors;
const STEEL = { light: '#d6deea', mid: '#a9b6c9', dark: '#7c8aa3', screen: '#26305e' };

/** Ring colors for photo pawns, so two photos are told apart by more than the picture. */
const PHOTO_RINGS = [theme.colors.orange, theme.colors.sky, theme.colors.grass, theme.colors.grape];

/** The token's color, for glows and rings. */
export function tokenColor(token: TokenId): string {
  const photo = photoIndex(token);
  if (photo !== null) return PHOTO_RINGS[photo % PHOTO_RINGS.length] ?? theme.colors.orange;
  if (token === 'robot') return STEEL.mid;
  return NINJA_LOOKS[token as NinjaId].hood;
}

function Robot({ pose }: { pose: Pose }) {
  const happy = pose === 'win' || pose === 'munch';
  return (
    <g>
      <rect x="43" y="114" width="14" height="32" rx="7" fill={STEEL.dark} {...line} />
      <rect x="63" y="114" width="14" height="32" rx="7" fill={STEEL.dark} {...line} />
      <Arms color={STEEL.mid} hand={STEEL.dark} pose={pose} />
      <rect x="36" y="74" width="48" height="47" rx="13" fill={STEEL.light} {...line} />
      <path
        d="M37 103 L83 103 L83 113 L37 113 Z"
        fill={theme.colors.grape}
        {...line}
        strokeWidth={3.5}
      />
      <Emblem shape="gear" color={STEEL.dark} x={60} y={89} />
      <rect
        x="52"
        y="66"
        width="16"
        height="10"
        rx="3"
        fill={STEEL.dark}
        {...line}
        strokeWidth={3.5}
      />
      <path d="M60 15 L60 5" stroke={ink} strokeWidth={4} strokeLinecap="round" />
      <circle cx="60" cy="5" r="5.5" fill={theme.colors.sun} {...line} strokeWidth={3.5} />
      <circle cx="28" cy="43" r="6" fill={STEEL.mid} {...line} strokeWidth={3.5} />
      <circle cx="92" cy="43" r="6" fill={STEEL.mid} {...line} strokeWidth={3.5} />
      <rect x="29" y="14" width="62" height="56" rx="17" fill={STEEL.light} {...line} />
      {/* A ninja band across the brow */}
      <path d="M31 24 L89 24 L89 32 L31 32 Z" fill={theme.colors.grape} />
      <path d="M31 24 L89 24 M31 32 L89 32" stroke={ink} strokeWidth={3} />
      <rect
        x="37"
        y="36"
        width="46"
        height="27"
        rx="9"
        fill={STEEL.screen}
        {...line}
        strokeWidth={3.5}
      />
      {happy ? (
        <g fill="none" stroke={theme.colors.mint} strokeWidth={3.6} strokeLinecap="round">
          <path d="M44 49 Q49 43 54 49" />
          <path d="M66 49 Q71 43 76 49" />
        </g>
      ) : (
        <g fill={theme.colors.mint}>
          <rect x="45" y="42" width="8" height="10" rx="4" />
          <rect x="67" y="42" width="8" height="10" rx="4" />
        </g>
      )}
      {pose === 'munch' ? (
        <ellipse className="nr-chew" cx="60" cy="57" rx="4.5" ry="3" fill={theme.colors.mint} />
      ) : (
        <path
          d="M54 55 Q60 60 66 55"
          fill="none"
          stroke={theme.colors.mint}
          strokeWidth={3}
          strokeLinecap="round"
        />
      )}
      {pose === 'munch' && <HeldSlice />}
    </g>
  );
}

/** A photo from the picture slot on a pawn, framed in a colored ring. */
function PhotoPawn({ url, ring, pose }: { url?: string; ring: string; pose: Pose }) {
  const clip = useId();
  return (
    <g>
      <path d="M38 146 Q36 124 50 114 L70 114 Q84 124 82 146 Z" fill={ring} {...line} />
      <rect x="49" y="96" width="22" height="22" rx="6" fill={ring} {...line} strokeWidth={3.5} />
      <circle cx="60" cy="56" r="44" fill={ring} {...line} />
      <clipPath id={clip}>
        <circle cx="60" cy="56" r="35" />
      </clipPath>
      <circle cx="60" cy="56" r="35" fill={theme.colors.paper} />
      {url && (
        <image
          href={url}
          x="25"
          y="21"
          width="70"
          height="70"
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clip})`}
        />
      )}
      <circle cx="60" cy="56" r="35" fill="none" stroke={ink} strokeWidth={3.5} />
      {pose === 'munch' && <HeldSlice />}
    </g>
  );
}

const FULL_VIEW = '0 0 120 150';
/** Just the head, for spinner hubs. */
const HEAD_VIEW = '22 2 76 76';
const PHOTO_HEAD_VIEW = '14 10 92 92';

export interface TokenArtProps {
  token: TokenId;
  /** Object URLs of the `players` photos. */
  photos: readonly string[];
  pose?: Pose;
  /** Only the head (or the photo), for small badges. */
  head?: boolean;
  className?: string;
}

/** Any token: a ninja kid, the robot-ninja or a photo pawn. */
export function TokenArt({ token, photos, pose = 'idle', head = false, className }: TokenArtProps) {
  const photo = photoIndex(token);
  let body;
  if (photo !== null) {
    // A photo deleted since it was picked leaves an empty frame.
    body = <PhotoPawn url={photos[photo]} ring={tokenColor(token)} pose={pose} />;
  } else if (token === 'robot') {
    body = <Robot pose={pose} />;
  } else {
    body = <Ninja look={NINJA_LOOKS[token as NinjaId]} pose={pose} />;
  }
  return (
    <svg
      className={className}
      viewBox={head ? (photo !== null ? PHOTO_HEAD_VIEW : HEAD_VIEW) : FULL_VIEW}
      overflow={head ? 'hidden' : 'visible'}
      aria-hidden="true"
    >
      {body}
    </svg>
  );
}

/** Dice-style dots: one face up to 6, then a five and the rest (7 = 5 + 2). */
export function diceGroups(count: number): number[] {
  if (count <= 0) return [];
  if (count <= 6) return [count];
  return [5, Math.min(6, count - 5)];
}

export function RoofDots({ count, width }: { count: number; width: number }) {
  const groups = diceGroups(count);
  const face = 30;
  const gap = 8;
  const total = groups.length * face + (groups.length - 1) * gap;
  return (
    <svg
      className="nr-roof__dots"
      viewBox={`0 0 ${total} ${face}`}
      width={Math.min(width, groups.length === 1 ? width * 0.45 : width * 0.86)}
      aria-hidden="true"
      data-dots={count}
    >
      {groups.map((n, i) => (
        <Pips
          key={i}
          count={n}
          x={face / 2 + i * (face + gap)}
          y={face / 2}
          step={9}
          r={3.6}
          color={WORLD.numeral}
        />
      ))}
    </svg>
  );
}

/** The giant pizza on the last rooftop, steaming gently. 150 × 62 box plus steam above. */
export function Pizza() {
  return (
    <svg className="nr-pizza__art" viewBox="0 -46 150 108" overflow="visible" aria-hidden="true">
      <PizzaShape />
    </svg>
  );
}

interface Building {
  x: number;
  w: number;
  top: number;
}

const FAR: Building[] = [
  { x: -20, w: 100, top: 352 },
  { x: 70, w: 72, top: 312 },
  { x: 134, w: 110, top: 372 },
  { x: 236, w: 78, top: 296 },
  { x: 306, w: 102, top: 344 },
  { x: 400, w: 70, top: 322 },
  { x: 462, w: 122, top: 382 },
  { x: 576, w: 80, top: 304 },
  { x: 648, w: 100, top: 356 },
  { x: 740, w: 72, top: 326 },
  { x: 804, w: 110, top: 294 },
  { x: 906, w: 90, top: 364 },
  { x: 988, w: 82, top: 316 },
  { x: 1062, w: 100, top: 346 },
  { x: 1154, w: 80, top: 326 },
];

const NEAR: Building[] = [
  { x: -30, w: 136, top: 426 },
  { x: 98, w: 92, top: 398 },
  { x: 182, w: 128, top: 446 },
  { x: 302, w: 82, top: 404 },
  { x: 376, w: 122, top: 436 },
  { x: 490, w: 92, top: 392 },
  { x: 574, w: 140, top: 452 },
  { x: 706, w: 92, top: 402 },
  { x: 790, w: 122, top: 432 },
  { x: 904, w: 82, top: 396 },
  { x: 978, w: 132, top: 442 },
  { x: 1102, w: 128, top: 408 },
];

function windows(building: Building, index: number) {
  const cells: { x: number; y: number }[] = [];
  const columns = Math.max(1, Math.floor((building.w - 20) / 22));
  const offset = (building.w - columns * 22 + 8) / 2;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < columns; col++) {
      // A steady pattern of lit windows, different for each building.
      if ((row * 3 + col + index) % 3 === 0) continue;
      cells.push({ x: building.x + offset + col * 22, y: building.top + 16 + row * 26 });
    }
  }
  return cells;
}

/** The sunset sky and city behind the rooftops: fills the whole stage. */
export function Backdrop() {
  return (
    <svg
      className="nr-backdrop"
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <rect x="-200" y="-400" width="1600" height="1300" fill={WORLD.skyTop} />
      <rect x="-200" y="210" width="1600" height="700" fill={WORLD.skyMid} />
      <rect x="-200" y="330" width="1600" height="600" fill={WORLD.skyLow} />
      <circle cx="600" cy="420" r="150" fill={WORLD.sunGlow} opacity={0.6} />
      <circle cx="600" cy="420" r="118" fill={theme.colors.sun} />
      <g className="nr-clouds" fill={WORLD.cloud} opacity={0.75}>
        <path d="M120 150 q10 -34 46 -26 q14 -26 46 -12 q34 -8 38 26 q24 6 14 28 l-140 0 q-26 -6 -4 -16z" />
        <path d="M860 110 q8 -28 40 -22 q14 -22 42 -10 q30 -6 34 22 q20 6 12 24 l-124 0 q-22 -6 -4 -14z" />
        <path d="M470 220 q6 -20 30 -16 q10 -16 30 -6 q22 -4 24 16 q14 4 8 16 l-90 0 q-16 -4 -2 -10z" />
      </g>
      <g fill={WORLD.skylineFar}>
        {FAR.map((b) => (
          <rect key={b.x} x={b.x} y={b.top} width={b.w} height={800 - b.top} />
        ))}
      </g>
      <g fill={WORLD.skyline}>
        {NEAR.map((b) => (
          <rect key={b.x} x={b.x} y={b.top} width={b.w} height={800 - b.top} />
        ))}
        {/* A water tower and two antennas on the rooftops */}
        <rect x="514" y="352" width="44" height="30" rx="6" />
        <path d="M520 382 L516 394 M552 382 L556 394" stroke={WORLD.skyline} strokeWidth={5} />
        <path d="M512 352 L536 336 L560 352 Z" />
        <rect x="336" y="374" width="5" height="32" />
        <rect x="934" y="366" width="5" height="32" />
      </g>
      <g fill={WORLD.window} opacity={0.85}>
        {NEAR.flatMap((b, i) =>
          windows(b, i).map((w) => (
            <rect key={`${b.x}:${w.x}:${w.y}`} x={w.x} y={w.y} width="12" height="15" rx="2" />
          )),
        )}
      </g>
    </svg>
  );
}
