# The hero's voice

Every line the English Words hero says is a short MP3 clip in `clips/`, made once on a Mac with an openly licensed text-to-speech model and shipped with the app. Nothing is generated on the tablet, no person is recorded, and the app makes no network request for the voice: the clips are precached with everything else.

- `clips/<line-id>.mp3`: one clip per line in [`../lines.ts`](../lines.ts), mono, 24 kHz, 40 kbps. 288 clips, about 260 seconds of speech, about 1.4 MB in all.
- `clips/manifest.json`: line id → its text and its length in ms. The game uses the length to stay on time when a clip can't load (it carries on silently), and a unit test checks that every line has a clip with the same text.
- `tools/`: the development-only tool that makes them. It has its own `package.json`, so the app and CI never install it.

## Credits

- **Voice:** [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad, Apache-2.0 licence, with its American English `af_heart` voice, run as the ONNX build [`onnx-community/Kokoro-82M-v1.0-ONNX`](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) (fp32).
- **Runner:** [kokoro-js](https://www.npmjs.com/package/kokoro-js) 1.2.1 (Apache-2.0), on Transformers.js and ONNX Runtime.
- **MP3 encoder:** [`@breezystack/lamejs`](https://www.npmjs.com/package/@breezystack/lamejs) 1.2.7, a JavaScript port of LAME (LGPL). It runs only in the tool; nothing of it ships in the app.

Never use macOS `say` voices (Apple's licence allows them only for personal, non-commercial use, and this repo is public), recordings of anyone, or clips from shows.

## Making the clips

Whenever `words.ts` or `lines.ts` changes, on a Mac with Node 24 or later:

```bash
cd games/english-words/voice/tools
npm ci
npm run clips            # only the lines that are new or changed since the last run
npm run clips -- --all   # every line again
```

The first run downloads the model (about 330 MB) from Hugging Face into `tools/node_modules`, which git ignores. The tool then:

1. reads every line from `lines.ts` (Node runs the TypeScript directly);
2. speaks it with `af_heart` at speed 0.9, a little slower than normal for a child learning the words;
3. corrects one sound so the voice stays American: espeak-ng, which kokoro-js uses for pronunciation, writes the vowel of "purple" without its *r*, so the tool asks for Kokoro's own American *ɜɹ*;
4. trims the silence (30 ms kept before the voice, 80 ms after), evens out the loudness (the voiced part at −20 dBFS RMS, peaks below −1 dBFS) and fades both ends over 8 ms;
5. encodes the MP3, writes the manifest, deletes clips whose line is gone, and fails if the clips add up to 2 MB or more.

It prints each line's length, its gain and the phonemes it was spoken from, so a mispronounced word shows up as odd phonemes before anyone has to listen. Generation is deterministic: running it again over unchanged lines rewrites the same bytes. Commit the clips and the manifest, then listen to new ones in the debug view (`npm run dev`, then `#/play/english-words?debug=words`), which has a button for every line.
