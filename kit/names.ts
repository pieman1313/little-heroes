/** Cedilla letters that some keyboards produce, mapped to the correct Romanian comma-below letters. */
const COMMA_BELOW: Record<string, string> = {
  Ş: 'Ș', // U+015E → U+0218
  ş: 'ș', // U+015F → U+0219
  Ţ: 'Ț', // U+0162 → U+021A
  ţ: 'ț', // U+0163 → U+021B
};

/**
 * Turns a name or word as typed by a grown-up into the form every game uses:
 *
 * - NFC-normalized and upper-cased with Romanian rules (`toLocaleUpperCase('ro-RO')`);
 * - cedilla Ş/Ţ become the comma-below Ș/Ț (U+0218, U+021A);
 * - spaces and hyphens are kept as single separators, trimmed at the ends;
 * - anything that isn't a letter, a space or a hyphen (digits, punctuation, emoji) is dropped.
 *
 * Ă Â Î Ș Ț stay letters of their own: `normalizeName('ș') !== normalizeName('s')`.
 */
export function normalizeName(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/[ŞşŢţ]/g, (letter) => COMMA_BELOW[letter] ?? letter)
    .toLocaleUpperCase('ro-RO')
    .replace(/[‐-―−]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{M} -]/gu, '')
    .replace(/ *- */g, '-')
    .replace(/-+/g, '-')
    .replace(/ +/g, ' ')
    .replace(/^[ -]+|[ -]+$/g, '')
    .normalize('NFC');
}

/** Normalizes a list of words, dropping empty ones and repeats. */
export function normalizeWords(words: readonly string[]): string[] {
  const seen = new Set<string>();
  for (const word of words) {
    const normalized = normalizeName(word);
    if (normalized) seen.add(normalized);
  }
  return [...seen];
}
