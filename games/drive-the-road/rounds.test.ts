import { describe, expect, it } from 'vitest';
import { normalizeName, normalizeWords, random, type Profile } from '@kit';
import game from './index';
import { LEVEL_CHANGE, LEVEL_NAMES } from './levels';
import { buildRound, LEVEL_COUNT, PLANS, ROAD_WIDTH, type Round, type ShapesPlan } from './rounds';
import { SHAPES, type ShapeName } from './shapes';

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

/** The shapes plan of a level (1–5). */
function shapesPlan(level: number): ShapesPlan {
  const plan = PLANS[level - 1];
  if (plan?.kind !== 'shapes') throw new Error(`Level ${level} isn't a shapes level`);
  return plan;
}

/** Shape rounds one after another at a level, each starting where the last one stopped. */
function shapeRounds(level: number, count: number, seed = 0): string[][] {
  const out: string[][] = [];
  let cursor = 0;
  const rng = random(seed);
  for (let i = 0; i < count; i++) {
    const next = buildRound(level, profile(), rng, cursor);
    out.push(next.round.shapes.map((shape) => shape.id));
    cursor = next.cursor;
  }
  return out;
}

describe('levels', () => {
  it('has one plan per level the parent sees', () => {
    expect(LEVEL_COUNT).toBe(7);
    expect(LEVEL_NAMES).toHaveLength(LEVEL_COUNT);
    expect(game.levels).toEqual(LEVEL_NAMES);
  });

  it('moves up after 2 great rounds in a row, the rule the parent area shows', () => {
    expect(LEVEL_CHANGE).toEqual({ upAfter: 2, downAfter: 2 });
    expect(game.levelChange).toBe(LEVEL_CHANGE);
  });

  it('tells grown-ups how it uses the name and the words', () => {
    expect(game.uses?.name).toMatch(/name/);
    expect(game.uses?.words).toMatch(/words/);
  });

  it('drives every shape at some level, each at one level only', () => {
    const own = PLANS.flatMap((plan) => (plan.kind === 'shapes' ? plan.own : []));
    expect([...own].sort()).toEqual(Object.keys(SHAPES).sort());
  });

  it('narrows the road from very wide to narrow', () => {
    const widths = PLANS.map((plan) => plan.roadWidth);
    expect(widths[0]).toBe(120);
    expect(widths[6]).toBe(70);
    expect([...widths].sort((a, b) => b - a)).toEqual(widths);
    expect(widths.slice(3, 6)).toEqual([ROAD_WIDTH.medium, ROAD_WIDTH.medium, ROAD_WIDTH.medium]);
  });

  it.each([1, 2, 3, 4, 5])(
    'level %i warms up with earlier shapes, then its own, then a first try at the next level',
    (level) => {
      const plan = shapesPlan(level);
      const earlier = new Set<string>(
        PLANS.slice(0, level - 1).flatMap((p) => (p.kind === 'shapes' ? p.own : [])),
      );
      const next = PLANS[level];
      const preview = plan.preview && next?.kind === 'shapes' ? next.own[0] : undefined;
      for (let seed = 0; seed < 10; seed++) {
        const dealt = shapeRounds(level, 4, seed);
        for (const ids of dealt) {
          const review = ids.slice(0, plan.review);
          const own = ids.slice(plan.review, plan.review + plan.ownPerRound);
          const rest = ids.slice(plan.review + plan.ownPerRound);
          for (const id of review) expect(earlier.has(id), id).toBe(true);
          for (const id of own) expect(plan.own).toContain(id);
          expect(rest).toEqual(preview ? [preview] : []);
          // Never the same shape twice in a round, so never twice in a row.
          expect(new Set(ids).size).toBe(ids.length);
        }
        // Nor at the turn from one round to the next.
        for (let i = 1; i < dealt.length; i++) {
          expect(dealt[i]![0]).not.toBe(dealt[i - 1]!.at(-1));
        }
      }
    },
  );

  it('keeps rounds short at the low levels: 4 shapes up to level 3, then 5', () => {
    const sizes = [1, 2, 3, 4, 5].map((level) => shapeRounds(level, 1)[0]!.length);
    expect(sizes).toEqual([4, 4, 4, 5, 5]);
    for (const level of [1, 2, 3, 4, 5]) {
      const plan = shapesPlan(level);
      expect(buildRound(level, profile(), random(1)).round.roadWidth).toBe(plan.roadWidth);
      expect(plan.ownPerRound).toBeLessThanOrEqual(plan.own.length);
    }
  });

  it('takes turns with the level’s own shapes, so all of them come round', () => {
    const [first, second] = shapeRounds(1, 2);
    const own = (ids: string[]) => new Set(ids.filter((id) => id !== 'waves'));
    // The easiest three first, then the other three.
    expect(own(first!)).toEqual(new Set<ShapeName>(['line-down', 'line-across', 'rails']));
    expect(own(second!)).toEqual(new Set<ShapeName>(['fence', 'corner', 'steps']));
    for (const level of [2, 3, 4, 5]) {
      const plan = shapesPlan(level);
      const seen = new Set(shapeRounds(level, plan.own.length).flat());
      for (const id of plan.own) expect(seen.has(id), `${id} at level ${level}`).toBe(true);
    }
  });

  it('ends level 1 rounds with a first wave', () => {
    for (const ids of shapeRounds(1, 3)) expect(ids.at(-1)).toBe('waves');
  });

  it('labels shapes for grown-ups', () => {
    const { round } = buildRound(3, profile(), random(5));
    expect(round.unit).toBe('shape');
    for (const shape of round.shapes) expect(shape.label).toMatch(/^[\p{L} -]+$/u);
  });

  it('deals the same round for the same seed', () => {
    const a = buildRound(2, profile(), random('x')).round.shapes.map((s) => s.id);
    const b = buildRound(2, profile(), random('x')).round.shapes.map((s) => s.id);
    expect(a).toEqual(b);
  });

  it('keeps the level in range', () => {
    expect(buildRound(0, profile(), random(1)).round.level).toBe(1);
    expect(buildRound(12, profile(), random(1)).round.level).toBe(7);
  });
});

describe('level 6: the letters of his name', () => {
  it('drives his name letter by letter, Romanian letters included', () => {
    const { round } = buildRound(6, profile('ștefan'), random(1));
    expect(spelled(round)).toBe('ȘTEFAN');
    expect(round.shapes[0]!.id).toBe('letter-Ș');
    expect(round.shapes[0]!.label).toBe('letter Ș');
    expect(round.unit).toBe('letter');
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
