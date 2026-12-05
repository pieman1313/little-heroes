/**
 * Just enough of the Web Audio API for unit tests: it records every scheduled sound, every
 * gain change and what connects to what, and lets a test set the clock.
 */

export interface ParamEvent {
  type: 'set' | 'linear' | 'exp' | 'target' | 'cancel';
  value: number;
  time: number;
}

export class FakeParam {
  value = 1;
  readonly events: ParamEvent[] = [];
  setValueAtTime(value: number, time: number) {
    this.events.push({ type: 'set', value, time });
    return this;
  }
  linearRampToValueAtTime(value: number, time: number) {
    this.events.push({ type: 'linear', value, time });
    return this;
  }
  exponentialRampToValueAtTime(value: number, time: number) {
    if (!(value > 0)) throw new RangeError('exponential ramps need a positive value');
    this.events.push({ type: 'exp', value, time });
    return this;
  }
  setTargetAtTime(value: number, time: number) {
    this.events.push({ type: 'target', value, time });
    return this;
  }
  cancelScheduledValues(time: number) {
    this.events.push({ type: 'cancel', value: 0, time });
    return this;
  }
}

export class FakeNode {
  readonly connections: FakeNode[] = [];
  disconnected = false;
  connect<T>(target: T): T {
    this.connections.push(target as unknown as FakeNode);
    return target;
  }
  disconnect() {
    this.disconnected = true;
  }
  /** Whether sound from this node reaches `target`. */
  reaches(target: FakeNode): boolean {
    return this === target || this.connections.some((node) => node.reaches(target));
  }
}

export class FakeGain extends FakeNode {
  readonly gain = new FakeParam();
}

export class FakeSource extends FakeNode {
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

export class FakeFilter extends FakeNode {
  readonly frequency = new FakeParam();
  readonly Q = new FakeParam();
  type = 'lowpass';
}

export class FakeContext {
  currentTime = 0;
  state: AudioContextState = 'running';
  readonly sampleRate = 8000;
  readonly destination = new FakeNode();
  readonly sources: FakeSource[] = [];
  readonly gains: FakeGain[] = [];
  createOscillator() {
    const source = new FakeSource();
    this.sources.push(source);
    return source;
  }
  createBufferSource() {
    const source = new FakeSource();
    this.sources.push(source);
    return source;
  }
  createGain() {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain;
  }
  createBiquadFilter() {
    return new FakeFilter();
  }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
}

/** The fake as the real type, for code that takes a `BaseAudioContext`. */
export function asContext(ctx: FakeContext): BaseAudioContext {
  return ctx as unknown as BaseAudioContext;
}

export function asNode(node: FakeNode): AudioNode {
  return node as unknown as AudioNode;
}
