import { describe, expect, it } from 'vitest';
import { sampleCircle, samplePolyline, trackOf } from './testing';
import {
  canGrab,
  drive,
  headingAt,
  isFinished,
  makeTrack,
  nearestInWindow,
  pointAt,
  rulesFor,
  START,
  type DriveState,
  type Track,
} from './track';

/** A level 1 road: 800 px across, left to right. */
const across = trackOf(
  samplePolyline([
    { x: 100, y: 300 },
    { x: 900, y: 300 },
  ]),
);

/** A hairpin: right along y = 100, down, then back left along y = 260. */
const hairpin = trackOf(
  samplePolyline([
    { x: 100, y: 100 },
    { x: 700, y: 100 },
    { x: 700, y: 260 },
    { x: 100, y: 260 },
  ]),
);

const rules = rulesFor(120);

/** Drives through each finger position in turn. */
function driveThrough(track: Track, fingers: { x: number; y: number }[], from = START): DriveState {
  return fingers.reduce((state, finger) => drive(state, track, rules, finger), from);
}

/** Finger positions along the road every `step` px, from `from` to `to` (distances). */
function along(track: Track, from: number, to: number, step = 6) {
  const points = [];
  for (let d = from; d <= to; d += step) points.push(pointAt(track, d));
  return points;
}

describe('tracks', () => {
  it('spaces the samples evenly along the road', () => {
    expect(across.length).toBeCloseTo(800);
    expect(across.spacing).toBeCloseTo(2);
    expect(pointAt(across, 0)).toEqual({ x: 100, y: 300 });
    expect(pointAt(across, 401)).toEqual({ x: 501, y: 300 });
    expect(pointAt(across, 5000)).toEqual({ x: 900, y: 300 });
  });

  it('knows which way the road goes', () => {
    expect(headingAt(across, 0)).toBeCloseTo(0);
    expect(headingAt(hairpin, 680)).toBeCloseTo(90);
    expect(Math.abs(headingAt(hairpin, 900))).toBeCloseTo(180);
    const circle = trackOf(sampleCircle({ x: 400, y: 400 }, 200));
    // From the top, anticlockwise: heading left.
    expect(Math.abs(headingAt(circle, 0))).toBeGreaterThan(170);
  });

  it('works for a road of one point', () => {
    const dot = makeTrack([{ x: 5, y: 5 }], 0);
    expect(pointAt(dot, 10)).toEqual({ x: 5, y: 5 });
    expect(nearestInWindow(dot, { x: 8, y: 9 }, 0, 100)).toEqual({ index: 0, distance: 5 });
  });
});

describe('the nearest-point search', () => {
  it('finds the nearest sample', () => {
    const near = nearestInWindow(across, { x: 352.4, y: 320 }, 0, across.length);
    expect(pointAt(across, near.index * across.spacing).x).toBe(352);
    expect(near.distance).toBeCloseTo(20, 0);
  });

  it('looks only inside the window', () => {
    // Near the start of the hairpin's return leg, but the window covers only the first leg.
    const finger = { x: 120, y: 250 };
    const everywhere = nearestInWindow(hairpin, finger, 0, hairpin.length);
    expect(everywhere.distance).toBeLessThan(15);
    const inWindow = nearestInWindow(hairpin, finger, 0, 200);
    expect(inWindow.index * hairpin.spacing).toBeLessThanOrEqual(200 + hairpin.spacing);
    expect(inWindow.distance).toBeGreaterThan(140);
  });

  it('clamps the window to the road', () => {
    expect(nearestInWindow(across, { x: 0, y: 300 }, -500, 50).index).toBe(0);
    expect(nearestInWindow(across, { x: 2000, y: 300 }, 700, 5000).index).toBe(
      across.points.length - 1,
    );
  });

  it('picks the earlier sample on a tie', () => {
    const short = makeTrack(
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 20, y: 0 },
      ],
      20,
    );
    expect(nearestInWindow(short, { x: 5, y: 3 }, 0, 20).index).toBe(0);
  });
});

describe('driving', () => {
  it('follows the finger along the road', () => {
    const state = driveThrough(across, along(across, 0, 400));
    expect(state.progress).toBeCloseTo(400, -1);
    expect(state.onRoad).toBe(true);
    expect(state.departures).toBe(0);
  });

  it('follows a finger anywhere on the road surface, not only on the center line', () => {
    const fingers = along(across, 0, 300).map((p, i) => ({ x: p.x, y: p.y + (i % 2 ? 50 : -50) }));
    const state = driveThrough(across, fingers);
    expect(state.progress).toBeGreaterThan(290);
    expect(state.departures).toBe(0);
  });

  it('only moves forward', () => {
    const ahead = driveThrough(across, along(across, 0, 400));
    const back = driveThrough(
      across,
      [...along(across, 300, 400).reverse(), ...along(across, 300, 330)],
      ahead,
    );
    expect(back.progress).toBe(ahead.progress);
    expect(drive(ahead, across, rules, pointAt(across, 380)).progress).toBe(ahead.progress);
  });

  it("can't skip ahead: a finger far down the road doesn't move the car", () => {
    const state = drive(START, across, rules, pointAt(across, 600));
    expect(state.progress).toBe(0);
    expect(state.onRoad).toBe(false);
  });

  it('moves at most one window ahead per move', () => {
    const state = drive(START, across, rules, pointAt(across, rules.ahead + 40));
    expect(state.progress).toBeLessThanOrEqual(rules.ahead + across.spacing);
  });

  it("can't cut across to a later part of the road that passes nearby", () => {
    // Drive the first 200 px of the hairpin, then jump straight down to the return leg.
    const start = driveThrough(hairpin, along(hairpin, 0, 200));
    const jumped = drive(start, hairpin, rules, { x: 300, y: 260 });
    expect(jumped.progress).toBe(start.progress);
    expect(jumped.onRoad).toBe(false);
    // Driving on along the return leg doesn't help either.
    const still = driveThrough(hairpin, along(hairpin, 1000, 1300), jumped);
    expect(still.progress).toBe(start.progress);
  });

  it("can't cut across a circle back to its start", () => {
    const circle = trackOf(sampleCircle({ x: 400, y: 400 }, 200));
    const nearlyRound = driveThrough(circle, along(circle, 0, 60));
    // The end of the circle is right next to the start, but far along the road.
    const end = pointAt(circle, circle.length - 4);
    expect(drive(nearlyRound, circle, rules, end).progress).toBe(nearlyRound.progress);
  });

  it('stops off the road without losing anything, and counts the departure once', () => {
    const driven = driveThrough(across, along(across, 0, 300));
    const off = driveThrough(
      across,
      [
        { x: 400, y: 300 + rules.tolerance + 5 },
        { x: 400, y: 600 },
        { x: 420, y: 500 },
      ],
      driven,
    );
    expect(off.onRoad).toBe(false);
    expect(off.progress).toBe(driven.progress);
    expect(off.departures).toBe(1);
  });

  it('carries on when the finger comes back to the car', () => {
    const driven = driveThrough(across, along(across, 0, 300));
    const off = drive(driven, across, rules, { x: 400, y: 600 });
    const back = drive(off, across, rules, pointAt(across, driven.progress + 10));
    expect(back.onRoad).toBe(true);
    expect(back.progress).toBeCloseTo(driven.progress + 10, -1);
    expect(driveThrough(across, along(across, back.progress, 500), back).progress).toBeCloseTo(
      500,
      -1,
    );
  });

  it("doesn't carry on when the finger comes back to the road far ahead of the car", () => {
    const driven = driveThrough(across, along(across, 0, 300));
    const off = drive(driven, across, rules, { x: 400, y: 600 });
    const elsewhere = driveThrough(across, along(across, 600, 800), off);
    expect(elsewhere.onRoad).toBe(false);
    expect(elsewhere.progress).toBe(driven.progress);
  });

  it('counts a wobble at the edge of the road as one departure', () => {
    const edge = 300 + rules.tolerance;
    const wobble = [edge + 2, edge - 2, edge + 3, edge - 4, edge + 1].map((y) => ({ x: 120, y }));
    const state = driveThrough(across, wobble);
    expect(state.departures).toBe(1);
  });

  it('counts each time the finger leaves the road', () => {
    let state = START;
    for (let i = 0; i < 3; i++) {
      state = drive(state, across, rules, { x: 110, y: 600 });
      state = drive(state, across, rules, { x: 110, y: 300 });
    }
    expect(state.departures).toBe(3);
    expect(state.onRoad).toBe(true);
  });

  it('finishes near the end of the road', () => {
    const nearly = driveThrough(across, along(across, 0, across.length - rules.finish - 20));
    expect(isFinished(nearly, across, rules)).toBe(false);
    const done = driveThrough(across, along(across, nearly.progress, across.length), nearly);
    expect(isFinished(done, across, rules)).toBe(true);
    expect(done.progress).toBeLessThanOrEqual(across.length);
  });
});

describe('picking up the car', () => {
  it('needs a finger on or next to the car', () => {
    expect(canGrab(START, across, rules, { x: 110, y: 330 })).toBe(true);
    expect(canGrab(START, across, rules, { x: 100, y: 300 + rules.grab + 1 })).toBe(false);
    expect(canGrab(START, across, rules, pointAt(across, 500))).toBe(false);
    const halfway = { ...START, progress: 500 };
    expect(canGrab(halfway, across, rules, pointAt(across, 500))).toBe(true);
    expect(canGrab(halfway, across, rules, pointAt(across, 0))).toBe(false);
  });

  it('is a big enough target for a small finger', () => {
    for (const width of [120, 104, 88, 70])
      expect(rulesFor(width).grab * 2).toBeGreaterThanOrEqual(88);
  });
});
