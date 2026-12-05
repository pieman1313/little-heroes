/**
 * The pre-writing shapes of levels 1–5, in the order children usually master them. Like the
 * letters, each is a list of strokes in handwriting order and direction, as SVG path data in a
 * 100 × 100 box (absolute commands only). Each shape is fitted to the screen on its own, so a
 * line across uses the whole width.
 */
export const SHAPES = {
  // Level 1
  'line-across': ['M 10 50 L 90 50'],
  'line-down': ['M 50 10 L 50 90'],
  // Level 2: gentle waves, rounded hills, and a C that curves back anticlockwise.
  waves: ['M 5 50 C 12.5 34 20 34 27.5 50 S 42.5 66 50 50 S 65 34 72.5 50 S 87.5 66 95 50'],
  hills: ['M 8 64 Q 22 36 36 64 Q 50 36 64 64 Q 78 36 92 64'],
  'c-curve': ['M 66 31 A 25 25 0 1 0 66 69'],
  // Level 3: the circle starts at the top and goes anticlockwise, like a C.
  circle: [
    'M 50 15 A 35 35 0 0 0 15 50 A 35 35 0 0 0 50 85 A 35 35 0 0 0 85 50 A 35 35 0 0 0 50 15',
  ],
  cross: ['M 50 12 L 50 88', 'M 12 50 L 88 50'],
  // Level 4: down the left side, across the top, down the right side, across the bottom.
  square: ['M 20 20 L 20 80', 'M 20 20 L 80 20', 'M 80 20 L 80 80', 'M 20 80 L 80 80'],
  'slant-down-right': ['M 22 22 L 78 78'],
  'slant-down-left': ['M 78 22 L 22 78'],
  x: ['M 22 22 L 78 78', 'M 78 22 L 22 78'],
  // Level 5: slide down left, slide down right, then across the bottom; mountains left to right.
  triangle: ['M 50 14 L 16 80', 'M 50 14 L 84 80', 'M 16 80 L 84 80'],
  zigzag: ['M 6 72 L 21 32 L 36 72 L 51 32 L 66 72 L 81 32 L 96 72'],
} as const satisfies Record<string, readonly string[]>;

export type ShapeName = keyof typeof SHAPES;
