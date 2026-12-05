import { shuffle, type Rng, type RoundResult } from '@kit';
import { MISSES_BEFORE_HELP, rateWord, rulesFor, type LevelRules } from './levels';
import { chooseWords, pickExtras, splitWord, type Word } from './words';

/** A letter stone on the grass. */
export interface Stone {
  id: number;
  letter: string;
}

/** Everything random about one word, decided when the round starts. */
export interface WordSetup {
  word: Word;
  /** The word's letters plus any extras, shuffled; `id` is the index. */
  stones: Stone[];
  /** Seeds where the stones lie on the grass. */
  seed: number;
}

export interface RoundPlan {
  rules: LevelRules;
  words: WordSetup[];
  /** No name is set: the grown-up hint shows and the fallback words play. */
  noName: boolean;
}

/** One word's stones: its letters plus the level's extras, in a random order. */
export function setupWord(text: string, rules: LevelRules, rng: Rng): WordSetup {
  const word = splitWord(text);
  const extras = pickExtras(word.letters, rules.extras, rules.extraKind, rng);
  const letters = shuffle([...word.letters, ...extras], rng);
  return {
    word,
    stones: letters.map((letter, id) => ({ id, letter })),
    seed: Math.floor(rng() * 0x7fffffff),
  };
}

/** A round: his name and two more words at the given level (1-based). */
export function planRound(
  profile: { childName: string; words: readonly string[] },
  level: number,
  rng: Rng,
): RoundPlan {
  const rules = rulesFor(level);
  const { words, noName } = chooseWords(profile, rng);
  return { rules, noName, words: words.map((text) => setupWord(text, rules, rng)) };
}

/**
 * `placing` (dragging stones) → `complete` (the sword powers up) → `finishCard` (the word on a
 * banner) → the next word's `placing`, or `allDone` after the last word.
 */
export type Phase = 'placing' | 'complete' | 'finishCard' | 'allDone';

export interface GameState {
  phase: Phase;
  plan: RoundPlan;
  /** The word being played, an index into `plan.words`. */
  index: number;
  /** For each slot, the id of the stone in it. */
  filled: (number | null)[];
  /** Wrong drops on this word. */
  misses: number;
  /** Wrong drops in a row; the help glow shows from `MISSES_BEFORE_HELP`. */
  missStreak: number;
  /** Times help was shown on this word (the glow, or an idle hint). */
  helps: number;
  /** How each finished word of the round went. */
  ratings: RoundResult[];
  /** Counts rounds, for resetting per-round effects. */
  round: number;
}

export type Action =
  /** A stone let go; `targets` are the slots near it, nearest first. */
  | { type: 'drop'; stoneId: number; targets: readonly number[] }
  /** An idle hint was shown. */
  | { type: 'help' }
  | { type: 'showCard' }
  | { type: 'next' }
  | { type: 'newRound'; plan: RoundPlan };

export type DropOutcome =
  { kind: 'place'; slot: number } | { kind: 'miss'; slot: number } | { kind: 'cancel' };

function wordState(state: GameState, index: number): GameState {
  const setup = state.plan.words[index];
  return {
    ...state,
    phase: 'placing',
    index,
    filled: (setup?.word.letters ?? []).map(() => null),
    misses: 0,
    missStreak: 0,
    helps: 0,
  };
}

export function startState(plan: RoundPlan, round = 0): GameState {
  const empty: GameState = {
    phase: 'placing',
    plan,
    index: 0,
    filled: [],
    misses: 0,
    missStreak: 0,
    helps: 0,
    ratings: [],
    round,
  };
  return wordState(empty, 0);
}

export function currentSetup(state: GameState): WordSetup {
  return state.plan.words[state.index] as WordSetup;
}

export function findStone(state: GameState, id: number): Stone | undefined {
  return currentSetup(state).stones.find((stone) => stone.id === id);
}

export function isPlaced(state: GameState, stoneId: number): boolean {
  return state.filled.includes(stoneId);
}

/** The leftmost empty slot, or -1 when the word is complete. */
export function nextSlot(state: GameState): number {
  return state.filled.indexOf(null);
}

/** Whether `slot` takes `stone` now: same letter, empty, and the next slot on in-order levels. */
export function accepts(state: GameState, slot: number, stone: Stone): boolean {
  return (
    state.phase === 'placing' &&
    state.filled[slot] === null &&
    currentSetup(state).word.letters[slot] === stone.letter &&
    (!state.plan.rules.inOrder || slot === nextSlot(state))
  );
}

/**
 * What a drop does: the nearest slot that takes the stone gets it; a drop near slots that
 * don't is a wrong drop; a drop away from the blade just sends the stone home.
 */
export function judgeDrop(
  state: GameState,
  stoneId: number,
  targets: readonly number[],
): DropOutcome {
  const stone = findStone(state, stoneId);
  if (state.phase !== 'placing' || !stone || isPlaced(state, stoneId)) return { kind: 'cancel' };
  const slot = targets.find((target) => accepts(state, target, stone));
  if (slot !== undefined) return { kind: 'place', slot };
  const near = targets[0];
  return near === undefined ? { kind: 'cancel' } : { kind: 'miss', slot: near };
}

/** After two wrong drops in a row, the right answer glows until the next right drop. */
export function showsHelp(state: GameState): boolean {
  return state.phase === 'placing' && state.missStreak >= MISSES_BEFORE_HELP;
}

/** Level 1's help: the slots that take the stone he's holding. */
export function slotsFor(state: GameState, stoneId: number): number[] {
  const stone = findStone(state, stoneId);
  if (!stone || isPlaced(state, stoneId)) return [];
  return state.filled.flatMap((_, slot) => (accepts(state, slot, stone) ? [slot] : []));
}

/** In-order levels' help: the stones that fit the open slot. */
export function stonesForNextSlot(state: GameState): number[] {
  const slot = nextSlot(state);
  const letter = currentSetup(state).word.letters[slot];
  if (slot < 0 || letter === undefined) return [];
  return currentSetup(state)
    .stones.filter((stone) => stone.letter === letter && !isPlaced(state, stone.id))
    .map((stone) => stone.id);
}

/** The move a hint demonstrates: a stone for the leftmost empty slot. */
export function hintMove(state: GameState): { stoneId: number; slot: number } | null {
  if (state.phase !== 'placing') return null;
  const slot = nextSlot(state);
  const stoneId = stonesForNextSlot(state)[0];
  return slot < 0 || stoneId === undefined ? null : { stoneId, slot };
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'drop': {
      const outcome = judgeDrop(state, action.stoneId, action.targets);
      if (outcome.kind === 'cancel') return state;
      if (outcome.kind === 'miss') {
        const missStreak = state.missStreak + 1;
        return {
          ...state,
          misses: state.misses + 1,
          missStreak,
          helps: state.helps + (missStreak === MISSES_BEFORE_HELP ? 1 : 0),
        };
      }
      const filled = state.filled.slice();
      filled[outcome.slot] = action.stoneId;
      const complete = filled.every((id) => id !== null);
      return {
        ...state,
        filled,
        missStreak: 0,
        phase: complete ? 'complete' : 'placing',
        ratings: complete ? [...state.ratings, rateWord(state)] : state.ratings,
      };
    }
    case 'help':
      return state.phase === 'placing' ? { ...state, helps: state.helps + 1 } : state;
    case 'showCard':
      return state.phase === 'complete' ? { ...state, phase: 'finishCard' } : state;
    case 'next':
      if (state.phase !== 'finishCard') return state;
      return state.index + 1 < state.plan.words.length
        ? wordState(state, state.index + 1)
        : { ...state, phase: 'allDone' };
    case 'newRound':
      return startState(action.plan, state.round + 1);
  }
}
