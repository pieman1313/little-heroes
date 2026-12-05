import { describe, expect, it } from 'vitest';
import { random } from '@kit';
import {
  MAX_SLOT,
  MAX_STONE,
  MIN_SLOT,
  MIN_STONE,
  SNAP_REACH,
  dropTargets,
  layoutBlade,
  raiseKeyframes,
  scatterStones,
} from './layout';
import { rulesFor } from './levels';
import { setupWord } from './state';
import { splitWord } from './words';

const SMALL = { width: 1024, height: 768 };
const TEST = { width: 1180, height: 820 };
const LARGE = { width: 1366, height: 1024 };

describe('the blade', () => {
  it('fits words of up to 12 letters at 1024 × 768, slots never under 72 px', () => {
    for (const text of [
      'ALEXANDRESCU',
      'ȘTEFAN-ANDREI',
      'ANA MARIA IOAN',
      'ABCD-EFGH-IJKL',
      'MARIA',
      'ANA',
    ]) {
      const word = splitWord(text);
      expect(word.letters.length).toBeLessThanOrEqual(12);
      const layout = layoutBlade(SMALL, word);
      expect(layout.slot, text).toBeGreaterThanOrEqual(MIN_SLOT);
      expect(layout.slots).toHaveLength(word.letters.length);
      for (const slot of layout.slots) {
        expect(slot.x - layout.slot / 2).toBeGreaterThanOrEqual(0);
        expect(slot.x + layout.slot / 2).toBeLessThanOrEqual(SMALL.width);
      }
      expect(layout.guardLeft).toBeGreaterThanOrEqual(0);
      expect(layout.tipX).toBeLessThanOrEqual(SMALL.width);
    }
  });

  it('grows the blade with the word and shrinks the slots only when needed', () => {
    const short = layoutBlade(TEST, splitWord('ANA'));
    const long = layoutBlade(TEST, splitWord('ALEXANDRESCU'));
    expect(short.slot).toBe(MAX_SLOT);
    expect(long.slot).toBeLessThan(MAX_SLOT);
    expect(long.tipX - long.guardLeft).toBeGreaterThan(short.tipX - short.guardLeft);
    expect(layoutBlade(LARGE, splitWord('ALEXANDRESCU')).slot).toBeLessThanOrEqual(MAX_SLOT);
  });

  it('keeps slots apart, in reading order, with separators between them', () => {
    const layout = layoutBlade(SMALL, splitWord('ANA-MARIA'));
    for (let i = 1; i < layout.slots.length; i++) {
      const gap = (layout.slots[i]?.x ?? 0) - (layout.slots[i - 1]?.x ?? 0);
      expect(gap).toBeGreaterThanOrEqual(layout.slot);
    }
    expect(layout.separators).toHaveLength(1);
    const [separator] = layout.separators;
    expect(separator?.char).toBe('-');
    expect(separator?.x).toBeGreaterThan(layout.slots[2]?.x ?? 0);
    expect(separator?.x).toBeLessThan(layout.slots[3]?.x ?? 0);
  });

  it('centers a short word’s whole scene, hero included', () => {
    const layout = layoutBlade(TEST, splitWord('ANA'));
    const heroLeft = layout.grip.x - 1.3 * layout.slot;
    expect(heroLeft).toBeGreaterThan(0);
    expect(Math.abs(heroLeft - (TEST.width - layout.tipX))).toBeLessThan(1);
  });

  it('sizes stones between 88 and 106 px, below the blade', () => {
    for (const size of [SMALL, TEST, LARGE]) {
      for (const text of ['ANA', 'ALEXANDRESCU']) {
        const layout = layoutBlade(size, splitWord(text));
        expect(layout.stone).toBeGreaterThanOrEqual(MIN_STONE);
        expect(layout.stone).toBeLessThanOrEqual(MAX_STONE);
        expect(layout.stone).toBeGreaterThanOrEqual(layout.slot);
        expect(layout.stoneArea.top).toBeGreaterThan(layout.bladeY + layout.slot / 2);
      }
    }
  });
});

describe('drop targets', () => {
  const layout = layoutBlade(TEST, splitWord('ANA'));
  const [first, second] = layout.slots as [{ x: number; y: number }, { x: number; y: number }];

  it('finds the slot under a stone’s center', () => {
    expect(dropTargets(first, layout)).toEqual([0]);
    expect(dropTargets({ x: first.x + 10, y: first.y - 20 }, layout)).toEqual([0]);
  });

  it('lists close slots nearest first', () => {
    const between = { x: (first.x + second.x) / 2 + 4, y: first.y };
    expect(dropTargets(between, layout)).toEqual([1, 0]);
  });

  it('finds nothing farther than 60% of a slot away', () => {
    const reach = layout.slot * SNAP_REACH;
    expect(dropTargets({ x: first.x, y: first.y + reach + 1 }, layout)).toEqual([]);
    expect(dropTargets({ x: first.x, y: first.y + reach - 1 }, layout)).toEqual([0]);
    expect(dropTargets({ x: 5, y: 5 }, layout)).toEqual([]);
  });
});

describe('scattering the stones', () => {
  const cases = [
    { text: 'ANA', level: 1, size: TEST },
    { text: 'MAMA', level: 3, size: SMALL },
    { text: 'ȘTEFAN-ANDREI', level: 5, size: SMALL },
    { text: 'ALEXANDRESCU', level: 4, size: LARGE },
    { text: 'ALEXANDRESCU', level: 4, size: SMALL },
  ];

  it('puts every stone on the grass, with no overlaps', () => {
    for (const { text, level, size } of cases) {
      for (let seed = 0; seed < 10; seed++) {
        const setup = setupWord(text, rulesFor(level), random(seed));
        const layout = layoutBlade(size, setup.word);
        const places = scatterStones(setup.stones, setup.word, layout, seed);
        expect(places).toHaveLength(setup.stones.length);
        const r = layout.stone / 2;
        const { left, top, right, bottom } = layout.stoneArea;
        for (const p of places) {
          expect(p.x - r).toBeGreaterThanOrEqual(left);
          expect(p.x + r).toBeLessThanOrEqual(right);
          expect(p.y - r).toBeGreaterThanOrEqual(top);
          expect(p.y + r).toBeLessThanOrEqual(bottom);
        }
        for (let i = 0; i < places.length; i++) {
          for (let j = i + 1; j < places.length; j++) {
            const a = places[i] as { x: number; y: number };
            const b = places[j] as { x: number; y: number };
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(layout.stone);
          }
        }
      }
    }
  });

  it('keeps stones from lying right under a slot of their own letter', () => {
    for (const { text, level, size } of cases) {
      for (let seed = 0; seed < 10; seed++) {
        const setup = setupWord(text, rulesFor(level), random(seed));
        const layout = layoutBlade(size, setup.word);
        const places = scatterStones(setup.stones, setup.word, layout, seed);
        for (const stone of setup.stones) {
          const p = places[stone.id] as { x: number; y: number };
          layout.slots.forEach((slot, i) => {
            if (setup.word.letters[i] !== stone.letter) return;
            expect(Math.abs(slot.x - p.x), `${text} ${stone.letter}`).toBeGreaterThanOrEqual(
              layout.slot * 0.75,
            );
          });
        }
      }
    }
  });

  it('gives the same places for the same seed', () => {
    const setup = setupWord('ANA-MARIA', rulesFor(3), random(1));
    const layout = layoutBlade(TEST, setup.word);
    expect(scatterStones(setup.stones, setup.word, layout, 42)).toEqual(
      scatterStones(setup.stones, setup.word, layout, 42),
    );
    expect(scatterStones(setup.stones, setup.word, layout, 42)).not.toEqual(
      scatterStones(setup.stones, setup.word, layout, 43),
    );
  });
});

describe('raising the sword', () => {
  it('moves the hand along the arm’s arc, starting where it holds the sword', () => {
    const layout = layoutBlade(TEST, splitWord('ANA'));
    const { sword, arm } = raiseKeyframes(layout);
    expect(sword[0]?.transform).toBe('translate(0.00px, 0.00px) rotate(0.00deg)');
    expect(arm[0]?.transform).toBe('rotate(0.00deg)');
    const reach = Math.hypot(layout.grip.x - layout.shoulder.x, layout.grip.y - layout.shoulder.y);
    for (const frame of sword) {
      const [, dx, dy] =
        /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(String(frame.transform)) ?? [];
      const hand = { x: layout.grip.x + Number(dx), y: layout.grip.y + Number(dy) };
      expect(Math.hypot(hand.x - layout.shoulder.x, hand.y - layout.shoulder.y)).toBeCloseTo(
        reach,
        1,
      );
    }
    // It ends up higher.
    const last = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(String(sword.at(-1)?.transform));
    expect(Number(last?.[2])).toBeLessThan(-layout.slot * 0.3);
  });
});
