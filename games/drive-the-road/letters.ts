/**
 * The upper-case stroke alphabet: A–Z plus the Romanian Ă Â Î Ș Ț.
 *
 * Each letter is a list of strokes in the order they're written. Each stroke is one line, drawn in
 * the direction it's taught: top to bottom, left to right, and curves anticlockwise where that's
 * how they're taught (C, G, O, Q, S start at the top and curve back). Strokes are SVG path data in a
 * 100 × 100 box: capitals stand between the cap line (y = 25) and the baseline (y = 75); breves and
 * circumflexes sit above the cap line and commas below the baseline, far enough away that a wide
 * road around the mark doesn't merge with the letter. Only absolute M, L, Q and A commands are
 * used, so a stroke starts at its first point and ends at its last one.
 *
 * Check them by eye in the debug view: `npm run dev`, then `#/play/drive-the-road?debug=letters`.
 */

/** The top of the capitals. */
export const CAP_LINE = 25;
/** Where the capitals stand. */
export const BASELINE = 75;

/** A small cup above the letter, left to right (Ă). */
const BREVE = 'M 39 2 Q 50 16 61 2';
/** A small roof above the letter, left to right (Â, Î). */
const CIRCUMFLEX = 'M 39 11 L 50 2 L 61 11';
/** The comma below, top to bottom (Ș, Ț). */
const COMMA = 'M 52 87 Q 52 95 45 99';

const A = ['M 50 25 L 31 75', 'M 50 25 L 69 75', 'M 37 59 L 63 59'];
const I = ['M 50 25 L 50 75'];
const O = [
  'M 50 25 A 24 25 0 0 0 26 50 A 24 25 0 0 0 50 75 A 24 25 0 0 0 74 50 A 24 25 0 0 0 50 25',
];
const S = ['M 62 31 A 14 12.5 0 1 0 50 50 A 14 12.5 0 1 1 38 69'];
const T = ['M 50 25 L 50 75', 'M 29 25 L 71 25'];

export const LETTERS: Readonly<Record<string, readonly string[]>> = {
  A,
  B: [
    'M 35 25 L 35 75',
    'M 35 25 L 48 25 A 12.5 12.5 0 0 1 48 50 L 35 50',
    'M 35 50 L 50 50 A 12.5 12.5 0 0 1 50 75 L 35 75',
  ],
  C: ['M 69 31 A 25 25 0 1 0 69 69'],
  D: ['M 33 25 L 33 75', 'M 33 25 L 43 25 A 24 25 0 0 1 43 75 L 33 75'],
  E: ['M 36 25 L 36 75', 'M 36 25 L 65 25', 'M 36 50 L 61 50', 'M 36 75 L 65 75'],
  F: ['M 37 25 L 37 75', 'M 37 25 L 66 25', 'M 37 50 L 62 50'],
  G: ['M 69 31 A 25 25 0 1 0 78 52 L 59 52'],
  H: ['M 31 25 L 31 75', 'M 69 25 L 69 75', 'M 31 50 L 69 50'],
  I,
  J: ['M 62 25 L 62 61 A 14 14 0 0 1 34 61'],
  K: ['M 34 25 L 34 75', 'M 66 25 L 34 52 L 67 75'],
  L: ['M 36 25 L 36 75 L 65 75'],
  M: ['M 26 25 L 26 75', 'M 26 25 L 50 60 L 74 25 L 74 75'],
  N: ['M 30 25 L 30 75', 'M 30 25 L 70 75 L 70 25'],
  O,
  P: ['M 36 25 L 36 75', 'M 36 25 L 50 25 A 12.5 12.5 0 0 1 50 50 L 36 50'],
  Q: [...O, 'M 56 60 L 74 78'],
  R: ['M 36 25 L 36 75', 'M 36 25 L 50 25 A 12.5 12.5 0 0 1 50 50 L 36 50 L 66 75'],
  S,
  T,
  U: ['M 31 25 L 31 56 A 19 19 0 0 0 69 56 L 69 25'],
  V: ['M 30 25 L 50 75 L 70 25'],
  W: ['M 21 25 L 34 75 L 50 35 L 66 75 L 79 25'],
  X: ['M 32 25 L 68 75', 'M 68 25 L 32 75'],
  Y: ['M 30 25 L 50 50', 'M 70 25 L 50 50 L 50 75'],
  Z: ['M 32 25 L 68 25 L 32 75 L 68 75'],
  Ă: [...A, BREVE],
  Â: [...A, CIRCUMFLEX],
  Î: [...I, CIRCUMFLEX],
  Ș: [...S, COMMA],
  Ț: [...T, COMMA],
};

/** Every letter that has strokes, in alphabet order, Romanian letters last. */
export const ALPHABET: readonly string[] = Object.keys(LETTERS);

/**
 * The letter to draw for one character of a name: the letter itself, or for a letter with a mark
 * we don't draw (É, Ü, Ç…) its base letter. `undefined` for anything else: spaces, hyphens,
 * letters of other alphabets.
 */
export function drawableLetter(character: string): string | undefined {
  if (LETTERS[character]) return character;
  const base = character.normalize('NFD').replace(/\p{M}/gu, '');
  return base.length === 1 && LETTERS[base] ? base : undefined;
}
