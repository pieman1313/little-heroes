import { getSettings } from './settings';
import { storageKeys, subscribeStored } from './storage';

/** The shared audio graph: games connect their own sounds to `master` or `music`. */
export interface AudioKit {
  ctx: AudioContext;
  /** Everything ends here: the parent's volume. Sound effects connect to it. */
  master: GainNode;
  /** Music goes here, then into `master`: the parent's music volume. */
  music: GainNode;
}

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };
type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

let audio: AudioKit | undefined;
let suspendedWhileHidden = false;
let unlockInstalled = false;

/** Slider position (0–1) to gain: squared, which sounds closer to even steps. */
export function volumeToGain(volume: number): number {
  const v = Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0));
  return v * v;
}

function applyVolumes(): void {
  if (!audio) return;
  const { volume, musicVolume } = getSettings();
  const now = audio.ctx.currentTime;
  audio.master.gain.setTargetAtTime(volumeToGain(volume), now, 0.02);
  audio.music.gain.setTargetAtTime(volumeToGain(musicVolume), now, 0.02);
}

/**
 * The shared `AudioContext` with master and music gain nodes, created on first use.
 * It starts suspended until the first tap unlocks it (see `installAudioUnlock`).
 */
export function getAudio(): AudioKit {
  if (audio) return audio;
  const Context = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
  if (!Context) throw new Error('Web Audio is not available');
  const ctx = new Context({ latencyHint: 'interactive' });
  const master = ctx.createGain();
  const music = ctx.createGain();
  // A gentle safety limiter, so several sounds at once never clip harshly.
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -4;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.2;
  const { volume, musicVolume } = getSettings();
  master.gain.value = volumeToGain(volume);
  music.gain.value = volumeToGain(musicVolume);
  music.connect(master);
  master.connect(limiter);
  limiter.connect(ctx.destination);
  audio = { ctx, master, music };
  subscribeStored(storageKeys.settings, applyVolumes);
  return audio;
}

function unlock(): void {
  let ctx: AudioContext;
  try {
    ctx = getAudio().ctx;
  } catch {
    return;
  }
  if (ctx.state === 'running') return;
  ctx.resume().catch(() => {});
  // iOS finishes the unlock when a sound starts inside the gesture: play one silent sample.
  const silence = ctx.createBufferSource();
  silence.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  silence.connect(ctx.destination);
  silence.start(0);
}

function onVisibilityChange(): void {
  if (!audio) return;
  if (document.visibilityState === 'hidden') {
    if (audio.ctx.state === 'running') {
      suspendedWhileHidden = true;
      audio.ctx.suspend().catch(() => {});
    }
  } else if (suspendedWhileHidden) {
    suspendedWhileHidden = false;
    audio.ctx.resume().catch(() => {});
  }
}

/**
 * Unlocks audio on the first tap (iOS needs a user gesture) and again after any
 * interruption, pauses it while the app is hidden, and asks iOS to play sound even in
 * silent mode. The app calls this once at startup.
 */
export function installAudioUnlock(): void {
  if (unlockInstalled || typeof window === 'undefined') return;
  unlockInstalled = true;
  const session = (navigator as AudioSessionNavigator).audioSession;
  if (session) {
    try {
      session.type = 'playback';
    } catch {
      // Older Safari: keep the default session.
    }
  }
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
    window.addEventListener(type, unlock, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', onVisibilityChange);
}
