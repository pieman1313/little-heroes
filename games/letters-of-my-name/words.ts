import { normalizeName, shuffle, type Rng } from '@kit';

/** The longest word the blade is sized for: up to 12 letters fit at 1024 × 768. */
export const MAX_LETTERS = 12;

/** One piece of a word, in reading order: a letter with its slot on the blade, or a separator. */
export type WordPart =
  { kind: 'letter'; letter: string; slot: number } | { kind: 'separator'; char: '-' | ' ' };

/** A word ready for the blade. */
export interface Word {
  /** The word as shown on the finish card, for example `ANA-MARIA`. */
  text: string;
  /** Letters and separators, in reading order. */
  parts: WordPart[];
  /** The letters alone: slot `i` takes `letters[i]`. */
  letters: string[];
}

/** A letter (with any combining marks that didn't compose), a space or a hyphen. */
const UNIT = /\p{L}\p{M}*|[ -]/gu;

function joinParts(parts: readonly WordPart[]): string {
  return parts.map((part) => (part.kind === 'letter' ? part.letter : part.char)).join('');
}

/**
 * Turns a normalized word into letter units: one per letter (Ă Â Î Ș Ț are letters of their
 * own), with spaces and hyphens marked as separators. Separators at the ends or in a row are
 * dropped, and anything else is ignored.
 */
export function splitWord(text: string): Word {
  const parts: WordPart[] = [];
  const letters: string[] = [];
  for (const [unit] of text.normalize('NFC').matchAll(UNIT)) {
    if (unit === ' ' || unit === '-') {
      if (parts[parts.length - 1]?.kind === 'letter') parts.push({ kind: 'separator', char: unit });
    } else {
      parts.push({ kind: 'letter', letter: unit, slot: letters.length });
      letters.push(unit);
    }
  }
  while (parts[parts.length - 1]?.kind === 'separator') parts.pop();
  return { text: joinParts(parts), parts, letters };
}

/**
 * Keeps a word within `MAX_LETTERS` by dropping whole parts from the end, so
 * `ANA-MARIA POPESCU` plays as `ANA-MARIA`. A first part that is longer on its own is kept
 * whole: the blade then shrinks its slots to fit.
 */
export function fitWord(text: string): string {
  const { parts } = splitWord(text);
  let end = 0;
  let letters = 0;
  for (let i = 0; i < parts.length; i++) {
    if (parts[i]?.kind !== 'letter') continue;
    letters++;
    if (parts[i + 1]?.kind === 'letter') continue;
    // parts[i] ends a part of the word.
    if (letters > MAX_LETTERS && end > 0) break;
    end = i + 1;
  }
  return joinParts(parts.slice(0, end));
}

/** The words the game plays with when no name is set. */
export const FALLBACK_WORDS: readonly string[] = ['MAMA', 'TATA', 'ANA'].map(normalizeName);

/** How many words make a round. */
export const WORDS_PER_ROUND = 3;

export interface WordChoice {
  words: string[];
  /** No name is set: show the grown-up hint and play with the fallback words. */
  noName: boolean;
}

/**
 * Picks a round's words: his name first, then the profile's other words at random. With no
 * name, MAMA, TATA and ANA in a random order. When the profile has too few other words, MAMA
 * and TATA (then ANA) fill in, with no word twice in a round.
 */
export function chooseWords(
  profile: { childName: string; words: readonly string[] },
  rng: Rng,
): WordChoice {
  const name = fitWord(normalizeName(profile.childName));
  if (!name) return { words: shuffle(FALLBACK_WORDS, rng), noName: true };
  const words = [name];
  const add = (list: readonly string[]) => {
    for (const raw of list) {
      const word = fitWord(normalizeName(raw));
      if (word && !words.includes(word) && words.length < WORDS_PER_ROUND) words.push(word);
    }
  };
  add(shuffle(profile.words, rng));
  add(shuffle(FALLBACK_WORDS.slice(0, 2), rng));
  add(FALLBACK_WORDS.slice(2));
  return { words, noName: false };
}

/** Letters a 4-year-old might mix up (README → Levels, level 4). */
export const LOOK_ALIKES: readonly (readonly string[])[] = [
  ['S', 'Ș'],
  ['A', 'Ă', 'Â'],
  ['I', 'Î'],
  ['T', 'Ț'],
  ['E', 'F'],
  ['O', 'Q'],
  ['M', 'N'],
];

/** Plain, common upper-case letters, for clearly different extra stones. */
const PLAIN = [...'ABCDEFGHIJKLMNOPRSTUVXZ'];
/** Every letter of the Romanian alphabet. */
const ROMANIAN = [...'AĂÂBCDEFGHIÎJKLMNOPQRSȘTȚUVWXYZ'];

/** The letters that look like `letter`, not counting itself. */
export function lookAlikesOf(letter: string): string[] {
  return LOOK_ALIKES.filter((group) => group.includes(letter))
    .flat()
    .filter((other) => other !== letter);
}

export type ExtraKind = 'different' | 'lookAlike' | 'any';

/**
 * Extra letters for a word's stones, none of them in the word:
 *
 * - `different`: plain letters that look like none of the word's letters;
 * - `lookAlike`: up to two look-alikes of the word's letters (Ă for A, Ș for S…), the rest
 *   clearly different;
 * - `any`: any other letter of the Romanian alphabet.
 */
export function pickExtras(
  letters: readonly string[],
  count: number,
  kind: ExtraKind,
  rng: Rng,
): string[] {
  if (count <= 0) return [];
  const inWord = new Set(letters);
  if (kind === 'any') {
    return shuffle(
      ROMANIAN.filter((l) => !inWord.has(l)),
      rng,
    ).slice(0, count);
  }
  const similar = [...new Set(letters.flatMap(lookAlikesOf))].filter((l) => !inWord.has(l));
  const different = PLAIN.filter((l) => !inWord.has(l) && !similar.includes(l));
  const chosen = kind === 'lookAlike' ? shuffle(similar, rng).slice(0, 2) : [];
  const rest = shuffle(different, rng).slice(0, count - chosen.length);
  return shuffle([...chosen, ...rest], rng);
}
