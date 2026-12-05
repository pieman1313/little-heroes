import { describe, expect, it } from 'vitest';
import { scheduleSfx, SFX_MAX_SECONDS, SFX_NAMES, type Voice } from './sfx';

/** Just enough of the Web Audio API to record when every sound starts and stops. */
class FakeParam {
  value = 0;
  readonly events: { type: string; value: number; time: number }[] = [];
  setValueAtTime(value: number, time: number) {
    this.events.push({ type: 'set', value, time });
    return this;
  }
  linearRampToValueAtTime(value: number, time: number) {
    this.events.push({ type: 'linear', value, time });
    return this;
  }
  exponentialRampToValueAtTime(value: number, time: number) {
    if (value <= 0) throw new RangeError('exponential ramps need a positive value');
    this.events.push({ type: 'exp', value, time });
    return this;
  }
  setTargetAtTime(value: number, time: number) {
    this.events.push({ type: 'target', value, time });
    return this;
  }
}

class FakeNode {
  readonly connections: unknown[] = [];
  connect<T>(target: T): T {
    this.connections.push(target);
    return target;
  }
}

class FakeSource extends FakeNode {
  readonly frequency = new FakeParam();
  readonly detune = new FakeParam();
  type = 'sine';
  buffer: unknown = null;
  startedAt?: number;
  stoppedAt?: number;
  start(time = 0) {
    this.startedAt = time;
  }
  stop(time = 0) {
    this.stoppedAt = time;
  }
}

class FakeContext {
  readonly sources: FakeSource[] = [];
  readonly params: FakeParam[] = [];
  readonly sampleRate = 48000;
  readonly destination = new FakeNode();
  private track<T extends FakeSource>(source: T): T {
    this.sources.push(source);
    this.params.push(source.frequency);
    return source;
  }
  createOscillator() {
    return this.track(new FakeSource());
  }
  createBufferSource() {
    return this.track(new FakeSource());
  }
  createGain() {
    const gain = new FakeNode() as FakeNode & { gain: FakeParam };
    gain.gain = new FakeParam();
    this.params.push(gain.gain);
    return gain;
  }
  createBiquadFilter() {
    const filter = new FakeNode() as FakeNode & {
      frequency: FakeParam;
      Q: FakeParam;
      type: string;
    };
    filter.frequency = new FakeParam();
    filter.Q = new FakeParam();
    filter.type = 'lowpass';
    this.params.push(filter.frequency, filter.Q);
    return filter;
  }
}

function render(name: (typeof SFX_NAMES)[number], at = 10) {
  const ctx = new FakeContext();
  const voice = { ctx, out: ctx.destination, at, noise: {} } as unknown as Voice;
  scheduleSfx(name, voice);
  return ctx;
}

describe('sound effects', () => {
  it('has every effect the kit promises', () => {
    expect([...SFX_NAMES].sort()).toEqual(
      [
        'boing',
        'chime',
        'fanfare',
        'flip',
        'freeze',
        'hop',
        'match',
        'pop',
        'snap',
        'tap',
        'thaw',
        'tick',
        'whoosh',
      ].sort(),
    );
  });

  it.each(SFX_NAMES)('%s is short: every part stops within 400 ms', (name) => {
    const at = 10;
    const ctx = render(name, at);
    expect(ctx.sources.length).toBeGreaterThan(0);
    for (const source of ctx.sources) {
      expect(source.startedAt).toBeGreaterThanOrEqual(at);
      expect(source.stoppedAt).toBeDefined();
      expect((source.stoppedAt ?? Infinity) - at).toBeLessThanOrEqual(SFX_MAX_SECONDS);
    }
  });

  it.each(SFX_NAMES)('%s is soft: no envelope peaks above 0.35', (name) => {
    const ctx = render(name);
    for (const param of ctx.params) {
      for (const event of param.events) {
        // Frequencies are in Hz; only gain-like values (below 1 at rest) are checked.
        if (event.value <= 1) expect(event.value).toBeLessThanOrEqual(0.35);
      }
    }
  });
});
