// The round as a reducer: start → meet → asking → choosing → found → next, then recap → done.
// The screen adds timing, speech, motion and hints; every rule about taps lives here.
import type { RoundResult } from '@kit';
import { recapWords, type Round } from './round';
import type { Asked, Outcome } from './scheduler';

export type Phase =
  /** The round is loading its clips. */
  | 'start'
  /** A new word, big in the middle: the hero says it, then a tap goes on. */
  | 'meet'
  /** The cards are in, dimmed, while the hero talks: taps are ignored. */
  | 'asking'
  /** The cards are bright: a tap counts. */
  | 'choosing'
  /** The right card pops and flies into the sticker strip; she cheers and says the word. */
  | 'found'
  /** The cards leave. */
  | 'next'
  /** The words found grow into a grid and she names each one, then says bye-bye. */
  | 'recap'
  /** AllDone. */
  | 'done';

/** What the hero says in `asking`: the call's question (again), or the word on its own. */
export type Ask = 'question' | 'again' | 'word';

/** How one call went. */
export interface Tally {
  /** Wrong taps. */
  wrong: number;
  /** The glow after two misses, or the idle hand. */
  helped: boolean;
}

export interface GameState {
  phase: Phase;
  round: Round;
  /** The current call. */
  call: number;
  /** meet: she has said the word, so a tap on it goes on. */
  meetReady: boolean;
  ask: Ask;
  /** Counts every time she starts asking, so the same ask said twice is still a new turn. */
  asks: number;
  /** Wrong taps in a row in this call. */
  misses: number;
  /** The right card glows (after two misses in a row). */
  glow: boolean;
  /** The card that wiggles after a wrong tap; a new `n` wiggles again. */
  wiggle: { card: number; n: number } | null;
  /** One per call reached so far. */
  tallies: Tally[];
  /** Calls found: stickers in the strip. */
  found: number;
  /** recap: the word being named. At recapWords.length she pauses; past it, she says bye-bye. */
  recap: number;
}

export type GameEvent =
  /** The clips are ready: the first call starts. */
  | { type: 'begin' }
  /** The hero finished what she was saying. */
  | { type: 'spoken' }
  /** A tap on the new word. */
  | { type: 'tapMeet' }
  | { type: 'tapCard'; card: number }
  /** The ear button, the hero herself, or 8 idle seconds: she asks again. */
  | { type: 'askAgain' }
  /** The idle hand showed the right card. */
  | { type: 'hint' }
  /** The cards have left: on to the next call. */
  | { type: 'nextCall' }
  /** The recap's quiet moment is over: bye-bye. */
  | { type: 'recapDone' };

/** After this many wrong taps in a row, the right card glows. */
export const MISSES_BEFORE_GLOW = 2;

export function startState(round: Round): GameState {
  return {
    phase: 'start',
    round,
    call: 0,
    meetReady: false,
    ask: 'question',
    asks: 0,
    misses: 0,
    glow: false,
    wiggle: null,
    tallies: [],
    found: 0,
    recap: 0,
  };
}

/** Enters call `index`: its meet first for a new word, else straight to asking. */
function enterCall(state: GameState, index: number): GameState {
  if (index >= state.round.calls.length) return { ...state, phase: 'recap', recap: 0 };
  const call = state.round.calls[index];
  return {
    ...state,
    call: index,
    phase: call?.meet ? 'meet' : 'asking',
    meetReady: false,
    ask: 'question',
    asks: call?.meet ? state.asks : state.asks + 1,
    misses: 0,
    glow: false,
    wiggle: null,
    tallies: [...state.tallies.slice(0, index), { wrong: 0, helped: false }],
  };
}

function updateTally(state: GameState, change: (tally: Tally) => Tally): Tally[] {
  return state.tallies.map((tally, i) => (i === state.call ? change(tally) : tally));
}

export function reduce(state: GameState, event: GameEvent): GameState {
  switch (event.type) {
    case 'begin':
      return state.phase === 'start' ? enterCall(state, 0) : state;

    case 'spoken':
      switch (state.phase) {
        case 'meet':
          return { ...state, meetReady: true };
        case 'asking':
          return { ...state, phase: 'choosing' };
        case 'found':
          return { ...state, phase: 'next' };
        case 'recap': {
          const words = recapWords(state.round, state.found).length;
          if (state.recap < words) return { ...state, recap: state.recap + 1 };
          if (state.recap > words) return { ...state, phase: 'done' };
          return state;
        }
        default:
          return state;
      }

    case 'tapMeet':
      if (state.phase !== 'meet' || !state.meetReady) return state;
      return { ...state, phase: 'asking', ask: 'question', asks: state.asks + 1 };

    case 'tapCard': {
      if (state.phase !== 'choosing') return state;
      const call = state.round.calls[state.call];
      if (!call || event.card < 0 || event.card >= call.cards.length) return state;
      if (event.card === call.target) {
        return { ...state, phase: 'found', found: state.found + 1, glow: false, wiggle: null };
      }
      const misses = state.misses + 1;
      const glow = state.glow || misses >= MISSES_BEFORE_GLOW;
      return {
        ...state,
        phase: 'asking',
        ask: glow ? 'word' : 'again',
        asks: state.asks + 1,
        misses,
        glow,
        wiggle: { card: event.card, n: (state.wiggle?.n ?? 0) + 1 },
        tallies: updateTally(state, (tally) => ({
          wrong: tally.wrong + 1,
          helped: tally.helped || glow,
        })),
      };
    }

    case 'askAgain':
      if (state.phase !== 'choosing') return state;
      return { ...state, phase: 'asking', ask: 'again', asks: state.asks + 1 };

    case 'hint':
      if (state.phase !== 'choosing') return state;
      return { ...state, tallies: updateTally(state, (tally) => ({ ...tally, helped: true })) };

    case 'nextCall':
      return state.phase === 'next' ? enterCall(state, state.call + 1) : state;

    case 'recapDone': {
      if (state.phase !== 'recap') return state;
      const words = recapWords(state.round, state.found).length;
      return state.recap === words ? { ...state, recap: words + 1 } : state;
    }
  }
}

/** How a found call went for its word, for the words' memory. */
export function outcomeOf(tally: Tally): Outcome {
  if (tally.wrong > 0) return 'missed';
  return tally.helped ? 'helped' : 'first';
}

/** The calls found so far, as the scheduler wants them. */
export function askedSoFar(state: GameState): Asked[] {
  return state.round.calls.slice(0, state.found).map((call, i) => ({
    word: call.word,
    outcome: outcomeOf(state.tallies[i] ?? { wrong: 0, helped: false }),
  }));
}

/** The new words met so far: a meet counts as soon as it's on screen. */
export function metSoFar(state: GameState): string[] {
  if (state.phase === 'start') return [];
  const reached = state.phase === 'recap' || state.phase === 'done' ? Infinity : state.call;
  return state.round.calls.filter((call, i) => call.meet && i <= reached).map((call) => call.word);
}

/**
 * great: at most one wrong tap in the whole round and no help. hard: wrong taps in 4 or more
 * calls, or help in 3 or more. ok: anything else. The first-time hand isn't help.
 */
export function rateRound(tallies: readonly Tally[]): RoundResult {
  const wrongTaps = tallies.reduce((sum, tally) => sum + tally.wrong, 0);
  const wrongCalls = tallies.filter((tally) => tally.wrong > 0).length;
  const helpCalls = tallies.filter((tally) => tally.helped).length;
  if (wrongTaps <= 1 && helpCalls === 0) return 'great';
  if (wrongCalls >= 4 || helpCalls >= 3) return 'hard';
  return 'ok';
}

/** For the grown-up: "9 of 10 found on the first try; new words: cat, dog." */
export function roundNote(round: Round, tallies: readonly Tally[], name: (id: string) => string) {
  const first = tallies.filter((tally) => tally.wrong === 0 && !tally.helped).length;
  const parts = [`${first} of ${tallies.length} found on the first try`];
  parts.push(
    round.newWords.length > 0
      ? `new words: ${round.newWords.map(name).join(', ')}`
      : 'no new words this time',
  );
  const tricky = [
    ...new Set(round.calls.filter((_, i) => (tallies[i]?.wrong ?? 0) > 0).map((c) => c.word)),
  ];
  if (tricky.length > 0) parts.push(`tricky: ${tricky.map(name).join(', ')}`);
  return `${parts.join('; ')}.`;
}
