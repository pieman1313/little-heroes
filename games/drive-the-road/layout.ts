import type { Point, StageSize } from '@kit';
import { clamp, distance, headingAt, makeTrack, pointAt, type Track } from './track';

/**
 * Fits a shape to the stage and places what goes along its roads: stars, direction chevrons and
 * the garage at the end. Plain TypeScript on sampled points, so it can be tested without a DOM.
 */

/** A stroke sampled in its own 100 × 100 box: points evenly spaced along it, start to end. */
export interface MeasuredStroke {
  length: number;
  points: readonly Point[];
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Maps the shape's 100 × 100 box to stage px: `point * scale + (x, y)`. */
export interface Fit {
  scale: number;
  x: number;
  y: number;
}

export interface Star {
  /** `<stroke>:<index>`, unique within the shape. */
  key: string;
  /** Distance along the road, in px. */
  distance: number;
  at: Point;
}

export interface Chevron {
  at: Point;
  /** Direction of travel, in degrees. */
  angle: number;
}

export interface ShapeLayout {
  fit: Fit;
  roadWidth: number;
  /** One road per stroke, in stage px. */
  tracks: Track[];
  stars: Star[][];
  chevrons: Chevron[][];
  garage: { at: Point; size: number };
  /** The car's length in px; it's a little over half as wide. */
  carLength: number;
}

/** Room kept around the drawing, in px. The home button sits in the top-left corner. */
export const MARGIN = { left: 136, right: 48, top: 48, bottom: 40 } as const;
/** The home button's corner, which the garage stays out of. */
const HOME_CORNER: Box = { left: 0, top: 0, right: 132, bottom: 132 };
/** About one star per this many px of road. */
const STAR_GAP = 230;

export function boundsOf(points: Iterable<Point>): Box {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const p of points) {
    box.left = Math.min(box.left, p.x);
    box.top = Math.min(box.top, p.y);
    box.right = Math.max(box.right, p.x);
    box.bottom = Math.max(box.bottom, p.y);
  }
  return Number.isFinite(box.left) ? box : { left: 0, top: 0, right: 0, bottom: 0 };
}

function union(a: Box, b: Box): Box {
  return {
    left: Math.min(a.left, b.left),
    top: Math.min(a.top, b.top),
    right: Math.max(a.right, b.right),
    bottom: Math.max(a.bottom, b.bottom),
  };
}

function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/**
 * The largest uniform scale that fits `content` (in the shape's own units) into `area` (px) with
 * `pad` px to spare on every side, centered. A line has no height: it's fitted by its length.
 */
export function fitInto(content: Box, pad: number, area: Box): Fit {
  const width = content.right - content.left;
  const height = content.bottom - content.top;
  const roomX = Math.max(1, area.right - area.left - 2 * pad);
  const roomY = Math.max(1, area.bottom - area.top - 2 * pad);
  let scale = Math.min(
    width > 1e-6 ? roomX / width : Infinity,
    height > 1e-6 ? roomY / height : Infinity,
  );
  if (!Number.isFinite(scale)) scale = 1;
  return {
    scale,
    x: (area.left + area.right) / 2 - ((content.left + content.right) / 2) * scale,
    y: (area.top + area.bottom) / 2 - ((content.top + content.bottom) / 2) * scale,
  };
}

/** A measured stroke on the stage. */
export function toTrack(stroke: MeasuredStroke, fit: Fit): Track {
  return makeTrack(
    stroke.points.map((p) => ({ x: p.x * fit.scale + fit.x, y: p.y * fit.scale + fit.y })),
    stroke.length * fit.scale,
  );
}

export function garageSize(roadWidth: number): number {
  return clamp(roadWidth * 1.05, 96, 124);
}

/** From the end of the road to the middle of the garage, in px: just clear of the road. */
export function garageReach(roadWidth: number): number {
  return roadWidth / 2 + garageSize(roadWidth) / 2 + 8;
}

export function carLength(roadWidth: number): number {
  return clamp(roadWidth * 0.86, 62, 100);
}

/** How far a point is from the nearest road center line, in px. */
export function clearance(point: Point, tracks: readonly Track[]): number {
  let best = Infinity;
  for (const track of tracks) {
    for (const p of track.points) best = Math.min(best, distance(p, point));
  }
  return best;
}

/**
 * Where the garage goes: just past the end of the road, straight ahead if there's room, else
 * turned a little further each time. It stays on the screen, clear of every road and of the home
 * button; if no spot is clear, the clearest one wins.
 */
export function placeGarage(
  end: Point,
  heading: number,
  tracks: readonly Track[],
  bounds: Box,
  roadWidth: number,
): Point {
  const half = garageSize(roadWidth) / 2;
  const reach = garageReach(roadWidth);
  const needed = roadWidth / 2 + half;
  const fits = (c: Point) =>
    c.x - half >= bounds.left &&
    c.x + half <= bounds.right &&
    c.y - half >= bounds.top &&
    c.y + half <= bounds.bottom &&
    !overlaps(
      { left: c.x - half, top: c.y - half, right: c.x + half, bottom: c.y + half },
      HOME_CORNER,
    );
  let best: Point | undefined;
  let bestClearance = -Infinity;
  for (const stretch of [1, 1.4]) {
    for (const turn of [0, -45, 45, -90, 90, -135, 135, 180]) {
      const angle = ((heading + turn) * Math.PI) / 180;
      const spot = {
        x: end.x + Math.cos(angle) * reach * stretch,
        y: end.y + Math.sin(angle) * reach * stretch,
      };
      if (!fits(spot)) continue;
      const clear = clearance(spot, tracks);
      if (clear >= needed) return spot;
      if (clear > bestClearance) {
        best = spot;
        bestClearance = clear;
      }
    }
  }
  if (best) return best;
  const angle = (heading * Math.PI) / 180;
  return {
    x: clamp(end.x + Math.cos(angle) * reach, bounds.left + half, bounds.right - half),
    y: clamp(end.y + Math.sin(angle) * reach, bounds.top + half, bounds.bottom - half),
  };
}

/** Stars spread along a road, none right at the start. Short roads get none. */
export function placeStars(track: Track, strokeIndex: number): Star[] {
  const count = Math.floor(track.length / STAR_GAP);
  return Array.from({ length: count }, (_, i) => {
    const along = ((i + 0.5) * track.length) / count;
    return { key: `${strokeIndex}:${i}`, distance: along, at: pointAt(track, along) };
  });
}

/**
 * Direction chevrons along a road, from just ahead of the car to just before the end, leaving
 * room around the stars.
 */
export function placeChevrons(
  track: Track,
  roadWidth: number,
  stars: readonly Star[] = [],
): Chevron[] {
  const chevrons: Chevron[] = [];
  const last = track.length - roadWidth * 0.75;
  for (let along = roadWidth; along <= last; along += roadWidth * 0.95) {
    if (stars.some((star) => Math.abs(star.distance - along) < roadWidth * 0.35)) continue;
    chevrons.push({ at: pointAt(track, along), angle: headingAt(track, along, roadWidth * 0.2) });
  }
  return chevrons;
}

/** Points along a road from `from` to `to`, every `step` px, the last one included. */
export function pathAlong(track: Track, from: number, to: number, step: number): Point[] {
  const start = clamp(from, 0, track.length);
  const end = clamp(to, start, track.length);
  const points: Point[] = [];
  for (let along = start; along < end; along += step) points.push(pointAt(track, along));
  points.push(pointAt(track, end));
  return points;
}

/**
 * Lays a shape out on the stage: as big as fits, with room for the garage past the end of the
 * last road, and everything that goes along the roads.
 */
export function layoutShape(
  strokes: readonly MeasuredStroke[],
  stage: StageSize,
  roadWidth: number,
): ShapeLayout {
  const last = strokes[strokes.length - 1];
  if (!last || last.points.length === 0) throw new Error('A shape needs at least one stroke');
  const area: Box = {
    left: MARGIN.left,
    top: MARGIN.top,
    right: Math.max(MARGIN.left + 1, stage.width - MARGIN.right),
    bottom: Math.max(MARGIN.top + 1, stage.height - MARGIN.bottom),
  };
  const pad = roadWidth / 2 + 10;
  const size = garageSize(roadWidth);
  const drawing = boundsOf(strokes.flatMap((stroke) => stroke.points));

  // Make room for the garage straight ahead of the end: fit, place it, fit again.
  const end = last.points[last.points.length - 1] as Point;
  const before = last.points[Math.max(0, last.points.length - 9)] as Point;
  const run = Math.max(1e-6, distance(before, end));
  const direction = { x: (end.x - before.x) / run, y: (end.y - before.y) / run };
  let fit = fitInto(drawing, pad, area);
  for (let i = 0; i < 3; i++) {
    const reach = garageReach(roadWidth) / fit.scale;
    const half = Math.max(0, size / 2 + 6 - pad) / fit.scale;
    const center = { x: end.x + direction.x * reach, y: end.y + direction.y * reach };
    const garage = {
      left: center.x - half,
      top: center.y - half,
      right: center.x + half,
      bottom: center.y + half,
    };
    fit = fitInto(union(drawing, garage), pad, area);
  }

  const tracks = strokes.map((stroke) => toTrack(stroke, fit));
  const lastTrack = tracks[tracks.length - 1] as Track;
  const bounds = { left: 8, top: 8, right: stage.width - 8, bottom: stage.height - 8 };
  const stars = tracks.map(placeStars);
  return {
    fit,
    roadWidth,
    tracks,
    stars,
    chevrons: tracks.map((track, i) => placeChevrons(track, roadWidth, stars[i])),
    garage: {
      at: placeGarage(
        pointAt(lastTrack, lastTrack.length),
        headingAt(lastTrack, lastTrack.length, roadWidth * 0.2),
        tracks,
        bounds,
        roadWidth,
      ),
      size,
    },
    carLength: carLength(roadWidth),
  };
}
