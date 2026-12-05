import { describe, expect, it } from 'vitest';
import {
  applyRound,
  averageResult,
  clampLevel,
  greatRoundsToGo,
  resolveRule,
  START_PROGRESS,
  toProgress,
  type ProgressState,
} from './progress';
import type { RoundResult } from './types';

function play(results: RoundResult[], levelCount = 5, from: ProgressState = START_PROGRESS) {
  return results.reduce((state, result) => applyRound(state, result, levelCount), from);
}

describe('applyRound', () => {
  it('goes up a level after 3 great rounds in a row', () => {
    expect(play(['great', 'great']).level).toBe(1);
    expect(play(['great', 'great', 'great'])).toEqual({ level: 2, recent: [] });
  });

  it('needs the great rounds in a row', () => {
    expect(play(['great', 'great', 'ok', 'great', 'great']).level).toBe(1);
    expect(play(['great', 'great', 'hard', 'great']).level).toBe(1);
  });

  it('goes down a level after 2 hard rounds in a row', () => {
    const at3 = { level: 3, recent: [] };
    expect(play(['hard'], 5, at3).level).toBe(3);
    expect(play(['hard', 'hard'], 5, at3)).toEqual({ level: 2, recent: [] });
    expect(play(['hard', 'ok', 'hard'], 5, at3).level).toBe(3);
  });

  it('starts a fresh streak after a level change', () => {
    // Three greats move up; the next two greats are not yet another level.
    expect(play(['great', 'great', 'great', 'great', 'great']).level).toBe(2);
    expect(play(['great', 'great', 'great', 'great', 'great', 'great']).level).toBe(3);
    // Two hards move down; one more hard is not yet another level.
    const at4 = { level: 4, recent: [] };
    expect(play(['hard', 'hard', 'hard'], 5, at4).level).toBe(3);
  });

  it('never goes past the first or last level', () => {
    expect(play(['hard', 'hard', 'hard', 'hard']).level).toBe(1);
    const top = { level: 5, recent: [] };
    expect(play(['great', 'great', 'great', 'great'], 5, top).level).toBe(5);
    expect(play(['great', 'great', 'great'], 1).level).toBe(1);
  });

  it('keeps only the last few results', () => {
    const state = play(['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok']);
    expect(state.recent.length).toBeLessThanOrEqual(5);
  });

  it('clamps a level stored for a game that now has fewer levels', () => {
    expect(applyRound({ level: 9, recent: [] }, 'ok', 3).level).toBe(3);
  });
});

describe('clampLevel and toProgress', () => {
  it('keeps levels whole and in range', () => {
    expect(clampLevel(0, 5)).toBe(1);
    expect(clampLevel(7, 5)).toBe(5);
    expect(clampLevel(2.6, 5)).toBe(3);
    expect(clampLevel(Number.NaN, 5)).toBe(1);
  });

  it('reads malformed stored values defensively', () => {
    expect(toProgress(undefined, 5)).toEqual({ level: 1, recent: [] });
    expect(toProgress('nonsense', 5)).toEqual({ level: 1, recent: [] });
    expect(toProgress({ level: 4, recent: ['great', 'meh', 'hard'] }, 5)).toEqual({
      level: 4,
      recent: ['great', 'hard'],
    });
    expect(toProgress({ level: 12 }, 5)).toEqual({ level: 5, recent: [] });
  });
});

describe('averageResult', () => {
  it('rates a round by the average of its parts', () => {
    expect(averageResult(['great', 'great', 'ok'])).toBe('great');
    expect(averageResult(['great', 'ok', 'hard'])).toBe('ok');
    expect(averageResult(['hard', 'hard', 'ok'])).toBe('hard');
    expect(averageResult(['great', 'hard'])).toBe('ok');
    expect(averageResult([])).toBe('ok');
  });
});

describe('a game’s own level rule', () => {
  it('can move up sooner, or down later', () => {
    const fast = { upAfter: 2, downAfter: 3 };
    const after = (results: RoundResult[], from: ProgressState = { level: 3, recent: [] }) =>
      results.reduce((state, result) => applyRound(state, result, 5, fast), from);
    expect(after(['great']).level).toBe(3);
    expect(after(['great', 'great'])).toEqual({ level: 4, recent: [] });
    expect(after(['hard', 'hard']).level).toBe(3);
    expect(after(['hard', 'hard', 'hard']).level).toBe(2);
  });

  it('fills in or fixes what a rule leaves out', () => {
    expect(resolveRule()).toEqual({ upAfter: 3, downAfter: 2 });
    expect(resolveRule({ upAfter: 2 })).toEqual({ upAfter: 2, downAfter: 2 });
    expect(resolveRule({ upAfter: 0, downAfter: Number.NaN })).toEqual({
      upAfter: 3,
      downAfter: 2,
    });
  });

  it('says how many great rounds are still needed', () => {
    expect(greatRoundsToGo({ level: 1, recent: [] }, 5)).toBe(3);
    expect(greatRoundsToGo({ level: 1, recent: ['great'] }, 5)).toBe(2);
    expect(greatRoundsToGo({ level: 1, recent: ['great', 'ok'] }, 5)).toBe(3);
    expect(greatRoundsToGo({ level: 1, recent: ['ok', 'great', 'great'] }, 5)).toBe(1);
    expect(greatRoundsToGo({ level: 2, recent: ['great'] }, 5, { upAfter: 2 })).toBe(1);
    expect(greatRoundsToGo({ level: 5, recent: [] }, 5)).toBeNull();
  });

  it('keeps the parent-facing note about the last round', () => {
    expect(toProgress({ level: 2, recent: ['ok'], note: '  Left the road twice.  ' }, 5)).toEqual({
      level: 2,
      recent: ['ok'],
      note: 'Left the road twice.',
    });
    expect(toProgress({ level: 2, recent: [], note: 42 }, 5)).toEqual({ level: 2, recent: [] });
  });
});
