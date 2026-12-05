import { theme } from '@kit';

const { ink, cloud, coral, sun } = theme.colors;

/** The star on the team badge, centered on (0, 0). */
export const BADGE_STAR =
  'M0 -13L3.9 -4.6L13 -4L6.2 2.3L8.1 11.4L0 6.8L-8.1 11.4L-6.2 2.3L-13 -4L-3.9 -4.6Z';

/** The team badge: a rounded shield with a star, centered on (0, 0), about 50 × 60. */
export function TeamBadge() {
  return (
    <>
      <path
        d="M0 -29C9 -23 18 -22 25 -22L25 1C25 17 14 27 0 33C-14 27 -25 17 -25 1L-25 -22C-18 -22 -9 -23 0 -29Z"
        fill={coral}
        stroke={ink}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d={BADGE_STAR} fill={sun} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
    </>
  );
}

/** Every card's back: the team badge in a frame. It fills a square card. */
export function CardBack() {
  return (
    <svg viewBox="0 0 100 100" className="mp-card-back" aria-hidden="true">
      <rect
        x="9"
        y="9"
        width="82"
        height="82"
        rx="12"
        fill="none"
        stroke={cloud}
        strokeWidth="3"
        opacity="0.45"
      />
      <g transform="translate(50 50)">
        <TeamBadge />
      </g>
    </svg>
  );
}
