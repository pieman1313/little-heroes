import { useCallback, useMemo } from 'react';
import { applyRound, clampLevel, toProgress, type ProgressState } from './progress';
import { readStored, storageKeys, useStored, writeStored } from './storage';
import type { LevelRule, RoundResult } from './types';

export interface Progress {
  /** The current level, 1-based: 1 is the easiest (`levels[0]`). */
  level: number;
  /** Sets the level by hand and starts a fresh streak. */
  setLevel: (level: number) => void;
  /**
   * Records how a round went: up after 3 great rounds in a row, down after 2 hard ones
   * (or the game's own rule). `note` is a short, parent-facing sentence about the round, such
   * as "Left the road 3 times, mostly on the circle.", shown on the game's page.
   */
  recordRound: (result: RoundResult, note?: string) => void;
}

/**
 * The game's level, persisted under `progress:<gameId>`. Pass `rule` to change the streaks;
 * declare the same rule as `levelChange` in the game's `index.ts`, so the parent area can
 * explain it.
 */
export function useProgress(
  gameId: string,
  levelCount: number,
  rule?: Partial<LevelRule>,
): Progress {
  const key = storageKeys.progress(gameId);
  const stored = useStored(key);
  const level = useMemo(() => toProgress(stored, levelCount).level, [stored, levelCount]);
  const upAfter = rule?.upAfter;
  const downAfter = rule?.downAfter;

  const setLevel = useCallback(
    (next: number) => void writeStored(key, { level: clampLevel(next, levelCount), recent: [] }),
    [key, levelCount],
  );
  const recordRound = useCallback(
    (result: RoundResult, note?: string) => {
      const next: ProgressState = applyRound(
        toProgress(readStored(key), levelCount),
        result,
        levelCount,
        { upAfter, downAfter },
      );
      // The note always describes the latest round: none given, none kept.
      if (typeof note === 'string' && note.trim()) next.note = note.trim();
      void writeStored(key, next);
    },
    [key, levelCount, upAfter, downAfter],
  );

  return useMemo(() => ({ level, setLevel, recordRound }), [level, setLevel, recordRound]);
}

/** Sets a game's level from outside the game (the parent area). */
export function setGameLevel(gameId: string, level: number, levelCount: number): Promise<void> {
  return writeStored(storageKeys.progress(gameId), {
    level: clampLevel(level, levelCount),
    recent: [],
  });
}
