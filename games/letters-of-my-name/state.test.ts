import { describe, expect, it } from 'vitest';
import { random } from '@kit';
import { rulesFor } from './levels';
import {
  accepts,
  currentSetup,
  hintMove,
  judgeDrop,
  nextSlot,
  planRound,
  reducer,
  setupWord,
  showsHelp,
  slotsFor,
  startState,
  stonesForNextSlot,
  type GameState,
  type RoundPlan,
} from './state';

/** A round of fixed words at a level, with stones in a known order (the word's letters first). */
function round(level: number, words: string[] = ['ANA', 'MAMA', 'TATA']): GameState {
  const rules = rulesFor(level);
  const plan: RoundPlan = {
    rules,
    noName: false,
    words: words.map((text, i) => {
      const setup = setupWord(text, rules, random(i));
      const extras = setup.stones
        .map((stone) => stone.letter)
        .filter((letter) => !setup.word.letters.includes(letter));
      const letters = [...setup.word.letters, ...extras];
      return { ...setup, stones: letters.map((letter, id) => ({ id, letter })) };
    }),
  };
  return startState(plan);
}

/** The id of an unplaced stone carrying `letter`. */
function stoneWith(state: GameState, letter: string): number {
  const stone = currentSetup(state).stones.find(
    (s) => s.letter === letter && !state.filled.includes(s.id),
  );
  if (!stone) throw new Error(`No ${letter} stone left`);
  return stone.id;
}

function drop(state: GameState, letter: string, ...targets: number[]): GameState {
  return reducer(state, { type: 'drop', stoneId: stoneWith(state, letter), targets });
}

/** Places every letter in order, as a child who knows the word would. */
function spell(state: GameState): GameState {
  let next = state;
  const { letters } = currentSetup(state).word;
  letters.forEach((letter, slot) => {
    next = drop(next, letter, slot);
  });
  return next;
}

describe('planning a round', () => {
  it('gives each word a stone per letter, plus the level’s extras', () => {
    for (let level = 1; level <= 5; level++) {
      const plan = planRound(
        { childName: 'ȘTEFAN-ANDREI', words: ['MAMA', 'ANA'] },
        level,
        random(level),
      );
      expect(plan.rules.level).toBe(level);
      expect(plan.words.map((w) => w.word.text)).toEqual(
        expect.arrayContaining(['ȘTEFAN-ANDREI', 'MAMA', 'ANA']),
      );
      expect(plan.words[0]?.word.text).toBe('ȘTEFAN-ANDREI');
      for (const setup of plan.words) {
        const stoneLetters = setup.stones.map((s) => s.letter);
        expect(stoneLetters).toHaveLength(setup.word.letters.length + rulesFor(level).extras);
        // Every letter of the word has its own stone, repeats included.
        const left = [...stoneLetters];
        for (const letter of setup.word.letters) {
          const at = left.indexOf(letter);
          expect(at).toBeGreaterThanOrEqual(0);
          left.splice(at, 1);
        }
        for (const extra of left) expect(setup.word.letters).not.toContain(extra);
        expect(setup.stones.map((s) => s.id)).toEqual(setup.stones.map((_, i) => i));
      }
    }
  });

  it('is the same for the same seed', () => {
    const profile = { childName: 'ANA', words: ['BUNICA', 'TATA', 'REX'] };
    expect(planRound(profile, 3, random(7))).toEqual(planRound(profile, 3, random(7)));
  });

  it('plays the fallback words when no name is set', () => {
    const plan = planRound({ childName: '', words: [] }, 1, random(1));
    expect(plan.noName).toBe(true);
    expect(plan.words.map((w) => w.word.text).sort()).toEqual(['ANA', 'MAMA', 'TATA']);
  });
});

describe('slot matching', () => {
  it('accepts a matching stone in any empty slot at level 1, repeated letters included', () => {
    let state = round(1);
    expect(state.phase).toBe('placing');
    state = drop(state, 'A', 2);
    expect(state.filled).toEqual([null, null, 0]);
    state = drop(state, 'N', 1);
    state = drop(state, 'A', 0);
    expect(state.filled[0]).toBe(2);
    expect(state.phase).toBe('complete');
  });

  it('takes the nearest slot that fits when several are close', () => {
    const state = round(1);
    // Dropped between N's slot and the second A's slot, nearer the N.
    expect(judgeDrop(state, stoneWith(state, 'A'), [1, 2])).toEqual({ kind: 'place', slot: 2 });
    expect(judgeDrop(state, stoneWith(state, 'A'), [1])).toEqual({ kind: 'miss', slot: 1 });
  });

  it('sends a stone dropped away from the blade home, with no wrong drop', () => {
    const state = round(1);
    expect(judgeDrop(state, 0, [])).toEqual({ kind: 'cancel' });
    expect(reducer(state, { type: 'drop', stoneId: 0, targets: [] })).toBe(state);
  });

  it('opens only the next slot from level 2', () => {
    for (const level of [2, 3, 4, 5]) {
      let state = round(level);
      expect(nextSlot(state)).toBe(0);
      // The right letter in the wrong place, or the next letter too early: both bounce.
      state = drop(state, 'A', 2);
      expect(state.filled).toEqual([null, null, null]);
      expect(state.misses).toBe(1);
      state = drop(state, 'N', 1);
      expect(state.misses).toBe(2);
      state = drop(state, 'A', 0);
      expect(state.filled[0]).not.toBeNull();
      expect(nextSlot(state)).toBe(1);
      state = drop(state, 'N', 1);
      state = drop(state, 'A', 2);
      expect(state.phase).toBe('complete');
    }
  });

  it('treats Romanian letters as letters of their own', () => {
    const state = round(1, ['ȘTEFAN', 'MAMA', 'TATA']);
    const stoneS = { id: 99, letter: 'S' };
    const stoneȘ = { id: 98, letter: 'Ș' };
    expect(accepts(state, 0, stoneȘ)).toBe(true);
    expect(accepts(state, 0, stoneS)).toBe(false);
    const ă = round(1, ['ĂÂ', 'MAMA', 'TATA']);
    expect(accepts(ă, 0, { id: 0, letter: 'A' })).toBe(false);
    expect(accepts(ă, 0, { id: 0, letter: 'Ă' })).toBe(true);
    expect(accepts(ă, 1, { id: 0, letter: 'Ă' })).toBe(false);
  });

  it('never takes a stone in a filled slot', () => {
    let state = round(1);
    state = drop(state, 'A', 0);
    expect(judgeDrop(state, stoneWith(state, 'A'), [0])).toEqual({ kind: 'miss', slot: 0 });
    expect(judgeDrop(state, stoneWith(state, 'A'), [0, 2])).toEqual({ kind: 'place', slot: 2 });
  });

  it('ignores a stone that is already placed', () => {
    const state = drop(round(1), 'N', 1);
    expect(judgeDrop(state, state.filled[1] as number, [1])).toEqual({ kind: 'cancel' });
  });

  it('spells words with separators: they take no stone', () => {
    let state = round(2, ['ANA-MARIA', 'MAMA', 'TATA']);
    expect(state.filled).toHaveLength(8);
    state = spell(state);
    expect(state.phase).toBe('complete');
  });
});

describe('help after wrong drops', () => {
  it('glows after two wrong drops in a row, until a right drop', () => {
    let state = round(1);
    state = drop(state, 'N', 0);
    expect(showsHelp(state)).toBe(false);
    state = drop(state, 'N', 2);
    expect(showsHelp(state)).toBe(true);
    expect(state.helps).toBe(1);
    // Level 1 lights the slots for the stone he holds.
    expect(slotsFor(state, stoneWith(state, 'N'))).toEqual([1]);
    expect(slotsFor(state, stoneWith(state, 'A'))).toEqual([0, 2]);
    // A third miss keeps the same help on.
    state = drop(state, 'N', 0);
    expect(state.helps).toBe(1);
    state = drop(state, 'N', 1);
    expect(showsHelp(state)).toBe(false);
    expect(state.missStreak).toBe(0);
    expect(state.misses).toBe(3);
  });

  it('lights the stones for the open slot on in-order levels', () => {
    let state = round(3, ['MAMA', 'ANA', 'TATA']);
    expect(stonesForNextSlot(state)).toEqual([0, 2]);
    state = drop(state, 'M', 0);
    expect(stonesForNextSlot(state)).toEqual([1, 3]);
    expect(hintMove(state)).toEqual({ stoneId: 1, slot: 1 });
  });

  it('counts idle hints as help', () => {
    let state = round(2);
    state = reducer(state, { type: 'help' });
    state = reducer(state, { type: 'help' });
    expect(spell(state).ratings).toEqual(['hard']);
  });
});

describe('a round', () => {
  it('goes placing → complete → finishCard → next word, then all done', () => {
    let state = round(1);
    for (let word = 0; word < 3; word++) {
      expect(state.index).toBe(word);
      expect(state.phase).toBe('placing');
      state = spell(state);
      expect(state.phase).toBe('complete');
      // Drops and hints do nothing while the sword powers up.
      expect(reducer(state, { type: 'drop', stoneId: 0, targets: [0] })).toBe(state);
      expect(reducer(state, { type: 'help' })).toBe(state);
      expect(reducer(state, { type: 'next' })).toBe(state);
      state = reducer(state, { type: 'showCard' });
      expect(state.phase).toBe('finishCard');
      state = reducer(state, { type: 'next' });
    }
    expect(state.phase).toBe('allDone');
    expect(state.ratings).toEqual(['great', 'great', 'great']);
  });

  it('starts each word fresh', () => {
    let state = drop(round(1), 'N', 0);
    state = spell(state);
    expect(state.ratings).toEqual(['ok']);
    state = reducer(reducer(state, { type: 'showCard' }), { type: 'next' });
    expect(state).toMatchObject({ misses: 0, missStreak: 0, helps: 0, index: 1 });
    expect(state.filled).toEqual([null, null, null, null]);
  });

  it('rates each word: great, ok or hard', () => {
    let state = round(2);
    for (let i = 0; i < 4; i++) state = drop(state, 'N', 0);
    state = spell(state);
    expect(state.ratings).toEqual(['hard']);
  });

  it('builds his name at every level', () => {
    for (let level = 1; level <= 5; level++) {
      const plan = planRound(
        { childName: 'ana-maria', words: ['ȘTEFAN', 'Țăndărică'] },
        level,
        random(level * 11),
      );
      let state = startState(plan);
      for (let word = 0; word < 3; word++) {
        state = spell(state);
        expect(state.phase).toBe('complete');
        state = reducer(reducer(state, { type: 'showCard' }), { type: 'next' });
      }
      expect(state.phase).toBe('allDone');
      expect(state.ratings).toEqual(['great', 'great', 'great']);
    }
  });

  it('starts a new round with a new plan', () => {
    const state = reducer(round(1), {
      type: 'newRound',
      plan: planRound({ childName: 'ION', words: [] }, 2, random(1)),
    });
    expect(state).toMatchObject({ phase: 'placing', index: 0, round: 1, ratings: [] });
    expect(state.plan.rules.level).toBe(2);
    expect(currentSetup(state).word.text).toBe('ION');
  });
});
