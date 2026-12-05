import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react';
import { sfx, theme } from '@kit';
import { Pips } from './art';
import { easeOutCubic, easeOutCubicInverse, edgeCrossings, spinEnd } from './motion';

/** About 1.5 s of spinning, then a short pause on the result. */
export const SPIN_MS = 1500;
const CALM_SPIN_MS = 1000;
const SETTLE_MS = 300;

const SECTOR_COLORS = [theme.colors.sun, theme.colors.sky, theme.colors.mint];
const { ink, cloud, coral } = theme.colors;
const DIAL = 82;

function point(angle: number, radius: number): [number, number] {
  const a = (angle * Math.PI) / 180;
  return [100 + radius * Math.sin(a), 100 - radius * Math.cos(a)];
}

/** Sector `index` (0-based) of `count`, centered on the top when the dial is at rest. */
function sectorPath(index: number, count: number): string {
  const size = 360 / count;
  const [x0, y0] = point(index * size - size / 2, DIAL);
  const [x1, y1] = point(index * size + size / 2, DIAL);
  return `M100 100 L${x0.toFixed(2)} ${y0.toFixed(2)} A${DIAL} ${DIAL} 0 ${size > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

export interface SpinnerProps {
  player: number;
  /** 2 (halves) or 3 (thirds). */
  max: number;
  size: number;
  /** The player's face in the middle. */
  face: ReactNode;
  /** The number it shows: the latest spin. */
  result: number | null;
  /** Turning toward `result`; a new `spinKey` starts a new spin. */
  spinning: boolean;
  spinKey: string;
  /** Hops already taken from the result: that many dots dim. */
  used: number;
  /** Not this player's turn. */
  dim: boolean;
  /** Waiting for a person's tap: a gentle bounce. */
  waiting: boolean;
  calm: boolean;
  /** Missing for the robot, which spins by itself. */
  onTap?: () => void;
  onStopped: () => void;
}

/**
 * A round dial in halves or thirds, each with a numeral and dots, under a fixed pointer.
 * Tapping it spins the dial for about 1.5 s with ticks, and it stops with the result upright
 * under the pointer.
 */
export function Spinner(props: SpinnerProps) {
  const { player, max, size, face, result, spinning, spinKey, used, dim, waiting, calm } = props;
  const dial = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const stopped = useEffectEvent(() => props.onStopped());

  useEffect(() => {
    const element = dial.current;
    if (!spinning || result === null || !element) return;
    const from = angle.current;
    const to = spinEnd(from, result, max, calm ? 1 : 3, Math.random() * 2 - 1);
    const duration = calm ? CALM_SPIN_MS : SPIN_MS;
    const keyframes: Keyframe[] = [];
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      keyframes.push({
        offset: t,
        transform: `rotate(${(from + (to - from) * easeOutCubic(t)).toFixed(2)}deg)`,
      });
    }
    const animation = element.animate(keyframes, { duration, easing: 'linear' });
    const timers = edgeCrossings(from, to, max).map((crossing) =>
      window.setTimeout(
        () => sfx.play('tick', 0.8),
        duration * easeOutCubicInverse((crossing - from) / (to - from)),
      ),
    );
    let settle: number | undefined;
    const finish = () => {
      angle.current = to % 360;
      element.style.transform = `rotate(${angle.current}deg)`;
    };
    animation.finished
      .then(() => {
        finish();
        animation.cancel();
        sfx.play('pop');
        settle = window.setTimeout(stopped, SETTLE_MS);
      })
      .catch(() => {});
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(settle);
      if (animation.playState === 'running') {
        // Interrupted (leaving the game, or a re-run in development): stop where it lands.
        animation.cancel();
        finish();
      }
    };
  }, [spinning, spinKey, result, max, calm]);

  const sectors = Array.from({ length: max }, (_, i) => i);
  const sectorSize = 360 / max;
  const showing = result !== null && !spinning;

  return (
    <button
      type="button"
      className="nr-spinner"
      aria-label={`Spinner ${player + 1}`}
      aria-disabled={!props.onTap || !waiting}
      data-spinner={player}
      data-spin={result ?? ''}
      data-spinning={spinning}
      data-dim={dim}
      data-waiting={waiting}
      style={{ width: size, height: size }}
      onPointerDown={(event) => {
        if (event.isPrimary && waiting) props.onTap?.();
      }}
      onClick={(event) => {
        if (event.detail === 0 && waiting) props.onTap?.();
      }}
    >
      <div className="nr-spinner__bounce">
        <div className="nr-spinner__face-plate">
          <div ref={dial} className="nr-spinner__dial">
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="100" cy="100" r={DIAL + 7} fill={ink} />
              {sectors.map((i) => {
                const lit = !showing || result === i + 1;
                return (
                  <g key={i} opacity={lit ? 1 : 0.45}>
                    <path
                      d={sectorPath(i, max)}
                      fill={SECTOR_COLORS[i] ?? cloud}
                      stroke={ink}
                      strokeWidth={4}
                      strokeLinejoin="round"
                    />
                    {/* Numeral and dots side by side, upright when the sector is on top */}
                    <g transform={`rotate(${i * sectorSize} 100 100)`}>
                      <text
                        x="76"
                        y="70"
                        textAnchor="middle"
                        fontFamily={theme.font.letters}
                        fontWeight="700"
                        fontSize={max === 2 ? 44 : 40}
                        fill={ink}
                      >
                        {i + 1}
                      </text>
                      <Pips
                        count={i + 1}
                        x={124}
                        y={54}
                        step={6}
                        r={3.3}
                        dimFrom={showing && result === i + 1 ? i + 1 - used : Infinity}
                      />
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>
          <svg className="nr-spinner__overlay" viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="31" fill={cloud} stroke={ink} strokeWidth={4.5} />
            <path
              d="M100 36 L84 4 L116 4 Z"
              fill={coral}
              stroke={ink}
              strokeWidth={4.5}
              strokeLinejoin="round"
            />
          </svg>
          <div className="nr-spinner__face">{face}</div>
        </div>
      </div>
    </button>
  );
}
