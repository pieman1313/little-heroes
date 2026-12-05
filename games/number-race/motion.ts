/**
 * Web Animations for Number Race: hops are arcs with squash and stretch, and the next hop
 * waits for the landing. Only `transform` and `opacity` are animated.
 */

/** One hop, take-off to landing. */
export const HOP_MS = 350;
/** A calmer, shorter hop when reduced motion is preferred. */
export const CALM_HOP_MS = 240;
/** The long jump to the pizza at the end of a race. */
export const LEAP_MS = 720;

/**
 * Moves an element from an offset back to where it now stands, along a parabola `height` px
 * high. Pair it with the element's new resting position (the FLIP technique).
 */
export function arc(
  element: Element,
  from: { dx: number; dy: number },
  height: number,
  duration: number,
): Animation {
  const steps = 14;
  const keyframes: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = from.dx * (1 - t);
    const y = from.dy * (1 - t) - 4 * height * t * (1 - t);
    keyframes.push({ offset: t, transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` });
  }
  return element.animate(keyframes, { duration, easing: 'linear' });
}

/** Squash at take-off, stretch in the air, ready to land. Scale from the feet. */
export function squashAndStretch(element: Element, duration: number): Animation {
  return element.animate(
    [
      { offset: 0, transform: 'scale(1.2, 0.8)' },
      { offset: 0.16, transform: 'scale(0.86, 1.16)' },
      { offset: 0.5, transform: 'scale(0.96, 1.05)' },
      { offset: 0.86, transform: 'scale(0.9, 1.12)' },
      { offset: 1, transform: 'scale(1, 1)' },
    ],
    { duration, easing: 'linear' },
  );
}

/** The little squash when the feet touch down. */
export function landing(element: Element): Animation {
  return element.animate(
    [
      { transform: 'scale(1.22, 0.8)' },
      { transform: 'scale(0.95, 1.05)', offset: 0.55 },
      { transform: 'scale(1, 1)' },
    ],
    { duration: 170, easing: 'ease-out' },
  );
}

/** A short slide, for a token stepping aside to share its square. */
export function slide(element: Element, from: { dx: number; dy: number }): Animation {
  return element.animate(
    [{ transform: `translate(${from.dx}px, ${from.dy}px)` }, { transform: 'translate(0, 0)' }],
    { duration: 240, easing: 'ease-out' },
  );
}

/** A flip in the air, for the winner. */
export function flip(element: Element, calm: boolean): Animation {
  if (calm) {
    return element.animate(
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(-14px)', offset: 0.5 },
        { transform: 'translateY(0)' },
      ],
      { duration: 400, easing: 'ease-in-out' },
    );
  }
  return element.animate(
    [
      { transform: 'translateY(0) rotate(0deg) scale(1.15, 0.85)' },
      { transform: 'translateY(-90px) rotate(-180deg) scale(0.95, 1.05)', offset: 0.45 },
      { transform: 'translateY(-60px) rotate(-330deg) scale(1, 1)', offset: 0.75 },
      { transform: 'translateY(0) rotate(-360deg) scale(1.15, 0.86)', offset: 0.92 },
      { transform: 'translateY(0) rotate(-360deg) scale(1, 1)' },
    ],
    { duration: 820, easing: 'ease-out' },
  );
}

/** A bounce that says "this one, next". */
export function nudge(element: Element, calm: boolean): Animation {
  return element.animate(
    calm
      ? [{ opacity: 1 }, { opacity: 0.55 }, { opacity: 1 }]
      : [
          { transform: 'translateY(0) scale(1, 1)' },
          { transform: 'translateY(0) scale(1.12, 0.88)', offset: 0.15 },
          { transform: 'translateY(-26px) scale(0.94, 1.08)', offset: 0.4 },
          { transform: 'translateY(0) scale(1.08, 0.92)', offset: 0.65 },
          { transform: 'translateY(-10px) scale(1, 1)', offset: 0.82 },
          { transform: 'translateY(0) scale(1, 1)' },
        ],
    { duration: calm ? 900 : 700, easing: 'ease-out' },
  );
}

/** Ease-out cubic, as the spinner slows down. */
export function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

/** The inverse of `easeOutCubic`: when (0–1) the spinner reaches a fraction of its turn. */
export function easeOutCubicInverse(fraction: number): number {
  return 1 - Math.cbrt(1 - Math.min(1, Math.max(0, fraction)));
}

/**
 * Where a spinner's dial comes to rest so the pointer at the top shows `result`, starting from
 * `from` degrees and turning clockwise at least `turns` - 1 full turns. `jitter` (−1 to 1)
 * moves the stop a little off the sector's middle, so it looks natural but the numeral still
 * reads upright under the pointer.
 */
export function spinEnd(
  from: number,
  result: number,
  sectors: number,
  turns: number,
  jitter: number,
): number {
  const size = 360 / sectors;
  // Sector k (1-based) is centered at (k - 1) * size on the dial; turning the dial by minus
  // that angle brings it under the pointer.
  const target = (((-(result - 1) * size + jitter * size * 0.08) % 360) + 360) % 360;
  const base = from - (((from % 360) + 360) % 360);
  return base + turns * 360 + target;
}

/** The dial angles, between `from` and `to`, at which a sector edge passes the pointer. */
export function edgeCrossings(from: number, to: number, sectors: number): number[] {
  const size = 360 / sectors;
  const crossings: number[] = [];
  // Edges sit halfway between sector centers; one passes the pointer at rotations ≡ size/2.
  const first = Math.floor((from - size / 2) / size) + 1;
  for (let k = first; ; k++) {
    const angle = k * size + size / 2;
    if (angle > to) break;
    if (angle > from) crossings.push(angle);
  }
  return crossings;
}
