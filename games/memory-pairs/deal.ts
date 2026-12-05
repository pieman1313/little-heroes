import { shuffle, type Rng } from '@kit';
import { HEROES, twinLook, type HeroLook, type TwinDetail } from './heroes';
import { levelSpec, type LevelSpec } from './levels';

/** What a card shows when it's turned over: a hero friend or one of the parent's photos. */
export type Face =
  { key: string; kind: 'hero'; look: HeroLook } | { key: string; kind: 'photo'; src: string };

export interface Deal {
  level: LevelSpec;
  /** One face per pair: photos first, then heroes. */
  faces: Face[];
  /** The face key of every card, row by row. A card's id is its index here. */
  cards: string[];
}

/** At most this many look-alike couples in a round of the look-alike level. */
export const MAX_LOOK_ALIKES = 3;

/**
 * Deals a round: the parent's photos first (a random choice of them when there are more
 * than pairs), heroes chosen at random for the rest, and every face twice, shuffled.
 */
export function dealRound(levelNumber: number, photos: readonly string[], rng: Rng): Deal {
  const level = levelSpec(levelNumber);
  const unique = [...new Set(photos)];
  const photoFaces = shuffle(
    unique.map((src, i): Face => ({ key: `photo:${i}`, kind: 'photo', src })),
    rng,
  ).slice(0, level.pairs);
  const heroFaces = pickHeroes(level.pairs - photoFaces.length, level.lookAlikes, rng);
  const faces = [...photoFaces, ...heroFaces];
  const cards = shuffle(
    faces.flatMap((face) => [face.key, face.key]),
    rng,
  );
  return { level, faces, cards };
}

/**
 * `count` hero faces, all different. On the look-alike level, up to three of the chosen
 * heroes bring a look-alike that differs only in the emblem or the mask color.
 */
function pickHeroes(count: number, lookAlikes: boolean, rng: Rng): Face[] {
  if (count <= 0) return [];
  const couples = lookAlikes ? Math.min(MAX_LOOK_ALIKES, Math.floor(count / 3)) : 0;
  const heroes = shuffle(HEROES, rng).slice(0, count - couples);
  const first: TwinDetail = rng() < 0.5 ? 'emblem' : 'mask';
  return heroes.flatMap((hero, i): Face[] => {
    const face: Face = { key: hero.id, kind: 'hero', look: hero };
    if (i >= couples) return [face];
    const detail: TwinDetail = i % 2 === 0 ? first : first === 'emblem' ? 'mask' : 'emblem';
    return [face, { key: `${hero.id}~${detail}`, kind: 'hero', look: twinLook(hero, detail) }];
  });
}
