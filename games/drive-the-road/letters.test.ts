import { describe, expect, it } from 'vitest';
import type { Point } from '@kit';
import { ALPHABET, BASELINE, CAP_LINE, drawableLetter, LETTERS } from './letters';
import { SHAPES } from './shapes';
import { samplePathData } from './testing';

const ROMANIAN: Record<string, { base: string; mark: 'above' | 'below' }> = {
  Ă: { base: 'A', mark: 'above' },
  Â: { base: 'A', mark: 'above' },
  Î: { base: 'I', mark: 'above' },
  Ș: { base: 'S', mark: 'below' },
  Ț: { base: 'T', mark: 'below' },
};

/** Every stroke of every letter and shape, with a name for test titles. */
const ALL_STROKES = [
  ...Object.entries(LETTERS).flatMap(([letter, strokes]) =>
    strokes.map((d, i) => ({ name: `${letter} stroke ${i + 1}`, d })),
  ),
  ...Object.entries(SHAPES).flatMap(([shape, strokes]) =>
    strokes.map((d, i) => ({ name: `${shape} stroke ${i + 1}`, d })),
  ),
];

/** Total turning along a stroke, in degrees: negative is anticlockwise on screen. */
function turning(points: readonly Point[], upTo = 1): number {
  const last = Math.max(2, Math.floor((points.length - 1) * upTo));
  let total = 0;
  let previous: number | undefined;
  for (let i = 8; i <= last; i += 8) {
    const a = points[i - 8]!;
    const b = points[i]!;
    const heading = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    if (previous !== undefined) total += ((heading - previous + 540) % 360) - 180;
    previous = heading;
  }
  return total;
}

describe('the stroke alphabet', () => {
  it('has A–Z and Ă Â Î Ș Ț, with the comma-below Ș and Ț', () => {
    expect(ALPHABET.join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZĂÂÎȘȚ');
    expect(ALPHABET).toContain('Ș');
    expect(ALPHABET).toContain('Ț');
    for (const letter of ALPHABET) expect(LETTERS[letter]?.length).toBeGreaterThan(0);
  });

  it.each(ALL_STROKES)('$name is one line of absolute commands inside the box', ({ d }) => {
    expect(d).toMatch(/^M /);
    expect(d).not.toMatch(/[a-zHVZ]/);
    const { points, length } = samplePathData(d);
    expect(length).toBeGreaterThan(8);
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(100);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(100);
    }
  });

  it.each(ALL_STROKES)('$name runs top to bottom or left to right', ({ d }) => {
    const { points } = samplePathData(d);
    const start = points[0]!;
    const end = points[points.length - 1]!;
    if (Math.abs(end.y - start.y) > 1) expect(end.y).toBeGreaterThan(start.y);
    else expect(end.x).toBeGreaterThanOrEqual(start.x - 0.01);
  });

  it.each(ALPHABET.filter((letter) => !ROMANIAN[letter]))(
    '%s stands between the cap line and the baseline',
    (letter) => {
      const ys = LETTERS[letter]!.flatMap((d) => samplePathData(d).points.map((p) => p.y));
      expect(Math.min(...ys)).toBeCloseTo(CAP_LINE, 0);
      // Only Q's tail dips a little below the baseline.
      expect(Math.max(...ys)).toBeGreaterThan(BASELINE - 0.5);
      expect(Math.max(...ys)).toBeLessThanOrEqual(letter === 'Q' ? BASELINE + 4 : BASELINE + 0.5);
    },
  );

  it.each(Object.entries(ROMANIAN))(
    '%s is its base letter plus a short last stroke for the mark',
    (letter, { base, mark }) => {
      const strokes = LETTERS[letter]!;
      expect(strokes.slice(0, -1)).toEqual(LETTERS[base]);
      const sampled = samplePathData(strokes[strokes.length - 1]!);
      expect(sampled.length).toBeLessThan(30);
      const ys = sampled.points.map((p) => p.y);
      // Far enough from the letter that their roads don't merge.
      if (mark === 'above') expect(Math.max(...ys)).toBeLessThanOrEqual(CAP_LINE - 13);
      else expect(Math.min(...ys)).toBeGreaterThanOrEqual(BASELINE + 12);
    },
  );

  it.each(['C', 'G', 'O', 'Q', 'S'])('%s starts by curving anticlockwise', (letter) => {
    const { points } = samplePathData(LETTERS[letter]![0]!);
    expect(turning(points, 0.4)).toBeLessThan(-45);
  });

  it.each([
    ['c-curve', 0],
    ['circle', 0],
    ['cup', 0],
    ['circles', 0],
    ['circles', 1],
  ] as const)('the %s (stroke %i) curves anticlockwise all the way', (shape, stroke) => {
    const { points } = samplePathData(SHAPES[shape][stroke]!);
    expect(turning(points)).toBeLessThan(-150);
  });

  it.each([
    ['circle', 0],
    ['circles', 0],
    ['circles', 1],
  ] as const)('starts the %s (stroke %i) at the top', (shape, stroke) => {
    const { points } = samplePathData(SHAPES[shape][stroke]!);
    const ys = points.map((p) => p.y);
    expect(points[0]!.y).toBeCloseTo(Math.min(...ys), 3);
  });

  it('draws marked letters it has no strokes for as their base letter', () => {
    expect(drawableLetter('Ș')).toBe('Ș');
    expect(drawableLetter('É')).toBe('E');
    expect(drawableLetter('Ü')).toBe('U');
    expect(drawableLetter('Ç')).toBe('C');
    expect(drawableLetter('-')).toBeUndefined();
    expect(drawableLetter(' ')).toBeUndefined();
    expect(drawableLetter('Ж')).toBeUndefined();
  });
});
