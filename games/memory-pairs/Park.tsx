import { theme, useStageSize } from '@kit';
import { palette } from './heroes';
import { lineupHeight } from './layout';

const { cloud, sun, grass } = theme.colors;

/** Distant rooftops: x and width as a share of the screen, height as a share of the sky. */
const ROOFS = [
  { x: 0.0, w: 0.09, h: 0.42, roof: 'flat' },
  { x: 0.085, w: 0.07, h: 0.6, roof: 'peak' },
  { x: 0.15, w: 0.1, h: 0.34, roof: 'flat' },
  { x: 0.31, w: 0.08, h: 0.5, roof: 'dome' },
  { x: 0.55, w: 0.11, h: 0.38, roof: 'flat' },
  { x: 0.655, w: 0.07, h: 0.56, roof: 'peak' },
  { x: 0.8, w: 0.09, h: 0.46, roof: 'flat' },
  { x: 0.885, w: 0.12, h: 0.32, roof: 'dome' },
] as const;

const TREES = [0.05, 0.21, 0.27, 0.47, 0.73, 0.94];

/**
 * A calm daytime city park: soft rooftops on the horizon, round trees and a meadow where
 * the team line-up stands. Low contrast and no outlines, so the cards stand out.
 */
export function Park() {
  const { width, height } = useStageSize();
  const w = Math.max(width, 1);
  const h = Math.max(height, 1);
  const horizon = h - lineupHeight(h) + 10;

  return (
    <svg
      className="mp-park"
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect width={w} height={h} fill={palette.park} />
      <circle cx={w - 72} cy={70} r={62} fill={sun} opacity="0.25" />
      <circle cx={w - 72} cy={70} r={40} fill={sun} opacity="0.9" />
      {[
        { x: 0.2 * w, y: 64, s: 1 },
        { x: 0.58 * w, y: 40, s: 0.8 },
      ].map(({ x, y, s }) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`} fill={cloud} opacity="0.85">
          <ellipse cx="0" cy="12" rx="62" ry="20" />
          <circle cx="-22" cy="2" r="22" />
          <circle cx="12" cy="-6" r="28" />
        </g>
      ))}
      {ROOFS.map(({ x, w: share, h: tall, roof }) => {
        const left = x * w;
        const bw = share * w;
        const top = horizon - tall * horizon * 0.62;
        const windows = [];
        for (let y = top + 18; y < horizon - 30; y += 34) {
          for (let wx = left + 12; wx < left + bw - 22; wx += 26) {
            windows.push(<rect key={`${wx}-${y}`} x={wx} y={y} width="12" height="16" rx="3" />);
          }
        }
        return (
          <g key={x}>
            <rect x={left} y={top} width={bw} height={horizon - top} fill="#c6ddf5" />
            {roof === 'peak' && (
              <path
                d={`M${left - 4} ${top}L${left + bw / 2} ${top - bw * 0.45}L${left + bw + 4} ${top}Z`}
                fill="#b3cdeb"
              />
            )}
            {roof === 'dome' && (
              <path
                d={`M${left + bw * 0.15} ${top}A${bw * 0.35} ${bw * 0.35} 0 0 1 ${left + bw * 0.85} ${top}Z`}
                fill="#b3cdeb"
              />
            )}
            {roof === 'flat' && (
              <rect x={left - 3} y={top - 8} width={bw + 6} height="10" rx="3" fill="#b3cdeb" />
            )}
            <g fill="#e3effc">{windows}</g>
          </g>
        );
      })}
      {TREES.map((x) => {
        const cx = x * w;
        const r = Math.min(46, h * 0.05);
        return (
          <g key={x}>
            <rect
              x={cx - 5}
              y={horizon - r * 1.4}
              width="10"
              height={r * 1.4}
              rx="4"
              fill="#a98463"
            />
            <circle cx={cx} cy={horizon - r * 1.7} r={r} fill={grass} opacity="0.9" />
          </g>
        );
      })}
      <rect y={horizon} width={w} height={h - horizon} fill={palette.meadow} />
      <path
        d={`M0 ${horizon + 2}Q${w / 2} ${horizon - 10} ${w} ${horizon + 2}L${w} ${horizon + 14}Q${w / 2} ${horizon + 2} 0 ${horizon + 14}Z`}
        fill="#a6dc84"
      />
    </svg>
  );
}
