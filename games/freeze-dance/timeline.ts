import { randomInt, shuffle, type Rng } from '@kit';
import { STOP_SECONDS } from './sequencer';
import { barSeconds, CALM_LOOP, LOOPS, type Loop } from './loops';

export const GAME_ID = 'freeze-dance';

/** Parent-facing level names, easiest first (`index.ts` lists them). */
export const LEVELS = ['Classic freeze', 'Copy the pose', 'Slow and fast'] as const;

/** The six freeze poses, each easy to copy and clear as a silhouette. */
export const POSE_IDS = ['arms-up', 'star', 'one-leg', 'crouch', 'flex', 'statue'] as const;
export type PoseId = (typeof POSE_IDS)[number];

/** Slow and fast (level 3): each dance stretch is one or the other. */
export type Tempo = 'slow' | 'fast';

/** The cool-down's steps: a stretch, breaths in and out, then a rest while the music fades. */
export type Breath = 'stretch' | 'in' | 'out' | 'rest';

/** Every duration of a round, in seconds. */
export interface Timing {
  /** Dancing before each freeze: a random time in this range. */
  dance: readonly [number, number];
  /** How long each freeze lasts: a random time in this range. */
  freeze: readonly [number, number];
  /** Freezes in a round. */
  freezes: readonly [number, number];
  /** The ice cracking, before the music comes back. */
  thaw: number;
  stretch: number;
  breathIn: number;
  breathOut: number;
  breaths: number;
  /** The last notes of the cool-down fading away. */
  rest: number;
  /** From the tap on the lightning button to the first beat. */
  leadIn: number;
}

/** One bar of the cool-down music: each breath in or out lasts one. */
const CALM_BAR = barSeconds(CALM_LOOP);

export const TIMING: Timing = {
  dance: [6, 15],
  freeze: [3, 6],
  freezes: [6, 8],
  thaw: 0.9,
  stretch: CALM_BAR,
  breathIn: CALM_BAR,
  breathOut: CALM_BAR,
  breaths: 3,
  rest: CALM_BAR,
  leadIn: 0.6,
};

/** The `fast` URL parameter, for tests: the same round, about ten times quicker. */
export const FAST_TIMING: Timing = {
  dance: [0.6, 1.5],
  freeze: [0.3, 0.6],
  freezes: [6, 8],
  thaw: 0.25,
  stretch: 0.4,
  breathIn: 0.3,
  breathOut: 0.3,
  breaths: 3,
  rest: 0.3,
  leadIn: 0.25,
};

export type Segment =
  | {
      kind: 'dance';
      start: number;
      end: number;
      /** Which dance stretch, from 0. */
      dance: number;
      loop: string;
      /** Slow and fast only. */
      tempo: Tempo | null;
    }
  | {
      kind: 'freeze' | 'thaw';
      start: number;
      end: number;
      /** Which freeze, from 1. */
      freeze: number;
      pose: PoseId;
    }
  | {
      kind: 'cooldown';
      start: number;
      end: number;
      breath: Breath;
      /** Which breath, from 1 (0 for the stretch and the rest). */
      count: number;
    };

/** A stretch of music on the round's clock. */
export interface MusicStretch {
  loop: string;
  start: number;
  /** No notes from here on. */
  end: number;
  /** Seconds the sound takes to ramp down at the end: about 20 ms when it's a freeze. */
  fade: number;
  /** The loop's bar it starts on: after a freeze the music picks up on the next bar. */
  bar: number;
}

export interface Plan {
  level: number;
  freezes: number;
  segments: readonly Segment[];
  music: readonly MusicStretch[];
  /** When the round is over and it's time for the end-of-round screen. */
  end: number;
}

/** A random time in a range. */
function between([min, max]: readonly [number, number], rng: Rng): number {
  return min + rng() * (max - min);
}

/**
 * `count` poses: every pose once in a shuffled order, then again in a new order, never the
 * same pose twice in a row.
 */
export function posesFor(count: number, rng: Rng): PoseId[] {
  const poses: PoseId[] = [];
  while (poses.length < count) {
    const bag = shuffle(POSE_IDS, rng);
    if (bag[0] === poses[poses.length - 1]) [bag[0], bag[1]] = [bag[1] as PoseId, bag[0] as PoseId];
    poses.push(...bag);
  }
  return poses.slice(0, count);
}

/** Picks a loop for each dance stretch: never the same twice in a row. */
export function loopsFor(
  level: number,
  count: number,
  rng: Rng,
): { loop: Loop; tempo: Tempo | null }[] {
  const picks: { loop: Loop; tempo: Tempo | null }[] = [];
  const firstTempo: Tempo = rng() < 0.5 ? 'slow' : 'fast';
  for (let i = 0; i < count; i++) {
    const tempo: Tempo | null =
      level >= 3 ? (i % 2 === 0 ? firstTempo : firstTempo === 'slow' ? 'fast' : 'slow') : null;
    const lastSameFeel = picks.findLast((p) => tempo === null || p.tempo === tempo)?.loop;
    const previous = picks[picks.length - 1]?.loop;
    const choices = LOOPS.filter(
      (loop) =>
        (tempo === null || loop.feel === tempo) && loop !== previous && loop !== lastSameFeel,
    );
    const loop = choices[Math.floor(rng() * choices.length)] ?? LOOPS[0];
    if (!loop) throw new Error('No loops');
    picks.push({ loop, tempo });
  }
  return picks;
}

/**
 * Plans a whole round: 6–8 freezes, each after a random 6–15 s of dancing and lasting
 * 3–6 s, then the cool-down. One generator per round, so a seeded round is the same every time.
 */
export function planRound(level: number, rng: Rng, timing: Timing = TIMING): Plan {
  const freezes = randomInt(timing.freezes[0], timing.freezes[1], rng);
  const loops = loopsFor(level, freezes, rng);
  const poses = posesFor(freezes, rng);
  const segments: Segment[] = [];
  const music: MusicStretch[] = [];
  const nextBar = new Map<string, number>();
  let t = 0;

  for (let i = 0; i < freezes; i++) {
    const { loop, tempo } = loops[i] ?? { loop: CALM_LOOP, tempo: null };
    const pose = poses[i] ?? 'star';
    const dance = between(timing.dance, rng);
    const freeze = between(timing.freeze, rng);
    const bar = nextBar.get(loop.id) ?? 0;
    segments.push({ kind: 'dance', start: t, end: t + dance, dance: i, loop: loop.id, tempo });
    music.push({ loop: loop.id, start: t, end: t + dance, fade: STOP_SECONDS, bar });
    // The bar the freeze cut off counts as played: the next stretch starts on the bar after.
    nextBar.set(loop.id, (bar + Math.ceil(dance / barSeconds(loop))) % loop.bars);
    t += dance;
    segments.push({ kind: 'freeze', start: t, end: t + freeze, freeze: i + 1, pose });
    t += freeze;
    segments.push({ kind: 'thaw', start: t, end: t + timing.thaw, freeze: i + 1, pose });
    t += timing.thaw;
  }

  const cooldown = t;
  const step = (breath: Breath, count: number, seconds: number) => {
    segments.push({ kind: 'cooldown', start: t, end: t + seconds, breath, count });
    t += seconds;
  };
  step('stretch', 0, timing.stretch);
  for (let n = 1; n <= timing.breaths; n++) {
    step('in', n, timing.breathIn);
    step('out', n, timing.breathOut);
  }
  // The music stops before the rest and rings out over it.
  music.push({ loop: CALM_LOOP.id, start: cooldown, end: t, fade: timing.rest, bar: 0 });
  step('rest', 0, timing.rest);

  return { level, freezes, segments, music, end: t };
}

/**
 * The segment at `t` seconds into the round: -1 before it starts, `segments.length` once the
 * round is over.
 */
export function segmentIndexAt(plan: Plan, t: number): number {
  if (t < 0) return -1;
  const index = plan.segments.findIndex((segment) => t < segment.end);
  return index === -1 ? plan.segments.length : index;
}

/**
 * Where a round paused at `t` carries on: a dance starts over, a freeze goes on to the dance
 * after it (the freeze already happened), and the cool-down starts over.
 */
export function resumePoint(plan: Plan, t: number): number {
  const index = segmentIndexAt(plan, t);
  const segment = plan.segments[index];
  if (index < 0) return 0;
  if (!segment) return plan.end;
  if (segment.kind === 'dance') return segment.start;
  if (segment.kind === 'cooldown') {
    return plan.segments.find((s) => s.kind === 'cooldown')?.start ?? segment.start;
  }
  const next = plan.segments[index + (segment.kind === 'freeze' ? 2 : 1)];
  return next?.start ?? plan.end;
}

/** What the screen shows: one of these per segment. */
export interface View {
  phase: 'intro' | 'dance' | 'freeze' | 'thaw' | 'cooldown' | 'done';
  /** The segment's index; -1 for the intro. */
  segment: number;
  /** Seconds the segment lasts (the breath circle grows over a breath in). */
  seconds: number;
  /** The dance stretch playing or coming next, from 0. */
  dance: number;
  /** Freezes so far: the number of the freeze showing or the last one. */
  freeze: number;
  pose: PoseId | null;
  /** The loop dancing to, or the next one. */
  loop: string;
  /** Slow and fast: the tempo of the stretch playing or coming next. */
  tempo: Tempo | null;
  breath: Breath | null;
  /** Which breath, from 1. */
  breaths: number;
}

/** What shows during segment `index` (-1 is the intro before the first beat). */
export function viewAt(plan: Plan, index: number): View {
  const { segments } = plan;
  const segment = segments[index];
  // The dance playing now, or the next one (the cue for Slow and fast shows it coming).
  const upcoming = segments.slice(Math.max(0, index)).find((s) => s.kind === 'dance');
  const lastDance = segments.filter((s) => s.kind === 'dance').length - 1;
  const base: View = {
    phase: 'intro',
    segment: index,
    seconds: 0,
    dance: upcoming?.kind === 'dance' ? upcoming.dance : Math.max(0, lastDance),
    freeze: segments.slice(0, Math.max(0, index + 1)).filter((s) => s.kind === 'freeze').length,
    pose: null,
    loop: upcoming?.kind === 'dance' ? upcoming.loop : CALM_LOOP.id,
    tempo: upcoming?.kind === 'dance' ? upcoming.tempo : null,
    breath: null,
    breaths: 0,
  };
  if (index < 0) return base;
  if (!segment) return { ...base, phase: 'done', segment: segments.length };
  const seconds = segment.end - segment.start;
  switch (segment.kind) {
    case 'dance':
      return { ...base, phase: 'dance', seconds };
    case 'freeze':
    case 'thaw':
      return { ...base, phase: segment.kind, seconds, pose: segment.pose };
    case 'cooldown':
      return {
        ...base,
        phase: 'cooldown',
        seconds,
        breath: segment.breath,
        breaths: segment.count,
      };
  }
}
