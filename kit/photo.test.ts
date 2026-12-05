import { describe, expect, it } from 'vitest';
import {
  clampCrop,
  downscaleSteps,
  initialCrop,
  outputSize,
  panCrop,
  PICTURE_SIZE,
  zoomCrop,
} from './photo';

describe('cropping to a square', () => {
  it('starts with the largest centered square', () => {
    expect(initialCrop(4032, 3024)).toEqual({ x: 504, y: 0, size: 3024 });
    expect(initialCrop(3024, 4032)).toEqual({ x: 0, y: 504, size: 3024 });
    expect(initialCrop(800, 800)).toEqual({ x: 0, y: 0, size: 800 });
  });

  it('pans but never leaves the image', () => {
    const start = initialCrop(4032, 3024);
    expect(panCrop(start, 100, 50, 4032, 3024)).toEqual({ x: 604, y: 0, size: 3024 });
    expect(panCrop(start, -5000, 0, 4032, 3024).x).toBe(0);
    expect(panCrop(start, 5000, 0, 4032, 3024).x).toBe(1008);
  });

  it('zooms around the center and stays inside', () => {
    const start = initialCrop(4000, 3000);
    const zoomed = zoomCrop(start, 2, 4000, 3000);
    expect(zoomed.size).toBe(1500);
    expect(zoomed.x + zoomed.size / 2).toBe(2000);
    expect(zoomed.y + zoomed.size / 2).toBe(1500);
    // Zooming back out from a corner pushes the square back inside.
    const corner = clampCrop({ x: 0, y: 0, size: 1500 }, 4000, 3000);
    expect(zoomCrop(corner, 1, 4000, 3000)).toEqual({ x: 0, y: 0, size: 3000 });
  });
});

describe('downscaling', () => {
  it('stores at most 800 px and never upscales', () => {
    expect(PICTURE_SIZE).toBe(800);
    expect(outputSize(3024)).toBe(800);
    expect(outputSize(801)).toBe(800);
    expect(outputSize(640)).toBe(640);
    expect(outputSize(10.4)).toBe(10);
  });

  it('halves at most each step and ends at the target', () => {
    expect(downscaleSteps(3024, 800)).toEqual([1512, 800]);
    expect(downscaleSteps(10000, 800)).toEqual([5000, 2500, 1250, 800]);
    expect(downscaleSteps(1600, 800)).toEqual([800]);
    expect(downscaleSteps(900, 800)).toEqual([800]);
    expect(downscaleSteps(640, 640)).toEqual([640]);
  });

  it('never shrinks by more than half in one step', () => {
    for (const from of [801, 1599, 1601, 2400, 3024, 4032, 6000, 12000]) {
      const steps = downscaleSteps(from, 800);
      let previous = from;
      for (const size of steps) {
        expect(size).toBeGreaterThanOrEqual(Math.floor(previous / 2));
        previous = size;
      }
      expect(steps.at(-1)).toBe(800);
    }
  });
});
