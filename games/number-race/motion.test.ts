import { describe, expect, it } from 'vitest';
import { easeOutCubic, easeOutCubicInverse, edgeCrossings, spinEnd } from './motion';

/** Which sector (1-based) is under the pointer when the dial is turned `angle` degrees. */
function sectorAt(angle: number, sectors: number): number {
  const size = 360 / sectors;
  const underPointer = (((-angle % 360) + 360) % 360) + size / 2;
  return (Math.floor(underPointer / size) % sectors) + 1;
}

describe('the spinner', () => {
  for (const sectors of [2, 3]) {
    it(`stops with the result under the pointer, after a few turns (${sectors} sectors)`, () => {
      let from = 0;
      for (const result of [1, 2, sectors, 1, sectors, 2]) {
        for (const jitter of [-1, -0.4, 0, 0.7, 1]) {
          const to = spinEnd(from, result, sectors, 3, jitter);
          expect(sectorAt(to, sectors)).toBe(result);
          expect(to - from).toBeGreaterThanOrEqual(2 * 360);
          expect(to - from).toBeLessThan(4 * 360);
          // Close to the middle of the sector, so the numeral reads upright.
          const size = 360 / sectors;
          const offCenter = Math.abs(((((to + (result - 1) * size) % 360) + 540) % 360) - 180);
          expect(offCenter).toBeLessThanOrEqual(size * 0.08 + 1e-9);
        }
        from = spinEnd(from, result, sectors, 3, 0) % 360;
      }
    });

    it(`ticks once for every sector edge that passes the pointer (${sectors} sectors)`, () => {
      const crossings = edgeCrossings(10, 10 + 3 * 360, sectors);
      expect(crossings).toHaveLength(3 * sectors);
      for (const angle of crossings) {
        expect(sectorAt(angle - 0.01, sectors)).not.toBe(sectorAt(angle + 0.01, sectors));
      }
    });
  }

  it('times each tick on the slowing curve', () => {
    for (const t of [0, 0.1, 0.5, 0.9, 1]) {
      expect(easeOutCubicInverse(easeOutCubic(t))).toBeCloseTo(t, 9);
    }
  });
});
