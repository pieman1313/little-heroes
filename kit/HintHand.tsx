import './kit.css';
import { useEffect, useEffectEvent, useRef, type RefObject } from 'react';
import { prefersReducedMotion } from './useReducedMotion';
import { theme } from './theme';
import type { Point } from './types';

/**
 * Where the hand points: a position inside the hint's container, or the center of an
 * element (given directly or as a ref).
 */
export type HintTarget = Point | Element | RefObject<Element | null> | null | undefined;

export type HintHandProps = {
  /** Called once the hint has finished or was hidden by a touch. */
  onDone?: () => void;
  /** How many times the move is shown before the hand fades. Default 2. */
  loops?: number;
} & ({ gesture: 'tap'; at: HintTarget } | { gesture: 'drag'; path: HintTarget[] });

/** The fingertip inside the 84 × 100 hand drawing. */
const TIP = { x: 23, y: 6 };
/** Where the hand comes from and goes back to, relative to the target. */
const AWAY = { x: 64, y: 76 };

interface Frame {
  at: number;
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

function toLocal(target: HintTarget, container: Element): Point | null {
  const resolved = target && 'current' in target ? target.current : target;
  if (!resolved) return null;
  if (!(resolved instanceof Element)) return resolved;
  const box = container.getBoundingClientRect();
  const rect = resolved.getBoundingClientRect();
  return { x: rect.left + rect.width / 2 - box.left, y: rect.top + rect.height / 2 - box.top };
}

function tapFrames(p: Point): Frame[] {
  return [
    { at: 0, x: p.x + AWAY.x, y: p.y + AWAY.y, scale: 1, opacity: 0 },
    { at: 250, x: p.x + AWAY.x * 0.6, y: p.y + AWAY.y * 0.6, scale: 1, opacity: 1 },
    { at: 650, x: p.x, y: p.y, scale: 1, opacity: 1 },
    { at: 800, x: p.x, y: p.y, scale: 0.84, opacity: 1 },
    { at: 1000, x: p.x, y: p.y, scale: 1, opacity: 1 },
    { at: 1350, x: p.x + AWAY.x * 0.4, y: p.y + AWAY.y * 0.4, scale: 1, opacity: 1 },
    { at: 1650, x: p.x + AWAY.x, y: p.y + AWAY.y, scale: 1, opacity: 0 },
  ];
}

function dragFrames(points: Point[]): Frame[] {
  const first = points[0] as Point;
  const last = points[points.length - 1] as Point;
  const frames: Frame[] = [
    { at: 0, x: first.x + AWAY.x, y: first.y + AWAY.y, scale: 1, opacity: 0 },
    { at: 250, x: first.x + AWAY.x * 0.6, y: first.y + AWAY.y * 0.6, scale: 1, opacity: 1 },
    { at: 600, x: first.x, y: first.y, scale: 1, opacity: 1 },
    { at: 800, x: first.x, y: first.y, scale: 0.84, opacity: 1 },
  ];
  // Travel at an easy pace a child can follow.
  let t = 800;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as Point;
    const b = points[i] as Point;
    t += Math.max(120, Math.hypot(b.x - a.x, b.y - a.y) / 0.4);
    frames.push({ at: t, x: b.x, y: b.y, scale: 0.84, opacity: 1 });
  }
  frames.push(
    { at: t + 200, x: last.x, y: last.y, scale: 1, opacity: 1 },
    { at: t + 550, x: last.x + AWAY.x * 0.4, y: last.y + AWAY.y * 0.4, scale: 1, opacity: 1 },
    { at: t + 850, x: last.x + AWAY.x, y: last.y + AWAY.y, scale: 1, opacity: 0 },
  );
  return frames;
}

function toKeyframes(frames: Frame[]): { keyframes: Keyframe[]; duration: number } {
  const duration = frames[frames.length - 1]?.at ?? 1;
  return {
    duration,
    keyframes: frames.map((f) => ({
      offset: f.at / duration,
      opacity: f.opacity,
      transform: `translate(${f.x - TIP.x}px, ${f.y - TIP.y}px) scale(${f.scale})`,
    })),
  };
}

/**
 * An animated hand that shows the next move: a tap (with a press-in) or a drag along a path.
 * It plays the move twice, then fades out; any touch hides it at once. Put it inside the
 * game's positioned container; positions are in that container's CSS px. Mount it to show
 * a hint, and give it a new `key` to show another.
 */
export function HintHand(props: HintHandProps) {
  const layer = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const ripple = useRef<HTMLDivElement>(null);

  const plan = useEffectEvent(() => ({
    gesture: props.gesture,
    targets: props.gesture === 'tap' ? [props.at] : props.path,
    loops: props.loops ?? 2,
  }));
  const finished = useEffectEvent(() => props.onDone?.());

  useEffect(() => {
    const layerEl = layer.current;
    const handEl = hand.current;
    const rippleEl = ripple.current;
    if (!layerEl || !handEl || !rippleEl) return;
    const { gesture, targets, loops } = plan();
    const points = targets.map((t) => toLocal(t, layerEl)).filter((p): p is Point => !!p);
    let done = false;
    const animations: Animation[] = [];
    const end = () => {
      if (done) return;
      done = true;
      finished();
    };
    if (points.length === 0 || (gesture === 'drag' && points.length < 2)) {
      end();
      return;
    }

    const frames = gesture === 'tap' ? tapFrames(points[0] as Point) : dragFrames(points);
    const { keyframes, duration } = toKeyframes(frames);
    const main = handEl.animate(keyframes, { duration, iterations: loops, fill: 'both' });
    animations.push(main);
    main.onfinish = end;

    if (!prefersReducedMotion()) {
      const press = frames[3] as Frame;
      const pressAt = press.at / duration;
      rippleEl.style.left = `${press.x}px`;
      rippleEl.style.top = `${press.y}px`;
      animations.push(
        rippleEl.animate(
          [
            { offset: 0, opacity: 0, transform: 'scale(0.3)' },
            { offset: pressAt, opacity: 0, transform: 'scale(0.3)' },
            { offset: Math.min(1, pressAt + 0.02), opacity: 0.8, transform: 'scale(0.4)' },
            { offset: Math.min(1, pressAt + 350 / duration), opacity: 0, transform: 'scale(1.5)' },
            { offset: 1, opacity: 0, transform: 'scale(1.5)' },
          ],
          { duration, iterations: loops, fill: 'both' },
        ),
      );
    }

    // Any touch hides the hint at once.
    const hide = () => {
      for (const animation of animations) animation.pause();
      handEl.animate([{ opacity: getComputedStyle(handEl).opacity }, { opacity: 0 }], {
        duration: 150,
        fill: 'forwards',
      }).onfinish = end;
      rippleEl.style.opacity = '0';
      window.removeEventListener('pointerdown', hide, true);
    };
    window.addEventListener('pointerdown', hide, true);

    return () => {
      window.removeEventListener('pointerdown', hide, true);
      for (const animation of animations) animation.cancel();
    };
  }, []);

  return (
    <div ref={layer} className="lh-hint" aria-hidden="true">
      <div ref={ripple} className="lh-hint__ripple" />
      <div
        ref={hand}
        className="lh-hint__hand"
        style={{ transformOrigin: `${TIP.x}px ${TIP.y}px` }}
      >
        <Hand />
      </div>
    </div>
  );
}

const { ink, cloud, sky } = theme.colors;
const SHAPES = (
  <>
    <rect x="12" y="2" width="22" height="58" rx="11" />
    <rect x="12" y="40" width="58" height="50" rx="20" />
    <rect x="30" y="34" width="20" height="30" rx="10" />
    <rect x="46" y="38" width="18" height="27" rx="9" />
    <rect x="60" y="44" width="15" height="23" rx="7.5" />
    <rect x="-2" y="52" width="30" height="16" rx="8" transform="rotate(-32 13 60)" />
  </>
);

/** A friendly cartoon glove hand pointing up, fingertip at (23, 6). */
function Hand() {
  return (
    <svg viewBox="0 0 84 100" width="84" height="100" overflow="visible">
      <g fill={ink} stroke={ink} strokeWidth="10" strokeLinejoin="round">
        {SHAPES}
        <rect x="16" y="82" width="50" height="16" rx="6" />
      </g>
      <g fill={cloud}>{SHAPES}</g>
      <rect x="16" y="82" width="50" height="16" rx="6" fill={sky} />
      <g stroke={ink} strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.55">
        <path d="M48 46 L48 56" />
        <path d="M62 50 L62 58" />
      </g>
    </svg>
  );
}
