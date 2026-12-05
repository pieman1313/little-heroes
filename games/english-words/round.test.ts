import { describe, expect, it } from 'vitest';
import { random, type Rng } from '@kit';
import { lineId, LINES } from './lines';
import {
  buildRound,
  CALLS_PER_ROUND,
  cardCount,
  recapWords,
  roundLines,
  type Call,
  type Card,
  type Round,
  type RoundInput,
} from './round';
import { afterRound, type WordState } from './scheduler';
import {
  clashes,
  COLOR_THINGS,
  COUNT_THINGS,
  FAMILY_SLOTS,
  GROUPS,
  NUMBERS,
  THING_COLORS,
  WORDS,
  word,
  wordsIn,
  type FamilySlot,
} from './words';

function build(input: Partial<RoundInput> = {}): Round {
  return buildRound({
    words: {},
    round: 1,
    level: 1,
    groupsOff: [],
    photos: {},
    rng: random('round-test'),
    ...input,
  });
}

/** Every word id a card stands for: the word, or the color and the thing, or number and thing. */
function wordsOn(card: Card): string[] {
  const { face } = card;
  if (face.kind === 'word') return [face.word];
  if (face.kind === 'colored') return [face.color, face.thing];
  return [face.number, face.thing];
}

const met = (ids: string[], box = 3, lastRound = 1): Record<string, WordState> =>
  Object.fromEntries(ids.map((id) => [id, { box, lastRound }]));

function noRepeats(calls: Call[]): boolean {
  return calls.every((call, i) => i === 0 || calls[i - 1]?.word !== call.word);
}

/** A random but plausible memory of words, for property tests. */
function randomState(rng: Rng) {
  const words: Record<string, WordState> = {};
  const round = 1 + Math.floor(rng() * 40);
  // Words met so far go in group order, as the game meets them, with a few random extras.
  const metCount = Math.floor(rng() * WORDS.length);
  for (const w of WORDS.slice(0, metCount)) {
    words[w.id] = {
      box: 1 + Math.floor(rng() * 5),
      lastRound: Math.max(0, round - 1 - Math.floor(rng() * 20)),
    };
  }
  const regular = GROUPS.filter((g) => g.id !== 'family').map((g) => g.id);
  const groupsOff = regular.filter(() => rng() < 0.3);
  if (groupsOff.length === regular.length) groupsOff.pop();
  if (rng() < 0.3) groupsOff.push('family');
  const photos: Partial<Record<FamilySlot, number>> = {};
  for (const slot of FAMILY_SLOTS) if (rng() < 0.5) photos[slot] = 1 + Math.floor(rng() * 2);
  return { words, round, groupsOff, photos, level: 1 + Math.floor(rng() * 5) };
}

describe('the first round', () => {
  const round = build();

  it('meets four words from the first group, each asked twice, the first time after its meet', () => {
    expect(round.newWords).toEqual(['cat', 'dog', 'fish', 'duck']);
    expect(round.calls).toHaveLength(CALLS_PER_ROUND);
    expect(round.calls.slice(0, 4).map((c) => [c.word, c.meet])).toEqual([
      ['cat', true],
      ['dog', true],
      ['fish', true],
      ['duck', true],
    ]);
    for (const id of round.newWords) {
      expect(round.calls.filter((c) => c.word === id).length).toBeGreaterThanOrEqual(2);
    }
    expect(round.calls.slice(4).every((c) => !c.meet)).toBe(true);
  });

  it('never asks the same word twice in a row', () => {
    expect(noRepeats(round.calls)).toBe(true);
  });

  it('asks level 1 with the word twice, on two cards', () => {
    for (const call of round.calls) {
      expect(call.cards).toHaveLength(2);
      expect(call.ask).toEqual([lineId.excited(call.word), lineId.calm(call.word)]);
      expect(call.answer).toBe(lineId.calm(call.word));
      expect(call.cards[call.target]?.key).toBe(call.word);
    }
  });

  it('uses only words from groups that are on as the other cards', () => {
    for (const call of round.calls) {
      for (const card of call.cards) expect(word(card.key).group).not.toBe('family');
    }
  });

  it('builds the same round from the same seed', () => {
    expect(build()).toEqual(round);
  });
});

describe('new words', () => {
  it('meets two new words while fewer than six are still being learned (boxes 1–2)', () => {
    const words = met(['cat', 'dog', 'fish', 'duck'], 2);
    expect(build({ words, round: 2 }).newWords).toEqual(['cow', 'pig']);
  });

  it('meets none once six words are in boxes 1–2', () => {
    const words = met(['cat', 'dog', 'fish', 'duck', 'cow', 'pig'], 2);
    expect(build({ words, round: 3 }).newWords).toEqual([]);
  });

  it('meets two again once the words move up', () => {
    const words = {
      ...met(['cat', 'dog', 'fish', 'duck'], 3),
      ...met(['cow', 'pig'], 2),
    };
    expect(build({ words, round: 4 }).newWords).toEqual(['horse', 'sheep']);
  });

  it('takes them from the first group that’s on and not finished', () => {
    const pets = met(
      wordsIn('pets').map((w) => w.id),
      4,
    );
    expect(build({ words: pets, round: 9 }).newWords).toEqual(['red', 'blue']);
    expect(build({ groupsOff: ['pets'] }).newWords).toEqual(['red', 'blue', 'yellow', 'green']);
    expect(build({ groupsOff: ['pets', 'colors'] }).newWords).toEqual([
      'apple',
      'banana',
      'pizza',
      'cake',
    ]);
  });

  it('runs on into the next group when one has only one word left', () => {
    const words = met(
      wordsIn('pets')
        .map((w) => w.id)
        .slice(0, 7),
      4,
    );
    expect(build({ words, round: 9 }).newWords).toEqual(['sheep', 'red']);
  });

  it('asks every new word twice, never in a row', () => {
    const words = met(['cat', 'dog', 'fish', 'duck'], 3);
    for (let seed = 0; seed < 40; seed++) {
      const round = build({ words, round: 5, rng: random(seed) });
      expect(round.newWords).toEqual(['cow', 'pig']);
      for (const id of round.newWords) {
        const asks = round.calls.flatMap((c, i) => (c.word === id ? [i] : []));
        expect(asks.length).toBeGreaterThanOrEqual(2);
        expect(round.calls[asks[0] ?? -1]?.meet).toBe(true);
        expect((asks[1] ?? 0) - (asks[0] ?? 0)).toBeGreaterThan(1);
      }
      expect(noRepeats(round.calls)).toBe(true);
    }
  });
});

describe('family words', () => {
  const pets = met(
    wordsIn('pets').map((w) => w.id),
    4,
  );

  it('waits until at least two family slots have a photo', () => {
    expect(build({ words: pets, round: 9, photos: { grandma: 2 } }).newWords).toEqual([
      'red',
      'blue',
    ]);
    expect(build({ words: pets, round: 9, photos: { grandma: 2, daddy: 1 } }).newWords).toEqual([
      'daddy',
      'grandma',
    ]);
  });

  it('comes next when photos are added later, and only for slots with a photo', () => {
    const later = { ...pets, ...met(['red', 'blue', 'yellow'], 4) };
    const round = build({ words: later, round: 12, photos: { mommy: 1, sister: 2 } });
    expect(round.newWords).toEqual(['mommy', 'sister']);
  });

  it('always shows family words as photos, never two of one slot, filled in with pictures', () => {
    const words = { ...pets, ...met(['mommy', 'daddy'], 2) };
    for (let level = 1; level <= 5; level++) {
      const round = build({
        words,
        round: 10,
        level,
        photos: { mommy: 2, daddy: 1 },
        rng: random(level),
      });
      for (const call of round.calls) {
        const family = call.cards.filter((c) => word(c.key).group === 'family');
        for (const card of family) {
          expect(card.face.kind === 'word' && card.face.photo !== undefined).toBe(true);
        }
        expect(new Set(family.map((c) => c.key)).size).toBe(family.length);
        if (word(call.word).group === 'family') {
          expect(family.length).toBe(Math.min(2, call.cards.length));
        }
      }
    }
  });

  it('leaves family words out when their photos are gone', () => {
    const words = { ...pets, ...met(['mommy', 'daddy'], 1, 1) };
    const round = build({ words, round: 10, photos: { daddy: 1 } });
    const keys = round.calls.flatMap((c) => c.cards.map((card) => card.key));
    expect(keys).not.toContain('mommy');
  });
});

describe('due words', () => {
  it('asks the words that are due, most overdue first', () => {
    const words = {
      ...met(['cat', 'dog', 'fish', 'duck', 'cow', 'pig', 'horse', 'sheep'], 4, 9),
      red: { box: 1, lastRound: 9 },
      blue: { box: 2, lastRound: 6 },
      yellow: { box: 3, lastRound: 9 },
    };
    const round = build({ words, round: 10, level: 2 });
    const asked = round.calls.map((c) => c.word);
    expect(asked).toContain('red');
    expect(asked).toContain('blue');
    // Not due yet, and other met words were asked longer ago… all asked in round 9.
    expect(round.newWords).toEqual(['green', 'orange']);
  });

  it('comes back to a known word once its wait is over', () => {
    const words = {
      ...met(['cat', 'dog', 'fish', 'duck', 'cow', 'pig'], 3, 20),
      horse: { box: 5, lastRound: 4 },
      sheep: { box: 5, lastRound: 19 },
    };
    const asked = build({ words, round: 21, level: 2 }).calls.map((c) => c.word);
    expect(asked).toContain('horse');
  });
});

describe('cards', () => {
  it('deals 2, 3, then 4 cards as the levels go up', () => {
    expect([1, 2, 3, 4, 5].map(cardCount)).toEqual([2, 3, 4, 4, 4]);
    const words = met(
      WORDS.slice(0, 30).map((w) => w.id),
      4,
    );
    for (let level = 1; level <= 3; level++) {
      const round = build({ words, round: 30, level });
      for (const call of round.calls) expect(call.cards).toHaveLength(cardCount(level));
    }
  });

  it('asks from level 2 with a short question', () => {
    const words = met(['cat', 'dog', 'fish', 'duck'], 3);
    const round = build({ words, round: 5, level: 2 });
    for (const call of round.calls) expect(call.ask).toEqual([lineId.question(call.word)]);
  });

  it('prefers words he has met as the other cards', () => {
    // Eight words still being learned: no new words this round.
    const words = met(['cat', 'dog', 'fish', 'duck', 'cow', 'pig', 'horse', 'sheep'], 2);
    const round = build({ words, round: 5, level: 3 });
    expect(round.newWords).toEqual([]);
    for (const call of round.calls) {
      for (const card of call.cards) expect(words[card.key]).toBeDefined();
    }
  });

  it('puts at least two of the same group on level 3 once enough are met', () => {
    const words = met(
      [...wordsIn('pets'), ...wordsIn('food')].map((w) => w.id),
      4,
    );
    for (let seed = 0; seed < 20; seed++) {
      const round = build({ words, round: 9, level: 3, rng: random(seed) });
      for (const call of round.calls) {
        const group = word(call.word).group;
        const same = call.cards.filter((c, i) => i !== call.target && word(c.key).group === group);
        expect(same.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('never puts the right card in the same place three times in a row', () => {
    for (let seed = 0; seed < 60; seed++) {
      const state = randomState(random(`places-${seed}`));
      const round = build({ ...state, rng: random(seed) });
      const places = round.calls.map((c) => c.target);
      for (let i = 2; i < places.length; i++) {
        expect(places[i] === places[i - 1] && places[i] === places[i - 2]).toBe(false);
      }
    }
  });

  it('never shows two words that sound alike, or colors color-blind eyes mix up, in one call', () => {
    for (let seed = 0; seed < 300; seed++) {
      const state = randomState(random(`clash-${seed}`));
      const round = build({ ...state, rng: random(seed) });
      expect(round.calls).toHaveLength(CALLS_PER_ROUND);
      for (const call of round.calls) {
        const ids = call.cards.flatMap(wordsOn);
        for (const a of ids) {
          for (const b of ids) expect(clashes(a, b), `${a} and ${b} in one call`).toBe(false);
        }
        expect(new Set(call.cards.map((c) => c.key)).size).toBe(call.cards.length);
      }
    }
  });

  it('never asks the same word twice in a row, whatever he knows', () => {
    for (let seed = 0; seed < 200; seed++) {
      const state = randomState(random(`repeat-${seed}`));
      const round = build({ ...state, rng: random(seed) });
      expect(noRepeats(round.calls), JSON.stringify(round.calls.map((c) => c.word))).toBe(true);
    }
  });

  it('keeps turned-off groups out of the calls', () => {
    const words = met(
      WORDS.slice(0, 40).map((w) => w.id),
      3,
    );
    const round = build({ words, round: 9, level: 3, groupsOff: ['pets', 'food', 'toys'] });
    for (const call of round.calls) {
      expect(['pets', 'food', 'toys']).not.toContain(word(call.word).group);
      for (const card of call.cards) {
        expect(['pets', 'food', 'toys']).not.toContain(word(card.key).group);
      }
    }
  });
});

describe('level 4: colors and things', () => {
  const colors = ['red', 'blue', 'yellow', 'green'];
  const words = {
    ...met(
      wordsIn('pets').map((w) => w.id),
      4,
    ),
    ...met(colors, 4),
    ...met(['ball', 'kite', 'car'], 4),
  };

  it('makes half the calls a color and a thing, from colors he has met', () => {
    const round = build({ words, round: 20, level: 4 });
    const combined = round.calls.filter((c) => c.kind === 'color');
    expect(combined).toHaveLength(5);
    for (const call of combined) {
      expect(colors).toContain(call.word);
      expect(call.cards).toHaveLength(4);
      const target = call.cards[call.target]?.face;
      if (target?.kind !== 'colored') throw new Error('a color call shows colored things');
      expect(call.ask).toEqual([lineId.colorQuestion(target.color, target.thing)]);
      expect(call.answer).toBe(lineId.calm(target.color));
      const others = call.cards.filter((_, i) => i !== call.target).map((c) => c.face);
      const sameThing = others.filter((f) => f.kind === 'colored' && f.thing === target.thing);
      const sameColor = others.filter((f) => f.kind === 'colored' && f.color === target.color);
      expect(sameThing).toHaveLength(1);
      expect(sameColor).toHaveLength(1);
      for (const face of others) {
        if (face.kind !== 'colored') throw new Error('only colored things');
        expect(colors).toContain(face.color);
        expect(COLOR_THINGS).toContain(face.thing);
      }
    }
  });

  it('plays as level 3 with fewer than three colors met', () => {
    const few = {
      ...met(
        wordsIn('pets').map((w) => w.id),
        4,
      ),
      ...met(['red', 'blue'], 4),
    };
    const round = build({ words: few, round: 20, level: 4 });
    expect(round.calls.every((c) => c.kind === 'word' && c.cards.length === 4)).toBe(true);
  });
});

describe('level 5: numbers and things', () => {
  const numbers = ['one', 'two', 'three'];
  const words = {
    ...met(
      wordsIn('pets').map((w) => w.id),
      4,
    ),
    ...met(THING_COLORS.slice(0, 4), 4),
    ...met(numbers, 4),
  };

  it('makes half the calls a number and a thing, from numbers he has met', () => {
    const round = build({ words, round: 20, level: 5 });
    const counted = round.calls.filter((c) => c.kind === 'count');
    expect(counted).toHaveLength(5);
    expect(round.calls.filter((c) => c.kind === 'color').length).toBeGreaterThan(0);
    for (const call of counted) {
      expect(numbers).toContain(call.word);
      const target = call.cards[call.target]?.face;
      if (target?.kind !== 'count') throw new Error('a number call shows counted things');
      expect(call.ask).toEqual([lineId.countQuestion(target.number, target.thing)]);
      const others = call.cards.filter((_, i) => i !== call.target).map((c) => c.face);
      expect(others.filter((f) => f.kind === 'count' && f.number === target.number)).toHaveLength(
        1,
      );
      expect(others.filter((f) => f.kind === 'count' && f.thing === target.thing)).toHaveLength(1);
      for (const face of others) {
        if (face.kind !== 'count') throw new Error('only counted things');
        expect(numbers).toContain(face.number);
        expect(COUNT_THINGS).toContain(face.thing);
      }
    }
  });

  it('plays as level 4 with fewer than three numbers met', () => {
    const few = { ...words, three: { box: 0, lastRound: 0 } };
    const round = build({ words: few, round: 20, level: 5 });
    expect(round.calls.some((c) => c.kind === 'count')).toBe(false);
    expect(round.calls.filter((c) => c.kind === 'color')).toHaveLength(5);
  });

  it('leaves room for new words', () => {
    const fewer = { ...words, sheep: { box: 0, lastRound: 0 } };
    const round = build({ words: fewer, round: 20, level: 5 });
    expect(round.newWords.length).toBeGreaterThan(0);
    for (const id of round.newWords) {
      expect(round.calls.filter((c) => c.word === id && c.kind === 'word').length).toBe(2);
    }
  });
});

describe('a round’s lines and recap', () => {
  it('says only lines that exist, praise never twice in a row', () => {
    const ids = new Set(LINES.map((line) => line.id));
    for (let seed = 0; seed < 50; seed++) {
      const state = randomState(random(`lines-${seed}`));
      const round = build({ ...state, rng: random(seed) });
      for (const id of roundLines(round)) expect(ids.has(id), id).toBe(true);
      round.calls.forEach((call, i) => {
        expect(lineId.praise).toContain(call.praise);
        if (i > 0) expect(call.praise).not.toBe(round.calls[i - 1]?.praise);
      });
    }
  });

  it('recaps the words found, each once, in the order they were found', () => {
    const round = build();
    const words = recapWords(round, CALLS_PER_ROUND);
    expect(words).toEqual([...new Set(round.calls.map((c) => c.word))]);
    expect(recapWords(round, 2)).toEqual(['cat', 'dog']);
  });

  it('keeps going for many rounds without running out of words or repeating', () => {
    let words: Record<string, WordState> = {};
    for (let n = 1; n <= 60; n++) {
      const round = build({ words, round: n, level: 1 + (n % 5), rng: random(n) });
      expect(round.calls).toHaveLength(CALLS_PER_ROUND);
      expect(noRepeats(round.calls)).toBe(true);
      const met = round.newWords;
      const asked = round.calls.map((call, i) => ({
        word: call.word,
        outcome: i % 7 === 3 ? ('missed' as const) : ('first' as const),
      }));
      words = afterRound(words, met, asked, n);
    }
    expect(Object.keys(words).length).toBeGreaterThan(20);
    expect(NUMBERS.some((id) => words[id])).toBe(true);
  });
});
