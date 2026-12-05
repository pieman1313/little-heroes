// What the game remembers about each word, and when a word is due again: boxes 0 to 5.

/** One word's memory, stored under the game's settings as `words[wordId]`. */
export interface WordState {
  /** 0: not met yet. 1–5: met. 4 and 5: known. */
  box: number;
  /** The last round it was asked in (or met in). Rounds count from 1. */
  lastRound: number;
}

export type WordStates = Readonly<Record<string, WordState | undefined>>;

export const TOP_BOX = 5;
/** Boxes 4 and 5 count as known: a gold star in the Word Book. */
export const KNOWN_BOX = 4;
/** A word in box n is due once it hasn't been asked for INTERVALS[n] rounds. */
export const INTERVALS: readonly number[] = [0, 1, 2, 4, 8, 16];

/** A word's box, 0 for one never met (or anything malformed in storage). */
export function boxOf(words: WordStates, id: string): number {
  const box = words[id]?.box;
  return typeof box === 'number' && Number.isFinite(box)
    ? Math.min(TOP_BOX, Math.max(0, Math.round(box)))
    : 0;
}

/** The round a word was last asked in; 0 when never. */
export function lastRoundOf(words: WordStates, id: string): number {
  const last = words[id]?.lastRound;
  return typeof last === 'number' && Number.isFinite(last) ? last : 0;
}

export const isMet = (words: WordStates, id: string) => boxOf(words, id) >= 1;
export const isKnown = (words: WordStates, id: string) => boxOf(words, id) >= KNOWN_BOX;

/**
 * How many rounds past due a word is in `round`: 0 or more once it's due, negative before.
 * A word never met is never due.
 */
export function overdue(words: WordStates, id: string, round: number): number {
  const box = boxOf(words, id);
  if (box === 0) return -Infinity;
  return round - lastRoundOf(words, id) - (INTERVALS[box] ?? 1);
}

export const isDue = (words: WordStates, id: string, round: number) =>
  overdue(words, id, round) >= 0;

/** How one call went for its word. */
export type Outcome =
  /** Right on the first try, with no help. */
  | 'first'
  /** Right with no wrong tap, but only after the idle hand showed it. */
  | 'helped'
  /** At least one wrong tap. */
  | 'missed';

export interface Asked {
  word: string;
  outcome: Outcome;
}

/**
 * The words' memory after a round, or after the part of it played so far, from their memory
 * before it. Each word moves at most one box per round:
 *
 * - a word met this round goes into box 1;
 * - any wrong tap on a word sends it back to box 1;
 * - right on the first try every time it was asked moves it up a box;
 * - right only after the idle hand leaves it where it was.
 *
 * Every word met or asked remembers this round as its last.
 */
export function afterRound(
  before: WordStates,
  met: readonly string[],
  asked: readonly Asked[],
  round: number,
): Record<string, WordState> {
  const next: Record<string, WordState> = {};
  for (const [id, state] of Object.entries(before)) {
    if (state) next[id] = { box: boxOf(before, id), lastRound: lastRoundOf(before, id) };
  }
  for (const id of met) {
    next[id] = { box: Math.max(1, boxOf(before, id)), lastRound: round };
  }
  const outcomes = new Map<string, Outcome[]>();
  for (const { word, outcome } of asked) {
    outcomes.set(word, [...(outcomes.get(word) ?? []), outcome]);
  }
  for (const [id, results] of outcomes) {
    const box = Math.max(1, boxOf(before, id));
    let moved = box;
    if (results.includes('missed')) moved = 1;
    else if (results.every((result) => result === 'first')) moved = Math.min(TOP_BOX, box + 1);
    next[id] = { box: moved, lastRound: round };
  }
  return next;
}
