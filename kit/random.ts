import { urlParam } from './url';

/** A random number generator: each call returns a number in [0, 1). */
export type Rng = () => number;

/** Hashes a seed (any string or number) to an unsigned 32-bit integer (FNV-1a). */
export function hashSeed(seed: string | number): number {
  const text = String(seed);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** A small, fast seeded generator (mulberry32). */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A generator that ignores the `seed` URL parameter, for things that should always vary. */
export function unseededRandom(): Rng {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return createRng(values[0] ?? Date.now());
}

let urlStreams = 0;

/**
 * Returns a new random generator.
 *
 * - `random(seed)` always gives the same sequence for the same seed.
 * - `random()` is unpredictable, unless the URL has a `seed` parameter (`#/play/x?seed=4`):
 *   then the generators it hands out are derived from that seed in call order, so a test
 *   that opens the same page with the same seed sees the same game every time.
 */
export function random(seed?: string | number): Rng {
  if (seed !== undefined) return createRng(hashSeed(seed));
  const urlSeed = urlParam('seed');
  if (urlSeed !== null) return createRng(hashSeed(`${urlSeed}:${urlStreams++}`));
  return unseededRandom();
}

/** A shuffled copy of `items` (Fisher–Yates). The original is left alone. */
export function shuffle<T>(items: readonly T[], rng: Rng = random()): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

/** A whole number from `min` to `max`, both included. */
export function randomInt(min: number, max: number, rng: Rng = random()): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One item of a non-empty list. */
export function pick<T>(items: readonly T[], rng: Rng = random()): T {
  if (items.length === 0) throw new Error('pick() needs at least one item');
  return items[Math.floor(rng() * items.length)] as T;
}
