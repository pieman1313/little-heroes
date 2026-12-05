import { describe, expect, it } from 'vitest';
import {
  barSeconds,
  CALM_LOOP,
  compileLoop,
  findLoop,
  LOOPS,
  PENTATONIC,
  pentatonicSemitones,
  type Loop,
} from './loops';
import { barAt, notesBetween, Sequencer, STOP_SECONDS, type TimedNote } from './sequencer';
import { asContext, asNode, FakeContext, FakeGain, type FakeNode } from './testing';

const ALL_LOOPS = [...LOOPS, CALM_LOOP];

function loop(id: string): Loop {
  const found = findLoop(id);
  if (!found) throw new Error(`No loop ${id}`);
  return found;
}

/** Every note of a run in `[from, to)`, gathered in windows of `step` seconds. */
function inWindows(l: Loop, anchor: number, bar: number, from: number, to: number, step: number) {
  const compiled = compileLoop(l);
  const notes: TimedNote[] = [];
  for (let t = from; t < to; t += step) {
    notes.push(...notesBetween(compiled, { anchor, bar }, t, Math.min(t + step, to)));
  }
  return notes;
}

const key = (note: TimedNote) => `${note.track}@${note.time.toFixed(6)}:${note.midi ?? ''}`;

describe('the loops', () => {
  it('has at least four dance loops at about 100, 120 and 140 BPM', () => {
    expect(LOOPS.length).toBeGreaterThanOrEqual(4);
    const tempos = new Set(LOOPS.map((l) => l.bpm));
    for (const bpm of [100, 120, 140]) {
      expect([...tempos].some((t) => Math.abs(t - bpm) <= 5)).toBe(true);
    }
    expect(new Set(LOOPS.map((l) => l.id)).size).toBe(LOOPS.length);
  });

  it('gives Slow and fast at least two slow and two fast loops', () => {
    const slow = LOOPS.filter((l) => l.feel === 'slow');
    const fast = LOOPS.filter((l) => l.feel === 'fast');
    expect(slow.length).toBeGreaterThanOrEqual(2);
    expect(fast.length).toBeGreaterThanOrEqual(2);
    for (const l of slow) expect(l.bpm).toBeLessThanOrEqual(105);
    for (const l of fast) expect(l.bpm).toBeGreaterThanOrEqual(135);
  });

  it.each(LOOPS.map((l) => [l.id, l] as const))(
    '%s has kick, snare, hi-hat, bass and melody',
    (_id, l) => {
      const compiled = compileLoop(l);
      const tracks = new Set(compiled.byStep.flat().map((note) => note.track));
      expect([...tracks].sort()).toEqual(['bass', 'hat', 'kick', 'lead', 'snare']);
    },
  );

  it.each(ALL_LOOPS.map((l) => [l.id, l] as const))(
    '%s plays its bass and melody on one major pentatonic scale',
    (_id, l) => {
      const root = (l.bass?.base ?? 0) % 12;
      expect((l.lead?.base ?? 0) % 12).toBe(root);
      const scale = PENTATONIC.map((semitones) => (root + semitones) % 12);
      const pitched = compileLoop(l)
        .byStep.flat()
        .filter((note) => note.midi !== undefined);
      expect(pitched.length).toBeGreaterThan(0);
      for (const note of pitched) expect(scale).toContain((note.midi ?? 0) % 12);
    },
  );

  it('the cool-down music is slow and soft, with no snare or hi-hat', () => {
    expect(CALM_LOOP.bpm).toBeLessThan(90);
    expect(CALM_LOOP.soft).toBe(true);
    const tracks = new Set(
      compileLoop(CALM_LOOP)
        .byStep.flat()
        .map((note) => note.track),
    );
    expect(tracks.has('snare')).toBe(false);
    expect(tracks.has('hat')).toBe(false);
  });

  it('reads pattern steps up the pentatonic scale', () => {
    expect(['0', '1', '2', '3', '4', '5', '9', 'a'].map(pentatonicSemitones)).toEqual([
      0, 2, 4, 7, 9, 12, 21, 24,
    ]);
    expect(pentatonicSemitones('.')).toBeNull();
    expect(pentatonicSemitones('-')).toBeNull();
  });

  it('holds a note for every "-" after it', () => {
    const compiled = compileLoop({
      id: 'test',
      bpm: 120,
      feel: 'mid',
      bars: 1,
      level: 1,
      lead: { base: 60, pattern: '0---2-..4.......' },
    });
    const notes = compiled.byStep.flat();
    expect(notes.map((n) => [n.step, n.length, n.midi])).toEqual([
      [0, 4, 60],
      [4, 2, 64],
      [8, 1, 69],
    ]);
  });

  it('refuses a pattern that does not fill whole bars of its loop', () => {
    expect(() =>
      compileLoop({ id: 'bad', bpm: 120, feel: 'mid', bars: 2, level: 1, kick: 'x...x...' }),
    ).toThrow();
    expect(() =>
      compileLoop({
        id: 'bad',
        bpm: 120,
        feel: 'mid',
        bars: 1,
        level: 1,
        kick: 'x...?...........',
      }),
    ).toThrow();
  });
});

describe('scheduling notes', () => {
  it('puts each step on the beat grid: four kicks a bar at 120 BPM', () => {
    const kicks = inWindows(loop('bounce'), 10, 0, 10, 12, 2).filter((n) => n.track === 'kick');
    expect(kicks.map((n) => n.time)).toEqual([10, 10.5, 11, 11.5]);
  });

  it('starts a restart on the bar it is given', () => {
    const l = loop('bounce');
    const compiled = compileLoop(l);
    const fromBar2 = notesBetween(compiled, { anchor: 0, bar: 2 }, 0, barSeconds(l));
    const bar2 = notesBetween(
      compiled,
      { anchor: 0, bar: 0 },
      2 * barSeconds(l),
      3 * barSeconds(l),
    );
    expect(fromBar2.map((n) => [n.track, n.midi, n.step])).toEqual(
      bar2.map((n) => [n.track, n.midi, n.step]),
    );
  });

  it('knows which bar plays when, counting on from the first', () => {
    const compiled = compileLoop(loop('bounce'));
    const run = { anchor: 5, bar: 3 };
    expect(barAt(compiled, run, 5)).toBe(3);
    expect(barAt(compiled, run, 6.99)).toBe(3);
    expect(barAt(compiled, run, 7)).toBe(0);
    expect(barAt(compiled, run, 9.5)).toBe(1);
  });

  it.each(ALL_LOOPS.map((l) => [l.id, l] as const))(
    '%s: small scheduling windows give every note exactly once',
    (_id, l) => {
      const span = barSeconds(l) * l.bars * 2.5;
      const once = inWindows(l, 3, 1, 3, 3 + span, span).map(key);
      for (const step of [0.025, 0.07, 0.1234]) {
        expect(inWindows(l, 3, 1, 3, 3 + span, step).map(key)).toEqual(once);
      }
      expect(new Set(once).size).toBe(once.length);
    },
  );

  it('delays the off-beat eighths of a shuffle', () => {
    const l = loop('skip');
    const hats = inWindows(l, 0, 0, 0, barSeconds(l), 1).filter((n) => n.track === 'hat');
    const step = 60 / l.bpm / 4;
    expect(hats.map((n) => n.time / step)).toEqual([
      0,
      2 + (l.swing ?? 0),
      4,
      6 + (l.swing ?? 0),
      8,
      10 + (l.swing ?? 0),
      12,
      14 + (l.swing ?? 0),
    ]);
  });
});

describe('the sequencer on an audio context', () => {
  function setup() {
    const ctx = new FakeContext();
    const music = new FakeGain();
    const sequencer = new Sequencer(asContext(ctx), asNode(music));
    /** Moves the clock on in small steps, scheduling ahead as the game does. */
    const runTo = (time: number, lookahead = 0.15) => {
      while (ctx.currentTime < time) {
        ctx.currentTime = Math.min(time, ctx.currentTime + 0.025);
        sequencer.pump(ctx.currentTime + lookahead);
      }
    };
    /** The gain node of each run, newest last. */
    const buses = () => ctx.gains.filter((gain) => gain.connections.includes(music));
    return { ctx, music, sequencer, runTo, buses };
  }

  it('plays from the start time to the stop time, and nothing after it', () => {
    const { ctx, music, sequencer, runTo, buses } = setup();
    ctx.currentTime = 9.9;
    sequencer.play(loop('bounce'), { at: 10, until: 17.3 });
    runTo(20);
    const starts = ctx.sources.map((source) => source.startedAt ?? -1);
    expect(starts.length).toBeGreaterThan(30);
    expect(Math.min(...starts)).toBeGreaterThanOrEqual(10);
    expect(Math.max(...starts)).toBeLessThan(17.3);
    for (const source of ctx.sources) expect((source as FakeNode).reaches(music)).toBe(true);
    // Notes never ring on past the stop.
    expect(buses()).toHaveLength(1);
  });

  it('stops by ramping its own gain to 0 in about 20 ms at the stop time', () => {
    const { ctx, sequencer, runTo, buses } = setup();
    const l = loop('zoom');
    sequencer.play(l, { at: 1, until: 9.37 });
    runTo(10);
    const events = buses()[0]?.gain.events ?? [];
    expect(events).toContainEqual({ type: 'set', value: l.level, time: 9.37 });
    expect(events).toContainEqual({ type: 'linear', value: 0, time: 9.37 + STOP_SECONDS });
    expect(STOP_SECONDS).toBeLessThanOrEqual(0.025);
    expect(ctx.sources.every((s) => (s.startedAt ?? 0) < 9.37)).toBe(true);
  });

  it('only schedules a little ahead of the clock', () => {
    const { ctx, sequencer } = setup();
    sequencer.play(loop('bounce'), { at: 0, until: 60 });
    sequencer.pump(0.1);
    expect(ctx.sources.length).toBeGreaterThan(0);
    expect(ctx.sources.every((s) => (s.startedAt ?? 0) < 0.1)).toBe(true);
    const scheduled = ctx.sources.length;
    sequencer.pump(0.1);
    expect(ctx.sources).toHaveLength(scheduled);
  });

  it('skips the notes it is too late for after a hiccup, instead of playing them at once', () => {
    const { ctx, sequencer } = setup();
    sequencer.play(loop('zoom'), { at: 0, until: 60 });
    sequencer.pump(0.15);
    const before = ctx.sources.length;
    // The page was busy for two seconds.
    ctx.currentTime = 2;
    sequencer.pump(2.15);
    const late = ctx.sources.slice(before);
    expect(late.length).toBeGreaterThan(0);
    for (const source of late) expect(source.startedAt).toBeGreaterThanOrEqual(1.97);
  });

  it('stops early at once, and schedules nothing more until it plays again', () => {
    const { ctx, sequencer, runTo, buses } = setup();
    sequencer.play(loop('bounce'), { at: 0, until: 60 });
    runTo(5.01);
    sequencer.stop();
    const bus = buses()[0];
    expect(bus?.gain.events).toContainEqual({ type: 'cancel', value: 0, time: 5.01 });
    expect(bus?.gain.events).toContainEqual({
      type: 'linear',
      value: 0,
      time: 5.01 + STOP_SECONDS,
    });
    const scheduled = ctx.sources.length;
    runTo(8);
    expect(ctx.sources).toHaveLength(scheduled);
    expect(sequencer.playing).toBe(false);

    sequencer.play(loop('rocket'), { at: 9, until: 12 });
    runTo(13);
    expect(ctx.sources.length).toBeGreaterThan(scheduled);
    expect(buses()).toHaveLength(2);
  });

  it('a new run stops the one before it where it starts', () => {
    const { ctx, sequencer, runTo, buses } = setup();
    sequencer.play(loop('bounce'), { at: 0, until: 60 });
    runTo(1);
    sequencer.play(loop('stroll'), { at: 1.5, until: 4 });
    runTo(5);
    const [first, second] = buses();
    expect(first?.gain.events).toContainEqual({
      type: 'linear',
      value: 0,
      time: 1.5 + STOP_SECONDS,
    });
    const fromFirst = ctx.sources.filter((s) => first && s.reaches(first));
    const fromSecond = ctx.sources.filter((s) => second && s.reaches(second));
    expect(fromFirst.every((s) => (s.startedAt ?? 0) < 1.5)).toBe(true);
    expect(fromSecond.every((s) => (s.startedAt ?? 0) >= 1.5)).toBe(true);
  });

  it('lets go of a run once it has gone quiet', () => {
    const { sequencer, runTo, buses } = setup();
    sequencer.play(loop('wobble'), { at: 0, until: 2 });
    runTo(1);
    expect(buses()[0]?.disconnected).toBe(false);
    sequencer.play(loop('wobble'), { at: 6, until: 8 });
    runTo(5);
    expect(buses()[0]?.disconnected).toBe(true);
  });

  it('keeps every sound soft enough to leave room under the limiter', () => {
    const { ctx, sequencer, runTo } = setup();
    for (const [i, l] of ALL_LOOPS.entries()) {
      sequencer.play(l, { at: i * 20, until: i * 20 + 15 });
      runTo(i * 20 + 16);
    }
    const peaks = ctx.gains
      .flatMap((gain) => gain.gain.events)
      .filter((event) => event.type === 'exp')
      .map((event) => event.value);
    expect(Math.max(...peaks)).toBeLessThanOrEqual(1);
  });
});
