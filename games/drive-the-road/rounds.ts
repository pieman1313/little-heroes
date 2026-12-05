import { shuffle, type Profile, type Rng } from '@kit';
import { drawableLetter, LETTERS } from './letters';
import { SHAPE_LABELS, SHAPES, type ShapeName } from './shapes';

/** One thing to drive: a pre-writing shape or a letter. */
export interface Shape {
  /** The shape's name (`circle`) or `letter-<letter>` (`letter-Ș`). */
  id: string;
  /** What grown-ups call it (`circle`, `letter Ș`), for the note about the round. */
  label: string;
  /** Strokes in handwriting order: SVG path data in a 100 × 100 box. */
  strokes: readonly string[];
}

export interface Round {
  /** 1-based, like `useProgress().level`. */
  level: number;
  /** Road width for this level, in px. */
  roadWidth: number;
  /** What the round drives, for the note about it. */
  unit: 'shape' | 'letter';
  shapes: readonly Shape[];
}

/** Road widths in px, from the README's level table. */
export const ROAD_WIDTH = { veryWide: 120, wide: 104, medium: 88, narrow: 70 } as const;

/** A level of pre-writing shapes. */
export interface ShapesPlan {
  kind: 'shapes';
  /** The level's own shapes, easiest first. */
  own: readonly ShapeName[];
  /** How many of them a round drives, taking turns so that all of them come round. */
  ownPerRound: number;
  /** How many shapes from earlier levels start a round, to warm up and keep them fresh. */
  review: number;
  /** End each round with the next level's easiest shape, as a first try. */
  preview: boolean;
  roadWidth: number;
}

type Plan = ShapesPlan | { kind: 'name' | 'words'; roadWidth: number };

/** What each level plays: `LEVEL_NAMES[i]` in levels.ts describes `PLANS[i]`. */
export const PLANS: readonly Plan[] = [
  {
    kind: 'shapes',
    own: ['line-down', 'line-across', 'rails', 'fence', 'corner', 'steps'],
    ownPerRound: 3,
    review: 0,
    preview: true,
    roadWidth: ROAD_WIDTH.veryWide,
  },
  {
    kind: 'shapes',
    own: ['waves', 'hills', 'c-curve', 'cup'],
    ownPerRound: 2,
    review: 1,
    preview: true,
    roadWidth: ROAD_WIDTH.wide,
  },
  {
    kind: 'shapes',
    own: ['circle', 'cross', 'circles'],
    ownPerRound: 2,
    review: 1,
    preview: true,
    roadWidth: ROAD_WIDTH.wide,
  },
  {
    kind: 'shapes',
    own: ['slant-down-right', 'slant-down-left', 'square', 'x', 'rectangle'],
    ownPerRound: 3,
    review: 1,
    preview: true,
    roadWidth: ROAD_WIDTH.medium,
  },
  {
    kind: 'shapes',
    own: ['valley', 'zigzag', 'triangle'],
    ownPerRound: 3,
    review: 2,
    preview: false,
    roadWidth: ROAD_WIDTH.medium,
  },
  { kind: 'name', roadWidth: ROAD_WIDTH.medium },
  { kind: 'words', roadWidth: ROAD_WIDTH.narrow },
];

export const LEVEL_COUNT = PLANS.length;

/** Used for levels 6–7 when there's no name and no words. */
export const FALLBACK_LETTERS: readonly string[] = ['A', 'M', 'T', 'O'];

/** A round of letters has at least this many… */
const MIN_LETTERS = 4;
/** …and, for the letters of his name, at most this many. */
const MAX_LETTERS = 6;

export function shapeOf(name: ShapeName): Shape {
  return { id: name, label: SHAPE_LABELS[name], strokes: SHAPES[name] };
}

export function letterShape(letter: string): Shape {
  const strokes = LETTERS[letter];
  if (!strokes) throw new Error(`No strokes for ${letter}`);
  return { id: `letter-${letter}`, label: `letter ${letter}`, strokes };
}

/** The letters to drive for a word: separators and letters we can't draw are skipped. */
export function lettersOf(word: string): string[] {
  return [...word].flatMap((character) => {
    const letter = drawableLetter(character);
    return letter ? [letter] : [];
  });
}

/**
 * Levels 1–5: shapes from earlier levels to warm up, then some of the level's own shapes, taking
 * turns from round to round so all of them come round, then the next level's easiest shape as a
 * first try. A round never has the same shape twice, so never twice in a row either; and as the
 * first and last shapes come from different levels, neither does a round and the next.
 */
function shapeRound(
  level: number,
  plan: ShapesPlan,
  rng: Rng,
  cursor: number,
): { shapes: Shape[]; cursor: number } {
  const start = cursor % plan.own.length;
  const own = Array.from(
    { length: plan.ownPerRound },
    (_, i) => plan.own[(start + i) % plan.own.length] as ShapeName,
  );
  const earlier = PLANS.slice(0, level - 1).flatMap((p) => (p.kind === 'shapes' ? p.own : []));
  const review = shuffle(earlier, rng).slice(0, plan.review);
  const next = PLANS[level];
  const preview = plan.preview && next?.kind === 'shapes' ? next.own.slice(0, 1) : [];
  return {
    shapes: [...review, ...shuffle(own, rng), ...preview].map(shapeOf),
    cursor: (start + plan.ownPerRound) % plan.own.length,
  };
}

/**
 * Level 6: the letters of his name in order, one letter per shape. A short name is driven again
 * until there are at least 4 letters (ANA → ANAANA); a long one 6 letters at a time, carrying on
 * where the last round stopped. With no name, the letters of the words; with neither, A M T O.
 */
function nameLetters(profile: Profile, cursor: number): { letters: string[]; cursor: number } {
  const source = [profile.childName, profile.words.join(' '), FALLBACK_LETTERS.join('')]
    .map(lettersOf)
    .find((letters) => letters.length > 0) as string[];
  if (source.length <= MAX_LETTERS) {
    const times = Math.ceil(MIN_LETTERS / source.length);
    return { letters: Array.from({ length: times }, () => source).flat(), cursor: 0 };
  }
  const start = cursor % source.length;
  const letters = Array.from(
    { length: MAX_LETTERS },
    (_, i) => source[(start + i) % source.length] as string,
  );
  return { letters, cursor: (start + MAX_LETTERS) % source.length };
}

/**
 * Level 7: his whole name letter by letter, then the words, a round at a time. A round takes
 * whole words, in turn, until it has at least 4 letters (MAMA; or ANA then MAMA), and the next
 * round carries on with the next word. With no name, only the words; with neither, A M T O.
 */
function wordLetters(profile: Profile, cursor: number): { letters: string[]; cursor: number } {
  let queue = [profile.childName, ...profile.words]
    .map(lettersOf)
    .filter((letters) => letters.length > 0);
  if (queue.length === 0) queue = FALLBACK_LETTERS.map((letter) => [letter]);
  const start = cursor % queue.length;
  const letters: string[] = [];
  let taken = 0;
  while (letters.length < MIN_LETTERS) {
    letters.push(...(queue[(start + taken) % queue.length] as string[]));
    taken++;
  }
  return { letters, cursor: (start + taken) % queue.length };
}

/**
 * The shapes for one round at a level (1-based). `cursor` says where the last round at this
 * level stopped in the level's shapes, a long name or the words list (0 to start); pass the
 * returned one to the next round.
 */
export function buildRound(
  level: number,
  profile: Profile,
  rng: Rng,
  cursor = 0,
): { round: Round; cursor: number } {
  const index = Math.min(PLANS.length, Math.max(1, Math.round(level))) - 1;
  const plan = PLANS[index] as Plan;
  if (plan.kind === 'shapes') {
    const dealt = shapeRound(index + 1, plan, rng, cursor);
    return {
      round: { level: index + 1, roadWidth: plan.roadWidth, unit: 'shape', shapes: dealt.shapes },
      cursor: dealt.cursor,
    };
  }
  const picked = plan.kind === 'name' ? nameLetters(profile, cursor) : wordLetters(profile, cursor);
  return {
    round: {
      level: index + 1,
      roadWidth: plan.roadWidth,
      unit: 'letter',
      shapes: picked.letters.map(letterShape),
    },
    cursor: picked.cursor,
  };
}
