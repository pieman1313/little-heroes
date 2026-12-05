import { theme } from '@kit';
import { HeroFigure } from './Hero';
import { DANCES, NEUTRAL } from './poses';

const { ink, cloud, sun } = theme.colors;
const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

function Note({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse
        cx="0"
        cy="0"
        rx="7"
        ry="5.5"
        transform="rotate(-20)"
        fill={cloud}
        {...line}
        strokeWidth="3"
      />
      <path
        d="M6 -2L6 -26L16 -20"
        fill="none"
        stroke={cloud}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/** One arm of the snowflake, drawn twice: a dark outline, then white on top. */
const ARM = 'M0 0L0 -40M0 -26L-10 -34M0 -26L10 -34M0 -14L-8 -21M0 -14L8 -21';
const ANGLES = [0, 60, 120, 180, 240, 300];

/** A fist-pump from the hero's dance. */
const DANCING = DANCES.mid.frames[0]?.pose ?? NEUTRAL;

/** Freeze Dance (Lightning Freeze): the speedster dancing between lightning and ice. */
export function Tile() {
  return (
    <svg
      viewBox="0 0 280 200"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="280" height="200" fill="#1d2876" />
      {/* The icy half */}
      <path
        d="M178 0L280 0L280 200L170 200L196 136L174 124L204 58L184 48L196 0Z"
        fill="#bfe9ff"
        {...line}
      />
      {/* Ice shards along the top of the icy half */}
      <path
        d="M214 -4L224 30L234 -4Z M244 -4L252 22L262 -4Z"
        fill="#eefaff"
        {...line}
        strokeWidth="4"
      />
      {/* Speed streaks and a lightning bolt behind the hero */}
      <path
        d="M10 60L44 60M6 150L36 150M18 176L52 176"
        stroke={cloud}
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path d="M50 14L20 82L44 82L28 140L82 62L56 62L74 14Z" fill={sun} {...line} />
      <Note x={22} y={118} />
      <Note x={168} y={34} />
      {/* A snowflake */}
      <g transform="translate(238 120) scale(0.8)">
        <g stroke={ink} strokeWidth="11" strokeLinecap="round" fill="none">
          {ANGLES.map((angle) => (
            <path key={angle} d={ARM} transform={`rotate(${angle})`} />
          ))}
        </g>
        <g stroke={cloud} strokeWidth="5" strokeLinecap="round" fill="none">
          {ANGLES.map((angle) => (
            <path key={angle} d={ARM} transform={`rotate(${angle})`} />
          ))}
        </g>
      </g>
      {/* The hero, mid-dance */}
      <svg x="46" y="4" width="174" height="200" viewBox="0 0 260 300" overflow="visible">
        <HeroFigure pose={DANCING} />
      </svg>
    </svg>
  );
}
