import { describe, expect, it } from 'vitest';
import { ART } from './pictures';
import {
  APART,
  clashes,
  COLOR_HEX,
  CONFUSED_COLORS,
  FAMILY_SLOTS,
  GROUPS,
  WORDS,
  word,
  wordsIn,
} from './words';
import game from './index';

describe('the words', () => {
  it('has the 63 words of the eight groups, plus six family words, each once', () => {
    expect(WORDS.filter((w) => w.group !== 'family')).toHaveLength(63);
    expect(wordsIn('family').map((w) => w.id)).toEqual([...FAMILY_SLOTS]);
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(WORDS.length);
    expect(GROUPS.map((g) => [g.id, wordsIn(g.id).length])).toEqual([
      ['pets', 8],
      ['family', 6],
      ['colors', 10],
      ['food', 8],
      ['toys', 8],
      ['numbers', 5],
      ['go', 8],
      ['zoo', 8],
      ['nature', 8],
    ]);
  });

  it('has a family slot for every family word, matching the game’s picture slots', () => {
    expect(game.pictureSlots?.map((slot) => slot.id)).toEqual([...FAMILY_SLOTS]);
    for (const slot of game.pictureSlots ?? []) expect(slot.max).toBe(2);
  });

  it('draws every thing, paints every color and counts every number', () => {
    for (const w of WORDS) {
      if (w.picture.kind === 'art') expect(ART[w.id], w.id).toBeTypeOf('function');
      if (w.picture.kind === 'color') expect(COLOR_HEX[w.id]).toBe(w.picture.hex);
    }
    expect(WORDS.filter((w) => w.picture.kind === 'number').map((w) => w.picture)).toEqual(
      [1, 2, 3, 4, 5].map((n) => ({ kind: 'number', n })),
    );
    expect(Object.keys(ART).sort()).toEqual(
      WORDS.filter((w) => w.picture.kind === 'art')
        .map((w) => w.id)
        .sort(),
    );
  });

  it('keeps orange a color only', () => {
    expect(word('orange').group).toBe('colors');
    expect(WORDS.filter((w) => w.text === 'orange')).toHaveLength(1);
  });

  it('keeps sound-alikes, teddy and bear, and confusable colors apart, both ways round', () => {
    for (const [a, b] of [...APART, ...CONFUSED_COLORS]) {
      expect(word(a)).toBeDefined();
      expect(word(b)).toBeDefined();
      expect(clashes(a, b)).toBe(true);
      expect(clashes(b, a)).toBe(true);
    }
    expect(clashes('cat', 'dog')).toBe(false);
    expect(clashes('red', 'blue')).toBe(false);
  });
});
