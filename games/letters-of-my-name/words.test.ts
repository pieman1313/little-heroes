import { describe, expect, it } from 'vitest';
import { normalizeName, random } from '@kit';
import {
  FALLBACK_WORDS,
  MAX_LETTERS,
  chooseWords,
  fitWord,
  lookAlikesOf,
  pickExtras,
  splitWord,
} from './words';

describe('splitWord', () => {
  it('gives one unit per letter, each with its slot', () => {
    const word = splitWord('ANA');
    expect(word.letters).toEqual(['A', 'N', 'A']);
    expect(word.parts).toEqual([
      { kind: 'letter', letter: 'A', slot: 0 },
      { kind: 'letter', letter: 'N', slot: 1 },
      { kind: 'letter', letter: 'A', slot: 2 },
    ]);
    expect(word.text).toBe('ANA');
  });

  it('marks hyphens and spaces as separators, not letters', () => {
    const hyphen = splitWord('ANA-MARIA');
    expect(hyphen.letters.join('')).toBe('ANAMARIA');
    expect(hyphen.parts[3]).toEqual({ kind: 'separator', char: '-' });
    expect(hyphen.parts[4]).toEqual({ kind: 'letter', letter: 'M', slot: 3 });
    expect(hyphen.text).toBe('ANA-MARIA');

    const space = splitWord('ANA MARIA');
    expect(space.parts[3]).toEqual({ kind: 'separator', char: ' ' });
    expect(space.letters).toHaveLength(8);
  });

  it('keeps Ă Â Î Ș Ț as letters of their own', () => {
    const word = splitWord(normalizeName('ștefan țăndărică'));
    expect(word.letters.slice(0, 6)).toEqual(['Ș', 'T', 'E', 'F', 'A', 'N']);
    expect(word.letters[0]?.codePointAt(0)).toBe(0x0218);
    expect(word.letters).toContain('Ț');
    expect(word.letters).toContain('Ă');
    expect(splitWord('ÂÎ').letters).toEqual(['Â', 'Î']);
  });

  it('composes decomposed letters and keeps marks with their letter', () => {
    // S + combining comma below, A + combining breve.
    expect(splitWord('ȘĂ').letters).toEqual(['Ș', 'Ă']);
    // A mark with no composed form stays with its letter: still one stone.
    expect(splitWord('X́Y').letters).toEqual(['X́', 'Y']);
  });

  it('drops separators at the ends or in a row, and anything that is not a letter', () => {
    expect(splitWord('-ANA--MARIA-').text).toBe('ANA-MARIA');
    expect(splitWord(' ANA ').text).toBe('ANA');
    expect(splitWord('ANA2!').text).toBe('ANA');
    expect(splitWord('').letters).toEqual([]);
  });
});

describe('fitWord', () => {
  it('leaves words of up to 12 letters alone', () => {
    expect(fitWord('ANA')).toBe('ANA');
    expect(fitWord('ȘTEFAN-ANDREI')).toBe('ȘTEFAN-ANDREI');
    expect(splitWord('ȘTEFAN-ANDREI').letters).toHaveLength(MAX_LETTERS);
  });

  it('drops whole parts from the end of longer words', () => {
    expect(fitWord('ANA-MARIA POPESCU')).toBe('ANA-MARIA');
    expect(fitWord('MARIA-CRISTINA')).toBe('MARIA');
    expect(fitWord('ANA MARIA IOANA')).toBe('ANA MARIA');
  });

  it('keeps a first part that is too long on its own', () => {
    expect(fitWord('MAXIMILIANUSES')).toBe('MAXIMILIANUSES');
    expect(fitWord('MAXIMILIANUSES ION')).toBe('MAXIMILIANUSES');
  });

  it('gives an empty word for no letters', () => {
    expect(fitWord('')).toBe('');
  });
});

describe('chooseWords', () => {
  it('starts every round with his name', () => {
    for (let seed = 0; seed < 20; seed++) {
      const { words, noName } = chooseWords(
        { childName: 'ANA', words: ['BUNICA', 'TATA', 'REX'] },
        random(seed),
      );
      expect(words[0]).toBe('ANA');
      expect(words).toHaveLength(3);
      expect(noName).toBe(false);
    }
  });

  it('picks the other words from the profile at random, without repeats', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const { words } = chooseWords(
        { childName: 'ANA', words: ['BUNICA', 'TATA', 'REX', 'MIHAI'] },
        random(seed),
      );
      expect(new Set(words).size).toBe(3);
      for (const word of words.slice(1)) {
        expect(['BUNICA', 'TATA', 'REX', 'MIHAI']).toContain(word);
        seen.add(word);
      }
    }
    expect(seen.size).toBe(4);
  });

  it('plays MAMA, TATA and ANA when no name is set', () => {
    const { words, noName } = chooseWords({ childName: '', words: ['BUNICA'] }, random(1));
    expect(noName).toBe(true);
    expect([...words].sort()).toEqual([...FALLBACK_WORDS].sort());
  });

  it('fills in with MAMA and TATA, then ANA, when the profile has too few words', () => {
    expect([...chooseWords({ childName: 'ION', words: [] }, random(3)).words].sort()).toEqual([
      'ION',
      'MAMA',
      'TATA',
    ]);
    expect(chooseWords({ childName: 'MAMA', words: [] }, random(3)).words.sort()).toEqual([
      'ANA',
      'MAMA',
      'TATA',
    ]);
    const one = chooseWords({ childName: 'ION', words: ['REX'] }, random(5)).words;
    expect(one[0]).toBe('ION');
    expect(one[1]).toBe('REX');
    expect(['MAMA', 'TATA']).toContain(one[2]);
  });

  it('normalizes, fits and de-duplicates the words', () => {
    const { words } = chooseWords(
      { childName: 'ana-maria popescu', words: ['ANA-MARIA', 'ştefan'] },
      random(2),
    );
    expect(words[0]).toBe('ANA-MARIA');
    expect(words).toContain('ȘTEFAN');
    expect(words.filter((word) => word === 'ANA-MARIA')).toHaveLength(1);
  });

  it('gives the same words for the same seed', () => {
    const profile = { childName: 'ANA', words: ['BUNICA', 'TATA', 'REX', 'MIHAI'] };
    expect(chooseWords(profile, random(9))).toEqual(chooseWords(profile, random(9)));
  });
});

describe('extra letters', () => {
  it('knows the look-alikes', () => {
    expect(lookAlikesOf('A')).toEqual(['Ă', 'Â']);
    expect(lookAlikesOf('Ă')).toEqual(['A', 'Â']);
    expect(lookAlikesOf('Ș')).toEqual(['S']);
    expect(lookAlikesOf('N')).toEqual(['M']);
    expect(lookAlikesOf('B')).toEqual([]);
  });

  it('picks clearly different letters', () => {
    for (let seed = 0; seed < 30; seed++) {
      const extras = pickExtras(['A', 'N', 'A'], 2, 'different', random(seed));
      expect(extras).toHaveLength(2);
      for (const letter of extras) {
        expect(['A', 'N', 'Ă', 'Â', 'M']).not.toContain(letter);
        expect(letter).toMatch(/^[A-Z]$/);
      }
      expect(new Set(extras).size).toBe(2);
    }
  });

  it('includes look-alikes at the look-alike level', () => {
    for (let seed = 0; seed < 30; seed++) {
      const extras = pickExtras(['A', 'N', 'A'], 3, 'lookAlike', random(seed));
      expect(extras).toHaveLength(3);
      const similar = extras.filter((letter) => ['Ă', 'Â', 'M'].includes(letter));
      expect(similar.length).toBeGreaterThanOrEqual(1);
      expect(similar.length).toBeLessThanOrEqual(2);
      expect(extras).not.toContain('A');
      expect(extras).not.toContain('N');
    }
    const stefan = pickExtras([...'ȘTEFAN'], 3, 'lookAlike', random(4));
    expect(stefan.filter((letter) => ['S', 'Ț', 'Ă', 'Â', 'M'].includes(letter)).length).toBe(2);
  });

  it('never repeats a letter of the word', () => {
    for (const kind of ['different', 'lookAlike', 'any'] as const) {
      for (let seed = 0; seed < 20; seed++) {
        const extras = pickExtras([...'ȘTEFAN'], 3, kind, random(seed));
        expect(extras).toHaveLength(3);
        for (const letter of extras) expect([...'ȘTEFAN']).not.toContain(letter);
      }
    }
  });

  it('adds nothing when no extras are wanted', () => {
    expect(pickExtras(['A'], 0, 'any', random(1))).toEqual([]);
  });
});
