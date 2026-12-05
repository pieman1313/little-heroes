import type { WordState } from './scheduler';

export const GAME_ID = 'english-words';

/** What the game keeps with `useGameSettings` (plain JSON). */
export interface Settings {
  /** Each word's box and the last round it was asked in. */
  words: Record<string, WordState>;
  /** Rounds started so far; the next round is number rounds + 1. */
  rounds: number;
  /** The first-time hands (play, then the first call) have been shown. */
  hintShown: boolean;
  /** Word groups the grown-up turned off. */
  groupsOff: string[];
}

export const DEFAULT_SETTINGS: Settings = { words: {}, rounds: 0, hintShown: false, groupsOff: [] };

/** Pauses and animations, in ms. */
export const TIMING = {
  /** Between two lines in one turn: "Look! … Cat! … Cat." */
  gap: 450,
  /** The first screen appears, then she says hello. */
  hello: 500,
  /** The new word bounces in, then she talks. */
  meetIn: 600,
  /** The cards slide in and he looks at them, then she asks. */
  cardsIn: 850,
  /** The ear button or the hero was tapped: she asks again after this. */
  reask: 200,
  /** A wrong tap wiggles, then she asks again. */
  wiggle: 560,
  /** The right card pops, then she cheers. */
  praise: 250,
  /** After "Yes! … Cat.", a moment for the grown-up to say the word too. */
  echo: 1100,
  /** The picture's flight into the sticker strip. */
  flight: 640,
  /** The cards slide out. */
  cardsOut: 380,
  /** Cards and recap words come in one after another, this far apart. */
  stagger: 70,
  /** The recap grid grows in, then she names the first word. */
  recapIn: 750,
  recapGap: 260,
  /** After naming the words, a quiet moment to tap them again. */
  recapPause: 2600,
  bye: 300,
  /** No touch for this long: she asks again; as long again: the hand shows the card. */
  idle: 8000,
};

export type Timing = typeof TIMING;

/** The `fast` test parameter: everything about ten times quicker, except the idle wait. */
export const FAST_TIMING: Timing = {
  gap: 30,
  hello: 50,
  meetIn: 60,
  cardsIn: 70,
  reask: 30,
  wiggle: 60,
  praise: 30,
  echo: 40,
  flight: 80,
  cardsOut: 50,
  stagger: 10,
  recapIn: 80,
  recapGap: 30,
  recapPause: 260,
  bye: 30,
  idle: 8000,
};
