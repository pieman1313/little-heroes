import { describe, expect, it } from 'vitest';
import {
  MIN_NUMERAL,
  cameraX,
  squareCenter,
  squareLeft,
  squareWidth,
  tokenSpot,
  trackLayout,
} from './layout';

/** iPads in landscape, smallest to biggest, and the e2e viewport. */
const SCREENS = [
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
  { width: 1366, height: 1024 },
];

describe('the track', () => {
  for (const view of SCREENS) {
    for (const squares of [10, 20]) {
      it(`is one row, left to right, with big numerals (${squares} squares, ${view.width} × ${view.height})`, () => {
        const layout = trackLayout(squares, view);
        let previousRight = -Infinity;
        for (let square = 0; square <= squares; square++) {
          const left = squareLeft(layout, square);
          expect(left).toBeGreaterThan(previousRight);
          previousRight = left + squareWidth(layout, square);
          expect(squareCenter(layout, square)).toBeGreaterThan(left);
        }
        expect(layout.numeral).toBeGreaterThanOrEqual(MIN_NUMERAL);
        // A two-digit numeral fits on its rooftop.
        expect(layout.roof).toBeGreaterThanOrEqual(layout.numeral * 1.15);
        // Tokens and rooftops are big enough to tap.
        expect(Math.min(layout.roof, layout.token.height)).toBeGreaterThanOrEqual(76);
        // The last rooftop and its pizza are on the track.
        expect(squareLeft(layout, squares) + layout.roof + layout.tail).toBeLessThanOrEqual(
          layout.width,
        );
      });
    }

    it(`fits ten rooftops on screen and scrolls twenty (${view.width} × ${view.height})`, () => {
      const ten = trackLayout(10, view);
      expect(ten.scrolls).toBe(false);
      expect(ten.width).toBe(view.width);
      expect(squareLeft(ten, 0)).toBeGreaterThanOrEqual(12);
      expect(squareLeft(ten, 10) + ten.roof + ten.tail).toBeLessThanOrEqual(view.width - 12);

      const twenty = trackLayout(20, view);
      expect(twenty.scrolls).toBe(true);
      expect(twenty.width).toBeGreaterThan(view.width * 1.5);
    });
  }

  it('stands two tokens on one square side by side, and the winner on the pizza', () => {
    const layout = trackLayout(10, SCREENS[1] ?? { width: 1180, height: 820 });
    const left = tokenSpot(layout, 4, -1);
    const right = tokenSpot(layout, 4, 1);
    expect(right.x - left.x).toBeGreaterThan(layout.roof * 0.4);
    expect(left.y).toBe(layout.roofTop);
    expect(tokenSpot(layout, 0, 0).x).toBe(squareCenter(layout, 0));
    expect(tokenSpot(layout, 10, 0).y).toBeLessThan(layout.roofTop);
  });
});

describe('the camera', () => {
  const view = { width: 1180, height: 820 };
  const layout = trackLayout(20, view);
  const inView = (x: number, square: number) => {
    const center = squareCenter(layout, square) - x;
    return center - layout.roof / 2 >= 0 && center + layout.roof / 2 <= view.width;
  };

  it('stays put when the whole track fits', () => {
    expect(cameraX(trackLayout(10, view), view.width, 7, 2, 2)).toBe(0);
  });

  it('starts at the platform and ends at the pizza, never past the track', () => {
    expect(cameraX(layout, view.width, 0, 0, 2)).toBe(0);
    const end = cameraX(layout, view.width, 20, 18, 0);
    expect(end).toBe(layout.width - view.width);
    expect(inView(end, 20)).toBe(true);
  });

  it('keeps the active token, the rooftops it can reach and the other token in view', () => {
    for (let active = 0; active <= 20; active++) {
      for (let other = 0; other <= 20; other++) {
        const x = cameraX(layout, view.width, active, other, 3);
        expect(inView(x, active)).toBe(true);
        expect(inView(x, Math.min(20, active + 3))).toBe(true);
        const bothFit =
          Math.abs(squareCenter(layout, other) - squareCenter(layout, active + 3)) +
            layout.roof * 2.2 <=
            view.width &&
          Math.abs(squareCenter(layout, other) - squareCenter(layout, active)) +
            layout.roof * 2.2 <=
            view.width;
        if (bothFit) expect(inView(x, other)).toBe(true);
      }
    }
  });
});
