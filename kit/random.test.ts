import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRng, hashSeed, pick, random, randomInt, shuffle } from './random';
import { paramFrom } from './url';

const take = (rng: () => number, n: number) => Array.from({ length: n }, rng);

describe('seeded randomness', () => {
  it('gives the same sequence for the same seed', () => {
    expect(take(random(42), 10)).toEqual(take(random(42), 10));
    expect(take(random('hello'), 10)).toEqual(take(random('hello'), 10));
  });

  it('gives different sequences for different seeds', () => {
    expect(take(random(1), 5)).not.toEqual(take(random(2), 5));
  });

  it('stays in [0, 1)', () => {
    for (const value of take(createRng(7), 1000)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('hashes string and number seeds alike', () => {
    expect(hashSeed(42)).toBe(hashSeed('42'));
    expect(hashSeed('a')).not.toBe(hashSeed('b'));
  });
});

describe('shuffle', () => {
  const items = Array.from({ length: 20 }, (_, i) => i);

  it('is a permutation and leaves the original alone', () => {
    const copy = items.slice();
    const shuffled = shuffle(items, random(3));
    expect(items).toEqual(copy);
    expect(shuffled).toHaveLength(items.length);
    expect(shuffled.slice().sort((a, b) => a - b)).toEqual(items);
    expect(shuffled).not.toEqual(items);
  });

  it('is reproducible with a seed', () => {
    expect(shuffle(items, random('deal'))).toEqual(shuffle(items, random('deal')));
    expect(shuffle(items, random('deal'))).not.toEqual(shuffle(items, random('other')));
  });

  it('handles empty and single lists', () => {
    expect(shuffle([], random(1))).toEqual([]);
    expect(shuffle(['a'], random(1))).toEqual(['a']);
  });

  it('puts every item everywhere over many shuffles', () => {
    const rng = random(9);
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) seen.add(shuffle([1, 2, 3], rng).join(''));
    expect(seen.size).toBe(6);
  });
});

describe('randomInt and pick', () => {
  it('covers the whole inclusive range and nothing else', () => {
    const rng = random(5);
    const seen = new Set(Array.from({ length: 500 }, () => randomInt(5, 9, rng)));
    expect([...seen].sort()).toEqual([5, 6, 7, 8, 9]);
  });

  it('picks from the list', () => {
    const rng = random(5);
    for (let i = 0; i < 50; i++) expect(['a', 'b', 'c']).toContain(pick(['a', 'b', 'c'], rng));
    expect(() => pick([], rng)).toThrow();
  });
});

describe('the seed URL parameter', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is read from the hash route first, then the query string', () => {
    expect(paramFrom({ search: '', hash: '#/play/x?seed=4' }, 'seed')).toBe('4');
    expect(paramFrom({ search: '?seed=5', hash: '#/play/x' }, 'seed')).toBe('5');
    expect(paramFrom({ search: '?seed=5', hash: '#/play/x?seed=4' }, 'seed')).toBe('4');
    expect(paramFrom({ search: '', hash: '#/play/x' }, 'seed')).toBeNull();
  });

  it('makes random() reproducible, call by call', async () => {
    vi.stubGlobal('location', { search: '', hash: '#/play/memory-pairs?seed=7' });
    const load = async () => {
      // Each page load starts counting from the first call again.
      vi.resetModules();
      const fresh = await import('./random');
      return [take(fresh.random(), 3), take(fresh.random(), 3)];
    };
    const first = await load();
    const second = await load();
    expect(second).toEqual(first);
    expect(first[0]).not.toEqual(first[1]);
  });

  it('is unpredictable without a seed', () => {
    vi.stubGlobal('location', { search: '', hash: '#/' });
    expect(take(random(), 5)).not.toEqual(take(random(), 5));
  });
});
