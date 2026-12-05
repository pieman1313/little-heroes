import { getAudio } from '@kit';

/** A rising major pentatonic scale, one note per letter as the word lights up. */
const SCALE = [
  523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32,
];

/**
 * A soft bell note for the `index`-th letter, so the word lights up like a little tune as if
 * being read. Under 400 ms, through the parent's volume.
 */
export function playNote(index: number): void {
  try {
    const { ctx, master } = getAudio();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t0 = ctx.currentTime + 0.01;
    const freq = SCALE[Math.min(index, SCALE.length - 1)] ?? 523.25;
    for (const [type, multiple, peak] of [
      ['triangle', 1, 0.16],
      ['sine', 2, 0.04],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * multiple, t0);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
      osc.connect(gain).connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.36);
    }
  } catch {
    // No audio on this device: stay silent.
  }
}
