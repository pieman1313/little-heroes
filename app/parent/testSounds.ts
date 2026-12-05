import { getAudio } from '@kit/audio';

/** A short, bright pentatonic phrase played through the music volume, for the Sound page. */
export function playMusicTest(): void {
  let audio;
  try {
    audio = getAudio();
  } catch {
    return;
  }
  const { ctx, music } = audio;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const start = ctx.currentTime + 0.02;
  notes.forEach((freq, i) => {
    const t0 = start + i * 0.14;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.25, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
    osc.connect(gain).connect(music);
    osc.start(t0);
    osc.stop(t0 + 0.25);
  });
}
