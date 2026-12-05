import type { LevelRule, RoundResult } from './types';

/** What `progress:<gameId>` holds. `level` is 1-based: 1 is the easiest (`levels[0]`). */
export interface ProgressState {
  level: number;
  /** The latest round results since the level last changed, oldest first. */
  recent: RoundResult[];
  /** Parent-facing: how the last round went, in a short sentence, if the game said. */
  note?: string;
}

/** The usual rule: up a level after 3 great rounds in a row, down after 2 hard ones. */
export const DEFAULT_RULE: Readonly<LevelRule> = Object.freeze({ upAfter: 3, downAfter: 2 });
/** Up a level after this many great rounds in a row (the usual rule). */
export const GREAT_STREAK = DEFAULT_RULE.upAfter;
/** Down a level after this many hard rounds in a row (the usual rule). */
export const HARD_STREAK = DEFAULT_RULE.downAfter;

export const START_PROGRESS: ProgressState = { level: 1, recent: [] };

const streak = (value: number | undefined, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 1 ? Math.round(value) : fallback;

/** A complete rule: anything left out (or nonsensical) takes the usual value. */
export function resolveRule(rule?: Partial<LevelRule>): LevelRule {
  return {
    upAfter: streak(rule?.upAfter, DEFAULT_RULE.upAfter),
    downAfter: streak(rule?.downAfter, DEFAULT_RULE.downAfter),
  };
}

export function clampLevel(level: number, levelCount: number): number {
  const max = Math.max(1, Math.floor(levelCount));
  if (!Number.isFinite(level)) return 1;
  return Math.min(max, Math.max(1, Math.round(level)));
}

function endsWith(recent: readonly RoundResult[], result: RoundResult, count: number): boolean {
  return recent.length >= count && recent.slice(-count).every((r) => r === result);
}

/**
 * The progress rules: up a level after `upAfter` great rounds in a row (3 unless the game
 * says otherwise), down after `downAfter` hard rounds in a row (2), never past the first or
 * last level. A level change starts a fresh streak.
 */
export function applyRound(
  state: ProgressState,
  result: RoundResult,
  levelCount: number,
  rule?: Partial<LevelRule>,
): ProgressState {
  const { upAfter, downAfter } = resolveRule(rule);
  const level = clampLevel(state.level, levelCount);
  const recent = [...state.recent, result].slice(-Math.max(5, upAfter, downAfter));
  if (endsWith(recent, 'great', upAfter) && level < levelCount) {
    return { level: level + 1, recent: [] };
  }
  if (endsWith(recent, 'hard', downAfter) && level > 1) {
    return { level: level - 1, recent: [] };
  }
  return { level, recent };
}

/**
 * How many more great rounds in a row move the game up a level, counting the great rounds it
 * just had; `null` at the top level.
 */
export function greatRoundsToGo(
  state: ProgressState,
  levelCount: number,
  rule?: Partial<LevelRule>,
): number | null {
  if (clampLevel(state.level, levelCount) >= levelCount) return null;
  const { upAfter } = resolveRule(rule);
  let run = 0;
  for (let i = state.recent.length - 1; i >= 0 && state.recent[i] === 'great'; i--) run++;
  return Math.max(1, upAfter - run);
}

/** Reads a stored value defensively: anything malformed falls back to level 1. */
export function toProgress(stored: unknown, levelCount: number): ProgressState {
  if (!stored || typeof stored !== 'object') return START_PROGRESS;
  const { level, recent, note } = stored as Partial<ProgressState>;
  const progress: ProgressState = {
    level: clampLevel(typeof level === 'number' ? level : 1, levelCount),
    recent: Array.isArray(recent)
      ? recent.filter((r): r is RoundResult => r === 'great' || r === 'ok' || r === 'hard')
      : [],
  };
  if (typeof note === 'string' && note.trim()) progress.note = note.trim();
  return progress;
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
