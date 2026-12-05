// The words of English Words, in the order new words come. Plain data with no imports, so
// the dev-only voice tool (voice/tools/make-clips.mjs) can read it too, through lines.ts.

/** Word groups. New words come in this order: family right after group 1. */
export type GroupId =
  'pets' | 'family' | 'colors' | 'food' | 'toys' | 'numbers' | 'go' | 'zoo' | 'nature';

export interface Group {
  id: GroupId;
  /** Parent-facing. */
  title: string;
}

export const GROUPS: readonly Group[] = [
  { id: 'pets', title: 'Pets and farm' },
  { id: 'family', title: 'Family' },
  { id: 'colors', title: 'Colors' },
  { id: 'food', title: 'Food' },
  { id: 'toys', title: 'Toys' },
  { id: 'numbers', title: 'Numbers' },
  { id: 'go', title: 'Things that go' },
  { id: 'zoo', title: 'Zoo' },
  { id: 'nature', title: 'Sky and nature' },
];

/** The family picture slots; each one is a word of its own. */
export const FAMILY_SLOTS = ['mommy', 'daddy', 'grandma', 'grandpa', 'brother', 'sister'] as const;
export type FamilySlot = (typeof FAMILY_SLOTS)[number];

/** What a word's card shows. */
export type Picture =
  | { kind: 'art' }
  | { kind: 'color'; hex: string }
  | { kind: 'number'; n: number }
  | { kind: 'photo'; slot: FamilySlot };

export type WordKind = Picture['kind'];

export interface Word {
  id: string;
  group: GroupId;
  /** As the hero says it: "cat", "Grandma". */
  text: string;
  /** For the number questions: "Show me three ducks!" */
  plural?: string;
  /** How the question names it: "Where's the cat?", "Where's red?", "Where's your brother?" */
  article: 'the' | '' | 'your';
  /** The card's picture: drawn art (by the word's id), a paint splash, dice dots or a photo. */
  picture: Picture;
}

const thing = (group: GroupId, id: string, plural?: string): Word => ({
  id,
  group,
  text: id,
  article: 'the',
  picture: { kind: 'art' },
  ...(plural ? { plural } : {}),
});

/** Paint colors, also used for the colored things. */
export const COLOR_HEX: Readonly<Record<string, string>> = {
  red: '#e8423f',
  blue: '#2f80e4',
  yellow: '#ffd23f',
  green: '#3fb54a',
  orange: '#ff8a1f',
  purple: '#8e57d9',
  pink: '#ff86bf',
  brown: '#9a5b2e',
  black: '#2a2a33',
  white: '#ffffff',
};

const color = (id: string): Word => ({
  id,
  group: 'colors',
  text: id,
  article: '',
  picture: { kind: 'color', hex: COLOR_HEX[id] ?? '#ffffff' },
});

const number = (id: string, n: number): Word => ({
  id,
  group: 'numbers',
  text: id,
  article: '',
  picture: { kind: 'number', n },
});

const family = (slot: FamilySlot, text: string, article: '' | 'your'): Word => ({
  id: slot,
  group: 'family',
  text,
  article,
  picture: { kind: 'photo', slot },
});

export const WORDS: readonly Word[] = [
  thing('pets', 'cat', 'cats'),
  thing('pets', 'dog'),
  thing('pets', 'fish'),
  thing('pets', 'duck', 'ducks'),
  thing('pets', 'cow'),
  thing('pets', 'pig'),
  thing('pets', 'horse'),
  thing('pets', 'sheep'),
  family('mommy', 'Mommy', ''),
  family('daddy', 'Daddy', ''),
  family('grandma', 'Grandma', ''),
  family('grandpa', 'Grandpa', ''),
  family('brother', 'brother', 'your'),
  family('sister', 'sister', 'your'),
  color('red'),
  color('blue'),
  color('yellow'),
  color('green'),
  color('orange'),
  color('purple'),
  color('pink'),
  color('brown'),
  color('black'),
  color('white'),
  thing('food', 'apple', 'apples'),
  thing('food', 'banana'),
  thing('food', 'pizza'),
  thing('food', 'cake'),
  thing('food', 'egg'),
  thing('food', 'milk'),
  thing('food', 'cheese'),
  thing('food', 'carrot'),
  thing('toys', 'ball', 'balls'),
  thing('toys', 'teddy'),
  thing('toys', 'doll'),
  thing('toys', 'kite'),
  thing('toys', 'drum'),
  thing('toys', 'robot'),
  thing('toys', 'balloon'),
  thing('toys', 'book'),
  number('one', 1),
  number('two', 2),
  number('three', 3),
  number('four', 4),
  number('five', 5),
  thing('go', 'car', 'cars'),
  thing('go', 'bus'),
  thing('go', 'train'),
  thing('go', 'plane'),
  thing('go', 'boat'),
  thing('go', 'bike'),
  thing('go', 'tractor'),
  thing('go', 'rocket'),
  thing('zoo', 'lion'),
  thing('zoo', 'tiger'),
  thing('zoo', 'elephant'),
  thing('zoo', 'monkey'),
  thing('zoo', 'giraffe'),
  thing('zoo', 'zebra'),
  thing('zoo', 'bear'),
  thing('zoo', 'crocodile'),
  thing('nature', 'sun'),
  thing('nature', 'moon'),
  thing('nature', 'star', 'stars'),
  thing('nature', 'cloud'),
  thing('nature', 'rainbow'),
  thing('nature', 'tree'),
  thing('nature', 'flower'),
  thing('nature', 'snowman'),
];

const byId = new Map(WORDS.map((word) => [word.id, word]));

/** A word by its id; throws for an unknown id, which is always a bug. */
export function word(id: string): Word {
  const found = byId.get(id);
  if (!found) throw new Error(`Unknown word "${id}"`);
  return found;
}

export function isWord(id: string): boolean {
  return byId.has(id);
}

export function wordsIn(group: GroupId): readonly Word[] {
  return WORDS.filter((w) => w.group === group);
}

/** Car, ball, balloon, kite, boat and fish come in these colors (level 4). */
export const COLOR_THINGS = ['car', 'ball', 'balloon', 'kite', 'boat', 'fish'] as const;
export const THING_COLORS = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink'] as const;

/** One to five of these (level 5). */
export const COUNT_THINGS = ['duck', 'apple', 'ball', 'car', 'star', 'cat'] as const;
export const NUMBERS = ['one', 'two', 'three', 'four', 'five'] as const;

/**
 * Never in one call: words that rhyme or sound almost the same (to Romanian ears, "th" often
 * sounds like "t"), and teddy and bear, which look alike.
 */
export const APART: readonly (readonly [string, string])[] = [
  ['car', 'star'],
  ['train', 'plane'],
  ['moon', 'balloon'],
  ['bike', 'kite'],
  ['kite', 'white'],
  ['ball', 'doll'],
  ['blue', 'two'],
  ['one', 'sun'],
  ['three', 'tree'],
  ['teddy', 'bear'],
];

/** Never in one call: colors that color-blind eyes mix up. */
export const CONFUSED_COLORS: readonly (readonly [string, string])[] = [
  ['red', 'green'],
  ['red', 'brown'],
  ['green', 'brown'],
  ['blue', 'purple'],
];

const clash = new Map<string, Set<string>>();
for (const [a, b] of [...APART, ...CONFUSED_COLORS]) {
  if (!clash.has(a)) clash.set(a, new Set());
  if (!clash.has(b)) clash.set(b, new Set());
  clash.get(a)?.add(b);
  clash.get(b)?.add(a);
}

/** True when two words (or colors) must never share a call. */
export function clashes(a: string, b: string): boolean {
  return clash.get(a)?.has(b) ?? false;
}
