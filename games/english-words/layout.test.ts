import { describe, expect, it } from 'vitest';
import {
  CARD_MIN,
  HOME_CORNER,
  layoutBook,
  layoutCards,
  layoutHello,
  layoutMeet,
  layoutRecap,
  layoutScreen,
  SLOTS,
  type Box,
} from './layout';

/** The tablets it must fit: iPads from the smallest to the biggest, and an Android one. */
const SIZES = [
  { width: 1024, height: 768 },
  { width: 1133, height: 724 },
  { width: 1180, height: 820 },
  { width: 1280, height: 800 },
  { width: 1366, height: 1024 },
];

const inside = (box: Box, outer: Box) =>
  box.x >= outer.x - 0.5 &&
  box.y >= outer.y - 0.5 &&
  box.x + box.w <= outer.x + outer.w + 0.5 &&
  box.y + box.h <= outer.y + outer.h + 0.5;

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const home: Box = { x: 0, y: 0, w: HOME_CORNER - 8, h: HOME_CORNER - 8 };

describe.each(SIZES)('at $width × $height', (size) => {
  const layout = layoutScreen(size);
  const screen: Box = { x: 0, y: 0, w: size.width, h: size.height };

  it('keeps everything on screen and clear of the house button', () => {
    for (const box of [layout.hero, layout.bigHero, layout.ear, layout.area, layout.strip]) {
      expect(inside(box, screen)).toBe(true);
      expect(overlaps(box, home)).toBe(false);
    }
    expect(layout.slots).toHaveLength(SLOTS);
    for (const slot of layout.slots) expect(inside(slot, layout.strip)).toBe(true);
  });

  it('puts the hero and the ear button in the left third, above the strip', () => {
    expect(layout.hero.x + layout.hero.w).toBeLessThanOrEqual(layout.area.x + 0.5);
    expect(layout.ear.x + layout.ear.w).toBeLessThanOrEqual(layout.area.x + 0.5);
    expect(layout.hero.y + layout.hero.h).toBeLessThanOrEqual(layout.ear.y);
    expect(layout.ear.y + layout.ear.h).toBeLessThanOrEqual(layout.strip.y);
    expect(layout.ear.w).toBeGreaterThanOrEqual(120);
    expect(layout.area.x).toBeLessThan(size.width / 3 + 20);
  });

  it.each([2, 3, 4])('lays out %i cards of at least 200 px, apart, in the card area', (count) => {
    const cards = layoutCards(layout.area, count);
    expect(cards).toHaveLength(count);
    for (const card of cards) {
      expect(card.w).toBeGreaterThanOrEqual(CARD_MIN);
      expect(card.w).toBe(card.h);
      expect(inside(card, layout.area)).toBe(true);
    }
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        expect(overlaps(cards[i] as Box, cards[j] as Box)).toBe(false);
      }
    }
    // Two side by side, three in a row, four in a 2 × 2 grid.
    const rows = new Set(cards.map((card) => Math.round(card.y))).size;
    expect(rows).toBe(count === 4 ? 2 : 1);
  });

  it('fits the meet, the recap, the first screen and the Word Book', () => {
    expect(inside(layoutMeet(layout.area), layout.area)).toBe(true);
    for (let n = 1; n <= 10; n++) {
      for (const cell of layoutRecap(layout.area, n)) {
        expect(inside(cell, layout.area)).toBe(true);
        expect(cell.w).toBeGreaterThanOrEqual(88);
      }
    }
    const { play, book } = layoutHello(layout.area);
    expect(inside(play, layout.area)).toBe(true);
    expect(inside(book, layout.area)).toBe(true);
    expect(overlaps(play, book)).toBe(false);
    for (const n of [5, 6, 8, 10]) {
      const page = layoutBook(layout.area, n);
      expect(inside(page.prev, layout.area) && inside(page.next, layout.area)).toBe(true);
      for (const cell of page.cells) {
        expect(inside(cell, page.page)).toBe(true);
        expect(cell.w).toBeGreaterThanOrEqual(88);
      }
    }
  });
});
