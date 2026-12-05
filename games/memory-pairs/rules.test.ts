import { describe, expect, it } from 'vitest';
import { random } from '@kit';
import {
  HELP_AFTER_MISSES,
  isFaceUp,
  partnerOf,
  rateRound,
  reduce,
  startRound,
  type Action,
  type RoundState,
} from './rules';

// Three pairs: a at 0 and 2, b at 1 and 4, c at 3 and 5.
const FACES = ['a', 'b', 'a', 'c', 'b', 'c'];

const flip = (card: number): Action => ({ type: 'flip', card });
const resolve: Action = { type: 'resolve' };
const settle: Action = { type: 'settle' };
const peekEnd: Action = { type: 'peekEnd' };
/** A whole turn: two flips, then the game resolves and settles it. */
const turn = (a: number, b: number): Action[] => [flip(a), flip(b), resolve, settle];

function play(state: RoundState, actions: Action[]): RoundState {
  return actions.reduce(reduce, state);
}

describe('a round of Memory Pairs', () => {
  it('starts with every card face down, or all face up for a peek', () => {
    const round = startRound(FACES);
    expect(round.phase).toBe('idle');
    expect(FACES.map((_, i) => isFaceUp(round, i))).toEqual(FACES.map(() => false));

    const peek = startRound(FACES, true);
    expect(peek.phase).toBe('peek');
    expect(FACES.map((_, i) => isFaceUp(peek, i))).toEqual(FACES.map(() => true));
    expect(peek.seen.every(Boolean)).toBe(true);
    const after = reduce(peek, peekEnd);
    expect(after.phase).toBe('idle');
    expect(FACES.map((_, i) => isFaceUp(after, i))).toEqual(FACES.map(() => false));
  });

  it('ignores taps during the peek', () => {
    const peek = startRound(FACES, true);
    expect(reduce(peek, flip(0))).toBe(peek);
  });

  it('goes idle → oneUp → twoUp → resolving → idle, and turns a miss back over', () => {
    let round = startRound(FACES);
    round = reduce(round, flip(0));
    expect(round.phase).toBe('oneUp');
    expect(round.up).toEqual([0]);
    round = reduce(round, flip(1));
    expect(round.phase).toBe('twoUp');
    expect(round.up).toEqual([0, 1]);
    round = reduce(round, resolve);
    expect(round.phase).toBe('resolving');
    expect(round.match).toBe(false);
    expect(round.up).toEqual([0, 1]);
    round = reduce(round, settle);
    expect(round.phase).toBe('idle');
    expect(round.up).toEqual([]);
    expect(round.matched.some(Boolean)).toBe(false);
    expect(round.found).toEqual([]);
  });

  it('sends a found pair to the line-up', () => {
    let round = play(startRound(FACES), [flip(1), flip(4), resolve]);
    expect(round.match).toBe(true);
    round = reduce(round, settle);
    expect(round.phase).toBe('idle');
    expect(round.matched).toEqual([false, true, false, false, true, false]);
    expect(round.found).toEqual(['b']);
  });

  it('is won when the last pair is found, in the order they were found', () => {
    const round = play(startRound(FACES), [
      ...turn(3, 5),
      ...turn(0, 1),
      ...turn(0, 2),
      ...turn(1, 4),
    ]);
    expect(round.phase).toBe('won');
    expect(round.found).toEqual(['c', 'a', 'b']);
    expect(round.matched.every(Boolean)).toBe(true);
    expect(round.turns).toBe(4);
  });

  it('counts a turn as two flips', () => {
    let round = reduce(startRound(FACES), flip(0));
    expect(round.turns).toBe(0);
    round = reduce(round, flip(1));
    expect(round.turns).toBe(1);
  });

  it('never has more than two cards face up, however fast he taps', () => {
    let round = play(startRound(FACES), [flip(0), flip(1), flip(3), flip(5), flip(2)]);
    expect(round.up).toEqual([0, 1]);
    round = play(round, [resolve, flip(3), flip(4)]);
    expect(round.phase).toBe('resolving');
    expect(round.up).toEqual([0, 1]);
  });

  it('ignores taps on face-up cards, found cards and cards that are not there', () => {
    const oneUp = reduce(startRound(FACES), flip(0));
    expect(reduce(oneUp, flip(0))).toBe(oneUp);
    expect(reduce(oneUp, flip(-1))).toBe(oneUp);
    expect(reduce(oneUp, flip(6))).toBe(oneUp);
    expect(reduce(oneUp, flip(1.5))).toBe(oneUp);

    const found = play(startRound(FACES), turn(0, 2));
    expect(reduce(found, flip(0))).toBe(found);
    expect(reduce(found, flip(2))).toBe(found);
  });

  it('ignores timers that fire in the wrong phase', () => {
    const idle = startRound(FACES);
    expect(reduce(idle, resolve)).toBe(idle);
    expect(reduce(idle, settle)).toBe(idle);
    expect(reduce(idle, peekEnd)).toBe(idle);
    const oneUp = reduce(idle, flip(0));
    expect(reduce(oneUp, resolve)).toBe(oneUp);
    expect(reduce(oneUp, settle)).toBe(oneUp);
    const twoUp = reduce(oneUp, flip(2));
    expect(reduce(twoUp, settle)).toBe(twoUp);
    const resolving = reduce(twoUp, resolve);
    expect(reduce(resolving, resolve)).toBe(resolving);
    const won = play(startRound(['a', 'a']), turn(0, 1));
    expect(won.phase).toBe('won');
    for (const action of [flip(0), resolve, settle, peekEnd]) expect(reduce(won, action)).toBe(won);
  });

  it('finds each card’s partner', () => {
    const round = startRound(FACES);
    expect(FACES.map((_, i) => partnerOf(round, i))).toEqual([2, 4, 0, 5, 1, 3]);
  });

  it('stays consistent through any storm of taps and timers', () => {
    const rng = random('storm');
    const pick = () => Math.floor(rng() * 9) - 1;
    for (let game = 0; game < 200; game++) {
      let round = startRound(FACES, rng() < 0.3);
      for (let step = 0; step < 120; step++) {
        const roll = rng();
        const action: Action =
          roll < 0.6 ? flip(pick()) : roll < 0.75 ? resolve : roll < 0.9 ? settle : peekEnd;
        const before = round;
        round = reduce(round, action);

        expect(round.up.length).toBeLessThanOrEqual(2);
        expect(new Set(round.up).size).toBe(round.up.length);
        expect(round.up.every((card) => !round.matched[card])).toBe(true);
        const expectedUp = { peek: 0, idle: 0, oneUp: 1, twoUp: 2, resolving: 2, won: 0 };
        expect(round.up.length).toBe(expectedUp[round.phase]);
        expect(round.matched.filter(Boolean).length).toBe(round.found.length * 2);
        expect(round.turns).toBeGreaterThanOrEqual(before.turns);
        expect(round.turns - before.turns).toBeLessThanOrEqual(1);
        if (round.phase === 'won') expect(round.found.length).toBe(FACES.length / 2);
      }
    }
  });
});

describe('help after misses', () => {
  // Four non-matching turns in a row that show every card: 0–1, 3–4, 2–5, 0–1.
  const misses = [...turn(0, 1), ...turn(3, 4), ...turn(2, 5), ...turn(0, 1)];

  it(`glows the seen partner after ${HELP_AFTER_MISSES} misses in a row`, () => {
    const round = play(startRound(FACES), misses);
    expect(round.misses).toBe(HELP_AFTER_MISSES);
    expect(reduce(round, flip(3)).glow).toBe(5);
    expect(reduce(round, flip(1)).glow).toBe(4);
  });

  it('does not glow before then', () => {
    const round = play(startRound(FACES), misses.slice(0, 12));
    expect(round.misses).toBe(HELP_AFTER_MISSES - 1);
    expect(reduce(round, flip(3)).glow).toBeNull();
  });

  it('does not glow a partner he has not seen', () => {
    // Four misses that never show card 5.
    const round = play(startRound(FACES), [
      ...turn(0, 1),
      ...turn(2, 3),
      ...turn(0, 4),
      ...turn(1, 3),
    ]);
    expect(round.misses).toBe(HELP_AFTER_MISSES);
    expect(reduce(round, flip(3)).glow).toBeNull();
    expect(reduce(round, flip(0)).glow).toBe(2);
  });

  it('counts the peek as seen', () => {
    const round = play(startRound(FACES, true), [
      peekEnd,
      ...turn(0, 1),
      ...turn(0, 1),
      ...turn(0, 1),
      ...turn(0, 1),
    ]);
    expect(reduce(round, flip(5)).glow).toBe(3);
  });

  it('turns the glow off at the second flip and stops helping after a match', () => {
    const helped = reduce(play(startRound(FACES), misses), flip(3));
    expect(helped.glow).toBe(5);
    const second = reduce(helped, flip(5));
    expect(second.glow).toBeNull();
    const matched = play(second, [resolve, settle]);
    expect(matched.misses).toBe(0);
    expect(reduce(matched, flip(0)).glow).toBeNull();
  });
});

describe('rating a round', () => {
  it.each([
    [3, 3, 'great'],
    [6, 3, 'great'],
    [7, 3, 'ok'],
    [10, 3, 'ok'],
    [11, 3, 'hard'],
    [20, 10, 'great'],
    [21, 10, 'ok'],
    [35, 10, 'ok'],
    [36, 10, 'hard'],
  ] as const)('%i turns for %i pairs is %s', (turns, pairs, result) => {
    expect(rateRound(turns, pairs)).toBe(result);
  });
});
