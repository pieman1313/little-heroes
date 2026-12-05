/**
 * Where everything on the board goes, from the stage size: pure math, so it can be tested.
 * The track is one straight row: the start platform, then the rooftops 1, 2, 3… left to right,
 * the last one carrying the pizza. Ten rooftops fit the screen; twenty scroll.
 */

export interface Size {
  width: number;
  height: number;
}

export interface TrackLayout {
  squares: number;
  /** Width of one rooftop. */
  roof: number;
  /** The alley between two rooftops. */
  gap: number;
  /** Width of the start platform. */
  platform: number;
  /** Left edge of the start platform. */
  start: number;
  /** Extra building right of the last rooftop, under the pizza. */
  tail: number;
  /** The whole track, margins included. */
  width: number;
  /** The roof line, from the top of the stage. */
  roofTop: number;
  /** Whether the track is wider than the screen, so the view follows the tokens. */
  scrolls: boolean;
  token: Size;
  /** How high a hop goes. */
  hopHeight: number;
  /** Font size of the rooftop numerals: never under 64 px. */
  numeral: number;
  /** The pizza on the last rooftop, steam included. */
  pizza: Size;
}

export const MIN_NUMERAL = 64;
/** Below this, ten rooftops don't fit comfortably and the track scrolls instead. */
const MIN_FIT_ROOF = 76;
const MAX_ROOF = 124;
/** Platform, pizza tail and alleys, in rooftop widths. */
const PLATFORM = 1.2;
const TAIL = 0.65;
const GAP = 0.09;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function trackLayout(squares: number, view: Size): TrackLayout {
  const width = Math.max(320, view.width);
  const height = Math.max(240, view.height);
  const margin = Math.round(clamp(width * 0.02, 12, 28));
  const units = PLATFORM + TAIL + squares * (1 + GAP);
  const fit = (width - 2 * margin) / units;
  const scrolls = fit < MIN_FIT_ROOF;
  const roof = Math.floor(scrolls ? clamp(width / 11.5, 84, 116) : Math.min(fit, MAX_ROOF));
  const gap = Math.max(6, Math.round(roof * GAP));
  const platform = Math.round(roof * PLATFORM);
  const tail = Math.round(roof * TAIL);
  const content = platform + squares * (roof + gap) + tail;
  const start = scrolls ? margin : Math.round((width - content) / 2);
  const tokenHeight = Math.round(Math.min(roof * 1.3, height * 0.17));
  return {
    squares,
    roof,
    gap,
    platform,
    start,
    tail,
    width: scrolls ? content + 2 * margin : width,
    roofTop: Math.round(height * 0.6),
    scrolls,
    token: { width: Math.round(tokenHeight * 0.8), height: tokenHeight },
    hopHeight: Math.round(roof * 0.6),
    numeral: Math.round(clamp(roof * 0.74, MIN_NUMERAL, 96)),
    pizza: { width: Math.round(roof * 1.7), height: Math.round((roof * 1.7 * 108) / 150) },
  };
}

/** Left edge of a square: 0 is the start platform, 1… the rooftops. */
export function squareLeft(layout: TrackLayout, square: number): number {
  if (square <= 0) return layout.start;
  return layout.start + layout.platform + layout.gap + (square - 1) * (layout.roof + layout.gap);
}

/** Width of a square. */
export function squareWidth(layout: TrackLayout, square: number): number {
  return square <= 0 ? layout.platform : layout.roof;
}

/** Middle of a square, where a token stands. */
export function squareCenter(layout: TrackLayout, square: number): number {
  return squareLeft(layout, square) + squareWidth(layout, square) / 2;
}

/**
 * The giant pizza on the last rooftop, a little to the right so it doesn't crowd the rooftop
 * before it: its box (the art's 150 × 108 box, steam included) and the top it's stood on.
 */
export function pizzaPlace(layout: TrackLayout) {
  const { width, height } = layout.pizza;
  const center = squareCenter(layout, layout.squares) + Math.round(layout.roof * 0.2);
  // The crust sinks a little into the roof's ledge.
  const bottom = layout.roofTop + 6;
  return {
    center,
    left: center - width / 2,
    top: bottom - height,
    surface: bottom - Math.round((width * 38) / 150),
  };
}

/** Where a token's feet are: two tokens on one square stand side by side. */
export function tokenSpot(
  layout: TrackLayout,
  square: number,
  side: -1 | 0 | 1,
): { x: number; y: number } {
  if (square >= layout.squares) {
    // On the last square the token stands on top of the pizza.
    const pizza = pizzaPlace(layout);
    return { x: pizza.center - Math.round(layout.roof * 0.12), y: pizza.surface };
  }
  const shift = side * (square <= 0 ? layout.platform * 0.24 : layout.roof * 0.26);
  return { x: squareCenter(layout, square) + shift, y: layout.roofTop };
}

/**
 * How far the view is scrolled to the right, in px. It follows the active token and the
 * rooftops its next spin can reach, and keeps the other token in view too when both fit.
 */
export function cameraX(
  layout: TrackLayout,
  viewWidth: number,
  active: number,
  other: number,
  lookahead: number,
): number {
  if (!layout.scrolls) return 0;
  const pad = layout.roof * 1.1;
  const here = squareCenter(layout, active);
  const reach = squareCenter(layout, Math.min(layout.squares, active + lookahead));
  const there = squareCenter(layout, other);
  let low = Math.min(here, there) - pad;
  let high = Math.max(reach, there) + pad;
  if (high - low > viewWidth) {
    low = here - pad;
    high = reach + pad;
  }
  const x = (low + high) / 2 - viewWidth / 2;
  return Math.round(clamp(x, 0, Math.max(0, layout.width - viewWidth)));
}
