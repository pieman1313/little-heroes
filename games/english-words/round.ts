// A round's ten calls and their cards: a pure function of the words' memory, the level, the
// word groups that are on, the family photos and a seeded random generator.
import { shuffle, type Rng } from '@kit';
import { lineId } from './lines';
import { boxOf, isDue, isMet, lastRoundOf, overdue, type WordStates } from './scheduler';
import {
  clashes,
  COLOR_THINGS,
  COUNT_THINGS,
  FAMILY_SLOTS,
  NUMBERS,
  THING_COLORS,
  WORDS,
  word,
  type FamilySlot,
  type Word,
} from './words';

export const CALLS_PER_ROUND = 10;
/** The first round meets this many words. */
export const FIRST_NEW_WORDS = 4;
/** Later rounds meet this many, while fewer than LEARNING_LIMIT words are in boxes 1–2. */
export const NEW_WORDS = 2;
export const LEARNING_LIMIT = 6;
/** Colors and things (level 4) and numbers and things (level 5) need this many met. */
export const MIN_MET_TO_COMBINE = 3;

/** Cards in a call at each level (1-based). */
export function cardCount(level: number): number {
  return level <= 1 ? 2 : level === 2 ? 3 : 4;
}

/** What a card shows. */
export type CardFace =
  /** A word's own picture; family words show photo number `photo` of their slot. */
  | { kind: 'word'; word: string; photo?: number }
  /** A thing in a color: the red car. */
  | { kind: 'colored'; thing: string; color: string }
  /** One to five of a thing, in a dice pattern: three ducks. */
  | { kind: 'count'; thing: string; number: string };

export interface Card {
  /** Unique in its call: the word ("cat"), "red-car" or "three-duck". Tests tap by it. */
  key: string;
  face: CardFace;
}

export type CallKind = 'word' | 'color' | 'count';

export interface Call {
  kind: CallKind;
  /** The word the call practices: the word itself, or the color, or the number. */
  word: string;
  /** A new word, met (shown big) just before this call, its first ask. */
  meet: boolean;
  cards: Card[];
  /** Which card is right. */
  target: number;
  /** What the hero says to ask: "Cat! … Cat." (level 1), "Where's the cat?" and so on. */
  ask: string[];
  /** The word on its own, calm: said after a find, and after two misses. */
  answer: string;
  /** Said after a find, before the answer. */
  praise: string;
}

export interface Round {
  /** Rounds count from 1. */
  number: number;
  level: number;
  /** Met this round, in order. */
  newWords: string[];
  calls: Call[];
}

export interface RoundInput {
  /** The words' memory before this round. */
  words: WordStates;
  /** This round's number: one more than the rounds played before. */
  round: number;
  /** 1–5. */
  level: number;
  /** Word groups the grown-up turned off. */
  groupsOff: readonly string[];
  /** How many photos each family slot has. */
  photos: Readonly<Partial<Record<FamilySlot, number>>>;
  rng: Rng;
}

const ORDER = new Map(WORDS.map((w, i) => [w.id, i]));
const byOrder = (a: string, b: string) => (ORDER.get(a) ?? 0) - (ORDER.get(b) ?? 0);

/** Distinct items, keeping the first of each. */
const unique = <T>(items: readonly T[]) => [...new Set(items)];

interface Plan {
  kind: CallKind;
  word: string;
  meet: boolean;
  /** The thing, for color and number calls. */
  thing?: string;
}

/** What every step of building a round needs to know. */
interface Context {
  words: WordStates;
  round: number;
  level: number;
  rng: Rng;
  usable: readonly Word[];
  isUsable: (id: string) => boolean;
  photoCount: (slot: FamilySlot) => number;
  metColors: readonly string[];
  metNumbers: readonly string[];
}

/** Builds a round: who's met, which words are asked in which order, and every call's cards. */
export function buildRound(input: RoundInput): Round {
  const { words, round, level, rng } = input;
  const photoCount = (slot: FamilySlot) => Math.max(0, Math.floor(input.photos[slot] ?? 0));
  const slotsWithPhotos = FAMILY_SLOTS.filter((slot) => photoCount(slot) > 0).length;
  let off = new Set(input.groupsOff);
  const usableIn = (groupsOff: Set<string>) => (w: Word) =>
    !groupsOff.has(w.group) && (w.picture.kind !== 'photo' || photoCount(w.picture.slot) > 0);
  // At least one group stays on; if storage says otherwise, use them all.
  if (!WORDS.some((w) => w.group !== 'family' && usableIn(off)(w))) off = new Set();
  const usable = WORDS.filter(usableIn(off));
  const usableIds = new Set(usable.map((w) => w.id));
  const met = usable.filter((w) => isMet(words, w.id)).map((w) => w.id);

  // 1. New words: 4 the first time, then 2 while fewer than 6 words are still being learned.
  const learning = met.filter((id) => boxOf(words, id) <= 2);
  let newCount =
    met.length === 0 ? FIRST_NEW_WORDS : learning.length < LEARNING_LIMIT ? NEW_WORDS : 0;
  newCount = Math.max(newCount, FIRST_NEW_WORDS - met.length);
  const newWords = usable
    .filter((w) => !isMet(words, w.id) && (w.group !== 'family' || slotsWithPhotos >= 2))
    .slice(0, newCount)
    .map((w) => w.id);

  const ctx: Context = {
    words,
    round,
    level,
    rng,
    usable,
    isUsable: (id) => usableIds.has(id),
    photoCount,
    metColors: off.has('colors') ? [] : THING_COLORS.filter((c) => isMet(words, c)),
    metNumbers: off.has('numbers') ? [] : NUMBERS.filter((n) => isMet(words, n)),
  };

  // 2. Levels 4 and 5: half the calls combine a color, then a number, with a thing.
  const newAsks = newWords.length * 2;
  const room = CALLS_PER_ROUND - newAsks;
  const countCalls = Math.min(
    room,
    level >= 5 && ctx.metNumbers.length >= MIN_MET_TO_COMBINE ? CALLS_PER_ROUND / 2 : 0,
  );
  const colorCalls = Math.min(
    room - countCalls,
    level >= 4 && ctx.metColors.length >= MIN_MET_TO_COMBINE
      ? Math.floor((CALLS_PER_ROUND - countCalls) / 2)
      : 0,
  );
  const reviewCount = CALLS_PER_ROUND - newAsks - countCalls - colorCalls;

  // 3. The words asked: due words first, then the met words asked longest ago.
  const due = met
    .filter((id) => isDue(words, id, round))
    .sort(
      (a, b) =>
        overdue(words, b, round) - overdue(words, a, round) ||
        boxOf(words, a) - boxOf(words, b) ||
        byOrder(a, b),
    );
  const reviews = due.slice(0, reviewCount);
  const asks = new Map<string, number>();
  const count = (id: string) => asks.set(id, (asks.get(id) ?? 0) + 1);
  for (const id of [...newWords, ...newWords, ...reviews]) count(id);
  const fillFrom = unique([...met, ...newWords]);
  const last = (id: string) => (newWords.includes(id) ? round : lastRoundOf(words, id));
  while (reviews.length < reviewCount && fillFrom.length > 0) {
    const next = fillFrom
      .slice()
      .sort(
        (a, b) =>
          (asks.get(a) ?? 0) - (asks.get(b) ?? 0) ||
          last(a) - last(b) ||
          boxOf(words, a) - boxOf(words, b) ||
          byOrder(a, b),
      )[0] as string;
    reviews.push(next);
    count(next);
  }

  // 4. In order: each new word's first ask straight after its meet, then the rest, mixed,
  // never the same word twice in a row.
  const head: Plan[] = newWords.map((id) => ({ kind: 'word', word: id, meet: true }));
  const rest: Plan[] = [
    ...[...newWords, ...reviews].map((id): Plan => ({ kind: 'word', word: id, meet: false })),
    ...planColors(colorCalls, ctx),
    ...planCounts(countCalls, ctx),
  ];
  const plans = [...head, ...arrange(rest, head.at(-1)?.word, rng)];

  // 5. Each call's cards and lines.
  const metNow = new Set(met);
  const places: number[] = [];
  let praise = '';
  const calls = plans.map((plan) => {
    if (plan.meet) metNow.add(plan.word);
    const call = makeCall(plan, ctx, metNow, places);
    places.push(call.target);
    const praises = lineId.praise.filter((id) => id !== praise);
    praise = praises[Math.floor(rng() * praises.length)] ?? lineId.praise[0] ?? '';
    return { ...call, praise };
  });

  return { number: round, level, newWords, calls };
}

/**
 * Mixes the calls so the same word never comes twice in a row (also right after `before`),
 * when that's possible at all.
 */
function arrange(plans: readonly Plan[], before: string | undefined, rng: Rng): Plan[] {
  let best: Plan[] = plans.slice();
  let bestRepeats = Infinity;
  for (let attempt = 0; attempt < 40 && bestRepeats > 0; attempt++) {
    const pool = shuffle(plans, rng);
    const out: Plan[] = [];
    let previous = before;
    while (pool.length > 0) {
      const i = Math.max(
        0,
        pool.findIndex((plan) => plan.word !== previous),
      );
      const [plan] = pool.splice(i, 1) as [Plan];
      out.push(plan);
      previous = plan.word;
    }
    const repeats = out.filter((plan, i) => plan.word === (i === 0 ? before : out[i - 1]?.word));
    if (repeats.length < bestRepeats) {
      best = out;
      bestRepeats = repeats.length;
    }
  }
  return best;
}

/** Most overdue first, then the lowest box, so the words that need it most come first. */
function byNeed(ids: readonly string[], ctx: Context): string[] {
  return ids
    .slice()
    .sort(
      (a, b) =>
        overdue(ctx.words, b, ctx.round) - overdue(ctx.words, a, ctx.round) ||
        boxOf(ctx.words, a) - boxOf(ctx.words, b) ||
        byOrder(a, b),
    );
}

/** Things for combined calls: met ones first, then ones from groups that are on, then any. */
function thingsFor(things: readonly string[], ctx: Context): string[] {
  const met = things.filter((id) => ctx.isUsable(id) && isMet(ctx.words, id));
  const on = things.filter((id) => ctx.isUsable(id) && !met.includes(id));
  const rest = things.filter((id) => !met.includes(id) && !on.includes(id));
  return [...shuffle(met, ctx.rng), ...shuffle(on, ctx.rng), ...shuffle(rest, ctx.rng)];
}

function planColors(count: number, ctx: Context): Plan[] {
  if (count === 0) return [];
  const colors = byNeed(ctx.metColors, ctx);
  const things = thingsFor(COLOR_THINGS, ctx);
  return Array.from({ length: count }, (_, i) => ({
    kind: 'color',
    word: colors[i % colors.length] as string,
    // Step through the things at a different pace, so no pair repeats.
    thing: things[(i + Math.floor(i / colors.length)) % things.length] as string,
    meet: false,
  }));
}

function planCounts(count: number, ctx: Context): Plan[] {
  if (count === 0) return [];
  const numbers = byNeed(ctx.metNumbers, ctx);
  const things = thingsFor(COUNT_THINGS, ctx);
  return Array.from({ length: count }, (_, i) => ({
    kind: 'count',
    word: numbers[i % numbers.length] as string,
    thing: things[(i + Math.floor(i / numbers.length)) % things.length] as string,
    meet: false,
  }));
}

/** Where the right card goes: anywhere, but never the same place three times in a row. */
function placeTarget(count: number, places: readonly number[], rng: Rng): number {
  const [a, b] = places.slice(-2);
  const options = Array.from({ length: count }, (_, i) => i).filter(
    (i) => !(places.length >= 2 && a === b && i === a),
  );
  return options[Math.floor(rng() * options.length)] ?? 0;
}

/** One of `options` not in `avoid` if there is one, else any of them. */
function prefer(options: readonly string[], avoid: readonly string[], rng: Rng): string {
  const fresh = options.filter((o) => !avoid.includes(o));
  const from = fresh.length > 0 ? fresh : options;
  return from[Math.floor(rng() * from.length)] as string;
}

function makeCall(
  plan: Plan,
  ctx: Context,
  met: ReadonlySet<string>,
  places: number[],
): Omit<Call, 'praise'> {
  const answer = lineId.calm(plan.word);
  if (plan.kind === 'color' && plan.thing) {
    const { word: color, thing } = plan;
    const fits = (c: string, used: readonly string[]) =>
      !used.includes(c) && !used.some((u) => clashes(u, c));
    const color2 = prefer(
      ctx.metColors.filter((c) => fits(c, [color])),
      [],
      ctx.rng,
    );
    const color3 = prefer(
      ctx.metColors.filter((c) => c !== color && !clashes(c, color) && !clashes(c, color2)),
      [color2],
      ctx.rng,
    );
    const thing2 = prefer(
      COLOR_THINGS.filter((t) => t !== thing),
      [],
      ctx.rng,
    );
    const thing3 = prefer(
      COLOR_THINGS.filter((t) => t !== thing),
      [thing2],
      ctx.rng,
    );
    const colored = (c: string, t: string): Card => ({
      key: `${c}-${t}`,
      face: { kind: 'colored', thing: t, color: c },
    });
    return place(
      colored(color, thing),
      [colored(color2, thing), colored(color, thing2), colored(color3, thing3)],
      {
        kind: 'color',
        word: color,
        meet: false,
        ask: [lineId.colorQuestion(color, thing)],
        answer,
      },
      ctx,
      places,
    );
  }
  if (plan.kind === 'count' && plan.thing) {
    const { word: number, thing } = plan;
    const number2 = prefer(
      ctx.metNumbers.filter((n) => n !== number),
      [],
      ctx.rng,
    );
    const number3 = prefer(
      ctx.metNumbers.filter((n) => n !== number),
      [number2],
      ctx.rng,
    );
    const thing2 = prefer(
      COUNT_THINGS.filter((t) => t !== thing && !clashes(t, thing)),
      [],
      ctx.rng,
    );
    const thing3 = prefer(
      COUNT_THINGS.filter((t) => t !== thing && !clashes(t, thing) && !clashes(t, thing2)),
      [thing2],
      ctx.rng,
    );
    const counted = (n: string, t: string): Card => ({
      key: `${n}-${t}`,
      face: { kind: 'count', thing: t, number: n },
    });
    return place(
      counted(number, thing),
      [counted(number, thing2), counted(number2, thing), counted(number3, thing3)],
      {
        kind: 'count',
        word: number,
        meet: false,
        ask: [lineId.countQuestion(number, thing)],
        answer,
      },
      ctx,
      places,
    );
  }
  const target = word(plan.word);
  const others = pickOthers(target, cardCount(ctx.level) - 1, ctx, met);
  const card = (w: Word): Card => {
    const photos = w.picture.kind === 'photo' ? ctx.photoCount(w.picture.slot) : 0;
    return {
      key: w.id,
      face:
        photos > 0
          ? { kind: 'word', word: w.id, photo: Math.floor(ctx.rng() * photos) }
          : { kind: 'word', word: w.id },
    };
  };
  return place(
    card(target),
    others.map(card),
    {
      kind: 'word',
      word: target.id,
      meet: plan.meet,
      ask:
        ctx.level <= 1
          ? [lineId.excited(target.id), lineId.calm(target.id)]
          : [lineId.question(target.id)],
      answer,
    },
    ctx,
    places,
  );
}

/** Shuffles the other cards and puts the right one in its place. */
function place(
  right: Card,
  others: Card[],
  call: Omit<Call, 'cards' | 'target' | 'praise'>,
  ctx: Context,
  places: readonly number[],
): Omit<Call, 'praise'> {
  const cards = shuffle(others, ctx.rng);
  const target = placeTarget(cards.length + 1, places, ctx.rng);
  cards.splice(target, 0, right);
  return { ...call, cards, target };
}

/**
 * The other cards of a word call: words of the same kind (things with things, colors with
 * colors, numbers with numbers, photos with photos), met ones first, never two that sound
 * alike or two colors that color-blind eyes mix up. From level 3, two of them share the
 * target's group once enough of it is met. Family calls fill up with things when there are
 * too few photos.
 */
function pickOthers(target: Word, n: number, ctx: Context, met: ReadonlySet<string>): Word[] {
  const chosen: Word[] = [];
  const fits = (w: Word) =>
    w.id !== target.id &&
    !chosen.includes(w) &&
    !clashes(w.id, target.id) &&
    !chosen.some((c) => clashes(c.id, w.id));
  const take = (from: readonly Word[], limit = n) => {
    for (const w of from) {
      if (chosen.length >= limit) break;
      if (fits(w)) chosen.push(w);
    }
  };
  const kind = target.picture.kind;
  const isMetNow = (w: Word) => met.has(w.id);
  const ofKind = (k: string) => ctx.usable.filter((w) => w.picture.kind === k);
  const metFirst = (from: readonly Word[]) => [
    ...shuffle(
      from.filter((w) => isMetNow(w)),
      ctx.rng,
    ),
    ...shuffle(
      from.filter((w) => !isMetNow(w)),
      ctx.rng,
    ),
  ];

  if (kind === 'art' && ctx.level >= 3) {
    const sameGroup = ofKind('art').filter((w) => w.group === target.group && isMetNow(w));
    if (sameGroup.filter(fits).length >= 2) take(shuffle(sameGroup, ctx.rng), 2);
  }
  take(metFirst(ofKind(kind)));
  if (kind === 'photo') take(metFirst(ofKind('art')));
  // Never short of cards, whatever the grown-up turned off.
  take(metFirst(ctx.usable));
  take(shuffle(WORDS, ctx.rng));
  return chosen;
}

/** Every line a round may say, to load its clips before it starts. */
export function roundLines(round: Round): string[] {
  const lines = new Set<string>([lineId.hello, lineId.look, lineId.bye, ...lineId.praise]);
  for (const call of round.calls) {
    for (const id of call.ask) lines.add(id);
    lines.add(call.answer);
    if (call.meet) lines.add(lineId.excited(call.word)).add(lineId.calm(call.word));
  }
  return [...lines];
}

/** The words found in a round, each once, in the order they were first found: the recap. */
export function recapWords(round: Round, found: number): string[] {
  return unique(round.calls.slice(0, found).map((call) => call.word));
}
