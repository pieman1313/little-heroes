import type { Point } from '@kit';

/**
 * The road geometry and the rules for driving along it, in plain TypeScript: everything works on
 * sampled points that are passed in, so it can be tested without a DOM.
 */

/** A road's center line: points in stage px, evenly spaced along the road from start to end. */
export interface Track {
  readonly points: readonly Point[];
  /** Distance between neighboring points along the road, in px. */
  readonly spacing: number;
  /** Length of the road, in px. */
  readonly length: number;
}

/** A track from points evenly spaced along a road of the given length. */
export function makeTrack(points: readonly Point[], length: number): Track {
  if (points.length === 0) throw new Error('A track needs at least one point');
  return { points, spacing: points.length > 1 ? length / (points.length - 1) : 0, length };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function sample(track: Track, index: number): Point {
  return track.points[clamp(index, 0, track.points.length - 1)] as Point;
}

/** The point at a distance along the track, between samples. */
export function pointAt(track: Track, along: number): Point {
  if (track.points.length < 2 || track.spacing <= 0) return sample(track, 0);
  const d = clamp(along, 0, track.length);
  const i = Math.min(track.points.length - 2, Math.floor(d / track.spacing));
  const t = clamp((d - i * track.spacing) / track.spacing, 0, 1);
  const a = sample(track, i);
  const b = sample(track, i + 1);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/**
 * The direction of travel at a distance along the track, in degrees (0 points right, 90 down),
 * looking `span` px back and ahead so the car turns smoothly.
 */
export function headingAt(track: Track, along: number, span = 8): number {
  const length = track.length;
  if (length <= 0) return 0;
  const reach = Math.min(span, length / 2);
  const from = clamp(along - reach, 0, length - 2 * reach);
  const a = pointAt(track, from);
  const b = pointAt(track, from + 2 * reach);
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

export interface Nearest {
  /** Index of the nearest sample. */
  index: number;
  /** How far the point is from it, in px. */
  distance: number;
}

/**
 * The sample nearest to `point` among those between `from` and `to` (distances along the track).
 * Samples outside the window don't count, however close they are: that's what stops a finger from
 * jumping to a later part of the road that happens to pass nearby. On a tie, the earlier sample.
 */
export function nearestInWindow(track: Track, point: Point, from: number, to: number): Nearest {
  const last = track.points.length - 1;
  const first = track.spacing > 0 ? clamp(Math.floor(from / track.spacing), 0, last) : 0;
  const end = track.spacing > 0 ? clamp(Math.ceil(to / track.spacing), first, last) : last;
  let index = first;
  let best = Infinity;
  for (let i = first; i <= end; i++) {
    const p = track.points[i] as Point;
    const d2 = (p.x - point.x) ** 2 + (p.y - point.y) ** 2;
    if (d2 < best) {
      best = d2;
      index = i;
    }
  }
  return { index, distance: Math.sqrt(best) };
}

/** How forgiving driving is, in px. All of it follows from the road's width. */
export interface DriveRules {
  /** The finger may be this far from the road's center line before the car stops. */
  tolerance: number;
  /** After leaving the road, the finger must come this much closer to drive on. */
  hysteresis: number;
  /** How far ahead of the progress the nearest-point search looks. */
  ahead: number;
  /** How far behind the progress it looks, so a finger lagging behind the car isn't off the road. */
  behind: number;
  /** This close to the end, the stroke is done and the car rolls the rest of the way. */
  finish: number;
  /** A drag must start this close to the car. */
  grab: number;
}

/** A little slack beyond the road's edge before the finger counts as off the road, in px. */
export const SLACK = 26;

export function rulesFor(roadWidth: number): DriveRules {
  const tolerance = roadWidth / 2 + SLACK;
  return {
    tolerance,
    hysteresis: 14,
    ahead: Math.max(80, roadWidth),
    behind: roadWidth * 2,
    finish: roadWidth * 0.3,
    grab: Math.max(tolerance, 56),
  };
}

/** Where the car is on one road. */
export interface DriveState {
  /** Distance driven along the road, in px. It only ever grows. */
  progress: number;
  /** False while the finger is off the road: the car waits with its hazard lights on. */
  onRoad: boolean;
  /** How many times the finger left the road. */
  departures: number;
}

export const START: DriveState = Object.freeze({ progress: 0, onRoad: true, departures: 0 });

/**
 * One finger move. The car follows the finger along the road, only forward and only from where
 * it is: the nearest sample is searched in a window just ahead of the progress, so a finger can't
 * skip ahead or cut across. A finger farther from the road than the tolerance stops the car and
 * counts one departure; the car carries on once the finger is back at the car.
 */
export function drive(
  state: DriveState,
  track: Track,
  rules: DriveRules,
  finger: Point,
): DriveState {
  const near = nearestInWindow(
    track,
    finger,
    state.progress - rules.behind,
    state.progress + rules.ahead,
  );
  const limit = state.onRoad ? rules.tolerance : rules.tolerance - rules.hysteresis;
  if (near.distance > limit) {
    return state.onRoad ? { ...state, onRoad: false, departures: state.departures + 1 } : state;
  }
  const reached = Math.min(track.length, near.index * track.spacing);
  return {
    progress: Math.max(state.progress, reached),
    onRoad: true,
    departures: state.departures,
  };
}

/** Whether a finger put down here picks up the car. */
export function canGrab(
  state: DriveState,
  track: Track,
  rules: DriveRules,
  finger: Point,
): boolean {
  return distance(pointAt(track, state.progress), finger) <= rules.grab;
}

/** Whether the car has reached the end of the road. */
export function isFinished(state: DriveState, track: Track, rules: DriveRules): boolean {
  return state.progress >= track.length - rules.finish;
}
