import { describe, expect, it } from 'vitest';
import {
  afterRound,
  boxOf,
  INTERVALS,
  isDue,
  isKnown,
  isMet,
  overdue,
  type WordStates,
} from './scheduler';

describe('boxes', () => {
  it('reads a word’s box, 0 when never met or malformed', () => {
    const words = {
      cat: { box: 3, lastRound: 2 },
      dog: { box: 9, lastRound: 2 },
      fish: { box: -2, lastRound: 2 },
      duck: { box: Number.NaN, lastRound: 2 },
    } as WordStates;
    expect(boxOf(words, 'cat')).toBe(3);
    expect(boxOf(words, 'dog')).toBe(5);
    expect(boxOf(words, 'fish')).toBe(0);
    expect(boxOf(words, 'duck')).toBe(0);
    expect(boxOf(words, 'cow')).toBe(0);
  });

  it('counts boxes 1–5 as met and 4–5 as known', () => {
    const words: WordStates = {
      a: { box: 1, lastRound: 1 },
      b: { box: 3, lastRound: 1 },
      c: { box: 4, lastRound: 1 },
      d: { box: 5, lastRound: 1 },
    };
    expect(['a', 'b', 'c', 'd', 'e'].map((id) => isMet(words, id))).toEqual([
      true,
      true,
      true,
      true,
      false,
    ]);
    expect(['a', 'b', 'c', 'd', 'e'].map((id) => isKnown(words, id))).toEqual([
      false,
      false,
      true,
      true,
      false,
    ]);
  });
});

describe('due words', () => {
  it('makes a word due once it hasn’t been asked for 1, 2, 4, 8 or 16 rounds', () => {
    expect(INTERVALS.slice(1)).toEqual([1, 2, 4, 8, 16]);
    for (let box = 1; box <= 5; box++) {
      const words: WordStates = { cat: { box, lastRound: 10 } };
      const wait = INTERVALS[box] ?? 0;
      expect(isDue(words, 'cat', 10 + wait - 1)).toBe(false);
      expect(isDue(words, 'cat', 10 + wait)).toBe(true);
      expect(overdue(words, 'cat', 10 + wait + 3)).toBe(3);
    }
  });

  it('never makes a word due that he hasn’t met', () => {
    expect(isDue({}, 'cat', 100)).toBe(false);
    expect(isDue({ cat: { box: 0, lastRound: 0 } }, 'cat', 100)).toBe(false);
  });
});

describe('after a round', () => {
  const before: WordStates = {
    cat: { box: 2, lastRound: 3 },
    dog: { box: 3, lastRound: 2 },
    fish: { box: 5, lastRound: 1 },
    cow: { box: 4, lastRound: 4 },
  };

  it('puts a word met this round into box 1', () => {
    const after = afterRound(before, ['pig'], [], 6);
    expect(after.pig).toEqual({ box: 1, lastRound: 6 });
    expect(after.cat).toEqual(before.cat);
  });

  it('moves a word up a box when it was right on the first try', () => {
    const after = afterRound(before, [], [{ word: 'cat', outcome: 'first' }], 6);
    expect(after.cat).toEqual({ box: 3, lastRound: 6 });
  });

  it('moves a word at most one box a round, however often it was asked', () => {
    const after = afterRound(
      before,
      [],
      [
        { word: 'cat', outcome: 'first' },
        { word: 'cat', outcome: 'first' },
        { word: 'cat', outcome: 'first' },
      ],
      6,
    );
    expect(after.cat?.box).toBe(3);
  });

  it('never goes past box 5', () => {
    expect(afterRound(before, [], [{ word: 'fish', outcome: 'first' }], 6).fish?.box).toBe(5);
  });

  it('sends a word back to box 1 after any wrong tap', () => {
    const after = afterRound(
      before,
      [],
      [
        { word: 'fish', outcome: 'first' },
        { word: 'fish', outcome: 'missed' },
      ],
      6,
    );
    expect(after.fish).toEqual({ box: 1, lastRound: 6 });
  });

  it('leaves a word where it was when the idle hand showed it', () => {
    const after = afterRound(before, [], [{ word: 'dog', outcome: 'helped' }], 6);
    expect(after.dog).toEqual({ box: 3, lastRound: 6 });
  });

  it('counts a new word’s asks from box 1', () => {
    const after = afterRound(before, ['pig'], [{ word: 'pig', outcome: 'first' }], 6);
    expect(after.pig).toEqual({ box: 2, lastRound: 6 });
  });

  it('keeps every other word as it was, and leaves the old memory alone', () => {
    const copy = structuredClone(before);
    const after = afterRound(before, ['pig'], [{ word: 'cat', outcome: 'missed' }], 6);
    expect(after.dog).toEqual(before.dog);
    expect(after.cow).toEqual(before.cow);
    expect(before).toEqual(copy);
  });
});
