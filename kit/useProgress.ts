import { useCallback, useMemo } from 'react';
import { applyRound, clampLevel, toProgress } from './progress';
import { readStored, storageKeys, useStored, writeStored } from './storage';
import type { RoundResult } from './types';

export interface Progress {
  /** The current level, 1-based: 1 is the easiest (`levels[0]`). */
  level: number;
  /** Sets the level by hand and starts a fresh streak. */
  setLevel: (level: number) => void;
  /** Records how a round went: up after 3 great rounds in a row, down after 2 hard ones. */
  recordRound: (result: RoundResult) => void;
}

/** The game's level, persisted under `progress:<gameId>`. */
export function useProgress(gameId: string, levelCount: number): Progress {
  const key = storageKeys.progress(gameId);
  const stored = useStored(key);
  const level = useMemo(() => toProgress(stored, levelCount).level, [stored, levelCount]);

  const setLevel = useCallback(
    (next: number) => void writeStored(key, { level: clampLevel(next, levelCount), recent: [] }),
    [key, levelCount],
  );
  const recordRound = useCallback(
    (result: RoundResult) =>
      void writeStored(
        key,
        applyRound(toProgress(readStored(key), levelCount), result, levelCount),
      ),
    [key, levelCount],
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
