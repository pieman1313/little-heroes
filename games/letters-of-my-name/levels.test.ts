import { describe, expect, it } from 'vitest';
import game from './index';
import { LEVELS, rateWord, rulesFor } from './levels';

describe('the level rules', () => {
  it('match the README table', () => {
    expect([1, 2, 3, 4, 5].map(rulesFor)).toEqual([
      { level: 1, outline: 'clear', inOrder: false, extras: 0, extraKind: 'different', peekMs: 0 },
      { level: 2, outline: 'clear', inOrder: true, extras: 0, extraKind: 'different', peekMs: 0 },
      { level: 3, outline: 'clear', inOrder: true, extras: 2, extraKind: 'different', peekMs: 0 },
      { level: 4, outline: 'faint', inOrder: true, extras: 3, extraKind: 'lookAlike', peekMs: 0 },
      { level: 5, outline: 'none', inOrder: true, extras: 3, extraKind: 'any', peekMs: 3000 },
    ]);
  });

  it('clamp levels out of range', () => {
    expect(rulesFor(0).level).toBe(1);
    expect(rulesFor(-3).level).toBe(1);
    expect(rulesFor(Number.NaN).level).toBe(1);
    expect(rulesFor(9).level).toBe(5);
  });

  it('are the levels the game tells the parent area about', () => {
    expect(game.levels).toEqual(LEVELS);
    expect(LEVELS).toHaveLength(5);
  });
});

describe('rating a word', () => {
  it('is great with no wrong drops', () => {
    expect(rateWord({ misses: 0, helps: 0 })).toBe('great');
    expect(rateWord({ misses: 0, helps: 1 })).toBe('great');
  });

  it('is ok with a few wrong drops', () => {
    expect(rateWord({ misses: 1, helps: 0 })).toBe('ok');
    expect(rateWord({ misses: 3, helps: 1 })).toBe('ok');
  });

  it('is hard with 4 or more wrong drops, or help shown twice', () => {
    expect(rateWord({ misses: 4, helps: 0 })).toBe('hard');
    expect(rateWord({ misses: 9, helps: 1 })).toBe('hard');
    expect(rateWord({ misses: 0, helps: 2 })).toBe('hard');
    expect(rateWord({ misses: 2, helps: 2 })).toBe('hard');
  });
});
