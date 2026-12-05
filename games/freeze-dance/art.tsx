import { useMemo, type CSSProperties } from 'react';
import { random, theme, type StageSize } from '@kit';
import { HeroFigure } from './Hero';
import type { Layout } from './layout';
import type { Pose } from './poses';
import type { Tempo } from './timeline';

const { ink, cloud, sun } = theme.colors;

/** Lightning Freeze's palette: night, electric blue, lightning yellow, ice. */
export const WORLD = {
  night: '#151d55',
  nightHigh: '#22307a',
  electric: '#2f6bff',
  stage: '#3346b8',
  stageTop: '#4a62dd',
  bolt: sun,
  ice: '#bfe9ff',
  iceLight: '#eefaff',
  iceDeep: '#7cc8f2',
  snail: '#4cc9a0',
  shell: '#ff9f43',
} as const;

const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

/** A four-pointed twinkle. */
function sparklePath(x: number, y: number, r: number): string {
  const s = r * 0.28;
  return `M${x} ${y - r}Q${x + s} ${y - s} ${x + r} ${y}Q${x + s} ${y + s} ${x} ${y + r}Q${x - s} ${y + s} ${x - r} ${y}Q${x - s} ${y - s} ${x} ${y - r}Z`;
}

/** Stars at fixed spots across the sky, as shares of the screen. */
const STARS = [
  [0.08, 0.34, 1],
  [0.17, 0.12, 0.7],
  [0.27, 0.27, 0.8],
  [0.37, 0.07, 0.6],
  [0.62, 0.1, 0.8],
  [0.71, 0.24, 0.7],
  [0.83, 0.08, 1],
  [0.93, 0.3, 0.7],
  [0.5, 0.2, 0.5],
  [0.04, 0.6, 0.6],
  [0.96, 0.55, 0.8],
] as const;

/** An open stage under a night sky, with two sweeping spotlights and a glow that pulses with the beat. */
export function Backdrop({ stage, layout }: { stage: StageSize; layout: Layout }) {
  const { width: W, height: H } = stage;
  const { hero } = layout;
  const u = Math.min(H, W * 0.75);
  const floor = hero.floor;
  const edge = floor - 0.05 * u;
  return (
    <svg
      className="fd-backdrop"
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      overflow="visible"
      aria-hidden="true"
    >
      <rect x={-W} y={-H} width={W * 3} height={H * 3} fill={WORLD.night} />
      {/* A lighter band of sky above the stage */}
      <ellipse cx={W / 2} cy={edge} rx={W * 0.75} ry={H * 0.45} fill={WORLD.nightHigh} />
      {STARS.map(([x, y, size], i) => (
        <path
          key={i}
          className="fd-star"
          style={{ animationDelay: `${-i * 0.7}s` }}
          d={sparklePath(x * W, y * H, 0.03 * u * size)}
          fill={i % 3 === 0 ? sun : '#fff6c8'}
        />
      ))}
      {/* Spotlights from the top corners */}
      <g
        className="fd-beam fd-beam--left"
        style={{ transformOrigin: `${0.06 * W}px ${-0.02 * H}px` }}
      >
        <path
          d={`M${0.06 * W} ${-0.02 * H}L${hero.x - 0.32 * u} ${floor}L${hero.x + 0.02 * u} ${floor}Z`}
          fill="#fff7cf"
          opacity="0.13"
        />
      </g>
      <g
        className="fd-beam fd-beam--right"
        style={{ transformOrigin: `${0.94 * W}px ${-0.02 * H}px` }}
      >
        <path
          d={`M${0.94 * W} ${-0.02 * H}L${hero.x - 0.02 * u} ${floor}L${hero.x + 0.32 * u} ${floor}Z`}
          fill="#cfeaff"
          opacity="0.13"
        />
      </g>
      {/* The beat glow behind the hero */}
      <ellipse
        className="fd-glow"
        cx={hero.x}
        cy={floor - hero.height * 0.45}
        rx={hero.height * 0.5}
        ry={hero.height * 0.52}
        fill="#6f8dff"
      />
      {/* The stage: a big rounded platform with a lightning-yellow edge */}
      <path
        d={`M${-W} ${edge}L${2 * W} ${edge}L${2 * W} ${H * 3}L${-W} ${H * 3}Z`}
        fill={WORLD.stage}
      />
      <ellipse
        cx={hero.x}
        cy={floor}
        rx={hero.height * 0.62}
        ry={0.06 * u}
        fill={WORLD.stageTop}
        stroke={ink}
        strokeWidth="5"
      />
      <path d={`M${-W} ${edge}L${2 * W} ${edge}`} stroke={ink} strokeWidth="14" />
      <path d={`M${-W} ${edge}L${2 * W} ${edge}`} stroke={sun} strokeWidth="6" />
    </svg>
  );
}

// ---- Ice ---------------------------------------------------------------------------------

interface Shard {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  delay: number;
}

/** Ice shards along every edge of the screen, pointing in. The same every time. */
function shardsFor({ width: W, height: H }: StageSize): Shard[] {
  const rng = random('lightning-freeze-ice');
  const u = Math.min(H, W * 0.75);
  const shards: Shard[] = [];
  const edge = (
    from: number,
    to: number,
    place: (along: number) => [number, number],
    angle: number,
  ) => {
    const count = Math.max(3, Math.round((to - from) / (0.11 * u)));
    for (let i = 0; i <= count; i++) {
      const along = from + ((to - from) * i) / count;
      const [x, y] = place(along);
      const big = i % 2 === 0;
      shards.push({
        x,
        y,
        angle: angle + (rng() - 0.5) * 50,
        length: (big ? 0.15 : 0.08) * u * (0.75 + rng() * 0.6),
        width: (big ? 0.07 : 0.05) * u,
        delay: Math.round(rng() * 160),
      });
    }
  };
  edge(0, W, (x) => [x, 0], 0);
  edge(0, W, (x) => [x, H], 180);
  edge(0, H, (y) => [0, y], -90);
  edge(0, H, (y) => [W, y], 90);
  return shards;
}

/** One arm of a snowflake, as in the tile. */
const FLAKE_ARM = 'M0 0L0 -40M0 -26L-10 -34M0 -26L10 -34M0 -14L-8 -21M0 -14L8 -21';
const ANGLES = [0, 60, 120, 180, 240, 300];

function Snowflake({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 90})`}>
      <g className="fd-flake" style={{ animationDelay: `${delay}ms` }}>
        <g stroke={ink} strokeWidth="13" strokeLinecap="round" fill="none">
          {ANGLES.map((a) => (
            <path key={a} d={FLAKE_ARM} transform={`rotate(${a})`} />
          ))}
        </g>
        <g stroke={cloud} strokeWidth="6" strokeLinecap="round" fill="none">
          {ANGLES.map((a) => (
            <path key={a} d={FLAKE_ARM} transform={`rotate(${a})`} />
          ))}
        </g>
      </g>
    </g>
  );
}

/**
 * The freeze: a frosty edge, ice crystals growing in from every side and big snowflakes.
 * At the thaw, cracks run across and it all falls away.
 */
export function Frost({ stage }: { stage: StageSize }) {
  const shards = useMemo(() => shardsFor(stage), [stage]);
  const { width: W, height: H } = stage;
  const u = Math.min(H, W * 0.75);
  return (
    <div className="fd-frost" data-testid="ice" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} overflow="visible">
        {shards.map((s, i) => (
          <g
            key={i}
            transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.angle.toFixed(1)})`}
          >
            <g className="fd-shard" style={{ animationDelay: `${s.delay}ms` }}>
              <path
                d={`M${-s.width / 2} -4L${-s.width * 0.42} ${s.length * 0.62}L0 ${s.length}L${s.width * 0.42} ${s.length * 0.62}L${s.width / 2} -4Z`}
                fill={WORLD.iceLight}
                {...line}
                strokeWidth="4"
              />
              <path
                d={`M0 ${s.length * 0.9}L${-s.width * 0.18} ${s.length * 0.35}`}
                stroke={WORLD.iceDeep}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
          </g>
        ))}
        <Snowflake x={W * 0.14} y={H * 0.78} size={0.17 * u} delay={60} />
        <Snowflake x={W * 0.86} y={H * 0.2} size={0.19 * u} delay={20} />
        <Snowflake x={W * 0.84} y={H * 0.8} size={0.13 * u} delay={120} />
        <Snowflake x={W * 0.3} y={H * 0.16} size={0.12 * u} delay={90} />
        {/* Cracks for the thaw */}
        <g className="fd-cracks" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {[
            `M${W * 0.5} ${H * 0.02}L${W * 0.46} ${H * 0.14}L${W * 0.53} ${H * 0.22}L${W * 0.48} ${H * 0.32}`,
            `M${W * 0.02} ${H * 0.45}L${W * 0.12} ${H * 0.42}L${W * 0.18} ${H * 0.5}L${W * 0.27} ${H * 0.47}`,
            `M${W * 0.98} ${H * 0.5}L${W * 0.88} ${H * 0.54}L${W * 0.82} ${H * 0.47}L${W * 0.73} ${H * 0.52}`,
            `M${W * 0.4} ${H * 0.98}L${W * 0.43} ${H * 0.88}L${W * 0.37} ${H * 0.82}`,
          ].map((d) => (
            <g key={d}>
              <path d={d} stroke={WORLD.iceDeep} strokeWidth="12" />
              <path d={d} stroke={cloud} strokeWidth="5" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

/** A block of ice around the frozen hero. */
export function IceBlock() {
  return (
    <svg
      className="fd-iceblock"
      viewBox="0 0 260 300"
      width="100%"
      height="100%"
      aria-hidden="true"
    >
      <rect
        x="8"
        y="14"
        width="244"
        height="280"
        rx="34"
        fill={WORLD.ice}
        fillOpacity="0.38"
        stroke={ink}
        strokeWidth="5"
      />
      <path
        d="M30 60L30 130M44 40L44 70"
        stroke={cloud}
        strokeWidth="9"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d="M226 230L226 270M212 255L212 272"
        stroke={cloud}
        strokeWidth="9"
        strokeLinecap="round"
        opacity="0.9"
      />
    </svg>
  );
}

// ---- Copy the pose -------------------------------------------------------------------

/** The pose to copy: the hero's silhouette, big and dark on a bright card. */
export function PoseCard({ pose, id }: { pose: Pose; id: string }) {
  return (
    <div className="fd-card__face" data-testid="pose-card" data-pose={id}>
      <svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">
        <circle cx="100" cy="100" r="94" fill={cloud} stroke={ink} strokeWidth="5" />
        <circle cx="100" cy="100" r="84" fill="none" stroke={WORLD.ice} strokeWidth="10" />
        <svg x="22" y="18" width="156" height="170" viewBox="0 0 260 300" overflow="visible">
          <HeroFigure pose={pose} flat={WORLD.night} />
        </svg>
      </svg>
    </div>
  );
}

// ---- Slow and fast ---------------------------------------------------------------------

/** A friendly snail: slow music. */
function Snail() {
  return (
    <g>
      {/* Body and head */}
      <path
        d="M26 150C20 150 18 140 26 138L120 132C140 130 150 120 150 100L150 70C150 56 168 54 170 68L172 120C174 146 156 152 136 152Z"
        fill={WORLD.snail}
        {...line}
      />
      {/* Eye stalks */}
      <path d="M152 64L146 34M164 62L172 34" {...line} fill="none" />
      <circle cx="145" cy="30" r="9" fill={cloud} {...line} strokeWidth="4" />
      <circle cx="173" cy="30" r="9" fill={cloud} {...line} strokeWidth="4" />
      <circle cx="147" cy="31" r="3.5" fill={ink} />
      <circle cx="175" cy="31" r="3.5" fill={ink} />
      <path d="M152 92Q160 100 168 92" {...line} strokeWidth="4" fill="none" />
      {/* The shell: a big spiral */}
      <circle cx="84" cy="96" r="46" fill={WORLD.shell} {...line} />
      <path
        d="M84 96C84 88 96 88 96 98C96 110 78 112 74 98C70 80 94 72 104 88C116 106 100 128 80 126C56 124 48 96 62 78"
        fill="none"
        {...line}
        strokeWidth="5"
      />
    </g>
  );
}

/** A big lightning bolt: fast music. */
function Bolt() {
  return (
    <g>
      <path
        d="M118 14L60 104L96 104L72 186L148 76L110 76L136 14Z"
        fill={sun}
        {...line}
        strokeWidth="6"
      />
      <path
        d="M30 70L52 70M22 100L44 100M34 130L54 130"
        stroke={cloud}
        strokeWidth="8"
        strokeLinecap="round"
      />
    </g>
  );
}

/** The big snail or lightning cue, on a round badge. */
export function TempoCue({ tempo }: { tempo: Tempo }) {
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">
      <circle
        cx="100"
        cy="100"
        r="94"
        fill={tempo === 'slow' ? '#dff7ee' : WORLD.electric}
        stroke={ink}
        strokeWidth="6"
      />
      {tempo === 'slow' ? <Snail /> : <Bolt />}
    </svg>
  );
}

// ---- The cool-down ----------------------------------------------------------------------

/** A soft glowing circle that grows while breathing in and shrinks while breathing out. */
export function BreathCircle() {
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">
      <defs>
        <radialGradient id="fd-breath-glow">
          <stop offset="0%" stopColor="#fff6c8" stopOpacity="0.95" />
          <stop offset="62%" stopColor="#ffe27a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffd23f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="100" fill="url(#fd-breath-glow)" />
      <circle cx="100" cy="100" r="70" fill="none" stroke={cloud} strokeWidth="5" opacity="0.8" />
    </svg>
  );
}

/** Three little stars above the hero, one lighting up for each breath done. */
export function BreathStars({ done }: { done: number }) {
  return (
    <svg viewBox="0 0 200 60" width="100%" height="100%" aria-hidden="true">
      {[40, 100, 160].map((x, i) => (
        <path
          key={x}
          className="fd-breath-star"
          data-lit={i < done}
          d={sparklePath(x, 30, 26)}
          fill={i < done ? sun : '#8f9fe6'}
          stroke={ink}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

// ---- Buttons and friends ------------------------------------------------------------------

/** The big lightning button. */
export function StartButtonArt() {
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">
      <circle cx="100" cy="106" r="90" fill={ink} opacity="0.25" />
      <circle cx="100" cy="100" r="90" fill={WORLD.electric} stroke={ink} strokeWidth="6" />
      <circle cx="100" cy="100" r="74" fill="none" stroke={cloud} strokeWidth="9" opacity="0.9" />
      <path
        d="M112 30L66 108L96 108L80 172L138 88L106 88L126 30Z"
        fill={sun}
        {...line}
        strokeWidth="6"
      />
    </svg>
  );
}

/** The dance buddy when no photo was chosen: a little cloud with a lightning tail. */
export function SparkBuddy() {
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">
      <path
        d="M100 150L86 182L104 176L96 198L124 164L106 168L116 150Z"
        fill={sun}
        {...line}
        strokeWidth="4"
      />
      <path
        d="M52 152C24 152 18 116 44 108C40 76 76 60 98 80C110 52 160 58 158 96C186 98 188 152 152 152Z"
        fill={cloud}
        {...line}
      />
      <circle cx="84" cy="112" r="7" fill={ink} />
      <circle cx="122" cy="112" r="7" fill={ink} />
      <circle cx="86" cy="109.5" r="2.4" fill={cloud} />
      <circle cx="124" cy="109.5" r="2.4" fill={cloud} />
      <path d="M92 126Q103 138 114 126" fill="none" {...line} strokeWidth="4.5" />
      <circle cx="70" cy="126" r="7" fill="#f59a8c" opacity="0.6" />
      <circle cx="136" cy="126" r="7" fill="#f59a8c" opacity="0.6" />
    </svg>
  );
}

/** A photo from the parent area in a round frame. */
export function PhotoBuddy({ src }: { src: string }) {
  return (
    <div className="fd-photo">
      <img src={src} alt="" draggable={false} />
    </div>
  );
}

/** Soft lightning trails and speed streaks around the dancing hero. */
export function Trails() {
  const bolt = (x: number, y: number, flip: boolean, i: number) => (
    <path
      key={`${x}-${y}`}
      className="fd-trail"
      style={{ '--i': i } as CSSProperties}
      transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}
      d="M0 0L26 -18L22 -4L52 -20L40 4L66 -6"
      fill="none"
      stroke={sun}
      strokeWidth="9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
  return (
    <svg className="fd-trails" viewBox="0 0 260 300" width="100%" height="100%" aria-hidden="true">
      <g opacity="0.9">
        {bolt(4, 120, false, 0)}
        {bolt(256, 150, true, 1)}
        {bolt(10, 220, false, 1)}
        {bolt(250, 80, true, 0)}
      </g>
      <g stroke={cloud} strokeWidth="7" strokeLinecap="round" opacity="0.55">
        <path className="fd-streak" d="M-30 170L10 170" />
        <path className="fd-streak" d="M-40 196L4 196" style={{ animationDelay: '-0.3s' }} />
        <path className="fd-streak fd-streak--right" d="M250 182L290 182" />
        <path
          className="fd-streak fd-streak--right"
          d="M256 210L300 210"
          style={{ animationDelay: '-0.3s' }}
        />
      </g>
    </svg>
  );
}
