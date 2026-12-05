import type { LevelRule } from '@kit';

/**
 * When the level changes by itself: up after 2 great rounds in a row (sooner than the usual 3,
 * with short rounds at the low levels), down after 2 hard ones. Game.tsx passes it to
 * `useProgress` and index.ts declares it, so the parent area can explain it.
 */
export const LEVEL_CHANGE: LevelRule = { upAfter: 2, downAfter: 2 };

/**
 * What each level plays, as the parent area describes it, easiest first. `PLANS` in rounds.ts
 * deals the rounds and must match it level for level (rounds.test.ts checks). Kept apart from
 * rounds.ts so the home screen's index.ts doesn't load the game's strokes and round logic.
 */
export const LEVEL_NAMES: readonly string[] = [
  'Straight lines, ending with a first wave',
  'Waves and curves, plus a line from before and a first circle',
  'Circles and cross, plus a shape from before and a first slant',
  'Slants, square and X, plus a shape from before and a first V',
  'V, zigzag and triangle, plus shapes from before',
  'Letters of his name',
  'Whole name and words',
];
