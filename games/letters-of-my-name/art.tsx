import type { Ref } from 'react';
import { theme } from '@kit';
import type { BladeLayout } from './layout';

// Power Name: a sunny fantasy kingdom. Original sticker-style art: flat colors, thick ink
// outlines, rounded shapes. A friendly castle (no skull face), a young sword hero in a tunic
// and cape, and a small round dragon.

const { ink, cloud, sun, skyDeep, coral, berry, grape, grass, stone } = theme.colors;

export const COLORS = {
  sky: '#8fd5ff',
  hillFar: '#bfe9a0',
  hill: '#a6df7d',
  grass,
  grassTop: '#8fdb6c',
  gold: sun,
  goldDeep: '#f0b43a',
  socket: '#f3bd3c',
  wood: '#a0683f',
  skin: '#f6cba4',
  hair: '#6b4430',
  tunic: skyDeep,
  cape: coral,
  legs: '#2c3566',
  stone,
  roof: skyDeep,
  dragon: grape,
  dragonBelly: '#e6ddff',
  wing: '#f7a6cc',
};

/** Light gem colors, so the ink letter always stands out. Never a hint: any letter, any color. */
export const GEM_COLORS = [
  '#7fe3c4',
  '#9fdcff',
  '#ffb3b3',
  '#c9b8ff',
  '#ffc98a',
  '#f7b2d6',
  '#c6ef8e',
];

const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

/** Where the baseline of a letter sits in a 100 × 100 stone or slot, so caps look centered. */
const LETTER_BASELINE = 70;
const LETTER_SIZE = 56;

// ---- The scene behind everything ------------------------------------------------------

function Cloud({ x, y, size }: { x: number; y: number; size: number }) {
  const k = size / 100;
  return (
    <path
      transform={`translate(${x} ${y}) scale(${k})`}
      d="M-46 18C-64 18-66-4-48-6C-46-24-24-30-12-18C-6-36 22-36 28-16C44-22 60-8 52 8C66 10 64 18 52 18Z"
      fill={cloud}
      {...line}
      strokeWidth={5 / k}
    />
  );
}

function Pennant({
  x,
  y,
  color,
  flip = false,
}: {
  x: number;
  y: number;
  color: string;
  flip?: boolean;
}) {
  const d = flip ? -1 : 1;
  return (
    <g>
      <path d={`M${x} ${y}L${x} ${y - 26}`} {...line} strokeWidth={3.5} />
      <path
        d={`M${x} ${y - 26}L${x + 22 * d} ${y - 19}L${x} ${y - 12}Z`}
        fill={color}
        {...line}
        strokeWidth={3.5}
      />
    </g>
  );
}

/** Crenellations along a top edge. */
function Merlons({ x, y, width, count }: { x: number; y: number; width: number; count: number }) {
  const step = width / (count * 2 - 1);
  const d = Array.from({ length: count }, (_, i) => {
    const left = x + i * step * 2;
    return `M${left} ${y}L${left} ${y - step * 0.9}L${left + step} ${y - step * 0.9}L${left + step} ${y}`;
  }).join('');
  return <path d={d} fill={COLORS.stone} {...line} strokeWidth={4} />;
}

/** The friendly castle: round towers, pennants, a lowered drawbridge. */
function Castle({ x, base, height }: BladeLayout['castle']) {
  const h = height;
  const wall = { left: x - 0.5 * h, top: base - 0.42 * h, width: h, height: 0.42 * h };
  const keep = { left: x - 0.21 * h, top: base - 0.66 * h, width: 0.42 * h };
  const tower = (cx: number, top: number) => ({ left: cx - 0.12 * h, top, width: 0.24 * h });
  const left = tower(x - 0.56 * h, base - 0.62 * h);
  const right = tower(x + 0.56 * h, base - 0.58 * h);
  const door = { width: 0.2 * h, height: 0.25 * h };
  const windowAt = (cx: number, cy: number) => (
    <rect
      x={cx - 0.035 * h}
      y={cy - 0.05 * h}
      width={0.07 * h}
      height={0.1 * h}
      rx={0.035 * h}
      fill={ink}
    />
  );
  return (
    <g>
      {/* Keep, with a pointed roof */}
      <rect
        x={keep.left}
        y={keep.top}
        width={keep.width}
        height={base - keep.top}
        fill={COLORS.stone}
        {...line}
        strokeWidth={4}
      />
      <path
        d={`M${keep.left - 0.04 * h} ${keep.top + 2}L${x} ${keep.top - 0.3 * h}L${keep.left + keep.width + 0.04 * h} ${keep.top + 2}Z`}
        fill={COLORS.roof}
        {...line}
        strokeWidth={4}
      />
      <Pennant x={x} y={keep.top - 0.3 * h} color={sun} />
      {windowAt(x, keep.top + 0.12 * h)}
      {/* Wall */}
      <Merlons x={wall.left} y={wall.top} width={wall.width} count={7} />
      <rect
        x={wall.left}
        y={wall.top}
        width={wall.width}
        height={wall.height}
        fill={COLORS.stone}
        {...line}
        strokeWidth={4}
      />
      {/* Round tower with a pointed roof */}
      <rect
        x={left.left}
        y={left.top}
        width={left.width}
        height={base - left.top}
        rx={0.05 * h}
        fill={COLORS.stone}
        {...line}
        strokeWidth={4}
      />
      <path
        d={`M${left.left - 0.05 * h} ${left.top + 0.02 * h}L${left.left + left.width / 2} ${left.top - 0.26 * h}L${left.left + left.width + 0.05 * h} ${left.top + 0.02 * h}Z`}
        fill={COLORS.roof}
        {...line}
        strokeWidth={4}
      />
      <Pennant x={left.left + left.width / 2} y={left.top - 0.26 * h} color={coral} flip />
      {windowAt(left.left + left.width / 2, left.top + 0.18 * h)}
      {/* Round tower with a flat top, where the dragon sits */}
      <Merlons x={right.left - 0.02 * h} y={right.top} width={right.width + 0.04 * h} count={3} />
      <rect
        x={right.left}
        y={right.top}
        width={right.width}
        height={base - right.top}
        rx={0.05 * h}
        fill={COLORS.stone}
        {...line}
        strokeWidth={4}
      />
      {windowAt(right.left + right.width / 2, right.top + 0.2 * h)}
      {/* Lowered drawbridge */}
      <path
        d={`M${x - door.width / 2} ${base}L${x - door.width / 2} ${base - door.height + door.width / 2}A${door.width / 2} ${door.width / 2} 0 0 1 ${x + door.width / 2} ${base - door.height + door.width / 2}L${x + door.width / 2} ${base}Z`}
        fill="#5b3a22"
        {...line}
        strokeWidth={4}
      />
      <path
        d={`M${x - door.width / 2} ${base}L${x + door.width / 2} ${base}L${x + door.width * 0.62} ${base + 0.09 * h}L${x - door.width * 0.62} ${base + 0.09 * h}Z`}
        fill={COLORS.wood}
        {...line}
        strokeWidth={4}
      />
      <path
        d={`M${x - door.width / 2} ${base - door.height * 0.8}L${x - door.width * 0.6} ${base + 0.08 * h}M${x + door.width / 2} ${base - door.height * 0.8}L${x + door.width * 0.6} ${base + 0.08 * h}`}
        stroke={ink}
        strokeWidth={2.5}
        strokeDasharray="3 3"
        fill="none"
      />
      {/* A sun emblem over the gate */}
      <circle cx={x} cy={wall.top + 0.1 * h} r={0.045 * h} fill={sun} {...line} strokeWidth={3} />
    </g>
  );
}

/** Where the dragon sits: on the flat-topped tower, by its top-left. */
export function dragonSeat(layout: BladeLayout): { x: number; y: number; size: number } {
  const { x, base, height: h } = layout.castle;
  const size = Math.round(0.44 * h);
  return { x: x + 0.56 * h - size / 2, y: base - 0.58 * h - 0.09 * h - size * 0.86, size };
}

function Flower({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((angle) => (
        <circle
          key={angle}
          cx={Math.cos((angle * Math.PI) / 180) * 7}
          cy={Math.sin((angle * Math.PI) / 180) * 7}
          r="6"
          fill={color}
          stroke={ink}
          strokeWidth="2.5"
        />
      ))}
      <circle r="5" fill={sun} stroke={ink} strokeWidth="2.5" />
    </g>
  );
}

/** Sky, clouds, hills, the castle and the grass, drawn in stage px. */
export function Scene({ layout }: { layout: BladeLayout }) {
  const { width: w, height: h, horizon, castle, slot } = layout;
  const hump = 1.5 * castle.height;
  return (
    <svg className="lm-layer" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <rect width={w} height={h} fill={COLORS.sky} />
      <Cloud x={w * 0.2} y={h * 0.12} size={Math.min(140, w * 0.12)} />
      <Cloud x={w * 0.42} y={h * 0.06} size={Math.min(110, w * 0.09)} />
      <Cloud x={w * 0.88} y={h * 0.2} size={Math.min(120, w * 0.1)} />
      {/* Far hills */}
      <path
        d={`M-10 ${horizon}L-10 ${castle.base + 0.5 * slot}C${w * 0.18} ${castle.base - 0.1 * slot} ${w * 0.3} ${castle.base + 0.25 * slot} ${w * 0.45} ${castle.base + 0.35 * slot}C${w * 0.75} ${castle.base + 0.5 * slot} ${w * 0.9} ${castle.base} ${w + 10} ${castle.base + 0.2 * slot}L${w + 10} ${horizon}Z`}
        fill={COLORS.hillFar}
        {...line}
      />
      {/* The castle's hill */}
      <path
        d={`M${castle.x - 2.2 * hump} ${horizon}C${castle.x - 1.2 * hump} ${castle.base - 4} ${castle.x - 0.6 * hump} ${castle.base - 4} ${castle.x} ${castle.base - 4}C${castle.x + 0.6 * hump} ${castle.base - 4} ${castle.x + 1.2 * hump} ${castle.base - 4} ${castle.x + 2.2 * hump} ${horizon}Z`}
        fill={COLORS.hill}
        {...line}
      />
      <Castle {...castle} />
      {/* Front grass */}
      <path
        d={`M-10 ${horizon + 8}C${w * 0.3} ${horizon - 10} ${w * 0.62} ${horizon + 12} ${w + 10} ${horizon - 4}L${w + 10} ${h + 10}L-10 ${h + 10}Z`}
        fill={COLORS.grass}
        {...line}
      />
      <path
        d={`M-10 ${horizon + 22}C${w * 0.3} ${horizon + 4} ${w * 0.62} ${horizon + 26} ${w + 10} ${horizon + 10}`}
        fill="none"
        stroke={COLORS.grassTop}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <Flower x={w * 0.05} y={h - 26} color={cloud} />
      <Flower x={w * 0.36} y={h - 14} color={berry} />
      <Flower x={w * 0.64} y={h - 22} color={cloud} />
      <Flower x={w * 0.95} y={h - 30} color={berry} />
    </svg>
  );
}

// ---- The dragon -------------------------------------------------------------------------

/** A small, round, friendly dragon, sitting and cheering, in a 100 × 100 box. */
export function DragonArt() {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" overflow="visible" aria-hidden="true">
      {/* Tail */}
      <path
        d="M30 84C14 88 6 78 12 68"
        fill="none"
        stroke={ink}
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M30 84C14 88 6 78 12 68"
        fill="none"
        stroke={COLORS.dragon}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path d="M12 68L4 62L16 58Z" fill={sun} {...line} strokeWidth={3} />
      {/* Wings */}
      <g className="lm-dragon__wing">
        <path
          d="M34 50C18 30 8 38 6 46C14 46 18 52 18 58C24 54 30 56 34 60Z"
          fill={COLORS.wing}
          {...line}
          strokeWidth={4}
        />
      </g>
      <g className="lm-dragon__wing lm-dragon__wing--right">
        <path
          d="M66 50C82 30 92 38 94 46C86 46 82 52 82 58C76 54 70 56 66 60Z"
          fill={COLORS.wing}
          {...line}
          strokeWidth={4}
        />
      </g>
      {/* Body and belly */}
      <ellipse cx="50" cy="72" rx="26" ry="22" fill={COLORS.dragon} {...line} strokeWidth={4.5} />
      <ellipse
        cx="50"
        cy="76"
        rx="15"
        ry="14"
        fill={COLORS.dragonBelly}
        stroke={ink}
        strokeWidth="3"
      />
      <path
        d="M40 72L60 72M42 80L58 80"
        stroke={ink}
        strokeWidth="2"
        opacity="0.35"
        strokeLinecap="round"
      />
      {/* Feet and cheering arms */}
      <ellipse cx="36" cy="93" rx="9" ry="5" fill={COLORS.dragon} {...line} strokeWidth={3.5} />
      <ellipse cx="64" cy="93" rx="9" ry="5" fill={COLORS.dragon} {...line} strokeWidth={3.5} />
      <path d="M28 66L18 54" stroke={ink} strokeWidth="11" strokeLinecap="round" />
      <path d="M28 66L18 54" stroke={COLORS.dragon} strokeWidth="5" strokeLinecap="round" />
      <path d="M72 66L82 54" stroke={ink} strokeWidth="11" strokeLinecap="round" />
      <path d="M72 66L82 54" stroke={COLORS.dragon} strokeWidth="5" strokeLinecap="round" />
      {/* Head, horns and face */}
      <path d="M36 22L32 8L44 16Z" fill={sun} {...line} strokeWidth={3.5} />
      <path d="M64 22L68 8L56 16Z" fill={sun} {...line} strokeWidth={3.5} />
      <circle cx="50" cy="36" r="22" fill={COLORS.dragon} {...line} strokeWidth={4.5} />
      <ellipse
        cx="50"
        cy="45"
        rx="13"
        ry="9"
        fill={COLORS.dragonBelly}
        stroke={ink}
        strokeWidth="3"
      />
      <circle cx="46" cy="43" r="1.6" fill={ink} />
      <circle cx="54" cy="43" r="1.6" fill={ink} />
      <ellipse cx="41" cy="31" rx="5.5" ry="6.5" fill={cloud} stroke={ink} strokeWidth="2.5" />
      <ellipse cx="59" cy="31" rx="5.5" ry="6.5" fill={cloud} stroke={ink} strokeWidth="2.5" />
      <circle cx="42" cy="32" r="3" fill={ink} />
      <circle cx="60" cy="32" r="3" fill={ink} />
      <circle cx="43" cy="30.5" r="1" fill={cloud} />
      <circle cx="61" cy="30.5" r="1" fill={cloud} />
      <path
        d="M44 49Q50 54 56 49"
        fill="none"
        stroke={ink}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="33" cy="40" r="3.5" fill={berry} opacity="0.45" />
      <circle cx="67" cy="40" r="3.5" fill={berry} opacity="0.45" />
    </svg>
  );
}

// ---- The hero ----------------------------------------------------------------------------

/** The hero is drawn at slot size 100 with his hand on the grip at (0, 0). */
function heroTransform(layout: BladeLayout): string {
  return `translate(${layout.grip.x} ${layout.grip.y}) scale(${layout.slot / 100})`;
}

/** The young sword hero, behind the sword: cape, tunic, a star emblem and a simple mask. */
export function HeroBody({ layout, happy }: { layout: BladeLayout; happy: boolean }) {
  const { width: w, height: h } = layout;
  return (
    <svg className="lm-layer" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <g transform={heroTransform(layout)}>
        {/* Cape, as one simple shape */}
        <path
          d="M-88-38C-112 0-124 50-138 96Q-102 110-68 98L-40-36Z"
          fill={COLORS.cape}
          {...line}
        />
        {/* Legs and boots */}
        <rect
          x="-84"
          y="46"
          width="18"
          height="54"
          rx="8"
          fill={COLORS.legs}
          {...line}
          strokeWidth={4}
        />
        <rect
          x="-58"
          y="46"
          width="18"
          height="54"
          rx="8"
          fill={COLORS.legs}
          {...line}
          strokeWidth={4}
        />
        <path
          d="M-88 96L-62 96Q-54 96-54 104L-54 113L-88 113Z"
          fill={COLORS.wood}
          {...line}
          strokeWidth={4}
        />
        <path
          d="M-62 96L-36 96Q-28 96-28 104L-28 113L-62 113Z"
          fill={COLORS.wood}
          {...line}
          strokeWidth={4}
        />
        {/* Tunic, belt and emblem */}
        <path d="M-92-36Q-63-46-34-36L-26 60Q-63 70-100 60Z" fill={COLORS.tunic} {...line} />
        <rect x="-97" y="22" width="72" height="12" rx="4" fill={sun} {...line} strokeWidth={4} />
        <rect
          x="-69"
          y="19"
          width="14"
          height="18"
          rx="3"
          fill={COLORS.goldDeep}
          {...line}
          strokeWidth={3.5}
        />
        <path
          d="M-63-24L-58.6-13.4L-47.2-12.6L-56-5.3L-53.2 5.8L-63-0.3L-72.8 5.8L-70-5.3L-78.8-12.6L-67.4-13.4Z"
          fill={sun}
          {...line}
          strokeWidth={3.5}
        />
        {/* Head */}
        <circle cx="-104" cy="-76" r="10" fill={COLORS.skin} {...line} strokeWidth={4} />
        <circle cx="-62" cy="-80" r="44" fill={COLORS.skin} {...line} />
        <path
          d="M-106-76C-112-118-60-140-24-108C-18-100-20-92-22-86C-38-100-60-98-78-104C-88-96-98-88-106-76Z"
          fill={COLORS.hair}
          {...line}
          strokeWidth={4}
        />
        <path
          d="M-72-120Q-66-142-48-136Q-58-130-60-118Z"
          fill={COLORS.hair}
          {...line}
          strokeWidth={4}
        />
        {/* Mask and eyes, looking at the sword */}
        <path
          d="M-96-84Q-58-98-20-86L-22-68Q-38-60-52-70Q-72-60-94-70Z"
          fill={COLORS.tunic}
          {...line}
          strokeWidth={4}
        />
        <ellipse cx="-68" cy="-78" rx="8" ry="9" fill={cloud} stroke={ink} strokeWidth="3" />
        <ellipse cx="-38" cy="-79" rx="8" ry="9" fill={cloud} stroke={ink} strokeWidth="3" />
        <circle cx="-65" cy="-77" r="4.5" fill={ink} />
        <circle cx="-35" cy="-78" r="4.5" fill={ink} />
        {happy ? (
          <path d="M-62-54Q-48-34-32-54Z" fill={ink} {...line} strokeWidth={4} />
        ) : (
          <path d="M-60-52Q-48-42-36-52" fill="none" {...line} strokeWidth={4} />
        )}
        <circle cx="-28" cy="-60" r="6" fill={berry} opacity="0.35" />
      </g>
    </svg>
  );
}

/** The hero's arm and fist on the grip, in front of the sword. It turns to raise the sword. */
export function HeroArm({ layout, ref }: { layout: BladeLayout; ref?: Ref<SVGSVGElement> }) {
  const { width: w, height: h, shoulder } = layout;
  return (
    <svg
      ref={ref}
      className="lm-layer lm-arm"
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{ transformOrigin: `${shoulder.x}px ${shoulder.y}px` }}
      aria-hidden="true"
    >
      <g transform={heroTransform(layout)}>
        <path d="M-42-22L-10-5" stroke={ink} strokeWidth="32" strokeLinecap="round" />
        <path d="M-42-22L-10-5" stroke={COLORS.tunic} strokeWidth="22" strokeLinecap="round" />
        <circle cx="0" cy="0" r="16" fill={COLORS.skin} {...line} strokeWidth={4.5} />
        <path
          d="M-6-10Q4-14 10-6"
          fill="none"
          stroke={ink}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

// ---- The sword ---------------------------------------------------------------------------

/** The golden sword: pommel, grip, crossguard and the blade with its separators. */
export function SwordArt({ layout }: { layout: BladeLayout }) {
  const {
    width: w,
    height: h,
    slot: s,
    bladeY: y,
    guardLeft,
    bladeLeft,
    bladeRight,
    tipX,
  } = layout;
  const half = 0.6 * s;
  return (
    <svg className="lm-layer" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {/* Pommel and grip: the hero's fist covers most of it */}
      <circle cx={guardLeft - 0.57 * s} cy={y} r={0.13 * s} fill={sun} {...line} />
      <rect
        x={guardLeft - 0.5 * s}
        y={y - 0.14 * s}
        width={0.52 * s}
        height={0.28 * s}
        rx={0.07 * s}
        fill={COLORS.wood}
        {...line}
      />
      <path
        d={`M${guardLeft - 0.14 * s} ${y - 0.12 * s}l${0.08 * s} ${0.24 * s}`}
        stroke={ink}
        strokeWidth="3"
        opacity="0.35"
        strokeLinecap="round"
      />
      {/* Blade, with a lighter upper bevel */}
      <path
        d={`M${bladeLeft} ${y - half}L${bladeRight} ${y - half}L${tipX} ${y}L${bladeRight} ${y + half}L${bladeLeft} ${y + half}Z`}
        fill={sun}
        {...line}
      />
      <path
        d={`M${bladeLeft + 4} ${y - half + 4}L${bladeRight} ${y - half + 4}L${tipX - 10} ${y - 2}L${bladeLeft + 4} ${y - 2}Z`}
        fill="#ffe57f"
      />
      <path
        d={`M${bladeLeft + 0.12 * s} ${y - half + 0.11 * s}L${bladeRight - 0.1 * s} ${y - half + 0.11 * s}`}
        stroke={cloud}
        strokeWidth={0.05 * s}
        strokeLinecap="round"
        opacity="0.75"
      />
      {/* Crossguard */}
      <rect
        x={guardLeft}
        y={y - 0.78 * s}
        width={0.25 * s}
        height={1.56 * s}
        rx={0.1 * s}
        fill={COLORS.goldDeep}
        {...line}
      />
      <circle cx={guardLeft + 0.125 * s} cy={y - 0.8 * s} r={0.14 * s} fill={sun} {...line} />
      <circle cx={guardLeft + 0.125 * s} cy={y + 0.8 * s} r={0.14 * s} fill={sun} {...line} />
      <circle
        cx={guardLeft + 0.125 * s}
        cy={y}
        r={0.09 * s}
        fill={skyDeep}
        stroke={ink}
        strokeWidth="3"
      />
      {/* Hyphens and spaces: fixed decorations between slots */}
      {layout.separators.map((separator) =>
        separator.char === '-' ? (
          <rect
            key={separator.x}
            x={separator.x - 0.09 * s}
            y={separator.y - 0.035 * s}
            width={0.18 * s}
            height={0.07 * s}
            rx={0.035 * s}
            fill={ink}
          />
        ) : (
          <path
            key={separator.x}
            d={`M${separator.x} ${separator.y - 0.08 * s}L${separator.x + 0.06 * s} ${separator.y}L${separator.x} ${separator.y + 0.08 * s}L${separator.x - 0.06 * s} ${separator.y}Z`}
            fill={cloud}
            stroke={ink}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ),
      )}
    </svg>
  );
}

/** Soft lightning around the powered-up sword: a few slow bolts, never fast flashing. */
export function Lightning({ layout, calm }: { layout: BladeLayout; calm: boolean }) {
  const { width: w, height: h, slot: s, bladeY: y, bladeLeft, tipX } = layout;
  const length = tipX - bladeLeft;
  const bolts = [
    { at: 0.2, up: true },
    { at: 0.48, up: false },
    { at: 0.72, up: true },
    { at: 0.95, up: false },
  ].slice(0, calm ? 2 : 4);
  return (
    <svg
      className="lm-layer lm-lightning"
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
    >
      {bolts.map((bolt, i) => {
        const x = bladeLeft + bolt.at * length;
        const d = bolt.up ? -1 : 1;
        const y0 = y + d * 0.68 * s;
        const path = `M${x} ${y0}L${x + 0.16 * s} ${y0 + d * 0.3 * s}L${x - 0.04 * s} ${y0 + d * 0.36 * s}L${x + 0.14 * s} ${y0 + d * 0.72 * s}`;
        return (
          <g key={i} className="lm-bolt" style={{ animationDelay: `${i * (calm ? 700 : 450)}ms` }}>
            <path
              d={path}
              fill="none"
              stroke={sun}
              strokeWidth="14"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.55"
            />
            <path
              d={path}
              fill="none"
              stroke={cloud}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        );
      })}
    </svg>
  );
}

// ---- Stones and slots ------------------------------------------------------------------

/** A round gem-like stone with its letter in dark ink, in a 100 × 100 box. */
export function StoneFace({ letter, color }: { letter: string; color: string }) {
  return (
    <svg className="lm-face" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="45" fill={color} stroke={ink} strokeWidth="5" />
      <circle cx="50" cy="50" r="35" fill="none" stroke={cloud} strokeWidth="3" opacity="0.35" />
      <ellipse
        cx="32"
        cy="26"
        rx="12"
        ry="6.5"
        transform="rotate(-35 32 26)"
        fill={cloud}
        opacity="0.75"
      />
      <text
        x="50"
        y={LETTER_BASELINE}
        textAnchor="middle"
        fontFamily={theme.font.letters}
        fontWeight="700"
        fontSize={LETTER_SIZE}
        fill={ink}
      >
        {letter}
      </text>
    </svg>
  );
}

/**
 * An empty socket on the blade, with its letter's outline: clear, faint or none. The letter is
 * filled with the socket's own color over its stroke, so only the outer edge shows: a clean
 * outline even where a glyph's contours overlap.
 */
export function SocketArt({
  letter,
  outline,
}: {
  letter: string;
  outline: 'clear' | 'faint' | 'none';
}) {
  return (
    <svg className="lm-face" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="45" fill={COLORS.socket} stroke={ink} strokeWidth="4" />
      <path
        d="M17 62A35 35 0 0 0 83 62"
        fill="none"
        stroke="#fff3c4"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.8"
      />
      <text
        className="lm-outline"
        data-outline={outline}
        x="50"
        y={LETTER_BASELINE}
        textAnchor="middle"
        fontFamily={theme.font.letters}
        fontWeight="700"
        fontSize={LETTER_SIZE}
        fill={COLORS.socket}
        stroke={ink}
        strokeWidth="6"
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {letter}
      </text>
    </svg>
  );
}

// ---- Little pictures ---------------------------------------------------------------------

/** A gear and a pencil: for a grown-up, "add his name in the settings". */
export function NoNameArt() {
  const teeth = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <g transform="translate(42 54)">
        {teeth.map((angle) => (
          <rect
            key={angle}
            x="-8"
            y="-36"
            width="16"
            height="16"
            rx="3"
            fill="#c9cfdc"
            {...line}
            strokeWidth={4}
            transform={`rotate(${angle})`}
          />
        ))}
        <circle r="27" fill="#c9cfdc" {...line} strokeWidth={4} />
        <circle r="10" fill={cloud} {...line} strokeWidth={4} />
      </g>
      <g transform="translate(66 46) rotate(40)">
        <rect x="-9" y="-40" width="18" height="56" rx="3" fill={sun} {...line} strokeWidth={4} />
        <rect x="-9" y="-48" width="18" height="12" rx="4" fill={berry} {...line} strokeWidth={4} />
        <path d="M-9 16L0 34L9 16Z" fill="#f6cba4" {...line} strokeWidth={4} />
        <path d="M-3.5 27L0 34L3.5 27Z" fill={ink} />
      </g>
    </svg>
  );
}

/** A golden crown, on the finish card when there's no portrait. */
export function CrownArt() {
  return (
    <svg viewBox="0 0 120 100" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <path d="M14 82L8 26L38 52L60 14L82 52L112 26L106 82Z" fill={sun} {...line} strokeWidth={6} />
      <rect
        x="12"
        y="76"
        width="96"
        height="16"
        rx="6"
        fill={COLORS.goldDeep}
        {...line}
        strokeWidth={6}
      />
      <circle cx="60" cy="60" r="9" fill={coral} stroke={ink} strokeWidth="4" />
      <circle cx="34" cy="66" r="6" fill={skyDeep} stroke={ink} strokeWidth="4" />
      <circle cx="86" cy="66" r="6" fill={grape} stroke={ink} strokeWidth="4" />
      <circle cx="8" cy="24" r="6" fill={cloud} stroke={ink} strokeWidth="4" />
      <circle cx="60" cy="12" r="6" fill={cloud} stroke={ink} strokeWidth="4" />
      <circle cx="112" cy="24" r="6" fill={cloud} stroke={ink} strokeWidth="4" />
    </svg>
  );
}

/** A big round "next" button face: a white arrow on blue, in a 100 × 100 box. */
export function NextArt() {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <circle cx="50" cy="50" r="44" fill={skyDeep} {...line} />
      <path d="M34 28L72 50L34 72Z" fill={cloud} {...line} strokeWidth={6} />
    </svg>
  );
}

/** The ribbon banner with the word in big gold letters. */
export function Banner({ text, fontSize }: { text: string; fontSize: number }) {
  const chars = [...text].length;
  const band = Math.max(chars * fontSize * 0.74 + fontSize * 1.2, fontSize * 3.2);
  const height = fontSize * 1.6;
  const tail = fontSize * 0.9;
  const width = band + tail * 2;
  const top = fontSize * 0.25;
  return (
    <svg
      viewBox={`-6 -6 ${width + 12} ${height + top + 12}`}
      width={width + 12}
      height={height + top + 12}
      aria-hidden="true"
    >
      {/* Tails */}
      <path
        d={`M${tail * 1.1} ${top + height * 0.25}L0 ${top + height * 0.25}L${tail * 0.45} ${top + height * 0.62}L0 ${top + height}L${tail * 1.1} ${top + height}Z`}
        fill="#2b6fbf"
        {...line}
      />
      <path
        d={`M${width - tail * 1.1} ${top + height * 0.25}L${width} ${top + height * 0.25}L${width - tail * 0.45} ${top + height * 0.62}L${width} ${top + height}L${width - tail * 1.1} ${top + height}Z`}
        fill="#2b6fbf"
        {...line}
      />
      {/* Band */}
      <rect
        x={tail}
        y="0"
        width={band}
        height={height}
        rx={fontSize * 0.18}
        fill={skyDeep}
        {...line}
      />
      <text
        x={tail + band / 2}
        y={height / 2 + fontSize * 0.36}
        textAnchor="middle"
        fontFamily={theme.font.letters}
        fontWeight="700"
        fontSize={fontSize}
        fill={sun}
        stroke={ink}
        strokeWidth={Math.max(4, fontSize * 0.07)}
        strokeLinejoin="round"
        paintOrder="stroke"
        letterSpacing={fontSize * 0.04}
      >
        {text}
      </text>
    </svg>
  );
}
