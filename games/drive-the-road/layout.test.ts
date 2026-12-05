import { describe, expect, it } from 'vitest';
import {
  clearance,
  fitInto,
  garageSize,
  layoutShape,
  MARGIN,
  pathAlong,
  placeStars,
  type MeasuredStroke,
} from './layout';
import { LETTERS } from './letters';
import { PLANS, ROAD_WIDTH } from './rounds';
import { SHAPES, type ShapeName } from './shapes';
import { samplePathData, samplePolyline, trackOf } from './testing';
import { distance, pointAt } from './track';

const IPADS = [
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
  { width: 1366, height: 1024 },
];

const measure = (strokes: readonly string[]): MeasuredStroke[] =>
  strokes.map((d) => samplePathData(d));

/**
 * The road widths a shape is driven at: those of its own level, of later levels that bring it
 * back to warm up, and of the level before when it's that level's first try at the next.
 */
function widthsFor(name: ShapeName): number[] {
  const widths = new Set<number>();
  PLANS.forEach((plan, i) => {
    if (plan.kind !== 'shapes') return;
    const earlier = PLANS.slice(0, i).flatMap((p) => (p.kind === 'shapes' ? p.own : []));
    const next = PLANS[i + 1];
    if (
      plan.own.includes(name) ||
      (plan.review > 0 && earlier.includes(name)) ||
      (plan.preview && next?.kind === 'shapes' && next.own[0] === name)
    ) {
      widths.add(plan.roadWidth);
    }
  });
  return [...widths];
}

/** Every shape and letter with the road widths it's driven at. */
const CASES = [
  ...(Object.keys(SHAPES) as ShapeName[]).flatMap((name) =>
    widthsFor(name).map((roadWidth) => ({
      name: `${name} at ${roadWidth} px`,
      strokes: SHAPES[name],
      roadWidth,
    })),
  ),
  ...Object.entries(LETTERS).flatMap(([letter, strokes]) =>
    [ROAD_WIDTH.medium, ROAD_WIDTH.narrow].map((roadWidth) => ({
      name: `${letter} at ${roadWidth} px`,
      strokes,
      roadWidth,
    })),
  ),
];

describe('fitting a shape to the stage', () => {
  it('scales the box as big as fits, centered', () => {
    const fit = fitInto({ left: 0, top: 0, right: 100, bottom: 100 }, 50, {
      left: 0,
      top: 0,
      right: 1000,
      bottom: 700,
    });
    expect(fit.scale).toBe(6);
    expect(fit).toEqual({ scale: 6, x: 200, y: 50 });
  });

  it('fits a line by its length', () => {
    const fit = fitInto({ left: 10, top: 50, right: 90, bottom: 50 }, 0, {
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
    });
    expect(fit.scale).toBe(10);
    expect(50 * fit.scale + fit.y).toBe(300);
  });

  it('puts the garage straight past the end of a line', () => {
    const stage = { width: 1180, height: 820 };
    const layout = layoutShape(measure(SHAPES['line-across']), stage, 120);
    const road = layout.tracks[0]!;
    const end = pointAt(road, road.length);
    expect(layout.garage.at.y).toBeCloseTo(end.y, 3);
    expect(layout.garage.at.x).toBeGreaterThan(end.x + 60);
    expect(layout.garage.at.x + layout.garage.size / 2).toBeLessThanOrEqual(stage.width);
    // The line is long: most of the screen.
    expect(road.length).toBeGreaterThan(600);
    expect(road.spacing).toBeLessThan(3);
  });

  it('puts the garage beside a circle, not on its start', () => {
    const layout = layoutShape(measure(SHAPES.circle), { width: 1180, height: 820 }, 104);
    expect(clearance(layout.garage.at, layout.tracks)).toBeGreaterThanOrEqual(
      104 / 2 + layout.garage.size / 2,
    );
  });

  it.each(IPADS)('keeps every road, car and garage on a $width × $height screen', (stage) => {
    for (const { name, strokes, roadWidth } of CASES) {
      const layout = layoutShape(measure(strokes), stage, roadWidth);
      const half = roadWidth / 2;
      for (const track of layout.tracks) {
        for (const p of track.points) {
          const where = `${name} at (${p.x.toFixed(0)}, ${p.y.toFixed(0)})`;
          expect(p.x - half, where).toBeGreaterThanOrEqual(0);
          expect(p.y - half, where).toBeGreaterThanOrEqual(0);
          expect(p.x + half, where).toBeLessThanOrEqual(stage.width);
          expect(p.y + half, where).toBeLessThanOrEqual(stage.height);
          // Clear of the home button.
          expect(p.x - half >= MARGIN.left - 20 || p.y - half >= MARGIN.left - 20, where).toBe(
            true,
          );
        }
      }
      const { at, size } = layout.garage;
      expect(size).toBe(garageSize(roadWidth));
      expect(at.x - size / 2, name).toBeGreaterThanOrEqual(0);
      expect(at.y - size / 2, name).toBeGreaterThanOrEqual(0);
      expect(at.x + size / 2, name).toBeLessThanOrEqual(stage.width);
      expect(at.y + size / 2, name).toBeLessThanOrEqual(stage.height);
      expect(at.x - size / 2 >= 132 || at.y - size / 2 >= 132, name).toBe(true);
      // The garage doesn't sit on any road…
      expect(clearance(at, layout.tracks), name).toBeGreaterThanOrEqual(half + size / 2 - 1);
      // …and is right next to the end of the last one.
      const last = layout.tracks[layout.tracks.length - 1]!;
      expect(distance(at, pointAt(last, last.length)), name).toBeLessThan(
        (half + size / 2 + 8) * 1.4 + 1,
      );
    }
  });
});

describe('along the road', () => {
  const road = trackOf(
    samplePolyline([
      { x: 0, y: 0 },
      { x: 920, y: 0 },
    ]),
  );

  it('spreads stars along it, none right at the start', () => {
    const stars = placeStars(road, 2);
    expect(stars.map((s) => s.distance)).toEqual([115, 345, 575, 805]);
    expect(stars[0]!.key).toBe('2:0');
    expect(
      placeStars(
        trackOf(
          samplePolyline([
            { x: 0, y: 0 },
            { x: 100, y: 0 },
          ]),
        ),
        0,
      ),
    ).toEqual([]);
  });

  it('gives points along a stretch of it, end included', () => {
    const points = pathAlong(road, 100, 250, 40);
    expect(points.map((p) => p.x)).toEqual([100, 140, 180, 220, 250]);
    expect(pathAlong(road, 900, 2000, 40).map((p) => p.x)).toEqual([900, 920]);
  });
});
