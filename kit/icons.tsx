import { theme } from './theme';

const { ink, cloud, coral, sun, sky, mint } = theme.colors;
const line = {
  stroke: ink,
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

/** A sticker-style house in a 100 × 100 box: the picture for "home". */
export function HouseIcon() {
  return (
    <g>
      <circle cx="50" cy="50" r="40" fill={cloud} {...line} />
      <path d="M31 50 L31 72 L69 72 L69 50" fill={sun} {...line} />
      <path d="M24 52 L50 28 L76 52 Z" fill={coral} {...line} />
      <rect x="44" y="56" width="12" height="16" rx="3" fill={sky} {...line} />
    </g>
  );
}

/** A circular arrow in a 100 × 100 box: the picture for "play again". */
export function AgainIcon() {
  return (
    <g>
      <circle cx="50" cy="50" r="44" fill={mint} {...line} />
      <path
        d="M65.3 39.1 A20 20 0 1 1 34.7 39.1"
        fill="none"
        stroke={cloud}
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M43 29.2 L25.7 34.2 L41.1 47.1 Z"
        fill={cloud}
        stroke={cloud}
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </g>
  );
}

/** A big friendly star with a smile, centered in a 200 × 200 box. */
export function HappyStar() {
  return (
    <g>
      <path
        d="M100 14 L125 70 L186 76 L140 117 L154 177 L100 146 L46 177 L60 117 L14 76 L75 70 Z"
        fill={sun}
        stroke={ink}
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <circle cx="84" cy="98" r="7" fill={ink} />
      <circle cx="116" cy="98" r="7" fill={ink} />
      <path
        d="M84 118 Q100 132 116 118"
        fill="none"
        stroke={ink}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="72" cy="114" r="7" fill={coral} opacity="0.5" />
      <circle cx="128" cy="114" r="7" fill={coral} opacity="0.5" />
    </g>
  );
}
