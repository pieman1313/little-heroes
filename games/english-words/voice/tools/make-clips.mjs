// English Words: makes the hero's voice clips. Development only, never part of the app.
//
//   cd games/english-words/voice/tools
//   npm ci
//   npm run clips              # the lines that are new or changed since the last run
//   npm run clips -- --all     # every line again
//
// It reads every line from ../../lines.ts, speaks it with the Kokoro-82M text-to-speech model
// (Apache-2.0) and its af_heart voice, trims the silence, evens out the loudness, and writes
// ../clips/<line-id>.mp3 (mono, 24 kHz) plus ../clips/manifest.json (line id → text and
// duration in ms). Clips for lines that no longer exist are deleted.
//
// The first run downloads the model (about 330 MB) from Hugging Face into node_modules.
// Needs Node 24 or later, which runs lines.ts directly.

import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { Mp3Encoder } from '@breezystack/lamejs';
import { KokoroTTS, TextSplitterStream } from 'kokoro-js';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const DTYPE = 'fp32';
const VOICE = 'af_heart';
/** A little slower than normal, for a child learning the words. */
const SPEED = 0.9;
const SAMPLE_RATE = 24000;
const KBPS = 40;

/** Speech level after evening out (RMS of the voiced part), and the highest peak allowed. */
const TARGET_RMS = 0.1;
const MAX_PEAK = 0.89;
/** Silence kept before and after the voice, and the fades at both ends. */
const LEAD_MS = 30;
const TAIL_MS = 80;
const FADE_MS = 8;
/** All clips together must stay under this. */
const BUDGET_BYTES = 2 * 1024 * 1024;

/**
 * Corrections to the phonemes kokoro-js gets from espeak-ng, so the voice stays American: the
 * vowel of "purple" is r-colored (Kokoro's own American phonemes write it ɜɹ).
 */
const AMERICAN = [[/ɜːɹ?/g, 'ɜɹ']];

const clipsDir = new URL('../clips/', import.meta.url);
const manifestUrl = new URL('manifest.json', clipsDir);
const everyLine = process.argv.includes('--all');

// lines.ts imports './words' without an extension, as the app's bundler allows: resolve it.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) {
        return nextResolve(`${specifier}.ts`, context);
      }
      throw error;
    }
  },
});
const { LINES } = await import('../../lines.ts');

/** Root mean square of 10 ms frames. */
function frameLevels(samples, frame) {
  const levels = [];
  for (let start = 0; start < samples.length; start += frame) {
    let sum = 0;
    const end = Math.min(samples.length, start + frame);
    for (let i = start; i < end; i++) sum += samples[i] * samples[i];
    levels.push(Math.sqrt(sum / Math.max(1, end - start)));
  }
  return levels;
}

/** Trims the silence around the voice, evens out its loudness and fades both ends. */
function polish(input) {
  const frame = Math.round(SAMPLE_RATE / 100);
  const levels = frameLevels(input, frame);
  const loudest = Math.max(...levels);
  const gate = Math.max(loudest * 0.03, 0.002);
  const first = levels.findIndex((level) => level > gate);
  const last = levels.findLastIndex((level) => level > gate);
  if (first < 0) throw new Error('the model returned silence');

  const start = Math.max(0, first * frame - Math.round((LEAD_MS / 1000) * SAMPLE_RATE));
  const end = Math.min(
    input.length,
    (last + 1) * frame + Math.round((TAIL_MS / 1000) * SAMPLE_RATE),
  );
  const samples = input.slice(start, end);

  const voiced = levels.slice(first, last + 1).filter((level) => level > gate);
  const rms = Math.sqrt(voiced.reduce((sum, level) => sum + level * level, 0) / voiced.length);
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  const gain = Math.min(TARGET_RMS / rms, MAX_PEAK / peak);

  const fade = Math.round((FADE_MS / 1000) * SAMPLE_RATE);
  for (let i = 0; i < samples.length; i++) {
    const edge = Math.min(1, i / fade, (samples.length - 1 - i) / fade);
    samples[i] *= gain * edge;
  }
  return { samples, gain };
}

function encodeMp3(samples) {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    pcm[i] = Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767);
  }
  const encoder = new Mp3Encoder(1, SAMPLE_RATE, KBPS);
  const parts = [];
  for (let i = 0; i < pcm.length; i += 1152)
    parts.push(encoder.encodeBuffer(pcm.subarray(i, i + 1152)));
  parts.push(encoder.flush());
  return Buffer.concat(
    parts.map((part) => Buffer.from(part.buffer, part.byteOffset, part.byteLength)),
  );
}

function readManifest() {
  try {
    return JSON.parse(readFileSync(manifestUrl, 'utf8'));
  } catch {
    return {};
  }
}

const previous = readManifest();
const todo = LINES.filter(
  (line) =>
    everyLine ||
    previous[line.id]?.text !== line.text ||
    !existsSync(new URL(`${line.id}.mp3`, clipsDir)),
);

const manifest = {};
for (const line of LINES) {
  if (!todo.includes(line)) manifest[line.id] = previous[line.id];
}

if (todo.length > 0) {
  console.log(`Loading ${MODEL} (${DTYPE}); the first run downloads it from Hugging Face…`);
  const tts = await KokoroTTS.from_pretrained(MODEL, { dtype: DTYPE, device: 'cpu' });
  for (const [i, line] of todo.entries()) {
    // One sentence per line, so the stream yields one piece: with its phonemes, for the log.
    // (A closed splitter, because stream() never flushes the last sentence of a plain string.)
    const splitter = new TextSplitterStream();
    splitter.push(line.text);
    splitter.close();
    const pieces = [];
    for await (const piece of tts.stream(splitter, { voice: VOICE, speed: SPEED })) {
      pieces.push(piece);
    }
    if (pieces.length === 0) throw new Error(`nothing came back for "${line.text}"`);
    for (const piece of pieces) {
      const fixed = AMERICAN.reduce((ps, [from, to]) => ps.replace(from, to), piece.phonemes);
      if (fixed === piece.phonemes) continue;
      const { input_ids } = tts.tokenizer(fixed, { truncation: true });
      piece.audio = await tts.generate_from_ids(input_ids, { voice: VOICE, speed: SPEED });
      piece.phonemes = fixed;
    }
    const raw = new Float32Array(pieces.reduce((n, piece) => n + piece.audio.audio.length, 0));
    let offset = 0;
    for (const piece of pieces) {
      if (piece.audio.sampling_rate !== SAMPLE_RATE) throw new Error('unexpected sample rate');
      raw.set(piece.audio.audio, offset);
      offset += piece.audio.audio.length;
    }
    const { samples, gain } = polish(raw);
    const mp3 = encodeMp3(samples);
    writeFileSync(new URL(`${line.id}.mp3`, clipsDir), mp3);
    const ms = Math.round((samples.length / SAMPLE_RATE) * 1000);
    manifest[line.id] = { text: line.text, ms };
    const phonemes = pieces.map((piece) => piece.phonemes).join(' | ');
    console.log(
      `${String(i + 1).padStart(3)}/${todo.length} ${line.id.padEnd(22)} ${String(ms).padStart(5)} ms  ` +
        `gain ${gain.toFixed(2).padStart(5)}  ${line.text}  /${phonemes}/`,
    );
  }
}

const wanted = new Set(LINES.map((line) => `${line.id}.mp3`));
for (const file of readdirSync(clipsDir)) {
  if (file.endsWith('.mp3') && !wanted.has(file)) {
    rmSync(new URL(file, clipsDir));
    console.log(`Removed ${file}: its line is gone.`);
  }
}

writeFileSync(manifestUrl, `${JSON.stringify(manifest, null, 2)}\n`);

let bytes = 0;
for (const file of wanted) bytes += readFileSync(new URL(file, clipsDir)).length;
const seconds = Object.values(manifest).reduce((sum, entry) => sum + entry.ms, 0) / 1000;
console.log(
  `${LINES.length} clips, ${seconds.toFixed(1)} s of speech, ${(bytes / 1024).toFixed(0)} KB ` +
    `(${todo.length} made this run).`,
);
if (bytes > BUDGET_BYTES) {
  console.error(`Too big: the clips must stay under ${BUDGET_BYTES / 1024} KB in all.`);
  process.exitCode = 1;
}
