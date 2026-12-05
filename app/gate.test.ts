import { describe, expect, it } from 'vitest';
import { random } from '@kit/random';
import { ANSWER_DIGITS, GATE_MAX, GATE_MIN, isRightAnswer, makeQuestion } from './gate';

describe('the parent gate', () => {
  it('asks for the sum of two numbers from 5 to 9', () => {
    const rng = random('gate');
    const seen = new Set<number>();
    for (let i = 0; i < 300; i++) {
      const { a, b } = makeQuestion(rng);
      for (const n of [a, b]) {
        expect(n).toBeGreaterThanOrEqual(GATE_MIN);
        expect(n).toBeLessThanOrEqual(GATE_MAX);
        seen.add(n);
      }
      expect(String(a + b)).toHaveLength(ANSWER_DIGITS);
    }
    expect(seen.size).toBe(5);
  });

  it('accepts only the right answer', () => {
    expect(isRightAnswer({ a: 7, b: 8 }, '15')).toBe(true);
    expect(isRightAnswer({ a: 7, b: 8 }, '16')).toBe(false);
    expect(isRightAnswer({ a: 7, b: 8 }, '1')).toBe(false);
    expect(isRightAnswer({ a: 7, b: 8 }, '015')).toBe(false);
  });
});
