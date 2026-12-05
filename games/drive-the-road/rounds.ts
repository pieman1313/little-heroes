import { shuffle, type Profile, type Rng } from '@kit';
import { drawableLetter, LETTERS } from './letters';
import { SHAPES, type ShapeName } from './shapes';

/** One thing to drive: a pre-writing shape or a letter. */
export interface Shape {
  /** The shape's name (`circle`) or `letter-<letter>` (`letter-Ș`). */
  id: string;
  /** Strokes in handwriting order: SVG path data in a 100 × 100 box. */
  strokes: readonly string[];
}

export interface Round {
  /** 1-based, like `useProgress().level`. */
  level: number;
  /** Road width for this level, in px. */
  roadWidth: number;
  shapes: readonly Shape[];
}

/** Road widths in px, from the README's level table. */
export const ROAD_WIDTH = { veryWide: 120, wide: 104, medium: 88, narrow: 70 } as const;

type Plan =
  | { kind: 'shapes'; names: readonly ShapeName[]; count: number; roadWidth: number }
  | { kind: 'name' | 'words'; roadWidth: number };

/** What each level plays: `levels[i]` in index.ts describes `PLANS[i]`. */
export const PLANS: readonly Plan[] = [
  { kind: 'shapes', names: ['line-across', 'line-down'], count: 6, roadWidth: ROAD_WIDTH.veryWide },
  { kind: 'shapes', names: ['waves', 'hills', 'c-curve'], count: 6, roadWidth: ROAD_WIDTH.wide },
  { kind: 'shapes', names: ['circle', 'cross'], count: 5, roadWidth: ROAD_WIDTH.wide },
  {
    kind: 'shapes',
    names: ['square', 'slant-down-right', 'slant-down-left', 'x'],
    count: 5,
    roadWidth: ROAD_WIDTH.medium,
  },
  { kind: 'shapes', names: ['triangle', 'zigzag'], count: 5, roadWidth: ROAD_WIDTH.medium },
  { kind: 'name', roadWidth: ROAD_WIDTH.medium },
  { kind: 'words', roadWidth: ROAD_WIDTH.narrow },
];

export const LEVEL_COUNT = PLANS.length;

/** Used for levels 6–7 when there's no name and no words. */
export const FALLBACK_LETTERS: readonly string[] = ['A', 'M', 'T', 'O'];

/** A round has at least this many shapes… */
const MIN_SHAPES = 4;
/** …and, for the letters of his name, at most this many. */
const MAX_LETTERS = 6;

export function letterShape(letter: string): Shape {
  const strokes = LETTERS[letter];
  if (!strokes) throw new Error(`No strokes for ${letter}`);
  return { id: `letter-${letter}`, strokes };
}

/** The letters to drive for a word: separators and letters we can't draw are skipped. */
export function lettersOf(word: string): string[] {
  return [...word].flatMap((character) => {
    const letter = drawableLetter(character);
    return letter ? [letter] : [];
  });
}

/** `count` items, every item before any repeats, never the same one twice in a row. */
function deal<T>(items: readonly T[], count: number, rng: Rng): T[] {
  const dealt: T[] = [];
  while (dealt.length < count) {
    let batch = shuffle(items, rng);
    if (batch.length > 1 && batch[0] === dealt[dealt.length - 1]) {
      batch = [...batch.slice(1), ...batch.slice(0, 1)];
    }
    dealt.push(...batch);
  }
  return dealt.slice(0, count);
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
    const times = Math.ceil(MIN_SHAPES / source.length);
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
  while (letters.length < MIN_SHAPES) {
    letters.push(...(queue[(start + taken) % queue.length] as string[]));
    taken++;
  }
  return { letters, cursor: (start + taken) % queue.length };
}

/**
 * The shapes for one round at a level (1-based): 4–6 shapes from the level, or the letters of
 * his name and words. `cursor` says where the last round at this level stopped in a long name or
 * the words list (0 to start); pass the returned one to the next round.
 */
export function buildRound(
  level: number,
  profile: Profile,
  rng: Rng,
  cursor = 0,
): { round: Round; cursor: number } {
  const index = Math.min(PLANS.length, Math.max(1, Math.round(level))) - 1;
  const plan = PLANS[index] as Plan;
  const round = (shapes: Shape[], next: number) => ({
    round: { level: index + 1, roadWidth: plan.roadWidth, shapes },
    cursor: next,
  });
  if (plan.kind === 'shapes') {
    return round(
      deal(plan.names, plan.count, rng).map((name) => ({ id: name, strokes: SHAPES[name] })),
      0,
    );
  }
  const picked = plan.kind === 'name' ? nameLetters(profile, cursor) : wordLetters(profile, cursor);
  return round(picked.letters.map(letterShape), picked.cursor);
}
