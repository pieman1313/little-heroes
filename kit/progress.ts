import type { RoundResult } from './types';

/** What `progress:<gameId>` holds. `level` is 1-based: 1 is the easiest (`levels[0]`). */
export interface ProgressState {
  level: number;
  /** The latest round results since the level last changed, oldest first. */
  recent: RoundResult[];
}

/** Up a level after this many great rounds in a row. */
export const GREAT_STREAK = 3;
/** Down a level after this many hard rounds in a row. */
export const HARD_STREAK = 2;
const RECENT_KEPT = 5;

export const START_PROGRESS: ProgressState = { level: 1, recent: [] };

export function clampLevel(level: number, levelCount: number): number {
  const max = Math.max(1, Math.floor(levelCount));
  if (!Number.isFinite(level)) return 1;
  return Math.min(max, Math.max(1, Math.round(level)));
}

function endsWith(recent: readonly RoundResult[], result: RoundResult, count: number): boolean {
  return recent.length >= count && recent.slice(-count).every((r) => r === result);
}

/**
 * The progress rules: up a level after 3 great rounds in a row, down after 2 hard rounds
 * in a row, never past the first or last level. A level change starts a fresh streak.
 */
export function applyRound(
  state: ProgressState,
  result: RoundResult,
  levelCount: number,
): ProgressState {
  const level = clampLevel(state.level, levelCount);
  const recent = [...state.recent, result].slice(-RECENT_KEPT);
  if (endsWith(recent, 'great', GREAT_STREAK) && level < levelCount) {
    return { level: level + 1, recent: [] };
  }
  if (endsWith(recent, 'hard', HARD_STREAK) && level > 1) {
    return { level: level - 1, recent: [] };
  }
  return { level, recent };
}

/** Reads a stored value defensively: anything malformed falls back to level 1. */
export function toProgress(stored: unknown, levelCount: number): ProgressState {
  if (!stored || typeof stored !== 'object') return START_PROGRESS;
  const { level, recent } = stored as Partial<ProgressState>;
  return {
    level: clampLevel(typeof level === 'number' ? level : 1, levelCount),
    recent: Array.isArray(recent)
      ? recent.filter((r): r is RoundResult => r === 'great' || r === 'ok' || r === 'hard')
      : [],
  };
}

const SCORE: Record<RoundResult, number> = { hard: 0, ok: 1, great: 2 };

/**
 * Rates a round from the ratings of its parts (shapes, words…): the average, rounded.
 * An empty list counts as `ok`.
 */
export function averageResult(results: readonly RoundResult[]): RoundResult {
  if (results.length === 0) return 'ok';
  const mean = results.reduce((sum, r) => sum + SCORE[r], 0) / results.length;
  if (mean >= 1.5) return 'great';
  if (mean < 0.5) return 'hard';
  return 'ok';
}
