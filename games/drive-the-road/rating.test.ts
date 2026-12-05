import { describe, expect, it } from 'vitest';
import { averageResult } from '@kit';
import { EXPECTED_SPEED, expectedMs, rateShape, STROKE_SETUP_MS } from './rating';

describe('rating a shape', () => {
  const expected = 10_000;

  it('is great when the finger left the road fewer than 2 times', () => {
    expect(rateShape(0, 8000, expected)).toBe('great');
    expect(rateShape(1, 25_000, expected)).toBe('great');
  });

  it('is ok from 2 to 5 times off the road', () => {
    expect(rateShape(2, 8000, expected)).toBe('ok');
    expect(rateShape(5, 8000, expected)).toBe('ok');
  });

  it('is hard from 6 times off the road, or past 3 × the expected time', () => {
    expect(rateShape(6, 8000, expected)).toBe('hard');
    expect(rateShape(0, 30_001, expected)).toBe('hard');
    expect(rateShape(0, 30_000, expected)).toBe('great');
  });

  it('expects an easy pace plus a moment to find each road', () => {
    expect(expectedMs([EXPECTED_SPEED * 4])).toBe(4000 + STROKE_SETUP_MS);
    expect(expectedMs([EXPECTED_SPEED, EXPECTED_SPEED])).toBe(2000 + 2 * STROKE_SETUP_MS);
  });

  it('rates the round by the average', () => {
    expect(averageResult(['great', 'great', 'ok', 'great'])).toBe('great');
    expect(averageResult(['hard', 'ok', 'hard', 'hard'])).toBe('hard');
  });
});
