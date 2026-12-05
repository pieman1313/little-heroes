import { random, shuffle, type Point } from '@kit';
import type { Stone } from './state';
import type { Word } from './words';

/** Slots never get smaller than this (README → Letters), for words of up to 12 letters. */
export const MIN_SLOT = 72;
/** …nor bigger than this, so short words still leave room for the stones. */
export const MAX_SLOT = 100;
/** Stones are 88–110 px (README → Art). */
export const MIN_STONE = 88;
export const MAX_STONE = 106;
/** A stone snaps in when its center is this close to a slot's center, in slot sizes. */
export const SNAP_REACH = 0.6;

/** Space between the sword and the screen's left and right edges, in px. */
const MARGIN = 10;
/** The sword, in slot sizes: */
const GAP = 0.04; // between two slots
const SEPARATOR = 0.28; // a hyphen or a space between two slots
const GUARD = 0.25; // the crossguard
const PAD = 0.06; // blade before the first slot and after the last
const TIP = 0.45; // the pointed tip
const MIN_BODY = 4; // a short word still gets a real sword
const GRIP_CENTER = 0.31; // from the crossguard back to where the hand holds the grip
const HERO_REACH = 1.3; // the hero and his cape, left of his hand

export interface BladeLayout {
  /** The stage, in CSS px. */
  width: number;
  height: number;
  /** Slot diameter and stone diameter. */
  slot: number;
  stone: number;
  /** The blade's center line. */
  bladeY: number;
  /** Left edge of the crossguard; the blade body runs from `bladeLeft` to `bladeRight`. */
  guardLeft: number;
  bladeLeft: number;
  bladeRight: number;
  tipX: number;
  /** Where the hero's hand holds the grip, and his shoulder. */
  grip: Point;
  shoulder: Point;
  /** Slot centers, left to right. */
  slots: Point[];
  separators: { x: number; y: number; char: '-' | ' ' }[];
  /** Where the front grass starts. */
  horizon: number;
  /** Where the stones lie. */
  stoneArea: { left: number; top: number; right: number; bottom: number };
  /** The castle on its hill: center, base and height. */
  castle: { x: number; base: number; height: number };
}

/** The blade body's length in slot sizes: the row of slots, at least `MIN_BODY`. */
function bodyUnits(word: Word): { body: number; row: number } {
  let row = 0;
  let previous: 'letter' | 'separator' | undefined;
  for (const part of word.parts) {
    if (part.kind === 'separator') {
      row += SEPARATOR;
    } else {
      if (previous === 'letter') row += GAP;
      row += 1;
    }
    previous = part.kind;
  }
  return { row, body: Math.max(MIN_BODY, row + 2 * PAD) };
}

/**
 * Sizes and places the sword for a word: the slots as big as fit (up to `MAX_SLOT`), and never
 * under `MIN_SLOT` for words of up to 12 letters at 1024 px wide. The scene (hero, hilt and
 * blade) is centered when it fits; otherwise the tip stays on screen and the hilt and hero
 * reach past the left edge.
 */
export function layoutBlade(stage: { width: number; height: number }, word: Word): BladeLayout {
  const width = Math.max(320, stage.width);
  const height = Math.max(240, stage.height);
  const { body, row } = bodyUnits(word);
  const swordUnits = GUARD + body + TIP;
  const slot = Math.floor(Math.min(MAX_SLOT, height / 7.6, (width - 2 * MARGIN) / swordUnits));
  const stone = Math.round(Math.min(MAX_STONE, Math.max(MIN_STONE, slot * 1.06)));

  const sceneUnits = HERO_REACH + GRIP_CENTER + swordUnits;
  const guardLeft =
    sceneUnits * slot <= width - 2 * MARGIN
      ? (width - sceneUnits * slot) / 2 + (HERO_REACH + GRIP_CENTER) * slot
      : width - MARGIN - swordUnits * slot;
  const bladeLeft = guardLeft + GUARD * slot;
  const bladeRight = bladeLeft + body * slot;
  const tipX = bladeRight + TIP * slot;
  const bladeY = Math.round(Math.max(height * 0.335, 124 + 1.2 * slot));

  const slots: Point[] = [];
  const separators: BladeLayout['separators'] = [];
  let x = bladeLeft + ((body - row) / 2) * slot;
  let previous: 'letter' | 'separator' | undefined;
  for (const part of word.parts) {
    if (part.kind === 'separator') {
      separators.push({ x: x + (SEPARATOR * slot) / 2, y: bladeY, char: part.char });
      x += SEPARATOR * slot;
    } else {
      if (previous === 'letter') x += GAP * slot;
      slots.push({ x: x + slot / 2, y: bladeY });
      x += slot;
    }
    previous = part.kind;
  }

  const grip = { x: guardLeft - GRIP_CENTER * slot, y: bladeY };
  const castleBase = bladeY - 0.7 * slot;
  const castleHeight = Math.min(height * 0.24, Math.max(90, castleBase - 30));
  return {
    width,
    height,
    slot,
    stone,
    bladeY,
    guardLeft,
    bladeLeft,
    bladeRight,
    tipX,
    grip,
    shoulder: { x: grip.x - 0.42 * slot, y: grip.y - 0.22 * slot },
    slots,
    separators,
    horizon: bladeY + 0.95 * slot,
    stoneArea: {
      left: 24,
      top: bladeY + 1.3 * slot,
      right: width - 24,
      bottom: height - 14,
    },
    castle: { x: width * 0.62, base: castleBase, height: castleHeight },
  };
}

/** Slots whose center is within `SNAP_REACH` of a stone's center, nearest first. */
export function dropTargets(center: Point, layout: BladeLayout): number[] {
  const reach = layout.slot * SNAP_REACH;
  return layout.slots
    .map((slot, index) => ({ index, distance: Math.hypot(slot.x - center.x, slot.y - center.y) }))
    .filter((target) => target.distance <= reach)
    .sort((a, b) => a.distance - b.distance)
    .map((target) => target.index);
}

/** A stone is "directly under its own slot" when it's this close to it sideways, in slot sizes. */
const UNDER = 0.75;

interface Cell {
  x: number;
  y: number;
}

/** The grid of places for stones: a few more than needed, as roomy as possible. */
function cells(count: number, layout: BladeLayout): { cells: Cell[]; w: number; h: number } {
  const { left, top, right, bottom } = layout.stoneArea;
  const width = right - left;
  const height = bottom - top;
  const grid = (wanted: number) => {
    let best = { rows: 1, cols: wanted, fit: 0 };
    for (let rows = 1; rows <= 5; rows++) {
      const cols = Math.ceil(wanted / rows);
      const fit = Math.min(width / cols, height / rows);
      if (fit > best.fit) best = { rows, cols, fit };
    }
    return best;
  };
  let best = grid(Math.max(count + 1, Math.ceil(count * 1.3)));
  if (best.fit < layout.stone + 8) best = grid(count);
  const w = width / best.cols;
  const h = height / best.rows;
  const all: Cell[] = [];
  for (let row = 0; row < best.rows; row++) {
    for (let col = 0; col < best.cols; col++) {
      all.push({ x: left + (col + 0.5) * w, y: top + (row + 0.5) * h });
    }
  }
  return { cells: all, w, h };
}

/**
 * Where each stone lies on the grass, indexed by stone id: one per grid cell, so stones never
 * overlap, with a little jitter so they look scattered, and never directly under a slot of
 * their own letter when that can be helped. The same seed and layout give the same places.
 */
export function scatterStones(
  stones: readonly Stone[],
  word: Word,
  layout: BladeLayout,
  seed: number,
): Point[] {
  const rng = random(seed);
  const grid = cells(stones.length, layout);
  const underOwnSlot = (letter: string, x: number) =>
    layout.slots.some(
      (slot, i) => word.letters[i] === letter && Math.abs(slot.x - x) < UNDER * layout.slot,
    );

  const free = shuffle(grid.cells, rng);
  const allowed = (stone: Stone) => free.filter((cell) => !underOwnSlot(stone.letter, cell.x));
  // The most constrained stones choose first.
  const order = shuffle(stones, rng).sort((a, b) => allowed(a).length - allowed(b).length);
  const places: Point[] = [];
  const spareX = Math.max(0, (grid.w - layout.stone) / 2 - 6) * 0.8;
  const spareY = Math.max(0, (grid.h - layout.stone) / 2 - 6) * 0.8;
  for (const stone of order) {
    const options = allowed(stone);
    const cell = options[Math.floor(rng() * options.length)] ?? free[0];
    if (!cell) break;
    free.splice(free.indexOf(cell), 1);
    const jx = (rng() * 2 - 1) * spareX;
    const jy = (rng() * 2 - 1) * spareY;
    const x = [cell.x + jx, cell.x - jx, cell.x].find((cx) => !underOwnSlot(stone.letter, cx));
    places[stone.id] = { x: x ?? cell.x, y: cell.y + jy };
  }
  return places;
}

/** The hero raises the sword: his arm turns up by this much, and the blade tilts up a little. */
const RAISE_DEGREES = -58;
const TILT_DEGREES = -6;

/**
 * Keyframes for raising the sword: the arm turns around the shoulder, and the sword (whose
 * transform origin is the grip) follows the hand along the same arc, so the hand stays on the
 * grip the whole way.
 */
export function raiseKeyframes(
  layout: BladeLayout,
  steps = 6,
): { sword: Keyframe[]; arm: Keyframe[] } {
  const { grip, shoulder } = layout;
  const reach = Math.hypot(grip.x - shoulder.x, grip.y - shoulder.y);
  const start = Math.atan2(grip.y - shoulder.y, grip.x - shoulder.x);
  const sword: Keyframe[] = [];
  const arm: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const turn = RAISE_DEGREES * t;
    const angle = start + (turn * Math.PI) / 180;
    const dx = shoulder.x + reach * Math.cos(angle) - grip.x;
    const dy = shoulder.y + reach * Math.sin(angle) - grip.y;
    sword.push({
      offset: t,
      transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${(TILT_DEGREES * t).toFixed(2)}deg)`,
    });
    arm.push({ offset: t, transform: `rotate(${turn.toFixed(2)}deg)` });
  }
  return { sword, arm };
}
