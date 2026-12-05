import type { Point, StageSize } from '@kit';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BoardLayout {
  /** Side of every (square) card, in CSS px. */
  card: number;
  gap: number;
  /** Top-left corner of every card, row by row. */
  cells: Point[];
  /** Where the grid sits. */
  grid: Box;
  /** The team line-up along the bottom of the screen. */
  lineup: Box;
  /** Center of every line-up spot, left to right, one per pair. */
  slots: Point[];
  /** Width of one line-up spot. */
  slot: number;
  /** Height of a hero standing in the line-up. */
  figure: number;
}

/** Kept clear on the left for the home button (16 + 96 + 16 px), and on the right for balance. */
export const SIDE_CLEAR = 128;
export const TOP_MARGIN = 20;
/** Between the grid and the line-up. */
export const LINEUP_GAP = 12;
export const MIN_CARD = 120;
export const MIN_GAP = 16;
export const MAX_GAP = 24;
/** Width : height of a standing hero (the drawing's viewBox is 120 × 150). */
export const FIGURE_ASPECT = 0.8;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Height of the team line-up along the bottom of a stage `height` px tall. */
export function lineupHeight(height: number): number {
  return clamp(Math.round(height * 0.16), 104, 150);
}

/** The largest card that fits `rows × cols` with `gap` between cards. */
function fit(width: number, height: number, rows: number, cols: number, gap: number): number {
  return Math.floor(
    Math.min((width - (cols - 1) * gap) / cols, (height - (rows - 1) * gap) / rows),
  );
}

/**
 * Lays out the board in the stage's safe area: cards as large as the grid allows, with
 * 16–24 px gaps, clear of the home button, above the team line-up. From 1024 × 768 to
 * 1366 × 1024 the cards are never smaller than 120 px.
 */
export function layoutBoard(
  stage: StageSize,
  rows: number,
  cols: number,
  pairs: number,
): BoardLayout {
  const width = Math.max(stage.width, 320);
  const height = Math.max(stage.height, 240);

  const lineup: Box = {
    x: 0,
    y: height - lineupHeight(height),
    width,
    height: lineupHeight(height),
  };

  const areaWidth = width - 2 * SIDE_CLEAR;
  const areaHeight = lineup.y - LINEUP_GAP - TOP_MARGIN;
  let gap = MAX_GAP;
  let card = fit(areaWidth, areaHeight, rows, cols, gap);
  gap = clamp(Math.round(card * 0.1), MIN_GAP, MAX_GAP);
  card = Math.max(40, fit(areaWidth, areaHeight, rows, cols, gap));

  const gridWidth = cols * card + (cols - 1) * gap;
  const gridHeight = rows * card + (rows - 1) * gap;
  const grid: Box = {
    x: Math.round(SIDE_CLEAR + (areaWidth - gridWidth) / 2),
    y: Math.round(TOP_MARGIN + (areaHeight - gridHeight) / 2),
    width: gridWidth,
    height: gridHeight,
  };
  const cells = Array.from({ length: rows * cols }, (_, i) => ({
    x: grid.x + (i % cols) * (card + gap),
    y: grid.y + Math.floor(i / cols) * (card + gap),
  }));

  const count = Math.max(1, pairs);
  const slot = Math.min(Math.round(lineup.height * 0.8), Math.floor((width - 48) / count));
  const figure = Math.min(lineup.height - 12, Math.floor(slot / FIGURE_ASPECT));
  const first = (width - slot * count) / 2;
  const slots = Array.from({ length: count }, (_, i) => ({
    x: Math.round(first + slot * (i + 0.5)),
    y: Math.round(height - 6 - figure / 2),
  }));

  return { card, gap, cells, grid, lineup, slots, slot, figure };
}
