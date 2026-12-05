import type { RoundResult } from '@kit';

/** An easy driving pace for a 4-year-old, in px per second along the road. */
export const EXPECTED_SPEED = 160;
/** Time to find each road's start and put a finger on the car, in ms. */
export const STROKE_SETUP_MS = 1200;

/** How long a shape should take, in ms, from the lengths of its roads in px. */
export function expectedMs(roadLengths: readonly number[]): number {
  return roadLengths.reduce(
    (total, length) => total + (length / EXPECTED_SPEED) * 1000 + STROKE_SETUP_MS,
    0,
  );
}

/** Whether a shape took more than 3 × its expected time. */
export function isSlow(elapsedMs: number, expected: number): boolean {
  return elapsedMs > 3 * expected;
}

/**
 * How a shape went:
 *
 * - `hard`: the finger left the road 6 or more times, or the shape took more than 3 × its
 *   expected time;
 * - `great`: otherwise, if the finger left the road fewer than 2 times;
 * - `ok`: anything else.
 */
export function rateShape(departures: number, elapsedMs: number, expected: number): RoundResult {
  if (departures >= 6 || isSlow(elapsedMs, expected)) return 'hard';
  if (departures < 2) return 'great';
  return 'ok';
}

/** How a shape went, for the round's rating and the note about it for grown-ups. */
export interface ShapeOutcome {
  result: RoundResult;
  /** How many times the finger left the road. */
  departures: number;
  /** It took more than 3 × its expected time. */
  slow: boolean;
}

export function shapeOutcome(
  departures: number,
  elapsedMs: number,
  expected: number,
): ShapeOutcome {
  return {
    result: rateShape(departures, elapsedMs, expected),
    departures,
    slow: isSlow(elapsedMs, expected),
  };
}
