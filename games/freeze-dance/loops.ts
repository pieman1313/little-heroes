/**
 * The music: original loops for a small step sequencer, written as patterns of sixteenth-note
 * steps. Drums are kick, snare and hi-hat; the bass and the melody play a major pentatonic
 * scale, so every note fits with every other.
 *
 * Patterns are 16 characters per bar (spaces between bars are only for reading):
 * - drums: `X` accent, `x` hit, `o` soft hit, `O` open hi-hat, `.` rest;
 * - bass and lead: `0`–`9`, then `a`–`e`, are steps up the major pentatonic scale from the
 *   track's `base` note (`0` the root, `5` the root an octave up), `-` holds the note
 *   before it one more step, `.` is a rest.
 *
 * A pattern shorter than its loop repeats to fill it.
 */

export type TrackName = 'kick' | 'snare' | 'hat' | 'bass' | 'lead';

/** How a loop feels: Slow and fast (level 3) switches between `slow` and `fast` ones. */
export type Feel = 'slow' | 'mid' | 'fast';

export interface PitchedTrack {
  /** MIDI note of the scale's root for this track. */
  base: number;
  pattern: string;
}

export interface Loop {
  id: string;
  bpm: number;
  feel: Feel | 'calm';
  /** Bars in one pass. */
  bars: number;
  /** Delays the off-beat eighths by this fraction of a step, for a shuffle. */
  swing?: number;
  /** Softer instruments (the cool-down). */
  soft?: boolean;
  /** Overall level of the loop, 0–1. */
  level: number;
  kick?: string;
  snare?: string;
  hat?: string;
  bass?: PitchedTrack;
  lead?: PitchedTrack;
}

export const STEPS_PER_BAR = 16;

/** Semitones of the major pentatonic scale above its root. */
export const PENTATONIC = [0, 2, 4, 7, 9] as const;

/** The dance loops. Each dance stretch picks one. */
export const LOOPS: readonly Loop[] = [
  {
    // Four on the floor with a bouncing octave bass. C major.
    id: 'bounce',
    bpm: 120,
    feel: 'mid',
    bars: 4,
    level: 0.85,
    kick: 'X...x...X...x...',
    snare: '....X.......X...',
    hat: 'o.x.o.x.o.x.o.xo',
    bass: {
      base: 36,
      pattern: '0.5.0.5.0.5.0.5. 0.5.0.5.0.5.0.5. 4.9.4.9.4.9.4.9. 3.8.3.8.3.8.3.8.',
    },
    lead: {
      base: 72,
      pattern: '3.3.4.3.2...0... 1.2.3.2.1------- 4.4.5.4.3...2... 1.2.1.0.1-------',
    },
  },
  {
    // A skipping shuffle with a walking bass. F major.
    id: 'skip',
    bpm: 120,
    feel: 'mid',
    bars: 2,
    swing: 0.34,
    level: 0.85,
    kick: 'X.....x...X.....',
    snare: '....X.......X...',
    hat: 'x.o.x.o.x.o.x.o.',
    bass: { base: 41, pattern: '0--.2--.3--.4--. 5--.4--.3--.2--.' },
    lead: { base: 65, pattern: '5...4.3.2...3... 4.3.2.1.0-------' },
  },
  {
    // A laid-back stroll with long notes. G major. Slow.
    id: 'stroll',
    bpm: 100,
    feel: 'slow',
    bars: 4,
    level: 0.85,
    kick: 'X......x..X.....',
    snare: '....X.......X...',
    hat: 'x.o.x.o.x.o.x.oo',
    bass: { base: 43, pattern: '0-....0.3-..2-.. 4-....4.3-..1-..' },
    lead: {
      base: 67,
      pattern: '5---4-3-2---3--- 2---1-0-1------- 5---6-5-4---3--- 2-3-2-1-0-------',
    },
  },
  {
    // A lazy off-beat wobble. A major. Slow.
    id: 'wobble',
    bpm: 100,
    feel: 'slow',
    bars: 2,
    level: 0.85,
    kick: 'X.........x.....',
    snare: '........X.......',
    hat: '..x...x...x...x.',
    bass: { base: 45, pattern: '0---0-..3-..4-.. 3---3-..2-..1-..' },
    lead: { base: 69, pattern: '5.5.7.5-..4.3-.. 3.3.4.3-..2.0---' },
  },
  {
    // Racing sixteenths and a galloping bass. D major. Fast.
    id: 'zoom',
    bpm: 140,
    feel: 'fast',
    bars: 2,
    level: 0.8,
    kick: 'X...x...X...x...',
    snare: '....X.......X..o',
    hat: 'xoxoxoxoxoxoxoxo',
    bass: { base: 38, pattern: '0.00.00.0.00.00. 4.44.44.3.33.33.' },
    lead: { base: 74, pattern: '0.1.2.3.4.5.4.3. 5.5.6.5.4...3...' },
  },
  {
    // A hopping oom-pah with snare on every off-beat. E major. Fast.
    id: 'rocket',
    bpm: 140,
    feel: 'fast',
    bars: 2,
    level: 0.8,
    kick: 'X...x...X...x...',
    snare: '..x...x...x...X.',
    hat: 'x.x.x.x.x.x.x.x.',
    bass: { base: 40, pattern: '0...3...0...3... 4...3...1...3...' },
    lead: { base: 64, pattern: '5.5.5.3.4.4.4.2. 3.3.4.3.2.1.0...' },
  },
];

/** Slow, soft music for the cool-down: a heartbeat, long bass notes and a little lullaby. */
export const CALM_LOOP: Loop = {
  id: 'breeze',
  bpm: 72,
  feel: 'calm',
  bars: 4,
  soft: true,
  level: 0.8,
  kick: 'o.......o.......',
  bass: {
    base: 36,
    pattern: '0--------------- 4--------------- 3--------------- 0---------------',
  },
  lead: {
    base: 60,
    pattern: '5...3...2...3... 4...2...0...2... 3...1...6...3... 2...1...0-------',
  },
};

export function findLoop(id: string): Loop | undefined {
  return id === CALM_LOOP.id ? CALM_LOOP : LOOPS.find((loop) => loop.id === id);
}

/** Seconds in one bar of a loop. */
export function barSeconds(loop: Loop): number {
  return (60 / loop.bpm) * 4;
}

/** One note of a compiled loop. */
export interface StepNote {
  track: TrackName;
  /** Step within the loop where it starts. */
  step: number;
  /** Steps it lasts, held steps included. */
  length: number;
  /** 0–1. */
  velocity: number;
  /** MIDI note (bass and lead). */
  midi?: number;
  /** An open hi-hat rings longer. */
  open?: boolean;
}

export interface CompiledLoop {
  loop: Loop;
  /** Steps in one pass of the loop. */
  steps: number;
  stepSeconds: number;
  /** The notes that start on each step. */
  byStep: readonly (readonly StepNote[])[];
}

const DRUM_HITS: Record<string, { velocity: number; open?: boolean }> = {
  X: { velocity: 1 },
  x: { velocity: 0.78 },
  o: { velocity: 0.45 },
  O: { velocity: 0.7, open: true },
};

/** Semitones above the base for a pentatonic step character, or null if it isn't one. */
export function pentatonicSemitones(char: string): number | null {
  const index = parseInt(char, 15);
  if (Number.isNaN(index) || char.length !== 1) return null;
  return 12 * Math.floor(index / PENTATONIC.length) + (PENTATONIC[index % PENTATONIC.length] ?? 0);
}

/** A pattern without the spaces and bar lines that are only there for reading. */
function clean(pattern: string): string {
  return pattern.replace(/[\s|]/g, '');
}

function drumNotes(track: TrackName, pattern: string): StepNote[] {
  const notes: StepNote[] = [];
  [...clean(pattern)].forEach((char, step) => {
    const hit = DRUM_HITS[char];
    if (hit) notes.push({ track, step, length: 1, velocity: hit.velocity, open: hit.open });
    else if (char !== '.') throw new Error(`Unknown drum step "${char}" in ${track}`);
  });
  return notes;
}

function pitchedNotes(track: TrackName, { base, pattern }: PitchedTrack): StepNote[] {
  const notes: StepNote[] = [];
  let last: StepNote | undefined;
  [...clean(pattern)].forEach((char, step) => {
    if (char === '-') {
      if (!last) throw new Error(`A hold with no note before it in ${track}`);
      last.length += 1;
      return;
    }
    last = undefined;
    if (char === '.') return;
    const semitones = pentatonicSemitones(char);
    if (semitones === null) throw new Error(`Unknown note "${char}" in ${track}`);
    last = { track, step, length: 1, velocity: 0.85, midi: base + semitones };
    notes.push(last);
  });
  return notes;
}

/** Turns a loop's patterns into the notes that start on each of its steps. */
export function compileLoop(loop: Loop): CompiledLoop {
  const steps = loop.bars * STEPS_PER_BAR;
  const byStep: StepNote[][] = Array.from({ length: steps }, () => []);
  const tracks: [TrackName, StepNote[], number][] = [];
  for (const name of ['kick', 'snare', 'hat'] as const) {
    const pattern = loop[name];
    if (pattern) tracks.push([name, drumNotes(name, pattern), clean(pattern).length]);
  }
  for (const name of ['bass', 'lead'] as const) {
    const track = loop[name];
    if (track) tracks.push([name, pitchedNotes(name, track), clean(track.pattern).length]);
  }
  for (const [name, notes, length] of tracks) {
    if (length % STEPS_PER_BAR !== 0 || steps % length !== 0) {
      throw new Error(`${loop.id}: the ${name} pattern should fill whole bars of the loop`);
    }
    for (let offset = 0; offset < steps; offset += length) {
      for (const note of notes) {
        byStep[offset + note.step]?.push({ ...note, step: offset + note.step });
      }
    }
  }
  return { loop, steps, stepSeconds: 60 / loop.bpm / 4, byStep };
}
