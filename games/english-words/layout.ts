// Where everything goes, from the stage's safe-area size: the hero and the ear button in the
// left third, the cards on the right, the sticker strip along the bottom.

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Size {
  width: number;
  height: number;
}

/** The hero drawing's box (Hero.tsx draws in this viewBox). */
export const HERO_VIEW = { w: 240, h: 340 };
/** The house button's corner (16 px in, 96 px wide), plus a little room. */
export const HOME_CORNER = 120;
export const SLOTS = 10;
/** Cards are never smaller than this, nor bigger than CARD_MAX. */
export const CARD_MIN = 200;
export const CARD_MAX = 400;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const center = (box: Box) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 });

export interface Layout {
  width: number;
  height: number;
  hero: Box;
  /** The hero on the first screen, where she has the whole column (no ear button). */
  bigHero: Box;
  /** The ear button in a round; the back button in the Word Book. */
  ear: Box;
  /** Where the cards (or the meet, the recap, the Word Book's page) go. */
  area: Box;
  strip: Box;
  slots: Box[];
}

/** The fixed parts of the screen. */
export function layoutScreen(stage: Size): Layout {
  const width = stage.width > 0 ? stage.width : 1024;
  const height = stage.height > 0 ? stage.height : 768;
  const margin = clamp(width * 0.02, 16, 28);

  // The sticker strip: ten spaces along the bottom.
  const gapGuess = 12;
  const slot = clamp(
    Math.min(height * 0.11, (width - 2 * margin - (SLOTS - 1) * gapGuess - 16) / SLOTS),
    60,
    104,
  );
  const slotGap = clamp(slot * 0.14, 8, 14);
  const pad = 8;
  const stripW = SLOTS * slot + (SLOTS - 1) * slotGap + 2 * pad;
  const stripH = slot + 2 * pad;
  const strip = {
    x: (width - stripW) / 2,
    y: height - margin * 0.6 - stripH,
    w: stripW,
    h: stripH,
  };
  const slots = Array.from({ length: SLOTS }, (_, i) => ({
    x: strip.x + pad + i * (slot + slotGap),
    y: strip.y + pad,
    w: slot,
    h: slot,
  }));

  // The left column: the hero standing on top of the ear button.
  const column = clamp(width * 0.29, 240, 420);
  const ear = clamp(Math.min(column * 0.42, height * 0.17), 120, 150);
  const earBox = {
    x: (margin + column - ear) / 2,
    y: strip.y - ear - 14,
    w: ear,
    h: ear,
  };
  const heroTop = HOME_CORNER - 6;
  /** The hero's box standing on `bottom`, as big as the column (times `wider`) allows. */
  const standing = (bottom: number, wider = 1) => {
    const w = Math.min((column - margin) * wider, (bottom - heroTop) * (HERO_VIEW.w / HERO_VIEW.h));
    const h = w * (HERO_VIEW.h / HERO_VIEW.w);
    return { x: (margin + column - w) / 2, y: bottom - h, w, h };
  };

  const area = {
    x: column,
    y: margin,
    w: width - margin - column,
    h: strip.y - 12 - margin,
  };
  return {
    width,
    height,
    hero: standing(earBox.y - 6),
    bigHero: standing(earBox.y + earBox.h, 1.15),
    ear: earBox,
    area,
    strip,
    slots,
  };
}

/** The cards of a call: two side by side, three in a row, four in a 2 × 2 grid. */
export function layoutCards(area: Box, count: number): Box[] {
  const gap = clamp(area.w * 0.03, 16, 32);
  const cols = count === 4 ? 2 : count;
  const rows = count === 4 ? 2 : 1;
  const size = clamp(
    Math.min((area.w - (cols + 1) * gap) / cols, (area.h - (rows + 1) * gap) / rows),
    0,
    CARD_MAX,
  );
  return grid(area, count, cols, rows, size, gap);
}

/** A grid of `count` square cells of `size`, centered in `area`; a short last row is centered. */
function grid(area: Box, count: number, cols: number, rows: number, size: number, gap: number) {
  const totalH = rows * size + (rows - 1) * gap;
  const top = area.y + (area.h - totalH) / 2;
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, count - row * cols);
    const rowW = inRow * size + (inRow - 1) * gap;
    const left = area.x + (area.w - rowW) / 2;
    return { x: left + (i % cols) * (size + gap), y: top + row * (size + gap), w: size, h: size };
  });
}

/** The new word, big in the middle. */
export function layoutMeet(area: Box): Box {
  const size = Math.min(area.w * 0.6, area.h * 0.82, 440);
  return { x: area.x + (area.w - size) / 2, y: area.y + (area.h - size) / 2, w: size, h: size };
}

/** The recap's grid of the words found, each once. */
export function layoutRecap(area: Box, count: number): Box[] {
  const cols = count <= 4 ? Math.max(1, count) : Math.ceil(count / 2);
  const rows = Math.ceil(count / cols);
  const gap = clamp(area.w * 0.025, 14, 26);
  const size = Math.min(
    (area.w - (cols + 1) * gap) / cols,
    (area.h - (rows + 1) * gap) / rows,
    260,
  );
  return grid(area, count, cols, rows, size, gap);
}

/** The first screen: the big play button and the Word Book on its stand. */
export function layoutHello(area: Box): { play: Box; book: Box } {
  const play = clamp(Math.min(area.w, area.h) * 0.36, 150, 230);
  const book = play * 0.86;
  const cy = area.y + area.h * 0.52;
  return {
    play: { x: area.x + area.w * 0.4 - play / 2, y: cy - play / 2, w: play, h: play },
    book: { x: area.x + area.w * 0.8 - book / 2, y: cy - book / 2 + play * 0.12, w: book, h: book },
  };
}

/** The Word Book: one page of stickers, with big arrows under it. */
export function layoutBook(
  area: Box,
  count: number,
): { page: Box; cells: Box[]; prev: Box; next: Box } {
  const arrow = clamp(area.h * 0.17, 96, 120);
  const page = { x: area.x, y: area.y, w: area.w, h: area.h - arrow - 14 };
  const cols = count <= 4 ? Math.max(1, count) : count <= 6 ? 3 : count <= 8 ? 4 : 5;
  const rows = Math.ceil(count / cols);
  const inner = { x: page.x + 20, y: page.y + 20, w: page.w - 40, h: page.h - 40 };
  const gap = clamp(inner.w * 0.03, 12, 24);
  const size = Math.min(
    (inner.w - (cols - 1) * gap) / cols,
    (inner.h - (rows - 1) * gap) / rows,
    210,
  );
  const cells = grid(
    { x: inner.x - gap, y: inner.y - gap, w: inner.w + 2 * gap, h: inner.h + 2 * gap },
    count,
    cols,
    rows,
    size,
    gap,
  );
  const y = area.y + area.h - arrow;
  return {
    page,
    cells,
    prev: { x: area.x + area.w * 0.18 - arrow / 2, y, w: arrow, h: arrow },
    next: { x: area.x + area.w * 0.82 - arrow / 2, y, w: arrow, h: arrow },
  };
}
