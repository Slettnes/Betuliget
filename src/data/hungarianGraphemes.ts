/**
 * Hungarian multi-letter consonants ordered longest-first so `dzs` matches before `dz`.
 * Each entry counts as a single letter slot in the 5-letter Szókitaláló game.
 */
export const HUNGARIAN_MULTI_CONSONANTS = [
  'dzs',
  'cs',
  'dz',
  'gy',
  'ly',
  'ny',
  'sz',
  'ty',
  'zs',
] as const;

export const HUNGARIAN_MULTI_CONSONANTS_UPPER = [
  'CS',
  'DZ',
  'DZS',
  'GY',
  'LY',
  'NY',
  'SZ',
  'TY',
  'ZS',
] as const;

const MULTI_SET_UPPER = new Set<string>(HUNGARIAN_MULTI_CONSONANTS_UPPER);

/**
 * Splits a Hungarian word into lowercase grapheme tokens treating CS, DZ, DZS, GY, LY, NY, SZ, TY, ZS
 * each as a single token (left-to-right greedy longest match).
 */
export function tokenizeHungarianGraphemes(word: string): string[] {
  const lower = word.trim().toLocaleLowerCase('hu-HU');
  const tokens: string[] = [];
  let i = 0;
  while (i < lower.length) {
    let matched = false;
    for (const multi of HUNGARIAN_MULTI_CONSONANTS) {
      if (lower.startsWith(multi, i)) {
        tokens.push(multi);
        i += multi.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      tokens.push(lower[i]);
      i += 1;
    }
  }
  return tokens;
}

/**
 * Appends a single physical keyboard character to a live uppercase token buffer,
 * automatically merging trailing sequences into Hungarian multi-letter consonants
 * (`S`+`Z` → `SZ`, `D`+`Z`+`S` → `DZS`, etc.) even when the buffer is at `maxLength`.
 */
export function appendPhysicalKeyToTokens(
  prevTokens: string[],
  rawChar: string,
  maxLength: number,
): string[] {
  const upper = rawChar.toLocaleUpperCase('hu-HU');
  if (prevTokens.length > 0) {
    const last = prevTokens[prevTokens.length - 1];
    const merged = last + upper;
    if (MULTI_SET_UPPER.has(merged)) {
      return [...prevTokens.slice(0, -1), merged];
    }
  }
  if (prevTokens.length >= maxLength) return prevTokens;
  return [...prevTokens, upper];
}
