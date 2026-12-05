import type { Point } from '@kit';
import type { MeasuredStroke } from './layout';
import { makeTrack, type Track } from './track';

/**
 * Test helpers: roads made of straight lines and arcs, sampled the way the game samples SVG paths
 * (evenly spaced points from start to end), so the geometry can be tested without a DOM.
 */

/** A polyline sampled every `step` units (or a little less, to land on its end). */
export function samplePolyline(corners: readonly Point[], step = 2): MeasuredStroke {
  const lengths = corners
    .slice(1)
    .map((p, i) => Math.hypot(p.x - corners[i]!.x, p.y - corners[i]!.y));
  const length = lengths.reduce((sum, l) => sum + l, 0);
  const count = Math.max(1, Math.ceil(length / step));
  const points: Point[] = [];
  let segment = 0;
  let segmentStart = 0;
  for (let n = 0; n <= count; n++) {
    const along = (length * n) / count;
    while (segment < lengths.length - 1 && along > segmentStart + lengths[segment]!) {
      segmentStart += lengths[segment]!;
      segment++;
    }
    const a = corners[segment]!;
    const b = corners[segment + 1] ?? a;
    const run = lengths[segment] ?? 0;
    const t = run ? Math.min(1, (along - segmentStart) / run) : 0;
    points.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return { length, points };
}

/**
 * A circle sampled from its top, anticlockwise on screen (y grows downward), like the game's
 * circle and the letter O.
 */
export function sampleCircle(center: Point, radius: number, step = 2): MeasuredStroke {
  const length = 2 * Math.PI * radius;
  const count = Math.ceil(length / step);
  const points = Array.from({ length: count + 1 }, (_, n) => {
    const angle = -Math.PI / 2 - (2 * Math.PI * n) / count;
    return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) };
  });
  return { length, points };
}

export function trackOf(stroke: MeasuredStroke): Track {
  return makeTrack(stroke.points, stroke.length);
}

/** A curve as a function from 0–1 to a point. */
type Curve = (t: number) => Point;

/** The center parameterization of an SVG arc (SVG 1.1, appendix F.6.5). */
function arc(from: Point, [rxIn, ryIn, rotation, large, sweep, x, y]: number[]): Curve | undefined {
  const to = { x: x!, y: y! };
  let rx = Math.abs(rxIn!);
  let ry = Math.abs(ryIn!);
  if (!rx || !ry || (from.x === to.x && from.y === to.y)) return undefined;
  const phi = (rotation! * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (from.x - to.x) / 2;
  const dy = (from.y - to.y) / 2;
  const x1 = cos * dx + sin * dy;
  const y1 = -sin * dx + cos * dy;
  const lambda = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const coef = (large !== sweep ? 1 : -1) * Math.sqrt(Math.max(0, num / den));
  const cx1 = (coef * rx * y1) / ry;
  const cy1 = (-coef * ry * x1) / rx;
  const cx = cos * cx1 - sin * cy1 + (from.x + to.x) / 2;
  const cy = sin * cx1 + cos * cy1 + (from.y + to.y) / 2;
  const angle = (ux: number, uy: number) => Math.atan2(uy, ux);
  const start = angle((x1 - cx1) / rx, (y1 - cy1) / ry);
  let delta = angle((-x1 - cx1) / rx, (-y1 - cy1) / ry) - start;
  if (sweep && delta < 0) delta += 2 * Math.PI;
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  return (t) => {
    const theta = start + delta * t;
    return {
      x: cx + rx * cos * Math.cos(theta) - ry * sin * Math.sin(theta),
      y: cy + rx * sin * Math.cos(theta) + ry * cos * Math.sin(theta),
    };
  };
}

/**
 * Samples SVG path data the way the game does with `getPointAtLength`: evenly spaced points from
 * start to end. Supports the absolute M, L, Q, C, S and A commands the strokes use.
 */
export function samplePathData(d: string, step = 0.25): MeasuredStroke {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? [];
  const dense: Point[] = [];
  let at: Point = { x: 0, y: 0 };
  let lastControl: Point | undefined;
  let i = 0;
  const numbers = (count: number) => {
    const values = tokens.slice(i, i + count).map(Number);
    if (values.length !== count || values.some(Number.isNaN)) throw new Error(`Bad path: ${d}`);
    i += count;
    return values;
  };
  const follow = (curve: Curve, steps: number) => {
    for (let n = 1; n <= steps; n++) dense.push(curve(n / steps));
  };
  while (i < tokens.length) {
    const command = tokens[i++];
    const from = at;
    if (command === 'M') {
      const [x, y] = numbers(2);
      at = { x: x!, y: y! };
      dense.push(at);
      lastControl = undefined;
    } else if (command === 'L') {
      const [x, y] = numbers(2);
      at = { x: x!, y: y! };
      dense.push(at);
      lastControl = undefined;
    } else if (command === 'Q') {
      const [qx, qy, x, y] = numbers(4);
      const c = { x: qx!, y: qy! };
      at = { x: x!, y: y! };
      const to = at;
      follow(
        (t) => ({
          x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * c.x + t * t * to.x,
          y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * c.y + t * t * to.y,
        }),
        64,
      );
      lastControl = undefined;
    } else if (command === 'C' || command === 'S') {
      const values = numbers(command === 'C' ? 6 : 4);
      const c1 =
        command === 'C'
          ? { x: values[0]!, y: values[1]! }
          : lastControl
            ? { x: 2 * from.x - lastControl.x, y: 2 * from.y - lastControl.y }
            : from;
      const rest = command === 'C' ? values.slice(2) : values;
      const c2 = { x: rest[0]!, y: rest[1]! };
      at = { x: rest[2]!, y: rest[3]! };
      const to = at;
      follow(
        (t) => ({
          x:
            (1 - t) ** 3 * from.x +
            3 * (1 - t) ** 2 * t * c1.x +
            3 * (1 - t) * t * t * c2.x +
            t ** 3 * to.x,
          y:
            (1 - t) ** 3 * from.y +
            3 * (1 - t) ** 2 * t * c1.y +
            3 * (1 - t) * t * t * c2.y +
            t ** 3 * to.y,
        }),
        64,
      );
      lastControl = c2;
    } else if (command === 'A') {
      const values = numbers(7);
      at = { x: values[5]!, y: values[6]! };
      const curve = arc(from, values);
      if (curve) follow(curve, 128);
      else dense.push(at);
      lastControl = undefined;
    } else {
      throw new Error(`Unsupported command ${command} in ${d}`);
    }
  }
  return samplePolyline(dense, step);
}
