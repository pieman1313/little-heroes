import { describe, expect, it } from 'vitest';
import { normalizeName, normalizeWords } from './names';

describe('normalizeName', () => {
  it('upper-cases with Romanian rules', () => {
    expect(normalizeName('ana')).toBe('ANA');
    expect(normalizeName('ioana')).toBe('IOANA');
    expect(normalizeName('ăâîșț')).toBe('ĂÂÎȘȚ');
    expect(normalizeName('înger')).toBe('ÎNGER');
  });

  it('turns cedilla Ş and Ţ into the comma-below Ș and Ț', () => {
    expect(normalizeName('ŞTEFAN')).toBe('ȘTEFAN');
    expect(normalizeName('ştefan')).toBe('ȘTEFAN');
    expect(normalizeName('Ţară')).toBe('ȚARĂ');
    expect(normalizeName('ţ')).toBe('Ț');
    expect(normalizeName('ŞTEFAN').codePointAt(0)).toBe(0x0218);
    expect(normalizeName('ţ').codePointAt(0)).toBe(0x021a);
  });

  it('composes decomposed letters (NFC)', () => {
    // S + combining cedilla, S + combining comma below, A + combining breve.
    expect(normalizeName('Ştefan')).toBe('ȘTEFAN');
    expect(normalizeName('ștefan')).toBe('ȘTEFAN');
    const breve = normalizeName('ă');
    expect(breve).toBe('Ă');
    expect(breve).toHaveLength(1);
  });

  it('keeps Romanian letters distinct from their plain look-alikes', () => {
    expect(normalizeName('ș')).not.toBe(normalizeName('s'));
    expect(normalizeName('ă')).not.toBe(normalizeName('a'));
    expect(normalizeName('î')).not.toBe(normalizeName('i'));
  });

  it('keeps spaces and hyphens as single separators', () => {
    expect(normalizeName('ana-maria')).toBe('ANA-MARIA');
    expect(normalizeName('Ana - Maria')).toBe('ANA-MARIA');
    expect(normalizeName('ana–maria')).toBe('ANA-MARIA');
    expect(normalizeName('  ana   maria  ')).toBe('ANA MARIA');
    expect(normalizeName('ana\tmaria')).toBe('ANA MARIA');
    expect(normalizeName('-ana-')).toBe('ANA');
  });

  it('drops digits, punctuation and emoji', () => {
    expect(normalizeName('Ioana2!')).toBe('IOANA');
    expect(normalizeName('🦸 Max.')).toBe('MAX');
    expect(normalizeName('123')).toBe('');
    expect(normalizeName('')).toBe('');
  });

  it('is idempotent', () => {
    for (const raw of ['ştefan', 'ana - maria', 'Ţ', 'Îngeraș']) {
      const once = normalizeName(raw);
      expect(normalizeName(once)).toBe(once);
    }
  });
});

describe('normalizeWords', () => {
  it('normalizes, drops empty words and repeats', () => {
    expect(normalizeWords(['mama', 'TATA', 'Mama', '', '42', 'ţuţu'])).toEqual([
      'MAMA',
      'TATA',
      'ȚUȚU',
    ]);
  });
});
