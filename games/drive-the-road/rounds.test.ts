import { describe, expect, it } from 'vitest';
import { normalizeName, normalizeWords, random, type Profile } from '@kit';
import game from './index';
import { buildRound, LEVEL_COUNT, PLANS, ROAD_WIDTH, type Round } from './rounds';

const profile = (childName = '', words: string[] = []): Profile => ({
  childName: normalizeName(childName),
  words: normalizeWords(words),
});

/** The letters of a letters round, as one string. */
const spelled = (round: Round) =>
  round.shapes.map((shape) => shape.id.slice('letter-'.length)).join('');

/** Rounds one after another at a level, each starting where the last one stopped. */
function rounds(level: number, who: Profile, count: number): string[] {
  const out: string[] = [];
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    const next = buildRound(level, who, random(i), cursor);
    out.push(spelled(next.round));
    cursor = next.cursor;
  }
  return out;
}

describe('levels', () => {
  it('has one plan per level the parent sees', () => {
    expect(LEVEL_COUNT).toBe(7);
    expect(game.levels).toHaveLength(LEVEL_COUNT);
  });

  it('narrows the road from very wide to narrow', () => {
    const widths = PLANS.map((plan) => plan.roadWidth);
    expect(widths[0]).toBe(120);
    expect(widths[6]).toBe(70);
    expect([...widths].sort((a, b) => b - a)).toEqual(widths);
    expect(widths.slice(3, 6)).toEqual([ROAD_WIDTH.medium, ROAD_WIDTH.medium, ROAD_WIDTH.medium]);
  });

  it.each([1, 2, 3, 4, 5])(
    'level %i deals 4–6 of its own shapes, never twice in a row',
    (level) => {
      const plan = PLANS[level - 1]!;
      if (plan.kind !== 'shapes') throw new Error('not a shapes level');
      for (let seed = 0; seed < 20; seed++) {
        const { round } = buildRound(level, profile(), random(seed));
        expect(round.level).toBe(level);
        expect(round.roadWidth).toBe(plan.roadWidth);
        expect(round.shapes.length).toBeGreaterThanOrEqual(4);
        expect(round.shapes.length).toBeLessThanOrEqual(6);
        const ids = round.shapes.map((shape) => shape.id);
        expect(new Set(ids)).toEqual(new Set(plan.names));
        for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1]);
      }
    },
  );

  it('deals the same round for the same seed', () => {
    const a = buildRound(2, profile(), random('x')).round.shapes.map((s) => s.id);
    const b = buildRound(2, profile(), random('x')).round.shapes.map((s) => s.id);
    expect(a).toEqual(b);
  });

  it('keeps the level in range', () => {
    expect(buildRound(0, profile(), random(1)).round.level).toBe(1);
    expect(buildRound(12, profile(), random(1)).round.level).toBe(7);
  });

  it('starts level 1 with lines across and down', () => {
    const ids = buildRound(1, profile(), random(3)).round.shapes.map((s) => s.id);
    expect(new Set(ids)).toEqual(new Set(['line-across', 'line-down']));
  });
});

describe('level 6: the letters of his name', () => {
  it('drives his name letter by letter, Romanian letters included', () => {
    const { round } = buildRound(6, profile('ștefan'), random(1));
    expect(spelled(round)).toBe('ȘTEFAN');
    expect(round.shapes[0]!.id).toBe('letter-Ș');
    expect(round.shapes[0]!.strokes).toHaveLength(2);
    expect(round.roadWidth).toBe(ROAD_WIDTH.medium);
  });

  it('works with the cedilla Ş some keyboards type', () => {
    expect(spelled(buildRound(6, profile('Şerban'), random(1)).round)).toBe('ȘERBAN');
  });

  it('drives a short name again until there are at least 4 letters', () => {
    expect(rounds(6, profile('ana'), 1)).toEqual(['ANAANA']);
    expect(rounds(6, profile('io'), 1)).toEqual(['IOIO']);
    expect(rounds(6, profile('ion'), 1)).toEqual(['IONION']);
  });

  it('drives a long name 6 letters at a time, carrying on each round', () => {
    expect(rounds(6, profile('Alexandru'), 3)).toEqual(['ALEXAN', 'DRUALE', 'XANDRU']);
  });

  it('skips separators and draws other marked letters as their base letter', () => {
    expect(rounds(6, profile('Ana-Maria'), 1)).toEqual(['ANAMAR']);
    expect(rounds(6, profile('Zoé'), 1)).toEqual(['ZOEZOE']);
  });

  it('uses the words without a name, and A M T O without either', () => {
    expect(rounds(6, profile('', ['mama']), 1)).toEqual(['MAMA']);
    expect(rounds(6, profile(), 1)).toEqual(['AMTO']);
    expect(rounds(6, profile('Жора'), 1)).toEqual(['AMTO']);
  });
});

describe('level 7: his whole name, then the words', () => {
  it('drives the whole name, then each word, round by round', () => {
    const who = profile('ana', ['mama', 'tata']);
    expect(rounds(7, who, 4)).toEqual(['ANAMAMA', 'TATA', 'ANAMAMA', 'TATA']);
    expect(buildRound(7, who, random(1)).round.roadWidth).toBe(ROAD_WIDTH.narrow);
  });

  it('drives a long name whole', () => {
    expect(rounds(7, profile('Alexandru', ['mama']), 2)).toEqual(['ALEXANDRU', 'MAMA']);
  });

  it('keeps diacritics', () => {
    expect(rounds(7, profile('Ștefan', ['bunică']), 2)).toEqual(['ȘTEFAN', 'BUNICĂ']);
  });

  it('uses the words without a name, and A M T O without either', () => {
    expect(rounds(7, profile('', ['tata']), 2)).toEqual(['TATA', 'TATA']);
    expect(rounds(7, profile(), 1)).toEqual(['AMTO']);
  });
});
