// The hero's voice: the bundled clips, loaded and decoded before a round, played one at a
// time through the kit's master gain (the parent's volume; iPad silent mode doesn't mute it).
import { useCallback, useEffect, useRef, useState } from 'react';
import { getAudio, type AudioKit } from '@kit';

interface ManifestEntry {
  text: string;
  ms: number;
}

const manifests = import.meta.glob<Record<string, ManifestEntry>>('./voice/clips/manifest.json', {
  eager: true,
  import: 'default',
});
/** Line id → its text and duration, written by the voice tool next to the clips. */
export const MANIFEST: Readonly<Record<string, ManifestEntry>> = Object.values(manifests)[0] ?? {};

const urls = import.meta.glob<string>('./voice/clips/*.mp3', {
  query: '?no-inline',
  import: 'default',
  eager: true,
});

export function clipUrl(id: string): string | undefined {
  return urls[`./voice/clips/${id}.mp3`];
}

/** A clip that hasn't loaded or decoded by then is given up on: silence takes its place. */
const LOAD_TIMEOUT_MS = 6000;
/** A new clip fades the one playing out over this long. */
const FADE_S = 0.02;

const loading = new Map<string, Promise<AudioBuffer | null>>();
const decoded = new Map<string, AudioBuffer>();

function audioKit(): AudioKit | null {
  try {
    return getAudio();
  } catch {
    return null;
  }
}

function load(id: string): Promise<AudioBuffer | null> {
  const known = loading.get(id);
  if (known) return known;
  const url = clipUrl(id);
  const kit = audioKit();
  if (!url || !kit) return Promise.resolve(null);
  const fetched = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.arrayBuffer();
    })
    .then((bytes) => kit.ctx.decodeAudioData(bytes));
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), LOAD_TIMEOUT_MS));
  const clip = Promise.race([fetched, timeout])
    .catch(() => null)
    .then((buffer) => {
      if (buffer) decoded.set(id, buffer);
      // A clip that failed can be tried again next time.
      else loading.delete(id);
      return buffer;
    });
  loading.set(id, clip);
  return clip;
}

/** Fetches and decodes clips; resolves once each has loaded or been given up on. */
export async function loadClips(ids: Iterable<string>): Promise<void> {
  await Promise.all([...ids].map(load));
}

/** Whether a clip is decoded and ready to play (the debug view shows it). */
export function isLoaded(id: string): boolean {
  return decoded.has(id);
}

/** How long a line lasts: its decoded clip, or the manifest's duration when it couldn't load. */
export function lineMs(id: string): number {
  const buffer = decoded.get(id);
  return buffer ? buffer.duration * 1000 : (MANIFEST[id]?.ms ?? 900);
}

let playing: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

function fadeOut(): void {
  const kit = audioKit();
  if (!playing || !kit) return;
  const { source, gain } = playing;
  playing = null;
  const now = kit.ctx.currentTime;
  try {
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + FADE_S);
    source.stop(now + FADE_S + 0.005);
  } catch {
    // Already stopped.
  }
}

/** Plays one clip now, fading out the one before. Silent when it isn't loaded or audio is off. */
function play(id: string): void {
  fadeOut();
  const kit = audioKit();
  const buffer = decoded.get(id);
  if (!kit || !buffer) return;
  if (kit.ctx.state === 'suspended') kit.ctx.resume().catch(() => {});
  if (kit.ctx.state !== 'running') return;
  const source = kit.ctx.createBufferSource();
  source.buffer = buffer;
  const gain = kit.ctx.createGain();
  source.connect(gain).connect(kit.master);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
    if (playing?.source === source) playing = null;
  };
  source.start();
  playing = { source, gain };
}

export interface SpeakOptions {
  /** Pause between lines. */
  gapMs: number;
  /** Scales each line's time: 1 normally, much less with the `fast` test parameter. */
  pace: number;
  /** A line starts (its id), or ends and a pause follows (null). */
  onLine?: (id: string | null) => void;
  onDone?: () => void;
}

/**
 * Says lines one after another. The timing comes from the clock and each clip's length, not
 * from the audio itself, so a clip that failed (or audio that's still locked) is simply silent
 * for its length and a round can never get stuck. Returns a function that stops it.
 */
export function speak(ids: readonly string[], options: SpeakOptions): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const step = (i: number) => {
    if (stopped) return;
    const id = ids[i];
    if (id === undefined) {
      options.onDone?.();
      return;
    }
    play(id);
    options.onLine?.(id);
    const ms = lineMs(id) * options.pace;
    if (i === ids.length - 1) {
      timer = setTimeout(() => step(i + 1), ms);
      return;
    }
    // A short pause between lines, with her mouth closed: "Look! … Cat! … Cat."
    timer = setTimeout(() => {
      options.onLine?.(null);
      timer = setTimeout(() => step(i + 1), options.gapMs);
    }, ms);
  };
  step(0);
  return () => {
    stopped = true;
    clearTimeout(timer);
    fadeOut();
  };
}

export interface Voice {
  /** Says lines in order, then calls `onDone`; anything she was saying stops first. */
  say: (ids: readonly string[], onDone?: () => void) => void;
  stop: () => void;
  /** The line she's saying, or null when she's quiet. */
  line: string | null;
  /** The last line she started, for tests (`data-said`). */
  said: string | null;
}

/** The hero's voice for a screen; she stops when it unmounts. */
export function useVoice(fast: boolean, gapMs: number): Voice {
  const [line, setLine] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const cancel = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    cancel.current?.();
    cancel.current = null;
    setLine(null);
  }, []);

  const say = useCallback(
    (ids: readonly string[], onDone?: () => void) => {
      cancel.current?.();
      cancel.current = speak(ids, {
        gapMs: fast ? 30 : gapMs,
        pace: fast ? 0.08 : 1,
        onLine: (id) => {
          setLine(id);
          if (id) setSaid(id);
        },
        onDone: () => {
          cancel.current = null;
          setLine(null);
          onDone?.();
        },
      });
    },
    [fast, gapMs],
  );

  useEffect(() => () => cancel.current?.(), []);

  return { say, stop, line, said };
}
