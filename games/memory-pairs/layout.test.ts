import { describe, expect, it } from 'vitest';
import {
  FIGURE_ASPECT,
  LINEUP_GAP,
  MAX_GAP,
  MIN_CARD,
  MIN_GAP,
  SIDE_CLEAR,
  TOP_MARGIN,
  layoutBoard,
} from './layout';
import { LEVELS } from './levels';

// From the smallest to the largest iPad in landscape, with Playwright's test size in between.
const STAGES = [
  { width: 1024, height: 768 },
  { width: 1080, height: 810 },
  { width: 1180, height: 820 },
  { width: 1194, height: 834 },
  { width: 1366, height: 1024 },
];

/** The home button's corner: 96 px at 16 px from the top-left. */
const HOME = { right: 16 + 96, bottom: 16 + 96 };

describe.each(STAGES)('the board at $width × $height', (stage) => {
  it.each(LEVELS.map((level, i) => [i + 1, level] as const))('level %i', (_, level) => {
    const layout = layoutBoard(stage, level.rows, level.cols, level.pairs);
    const { card, gap, cells, grid, lineup, slots, slot, figure } = layout;

    expect(card).toBeGreaterThanOrEqual(MIN_CARD);
    expect(gap).toBeGreaterThanOrEqual(MIN_GAP);
    expect(gap).toBeLessThanOrEqual(MAX_GAP);
    expect(cells).toHaveLength(level.rows * level.cols);

    for (const [i, cell] of cells.entries()) {
      // Inside the screen, clear of the home button, above the line-up.
      expect(cell.x).toBeGreaterThanOrEqual(SIDE_CLEAR);
      expect(cell.x).toBeGreaterThan(HOME.right);
      expect(cell.x + card).toBeLessThanOrEqual(stage.width - SIDE_CLEAR);
      expect(cell.y).toBeGreaterThanOrEqual(TOP_MARGIN);
      expect(cell.y + card).toBeLessThanOrEqual(lineup.y - LINEUP_GAP);
      // Neighbors sit exactly one gap apart.
      const right = cells[i + 1];
      if (right && (i + 1) % level.cols !== 0) expect(right.x - (cell.x + card)).toBe(gap);
      const below = cells[i + level.cols];
      if (below) expect(below.y - (cell.y + card)).toBe(gap);
    }

    // The grid is as large as it can be: it touches the sides of its area or its top and bottom.
    const spareWidth = stage.width - 2 * SIDE_CLEAR - grid.width;
    const spareHeight = lineup.y - LINEUP_GAP - TOP_MARGIN - grid.height;
    expect(Math.min(spareWidth, spareHeight)).toBeLessThan(Math.max(level.rows, level.cols) + 1);
    expect(Math.abs(grid.x + grid.width / 2 - stage.width / 2)).toBeLessThanOrEqual(1);

    // One line-up spot per pair, along the bottom, inside the screen.
    expect(slots).toHaveLength(level.pairs);
    expect(lineup.y + lineup.height).toBe(stage.height);
    expect(figure).toBeGreaterThanOrEqual(80);
    expect(figure * FIGURE_ASPECT).toBeLessThanOrEqual(slot);
    for (const spot of slots) {
      expect(spot.x - slot / 2).toBeGreaterThanOrEqual(0);
      expect(spot.x + slot / 2).toBeLessThanOrEqual(stage.width);
      expect(spot.y - figure / 2).toBeGreaterThanOrEqual(lineup.y);
      expect(spot.y + figure / 2).toBeLessThanOrEqual(stage.height);
    }
  });
});

describe('the board on other screens', () => {
  it('still fits, with smaller cards, on a small tablet', () => {
    const layout = layoutBoard({ width: 960, height: 600 }, 4, 5, 10);
    expect(layout.card).toBeGreaterThan(80);
    expect(layout.grid.y + layout.grid.height).toBeLessThanOrEqual(layout.lineup.y);
  });

  it('never breaks on a tiny or empty stage', () => {
    const layout = layoutBoard({ width: 0, height: 0 }, 4, 5, 10);
    expect(layout.card).toBeGreaterThan(0);
    expect(layout.cells.every((cell) => Number.isFinite(cell.x + cell.y))).toBe(true);
  });
});
