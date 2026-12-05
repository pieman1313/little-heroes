import { getAudio } from './audio';

export const SFX_NAMES = [
  'tap',
  'pop',
  'flip',
  'match',
  'snap',
  'boing',
  'whoosh',
  'hop',
  'tick',
  'chime',
  'fanfare',
  'freeze',
  'thaw',
] as const;

export type SfxName = (typeof SFX_NAMES)[number];

/** No effect rings longer than this, in seconds. */
export const SFX_MAX_SECONDS = 0.4;

/** Where and when a recipe plays. */
export interface Voice {
  ctx: BaseAudioContext;
  out: AudioNode;
  /** Start time on the context's clock. */
  at: number;
  /** One second of white noise. */
  noise: AudioBuffer;
}

const SILENT = 0.0001;

interface ToneOptions {
  type?: OscillatorType;
  freq: number;
  /** Glide to this frequency by the end. */
  to?: number;
  start?: number;
  dur: number;
  peak: number;
  attack?: number;
}

/** An oscillator with a quick attack and an exponential fade. */
function tone(v: Voice, o: ToneOptions): OscillatorNode {
  const t0 = v.at + (o.start ?? 0);
  const t1 = t0 + o.dur;
  const osc = v.ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.freq, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t1);
  const gain = v.ctx.createGain();
  gain.gain.setValueAtTime(SILENT, t0);
  gain.gain.exponentialRampToValueAtTime(o.peak, t0 + (o.attack ?? 0.005));
  gain.gain.exponentialRampToValueAtTime(SILENT, t1);
  osc.connect(gain).connect(v.out);
  osc.start(t0);
  osc.stop(t1 + 0.005);
  return osc;
}

interface NoiseOptions {
  filter: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
  start?: number;
  dur: number;
  peak: number;
  attack?: number;
}

/** Filtered noise with the same envelope: swishes, clicks and crackles. */
function noise(v: Voice, o: NoiseOptions): void {
  const t0 = v.at + (o.start ?? 0);
  const t1 = t0 + o.dur;
  const source = v.ctx.createBufferSource();
  source.buffer = v.noise;
  const filter = v.ctx.createBiquadFilter();
  filter.type = o.filter;
  filter.Q.value = o.q ?? 1;
  filter.frequency.setValueAtTime(o.freq, t0);
  if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, t1);
  const gain = v.ctx.createGain();
  gain.gain.setValueAtTime(SILENT, t0);
  gain.gain.exponentialRampToValueAtTime(o.peak, t0 + (o.attack ?? 0.004));
  gain.gain.exponentialRampToValueAtTime(SILENT, t1);
  source.connect(filter).connect(gain).connect(v.out);
  source.start(t0, Math.random() * 0.5);
  source.stop(t1 + 0.005);
}

/**
 * Each effect is short (under 400 ms), soft and friendly. Nothing sounds like a buzzer:
 * only sine and triangle tones, gentle filtered noise, and major intervals.
 */
const recipes: Record<SfxName, (v: Voice) => void> = {
  tap(v) {
    tone(v, { type: 'triangle', freq: 900, to: 620, dur: 0.07, peak: 0.22, attack: 0.003 });
  },
  pop(v) {
    tone(v, { freq: 320, to: 1150, dur: 0.1, peak: 0.32, attack: 0.003 });
    tone(v, { freq: 1600, to: 2200, start: 0.02, dur: 0.05, peak: 0.04 });
  },
  flip(v) {
    noise(v, { filter: 'bandpass', freq: 1700, to: 3400, q: 0.8, dur: 0.13, peak: 0.22 });
    tone(v, { freq: 240, to: 160, dur: 0.09, peak: 0.16 });
  },
  match(v) {
    tone(v, { type: 'triangle', freq: 1046.5, dur: 0.15, peak: 0.2 });
    tone(v, { type: 'triangle', freq: 1568, start: 0.09, dur: 0.26, peak: 0.2 });
    tone(v, { freq: 3136, start: 0.09, dur: 0.22, peak: 0.04 });
  },
  snap(v) {
    noise(v, { filter: 'highpass', freq: 2600, dur: 0.035, peak: 0.26, attack: 0.002 });
    tone(v, { freq: 520, to: 260, dur: 0.09, peak: 0.3, attack: 0.002 });
    tone(v, { type: 'triangle', freq: 1240, dur: 0.06, peak: 0.07, attack: 0.002 });
  },
  boing(v) {
    // A cartoon spring: a rising triangle tone with a fading wobble.
    const t0 = v.at;
    const osc = tone(v, {
      type: 'triangle',
      freq: 150,
      to: 430,
      dur: 0.36,
      peak: 0.3,
      attack: 0.01,
    });
    const wobble = v.ctx.createOscillator();
    wobble.frequency.value = 18;
    const depth = v.ctx.createGain();
    depth.gain.setValueAtTime(45, t0);
    depth.gain.exponentialRampToValueAtTime(2, t0 + 0.36);
    wobble.connect(depth).connect(osc.frequency);
    wobble.start(t0);
    wobble.stop(t0 + 0.365);
  },
  whoosh(v) {
    const t0 = v.at;
    const source = v.ctx.createBufferSource();
    source.buffer = v.noise;
    const filter = v.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(450, t0);
    filter.frequency.exponentialRampToValueAtTime(2600, t0 + 0.18);
    filter.frequency.exponentialRampToValueAtTime(900, t0 + 0.36);
    const gain = v.ctx.createGain();
    gain.gain.setValueAtTime(SILENT, t0);
    gain.gain.exponentialRampToValueAtTime(0.34, t0 + 0.15);
    gain.gain.exponentialRampToValueAtTime(SILENT, t0 + 0.36);
    source.connect(filter).connect(gain).connect(v.out);
    source.start(t0, Math.random() * 0.5);
    source.stop(t0 + 0.365);
  },
  hop(v) {
    tone(v, { freq: 330, to: 780, dur: 0.13, peak: 0.28, attack: 0.004 });
    tone(v, { type: 'triangle', freq: 660, to: 1250, dur: 0.09, peak: 0.05 });
  },
  tick(v) {
    tone(v, { freq: 2000, dur: 0.03, peak: 0.16, attack: 0.001 });
    noise(v, { filter: 'bandpass', freq: 4200, q: 3, dur: 0.025, peak: 0.1, attack: 0.001 });
  },
  chime(v) {
    // A small bell: a fundamental plus two bell-like partials.
    tone(v, { freq: 1318.5, dur: 0.38, peak: 0.2, attack: 0.004 });
    tone(v, { freq: 1318.5 * 2.76, dur: 0.26, peak: 0.05, attack: 0.004 });
    tone(v, { freq: 1318.5 * 5.4, dur: 0.14, peak: 0.02, attack: 0.004 });
  },
  fanfare(v) {
    // Ta-da: C, E, G, then a bright C major chord.
    tone(v, { type: 'triangle', freq: 523.25, dur: 0.1, peak: 0.2 });
    tone(v, { type: 'triangle', freq: 659.25, start: 0.08, dur: 0.1, peak: 0.2 });
    tone(v, { type: 'triangle', freq: 783.99, start: 0.16, dur: 0.1, peak: 0.2 });
    for (const freq of [783.99, 1046.5, 1318.5]) {
      tone(v, { type: 'triangle', freq, start: 0.24, dur: 0.15, peak: 0.14, attack: 0.01 });
    }
  },
  freeze(v) {
    // An icy crunch and a falling glassy sparkle.
    noise(v, { filter: 'highpass', freq: 5200, dur: 0.1, peak: 0.16, attack: 0.002 });
    tone(v, { freq: 2600, to: 1300, dur: 0.33, peak: 0.13 });
    tone(v, { freq: 3900, to: 1950, start: 0.02, dur: 0.3, peak: 0.05 });
    noise(v, { filter: 'bandpass', freq: 7000, q: 2, start: 0.1, dur: 0.26, peak: 0.05 });
  },
  thaw(v) {
    // Three small cracks, then a rising, melting tone and a drip.
    for (const start of [0, 0.07, 0.14]) {
      noise(v, { filter: 'bandpass', freq: 2500, q: 1.2, start, dur: 0.045, peak: 0.24 });
    }
    tone(v, { freq: 500, to: 1400, start: 0.1, dur: 0.24, peak: 0.15 });
    tone(v, { freq: 1800, to: 900, start: 0.31, dur: 0.08, peak: 0.1 });
  },
};

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

export function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

/** Schedules one effect on any context (the tests use a fake one). */
export function scheduleSfx(name: SfxName, voice: Voice): void {
  recipes[name](voice);
}

/** Synthesized sound effects, played through the parent's volume. */
export const sfx = {
  names: SFX_NAMES,
  /** Plays an effect now. `volume` (0–1) scales it below the parent's volume. */
  play(name: SfxName, volume = 1): void {
    try {
      const { ctx, master } = getAudio();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      let out: AudioNode = master;
      if (volume < 1) {
        const gain = ctx.createGain();
        gain.gain.value = Math.max(0, volume);
        gain.connect(master);
        out = gain;
      }
      scheduleSfx(name, { ctx, out, at: ctx.currentTime + 0.005, noise: noiseBuffer(ctx) });
    } catch {
      // No audio on this device: stay silent.
    }
  },
};
