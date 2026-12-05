/** One level of Memory Pairs, as the README's level table describes it. */
export interface LevelSpec {
  pairs: number;
  /** The grid, landscape: rows × cols cards, exactly two per pair. */
  rows: number;
  cols: number;
  /** All cards show face up for a few seconds at the start, then flip down. */
  peek: boolean;
  /** Some heroes look alike except for one detail (emblem or mask color). */
  lookAlikes: boolean;
}

export const LEVELS: readonly LevelSpec[] = [
  { pairs: 3, rows: 2, cols: 3, peek: true, lookAlikes: false },
  { pairs: 4, rows: 2, cols: 4, peek: false, lookAlikes: false },
  { pairs: 6, rows: 3, cols: 4, peek: false, lookAlikes: false },
  { pairs: 8, rows: 4, cols: 4, peek: false, lookAlikes: false },
  { pairs: 10, rows: 4, cols: 5, peek: false, lookAlikes: true },
];

/** Parent-facing names of the levels, for `index.ts`, easiest first. */
export const LEVEL_NAMES = [
  '3 pairs, peek first',
  '4 pairs',
  '6 pairs',
  '8 pairs',
  '10 pairs, look-alikes',
];

/** The spec of a 1-based level; anything out of range is clamped to the nearest level. */
export function levelSpec(level: number): LevelSpec {
  const index = Math.min(LEVELS.length, Math.max(1, Math.round(level) || 1)) - 1;
  return LEVELS[index] as LevelSpec;
}
