import { getAudio } from '@kit';

/** The engine's hum for a speed along the road, in px per second. Silent when not driving. */
export function engineTone(
  driving: boolean,
  speed: number,
): { frequency: number; gain: number; brightness: number } {
  const t = Math.min(1, Math.max(0, speed) / 900);
  return {
    frequency: 62 + 90 * t,
    gain: driving ? 0.035 + 0.045 * t : 0,
    brightness: 380 + 900 * t,
  };
}

export interface Engine {
  /** Called every frame: on while he's driving, its pitch rising with speed. */
  update(driving: boolean, speed: number): void;
  dispose(): void;
}

interface Nodes {
  ctx: AudioContext;
  body: OscillatorNode;
  purr: OscillatorNode;
  filter: BiquadFilterNode;
  gain: GainNode;
}

/**
 * A soft engine hum on the kit's audio context: a low sawtooth and a triangle an octave up,
 * through a low-pass filter that opens with speed, into `master` (the parent's volume).
 */
export function createEngine(): Engine {
  let nodes: Nodes | undefined;
  let failed = false;
  let disposed = false;
  let last = { frequency: 0, gain: -1, brightness: 0 };

  const start = (): Nodes | undefined => {
    if (nodes || failed || disposed) return nodes;
    try {
      const { ctx, master } = getAudio();
      const body = ctx.createOscillator();
      body.type = 'sawtooth';
      const purr = ctx.createOscillator();
      purr.type = 'triangle';
      const purrGain = ctx.createGain();
      purrGain.gain.value = 0.6;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.7;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      body.connect(filter);
      purr.connect(purrGain).connect(filter);
      filter.connect(gain).connect(master);
      body.start();
      purr.start();
      nodes = { ctx, body, purr, filter, gain };
    } catch {
      // No audio on this device: drive in silence.
      failed = true;
    }
    return nodes;
  };

  return {
    update(driving, speed) {
      if (!driving && !nodes) return;
      const n = start();
      if (!n) return;
      const tone = engineTone(driving, speed);
      if (
        Math.abs(tone.frequency - last.frequency) < 0.5 &&
        Math.abs(tone.gain - last.gain) < 0.001 &&
        Math.abs(tone.brightness - last.brightness) < 5
      ) {
        return;
      }
      last = tone;
      const now = n.ctx.currentTime;
      n.body.frequency.setTargetAtTime(tone.frequency, now, 0.06);
      n.purr.frequency.setTargetAtTime(tone.frequency * 2, now, 0.06);
      n.filter.frequency.setTargetAtTime(tone.brightness, now, 0.08);
      n.gain.gain.setTargetAtTime(tone.gain, now, driving ? 0.05 : 0.1);
    },
    dispose() {
      disposed = true;
      if (!nodes) return;
      const { ctx, body, purr, gain } = nodes;
      nodes = undefined;
      try {
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
        body.stop(ctx.currentTime + 0.25);
        purr.stop(ctx.currentTime + 0.25);
        body.onended = () => gain.disconnect();
      } catch {
        gain.disconnect();
      }
    },
  };
}
