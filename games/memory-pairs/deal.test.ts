import { describe, expect, it } from 'vitest';
import { random } from '@kit';
import { dealRound, MAX_LOOK_ALIKES, type Deal, type Face } from './deal';
import { contrast, EMBLEMS, HEROES, twinLook, type HeroLook } from './heroes';
import { LEVELS, levelSpec } from './levels';

const PHOTOS = ['blob:a', 'blob:b', 'blob:c', 'blob:d', 'blob:e'];

function counts(cards: readonly string[]): Map<string, number> {
  const seen = new Map<string, number>();
  for (const key of cards) seen.set(key, (seen.get(key) ?? 0) + 1);
  return seen;
}

/** The fields in which two looks differ. */
function differences(a: HeroLook, b: HeroLook): string[] {
  return (Object.keys(a) as (keyof HeroLook)[]).filter((key) => a[key] !== b[key]);
}

const heroFaces = (deal: Deal) =>
  deal.faces.filter((face): face is Extract<Face, { kind: 'hero' }> => face.kind === 'hero');

describe('the levels', () => {
  it('match the README: pairs, grid and extras', () => {
    expect(LEVELS.map((l) => [l.pairs, `${l.rows}×${l.cols}`, l.peek, l.lookAlikes])).toEqual([
      [3, '2×3', true, false],
      [4, '2×4', false, false],
      [6, '3×4', false, false],
      [8, '4×4', false, false],
      [10, '4×5', false, true],
    ]);
  });

  it('clamps an unknown level to the nearest one', () => {
    expect(levelSpec(0)).toBe(LEVELS[0]);
    expect(levelSpec(9)).toBe(LEVELS[4]);
    expect(levelSpec(Number.NaN)).toBe(LEVELS[0]);
  });
});

describe('dealing a round', () => {
  it.each(LEVELS.map((level, i) => [i + 1, level] as const))(
    'fills the level %i grid with pairs',
    (n, level) => {
      const deal = dealRound(n, [], random(`level-${n}`));
      expect(deal.level).toBe(level);
      expect(deal.cards).toHaveLength(level.rows * level.cols);
      expect(deal.faces).toHaveLength(level.pairs);
      expect(new Set(deal.faces.map((face) => face.key)).size).toBe(level.pairs);
      const perFace = counts(deal.cards);
      expect(perFace.size).toBe(level.pairs);
      for (const face of deal.faces) expect(perFace.get(face.key)).toBe(2);
    },
  );

  it('deals the same round for the same seed', () => {
    expect(dealRound(3, PHOTOS, random(7))).toEqual(dealRound(3, PHOTOS, random(7)));
  });

  it('shuffles the cards and chooses the heroes at random each round', () => {
    const deals = Array.from({ length: 60 }, (_, i) => dealRound(1, [], random(`round-${i}`)));
    expect(new Set(deals.map((deal) => deal.cards.join())).size).toBeGreaterThan(40);
    const heroes = new Set(deals.flatMap((deal) => deal.faces.map((face) => face.key)));
    expect([...heroes].sort()).toEqual(HEROES.map((hero) => hero.id).sort());
  });

  it('puts the parent’s photos on cards first, then fills the rest with heroes', () => {
    const deal = dealRound(1, PHOTOS.slice(0, 2), random(1));
    expect(deal.faces.map((face) => face.kind)).toEqual(['photo', 'photo', 'hero']);
    expect(deal.faces.flatMap((face) => (face.kind === 'photo' ? [face.src] : [])).sort()).toEqual([
      'blob:a',
      'blob:b',
    ]);
    expect(counts(deal.cards).get('photo:0')).toBe(2);
  });

  it('uses only photos when there are enough, choosing different ones each round', () => {
    const chosen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const deal = dealRound(1, PHOTOS, random(`photos-${i}`));
      expect(deal.faces.every((face) => face.kind === 'photo')).toBe(true);
      for (const face of deal.faces) if (face.kind === 'photo') chosen.add(face.src);
    }
    expect(chosen.size).toBe(PHOTOS.length);
  });

  it('never makes two pairs of the same photo', () => {
    const deal = dealRound(2, ['blob:a', 'blob:a', 'blob:b'], random(3));
    const photos = deal.faces.filter((face) => face.kind === 'photo');
    expect(photos).toHaveLength(2);
    expect(deal.faces).toHaveLength(4);
  });

  it('shows no look-alikes before level 5', () => {
    for (let n = 1; n <= 4; n++) {
      for (let i = 0; i < 20; i++) {
        const deal = dealRound(n, [], random(`plain-${n}-${i}`));
        expect(deal.faces.every((face) => !face.key.includes('~'))).toBe(true);
      }
    }
  });

  it('mixes look-alikes into level 5, each differing in only one detail', () => {
    for (let i = 0; i < 30; i++) {
      const deal = dealRound(5, [], random(`twins-${i}`));
      const faces = heroFaces(deal);
      const twins = faces.filter((face) => face.key.includes('~'));
      expect(twins).toHaveLength(MAX_LOOK_ALIKES);
      for (const twin of twins) {
        const [baseKey, detail] = twin.key.split('~');
        const base = faces.find((face) => face.key === baseKey);
        expect(base).toBeDefined();
        if (!base) continue;
        const diff = differences(base.look, twin.look);
        expect(diff).toEqual([detail === 'emblem' ? 'emblem' : 'maskColor']);
      }
      // Both kinds of look-alike appear.
      expect(new Set(twins.map((twin) => twin.key.split('~')[1])).size).toBe(2);
      // Every face still looks different from every other.
      const looks = faces.map((face) => JSON.stringify(face.look));
      expect(new Set(looks).size).toBe(faces.length);
    }
  });

  it('leaves out look-alikes when photos leave too few heroes', () => {
    const photos = Array.from({ length: 8 }, (_, i) => `blob:${i}`);
    const deal = dealRound(5, photos, random(2));
    expect(heroFaces(deal)).toHaveLength(2);
    expect(deal.faces.every((face) => !face.key.includes('~'))).toBe(true);
  });
});

describe('the hero team', () => {
  it('has twelve heroes, each with their own emblem', () => {
    expect(HEROES).toHaveLength(12);
    expect(HEROES.map((hero) => hero.emblem).sort()).toEqual([...EMBLEMS].sort());
    expect(HEROES.every((hero) => hero.id === hero.emblem)).toBe(true);
  });

  it('gives every hero a unique mix of suit color, mask shape and emblem', () => {
    const mixes = HEROES.map((hero) => `${hero.suit}/${hero.mask}/${hero.emblem}`);
    expect(new Set(mixes).size).toBe(HEROES.length);
    expect(new Set(HEROES.map((hero) => hero.suit)).size).toBe(HEROES.length);
  });

  it('gives look-alikes a clearly different emblem or a mask that stands out', () => {
    for (const hero of HEROES) {
      expect(twinLook(hero, 'emblem').emblem).not.toBe(hero.emblem);
      const mask = twinLook(hero, 'mask').maskColor;
      expect(contrast(mask, hero.maskColor)).toBeGreaterThanOrEqual(3);
    }
  });
});
