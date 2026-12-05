import './kit.css';
import type { CSSProperties } from 'react';
import { theme } from './theme';

export interface SleepingHeroProps {
  /** Blanket color. */
  color?: string;
  /** Mask and cape color. */
  accent?: string;
  className?: string;
  style?: CSSProperties;
}

const { ink, cloud, coral, sun, sky, berry } = theme.colors;
const outline = {
  stroke: ink,
  strokeWidth: 6,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

function Star({ x, y, r }: { x: number; y: number; r: number }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? r : r * 0.45;
    return `${(x + radius * Math.cos(angle)).toFixed(1)},${(y + radius * Math.sin(angle)).toFixed(1)}`;
  });
  return (
    <polygon
      points={points.join(' ')}
      fill={sun}
      stroke={ink}
      strokeWidth="4"
      strokeLinejoin="round"
    />
  );
}

/**
 * A little hero asleep on a cloud under a blanket, breathing slowly while stars float up.
 * Used for resting screens: "coming soon" placeholders and the end of play time.
 */
export function SleepingHero({ color = sky, accent = coral, className, style }: SleepingHeroProps) {
  return (
    <div className={className ? `lh-sleeping ${className}` : 'lh-sleeping'} style={style}>
      <svg viewBox="0 0 400 260" role="img" aria-label="A sleeping hero">
        {/* Cloud bed */}
        <path
          d="M70 236C46 236 38 214 54 202C44 182 64 164 86 172C94 152 124 148 138 162C150 146 180 146 192 162C206 148 234 150 244 166C258 152 290 154 298 174C320 166 346 180 342 202C362 210 356 236 332 236Z"
          fill={cloud}
          {...outline}
        />
        {/* Pillow */}
        <rect
          x="56"
          y="118"
          width="104"
          height="58"
          rx="24"
          fill={theme.colors.paper}
          {...outline}
        />
        {/* Head */}
        <circle cx="112" cy="128" r="44" fill="#f6cba4" {...outline} />
        <path
          d="M72 116C74 86 104 74 132 84C144 88 152 98 155 110C140 100 118 98 102 106C92 101 80 106 72 116Z"
          fill="#6b4430"
          {...outline}
          strokeWidth="5"
        />
        {/* Mask with closed eyes */}
        <path
          d="M70 124C88 112 136 112 155 124L153 142C136 134 88 134 72 142Z"
          fill={accent}
          {...outline}
          strokeWidth="5"
        />
        <path
          d="M89 130Q97 137 105 130M119 130Q127 137 135 130"
          fill="none"
          stroke={ink}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M103 153Q112 160 121 153"
          fill="none"
          stroke={ink}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="137" cy="150" r="6" fill={berry} opacity="0.35" />
        {/* Blanket, cape and emblem: they breathe together */}
        <g className="lh-sleeping__breath">
          <path
            d="M340 172C354 168 372 178 376 196C362 202 348 200 338 194Z"
            fill={accent}
            {...outline}
          />
          <path
            d="M138 150C168 124 228 118 270 124C312 130 342 144 352 168C360 188 352 208 330 210L152 210C132 210 124 190 130 172Z"
            fill={color}
            {...outline}
          />
          <path
            d="M150 196C200 202 280 202 344 192"
            fill="none"
            stroke={ink}
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.25"
          />
          <Star x={246} y={164} r={22} />
        </g>
        {/* Stars floating up */}
        {[
          { x: 166, y: 78, r: 13, delay: '0s' },
          { x: 190, y: 56, r: 10, delay: '1.4s' },
          { x: 212, y: 38, r: 8, delay: '2.8s' },
        ].map((s) => (
          <g key={s.delay} className="lh-sleeping__float" style={{ animationDelay: s.delay }}>
            <Star x={s.x} y={s.y} r={s.r} />
          </g>
        ))}
      </svg>
    </div>
  );
}
