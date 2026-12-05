import { describe, expect, it } from 'vitest';
import { lineId, LINES, lineText } from './lines';
import { COLOR_THINGS, COUNT_THINGS, NUMBERS, THING_COLORS, WORDS } from './words';

type Manifest = Record<string, { text: string; ms: number } | undefined>;

const manifest: Manifest =
  Object.values(
    import.meta.glob<Manifest>('./voice/clips/manifest.json', { eager: true, import: 'default' }),
  )[0] ?? {};

/** Every clip as a data URL, by line id: the bytes, for their size and their header. */
const clips = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('./voice/clips/*.mp3', {
      eager: true,
      query: '?inline',
      import: 'default',
    }),
  ).map(([path, url]) => [path.replace(/^.*\/(.+)\.mp3$/, '$1'), url]),
);

function bytesOf(dataUrl: string): Uint8Array {
  const binary = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

describe('the hero’s lines', () => {
  it('has about 290 lines, each with its own id', () => {
    expect(LINES.length).toBe(
      WORDS.length * 3 + COLOR_THINGS.length * THING_COLORS.length + COUNT_THINGS.length * 5 + 9,
    );
    expect(LINES.length).toBeGreaterThan(280);
    expect(new Set(LINES.map((line) => line.id)).size).toBe(LINES.length);
    for (const line of LINES) expect(line.id).toMatch(/^[a-z0-9-]+$/);
  });

  it('says each word excited, calm, and in a question with the word last', () => {
    expect(lineText(lineId.excited('cat'))).toBe('Cat!');
    expect(lineText(lineId.calm('cat'))).toBe('Cat.');
    expect(lineText(lineId.question('cat'))).toBe("Where's the cat?");
    expect(lineText(lineId.question('red'))).toBe("Where's red?");
    expect(lineText(lineId.question('three'))).toBe("Where's three?");
    expect(lineText(lineId.question('grandma'))).toBe("Where's Grandma?");
    expect(lineText(lineId.question('brother'))).toBe("Where's your brother?");
    expect(lineText(lineId.colorQuestion('red', 'car'))).toBe("Where's the red car?");
    expect(lineText(lineId.countQuestion('three', 'duck'))).toBe('Show me three ducks!');
    expect(lineText(lineId.countQuestion('one', 'duck'))).toBe('Show me one duck!');
    for (const w of WORDS) {
      expect(lineText(lineId.question(w.id))?.endsWith(`${w.text}?`)).toBe(true);
    }
    for (const n of NUMBERS) expect(lineText(lineId.calm(n))).toBeDefined();
    expect(lineId.praise.map(lineText)).toEqual([
      'Yes!',
      'Great!',
      'Well done!',
      'You found it!',
      'Hooray!',
      'Good job!',
    ]);
    expect([lineId.hello, lineId.look, lineId.bye].map(lineText)).toEqual([
      'Hello!',
      'Look!',
      'Bye-bye!',
    ]);
  });
});

describe('the voice clips', () => {
  it('has a clip for every line, whose text matches the manifest', () => {
    for (const line of LINES) {
      expect(manifest[line.id]?.text, line.id).toBe(line.text);
      expect(clips[line.id], `${line.id}.mp3`).toBeDefined();
    }
  });

  it('has nothing left over from old lines', () => {
    const ids = new Set(LINES.map((line) => line.id));
    expect(Object.keys(manifest).filter((id) => !ids.has(id))).toEqual([]);
    expect(Object.keys(clips).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('keeps every clip a short MP3, and all of them under 2 MB', () => {
    let total = 0;
    for (const line of LINES) {
      const bytes = bytesOf(clips[line.id] ?? '');
      total += bytes.length;
      expect(bytes.length, line.id).toBeGreaterThan(1500);
      // An MPEG audio frame sync right at the start (the tool writes no ID3 tag).
      expect(bytes[0], line.id).toBe(0xff);
      expect((bytes[1] ?? 0) & 0xe0, line.id).toBe(0xe0);
      const ms = manifest[line.id]?.ms ?? 0;
      expect(ms, line.id).toBeGreaterThan(300);
      expect(ms, line.id).toBeLessThan(2500);
    }
    expect(total).toBeLessThan(2 * 1024 * 1024);
  });
});
