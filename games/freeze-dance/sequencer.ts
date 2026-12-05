import { compileLoop, type CompiledLoop, type Loop, type StepNote } from './loops';

/** How long the music takes to stop: quick enough to sound instant, slow enough not to click. */
export const STOP_SECONDS = 0.02;
/** Notes ring for this share of their length. */
const GATE = 0.92;
/** A note this late is skipped rather than played out of time. */
const LATE_SECONDS = 0.03;
const SILENT = 0.0001;

/** A note with its place on the audio clock. */
export interface TimedNote extends StepNote {
  /** When it starts, on the audio clock. */
  time: number;
  /** Seconds it sounds. */
  duration: number;
}

/** Where a run of a loop sits on the audio clock. */
export interface RunPosition {
  /** When the run's first step plays. */
  anchor: number;
  /** The loop's bar the run starts with: a restart picks up on the next bar. */
  bar: number;
}

/** When a step plays, with the shuffle's delay on the off-beat eighths. */
function stepTime(compiled: CompiledLoop, anchor: number, k: number, loopStep: number): number {
  const swing = loopStep % 4 === 2 ? (compiled.loop.swing ?? 0) : 0;
  return anchor + (k + swing) * compiled.stepSeconds;
}

/**
 * The notes of a run that start in `[from, to)`. Windows that follow each other give every
 * note exactly once, so the scheduler can call this every few milliseconds.
 */
export function notesBetween(
  compiled: CompiledLoop,
  { anchor, bar }: RunPosition,
  from: number,
  to: number,
): TimedNote[] {
  const { stepSeconds, steps, byStep } = compiled;
  const offset = bar * 16;
  const first = Math.max(0, Math.floor((from - anchor) / stepSeconds) - 1);
  const last = Math.ceil((to - anchor) / stepSeconds);
  const notes: TimedNote[] = [];
  for (let k = first; k <= last; k++) {
    const loopStep = (((offset + k) % steps) + steps) % steps;
    const time = stepTime(compiled, anchor, k, loopStep);
    if (time < from || time >= to) continue;
    for (const note of byStep[loopStep] ?? []) {
      notes.push({ ...note, time, duration: note.length * stepSeconds * GATE });
    }
  }
  return notes;
}

/** The loop's bar that plays at `time` in a run, counted on from the run's first bar. */
export function barAt(compiled: CompiledLoop, { anchor, bar }: RunPosition, time: number): number {
  const barSeconds = compiled.stepSeconds * 16;
  return (bar + Math.max(0, Math.floor((time - anchor) / barSeconds))) % compiled.loop.bars;
}

// ---- Instruments -----------------------------------------------------------------------

/** Frequency of a MIDI note. */
export function frequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

interface Voice {
  ctx: BaseAudioContext;
  out: AudioNode;
  noise: AudioBuffer;
  soft: boolean;
}

function envelope(
  ctx: BaseAudioContext,
  t: number,
  peak: number,
  attack: number,
  end: number,
): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(SILENT, t);
  gain.gain.exponentialRampToValueAtTime(Math.max(SILENT * 2, peak), t + attack);
  gain.gain.exponentialRampToValueAtTime(SILENT, Math.max(end, t + attack + 0.01));
  return gain;
}

function noiseBurst(
  v: Voice,
  t: number,
  o: { type: BiquadFilterType; freq: number; peak: number; decay: number },
): void {
  const source = v.ctx.createBufferSource();
  source.buffer = v.noise;
  const filter = v.ctx.createBiquadFilter();
  filter.type = o.type;
  filter.frequency.setValueAtTime(o.freq, t);
  const gain = envelope(v.ctx, t, o.peak, 0.002, t + o.decay);
  source.connect(filter).connect(gain).connect(v.out);
  source.start(t, (t * 7.31) % 0.5);
  source.stop(t + o.decay + 0.01);
}

function tone(
  v: Voice,
  t: number,
  o: { type: OscillatorType; freq: number; to?: number; peak: number; attack: number; end: number },
): OscillatorNode {
  const osc = v.ctx.createOscillator();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.freq, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + Math.min(0.15, o.end - t));
  const gain = envelope(v.ctx, t, o.peak, o.attack, o.end);
  osc.connect(gain).connect(v.out);
  osc.start(t);
  osc.stop(o.end + 0.01);
  return osc;
}

/** Plays one note: drums are oscillators and noise with envelopes, bass and lead are synths. */
function playNote(v: Voice, note: TimedNote): void {
  const t = note.time;
  const vel = note.velocity;
  switch (note.track) {
    case 'kick':
      // A falling thump, with a little click so small tablet speakers hear the beat.
      tone(v, t, {
        type: 'sine',
        freq: 160,
        to: 48,
        peak: (v.soft ? 0.5 : 0.95) * vel,
        attack: 0.004,
        end: t + 0.3,
      });
      if (!v.soft)
        noiseBurst(v, t, { type: 'highpass', freq: 3000, peak: 0.2 * vel, decay: 0.015 });
      return;
    case 'snare':
      noiseBurst(v, t, { type: 'highpass', freq: 1500, peak: 0.42 * vel, decay: 0.16 });
      tone(v, t, {
        type: 'triangle',
        freq: 220,
        to: 160,
        peak: 0.28 * vel,
        attack: 0.003,
        end: t + 0.1,
      });
      return;
    case 'hat':
      noiseBurst(v, t, {
        type: 'highpass',
        freq: 7200,
        peak: 0.16 * vel,
        decay: note.open ? 0.2 : 0.045,
      });
      return;
    case 'bass': {
      const attack = v.soft ? 0.12 : 0.01;
      const release = v.soft ? 0.3 : 0.06;
      const end = t + Math.max(attack + release, note.duration);
      const osc = v.ctx.createOscillator();
      osc.type = v.soft ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(frequency(note.midi ?? 36), t);
      const filter = v.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 2;
      filter.frequency.setValueAtTime(v.soft ? 500 : 1100, t);
      filter.frequency.exponentialRampToValueAtTime(v.soft ? 380 : 320, t + 0.18);
      const gain = v.ctx.createGain();
      const peak = (v.soft ? 0.3 : 0.34) * vel;
      gain.gain.setValueAtTime(SILENT, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + attack);
      gain.gain.setValueAtTime(peak, end - release);
      gain.gain.exponentialRampToValueAtTime(SILENT, end);
      osc.connect(filter).connect(gain).connect(v.out);
      osc.start(t);
      osc.stop(end + 0.01);
      return;
    }
    case 'lead': {
      const freq = frequency(note.midi ?? 72);
      if (v.soft) {
        // A soft bell: it rings on after the note, like a music box.
        const end = t + Math.max(1.2, note.duration);
        tone(v, t, { type: 'sine', freq, peak: 0.2 * vel, attack: 0.01, end });
        tone(v, t, { type: 'sine', freq: freq * 2, peak: 0.04 * vel, attack: 0.01, end: t + 0.5 });
        return;
      }
      const end = t + Math.max(0.15, note.duration);
      const osc = v.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      const filter = v.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, t);
      const gain = v.ctx.createGain();
      const peak = 0.11 * vel;
      gain.gain.setValueAtTime(SILENT, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(peak * 0.6, t + 0.1);
      gain.gain.setValueAtTime(peak * 0.6, end - 0.05);
      gain.gain.exponentialRampToValueAtTime(SILENT, end);
      osc.connect(filter).connect(gain).connect(v.out);
      osc.start(t);
      osc.stop(end + 0.01);
      return;
    }
  }
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // A fixed pattern is as good as random here, and keeps the drums the same every time.
    let seed = 12345;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 1103515245 + 12345) >>> 0;
      data[i] = seed / 2147483648 - 1;
    }
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

// ---- The sequencer ---------------------------------------------------------------------

export interface PlayOptions {
  /** When the first step plays, on the audio clock. */
  at: number;
  /** The loop's bar to start with. */
  bar?: number;
  /** When the music stops: no notes from here on, and the sound ramps down. */
  until: number;
  /** Seconds the ramp down takes. */
  fade?: number;
}

/** What the round needs from the music, so tests can stand in for it. */
export interface Music {
  play(loop: Loop, options: PlayOptions): void;
  /** Stops now (or at `at`), ramping down in about 20 ms. */
  stop(at?: number): void;
  /** Schedules the notes up to `horizon` on the audio clock. Call it every few ms. */
  pump(horizon: number): void;
  dispose(): void;
}

interface Run extends RunPosition {
  compiled: CompiledLoop;
  until: number;
  fade: number;
  /** Notes are scheduled up to here. */
  scheduled: number;
  bus: GainNode;
}

const compiledLoops = new WeakMap<Loop, CompiledLoop>();

function compiled(loop: Loop): CompiledLoop {
  let result = compiledLoops.get(loop);
  if (!result) {
    result = compileLoop(loop);
    compiledLoops.set(loop, result);
  }
  return result;
}

/**
 * A step sequencer on a Web Audio context. Each run of a loop gets its own gain node, so a
 * stop ramps only that run down, and notes already scheduled past the stop stay silent.
 */
export class Sequencer implements Music {
  private run: Run | null = null;
  private fading: Run[] = [];
  private readonly ctx: BaseAudioContext;
  private readonly out: AudioNode;

  constructor(ctx: BaseAudioContext, out: AudioNode) {
    this.ctx = ctx;
    this.out = out;
  }

  /** Whether a run is playing or still to come. */
  get playing(): boolean {
    return this.run !== null;
  }

  play(loop: Loop, { at, bar = 0, until, fade = STOP_SECONDS }: PlayOptions): void {
    this.stop(at);
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(loop.level, this.ctx.currentTime);
    bus.gain.setValueAtTime(loop.level, until);
    bus.gain.linearRampToValueAtTime(0, until + fade);
    bus.connect(this.out);
    this.run = { compiled: compiled(loop), anchor: at, bar, until, fade, scheduled: at, bus };
  }

  stop(at?: number): void {
    const run = this.run;
    if (!run) return;
    this.run = null;
    const now = this.ctx.currentTime;
    const time = Math.max(at ?? now, now);
    if (time < run.until) {
      run.bus.gain.cancelScheduledValues(time);
      run.bus.gain.setValueAtTime(run.compiled.loop.level, time);
      run.bus.gain.linearRampToValueAtTime(0, time + STOP_SECONDS);
      run.until = time;
      run.fade = STOP_SECONDS;
    }
    this.fading.push(run);
  }

  pump(horizon: number): void {
    const run = this.run;
    if (run) {
      // After a hiccup (a busy moment, a slow tick), skip the notes it's too late for
      // rather than playing them all at once.
      run.scheduled = Math.max(run.scheduled, this.ctx.currentTime - LATE_SECONDS);
      const to = Math.min(horizon, run.until);
      if (to > run.scheduled) {
        const voice: Voice = {
          ctx: this.ctx,
          out: run.bus,
          noise: noiseBuffer(this.ctx),
          soft: run.compiled.loop.soft ?? false,
        };
        for (const note of notesBetween(run.compiled, run, run.scheduled, to)) {
          playNote(voice, { ...note, duration: Math.min(note.duration, run.until - note.time) });
        }
        run.scheduled = to;
      }
      if (run.scheduled >= run.until) {
        this.run = null;
        this.fading.push(run);
      }
    }
    this.collect();
  }

  /** Lets go of runs that have gone quiet. */
  private collect(): void {
    const now = this.ctx.currentTime;
    this.fading = this.fading.filter((run) => {
      if (now < run.until + run.fade + 1.5) return true;
      run.bus.disconnect();
      return false;
    });
  }

  dispose(): void {
    this.stop();
    const fading = this.fading;
    this.fading = [];
    // Let the 20 ms ramp finish before letting go, so nothing clicks.
    setTimeout(() => {
      for (const run of fading) run.bus.disconnect();
    }, 120);
  }
}
