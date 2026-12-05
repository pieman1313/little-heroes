import { describe, expect, it } from 'vitest';
import {
  applyRound,
  averageResult,
  clampLevel,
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
