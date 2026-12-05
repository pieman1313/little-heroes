/**
 * The pre-writing shapes of levels 1–5, in the order children usually master them, easiest first
 * within each level. Like the letters, each is a list of strokes in handwriting order and
 * direction (top to bottom, left to right, curves anticlockwise where they're taught that way), as
 * SVG path data in a 100 × 100 box (absolute commands only). Each shape is fitted to the screen on
 * its own, so a line across uses the whole width.
 */
export const SHAPES = {
  // Level 1: straight lines, down and across, alone and together.
  'line-down': ['M 50 10 L 50 90'],
  'line-across': ['M 10 50 L 90 50'],
  rails: ['M 10 38 L 90 38', 'M 10 62 L 90 62'],
  fence: ['M 25 15 L 25 85', 'M 50 15 L 50 85', 'M 75 15 L 75 85'],
  corner: ['M 28 12 L 28 86 L 86 86'],
  steps: ['M 12 12 L 12 37 L 37 37 L 37 62 L 62 62 L 62 87 L 87 87'],
  // Level 2: gentle waves, rounded hills, a C that curves back anticlockwise, a cup.
  waves: ['M 5 50 C 12.5 34 20 34 27.5 50 S 42.5 66 50 50 S 65 34 72.5 50 S 87.5 66 95 50'],
  hills: ['M 8 64 Q 22 36 36 64 Q 50 36 64 64 Q 78 36 92 64'],
  'c-curve': ['M 66 31 A 25 25 0 1 0 66 69'],
  cup: ['M 25 18 L 25 55 A 25 25 0 0 0 75 55 L 75 18'],
  // Level 3: the circle starts at the top and goes anticlockwise, like a C; then two of them.
  circle: [
    'M 50 15 A 35 35 0 0 0 15 50 A 35 35 0 0 0 50 85 A 35 35 0 0 0 85 50 A 35 35 0 0 0 50 15',
  ],
  cross: ['M 50 12 L 50 88', 'M 12 50 L 88 50'],
  circles: [
    'M 25 33 A 17 17 0 0 0 8 50 A 17 17 0 0 0 25 67 A 17 17 0 0 0 42 50 A 17 17 0 0 0 25 33',
    'M 75 33 A 17 17 0 0 0 58 50 A 17 17 0 0 0 75 67 A 17 17 0 0 0 92 50 A 17 17 0 0 0 75 33',
  ],
  // Level 4: slants, then down the left side, across the top, down the right, across the bottom.
  'slant-down-right': ['M 22 22 L 78 78'],
  'slant-down-left': ['M 78 22 L 22 78'],
  square: ['M 20 20 L 20 80', 'M 20 20 L 80 20', 'M 80 20 L 80 80', 'M 20 80 L 80 80'],
  x: ['M 22 22 L 78 78', 'M 78 22 L 22 78'],
  rectangle: ['M 10 30 L 10 70', 'M 10 30 L 90 30', 'M 90 30 L 90 70', 'M 10 70 L 90 70'],
  // Level 5: a V, mountains left to right; slide down left, slide down right, across the bottom.
  valley: ['M 20 20 L 50 80 L 80 20'],
  zigzag: ['M 6 72 L 21 32 L 36 72 L 51 32 L 66 72 L 81 32 L 96 72'],
  triangle: ['M 50 14 L 16 80', 'M 50 14 L 84 80', 'M 16 80 L 84 80'],
} as const satisfies Record<string, readonly string[]>;

export type ShapeName = keyof typeof SHAPES;

/** What grown-ups call each shape, for the note about a round in the parent area. */
export const SHAPE_LABELS: Readonly<Record<ShapeName, string>> = {
  'line-down': 'line down',
  'line-across': 'line across',
  rails: 'two lines across',
  fence: 'three lines down',
  corner: 'corner',
  steps: 'steps',
  waves: 'waves',
  hills: 'hills',
  'c-curve': 'C-curve',
  cup: 'cup',
  circle: 'circle',
  cross: 'cross',
  circles: 'two circles',
  'slant-down-right': 'slant down to the right',
  'slant-down-left': 'slant down to the left',
  square: 'square',
  x: 'X',
  rectangle: 'rectangle',
  valley: 'V',
  zigzag: 'zigzag',
  triangle: 'triangle',
};
