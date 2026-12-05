import type { RoundResult } from '@kit';
import type { ExtraKind } from './words';

/** Parent-facing description of each level, easiest first (README → Levels). */
export const LEVELS = [
  'Any order, clear outlines',
  'Left to right',
  'Left to right, 2 extra letters',
  'Faint outlines, look-alike letters',
  'From memory',
];

export interface LevelRules {
  level: number;
  /** How each slot shows its letter. */
  outline: 'clear' | 'faint' | 'none';
  /** Only the next slot, from the left, accepts a stone. */
  inOrder: boolean;
  /** Extra stones whose letters aren't in the word. */
  extras: number;
  extraKind: ExtraKind;
  /** With no outlines, the word shows this long at the start, then hides. */
  peekMs: number;
}

const RULES: readonly Omit<LevelRules, 'level'>[] = [
  { outline: 'clear', inOrder: false, extras: 0, extraKind: 'different', peekMs: 0 },
  { outline: 'clear', inOrder: true, extras: 0, extraKind: 'different', peekMs: 0 },
  { outline: 'clear', inOrder: true, extras: 2, extraKind: 'different', peekMs: 0 },
  { outline: 'faint', inOrder: true, extras: 3, extraKind: 'lookAlike', peekMs: 0 },
  { outline: 'none', inOrder: true, extras: 3, extraKind: 'any', peekMs: 3000 },
];

/** The rules of a level (1-based, like `useProgress`). Out-of-range levels are clamped. */
export function rulesFor(level: number): LevelRules {
  const clamped = Math.min(RULES.length, Math.max(1, Math.round(level) || 1));
  return { level: clamped, ...(RULES[clamped - 1] as Omit<LevelRules, 'level'>) };
}

/** Wrong drops in a row before the right answer glows. */
export const MISSES_BEFORE_HELP = 2;

/**
 * How a word went (README → Levels): `hard` after 4 or more wrong drops or help shown twice,
 * `great` with no wrong drops, `ok` otherwise.
 */
export function rateWord({ misses, helps }: { misses: number; helps: number }): RoundResult {
  if (misses >= 4 || helps >= 2) return 'hard';
  if (misses === 0) return 'great';
  return 'ok';
}
