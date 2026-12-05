import type { RoundResult } from '@kit';

/**
 * Where a round is: `peek` (level 1's look at every card), then turns of
 * `idle → oneUp → twoUp → resolving → idle`, and `won` once every pair is found.
 */
export type Phase = 'peek' | 'idle' | 'oneUp' | 'twoUp' | 'resolving' | 'won';

export interface RoundState {
  phase: Phase;
  /** The face key of every card, row by row. A card's id is its index. */
  faces: readonly string[];
  /** The cards face up in this turn: never more than two. */
  up: readonly number[];
  /** Cards whose pair was found. They've gone to the team line-up. */
  matched: readonly boolean[];
  /** Face keys in the order their pairs were found: the team line-up. */
  found: readonly string[];
  /** Cards that have been face up at least once. The peek counts. */
  seen: readonly boolean[];
  /** Finished turns. A turn is two flips. */
  turns: number;
  /** Non-matching turns in a row. */
  misses: number;
  /** While resolving: whether the two face-up cards are a pair. */
  match: boolean | null;
  /** A card to glow for a moment: the seen partner of the card just flipped (help). */
  glow: number | null;
}

export type Action =
  { type: 'peekEnd' } | { type: 'flip'; card: number } | { type: 'resolve' } | { type: 'settle' };

/** The partner glows after this many non-matching turns in a row. */
export const HELP_AFTER_MISSES = 4;

/** A new round with the cards dealt face down, or face up for a peek first. */
export function startRound(faces: readonly string[], peek = false): RoundState {
  return {
    phase: peek ? 'peek' : 'idle',
    faces,
    up: [],
    matched: faces.map(() => false),
    found: [],
    seen: faces.map(() => peek),
    turns: 0,
    misses: 0,
    match: null,
    glow: null,
  };
}

/** True when the card is face down and still in the grid. */
export function canFlip(state: RoundState, card: number): boolean {
  return (
    Number.isInteger(card) &&
    card >= 0 &&
    card < state.faces.length &&
    !state.matched[card] &&
    !state.up.includes(card)
  );
}

/** Whether a card shows its face: during the peek, or while it's up in a turn. */
export function isFaceUp(state: RoundState, card: number): boolean {
  return state.phase === 'peek' || state.up.includes(card);
}

/** The other card with the same face, or `null`. */
export function partnerOf(state: RoundState, card: number): number | null {
  const face = state.faces[card];
  const partner = state.faces.findIndex((other, i) => i !== card && other === face);
  return partner === -1 ? null : partner;
}

function withCard<T>(list: readonly T[], card: number, value: T): T[] {
  const copy = list.slice();
  copy[card] = value;
  return copy;
}

/**
 * The rules. Anything that doesn't fit the current phase is ignored, so fast or stray taps
 * and late timers can't break a round: a face-up or found card does nothing, and while two
 * cards are face up every other tap is ignored.
 */
export function reduce(state: RoundState, action: Action): RoundState {
  switch (action.type) {
    case 'peekEnd':
      return state.phase === 'peek' ? { ...state, phase: 'idle' } : state;

    case 'flip': {
      const { card } = action;
      if ((state.phase !== 'idle' && state.phase !== 'oneUp') || !canFlip(state, card)) {
        return state;
      }
      const seen = withCard(state.seen, card, true);
      if (state.phase === 'idle') {
        const partner = partnerOf(state, card);
        const help = state.misses >= HELP_AFTER_MISSES && partner !== null && state.seen[partner];
        return { ...state, phase: 'oneUp', up: [card], seen, glow: help ? partner : null };
      }
      return {
        ...state,
        phase: 'twoUp',
        up: [...state.up, card],
        seen,
        turns: state.turns + 1,
        glow: null,
      };
    }

    case 'resolve': {
      if (state.phase !== 'twoUp') return state;
      const [a = -1, b = -1] = state.up;
      const match = state.faces[a] === state.faces[b];
      return { ...state, phase: 'resolving', match, misses: match ? 0 : state.misses + 1 };
    }

    case 'settle': {
      if (state.phase !== 'resolving') return state;
      if (!state.match) return { ...state, phase: 'idle', up: [], match: null };
      const [a = -1, b = -1] = state.up;
      const matched = withCard(withCard(state.matched, a, true), b, true);
      return {
        ...state,
        phase: matched.every(Boolean) ? 'won' : 'idle',
        up: [],
        matched,
        found: [...state.found, state.faces[a] ?? ''],
        match: null,
      };
    }
  }
}

/**
 * How a round went, for `useProgress`, counting a turn as two flips: great within two turns
 * per pair, hard beyond three and a half, ok in between.
 */
export function rateRound(turns: number, pairs: number): RoundResult {
  if (turns <= 2 * pairs) return 'great';
  if (turns > 3.5 * pairs) return 'hard';
  return 'ok';
}
