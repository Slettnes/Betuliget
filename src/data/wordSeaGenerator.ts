import { DIALECT_WORD_SET } from './hungarianDialects';
import {
  HUNGARIAN_WORD_SET,
  SIX_LETTER_STANDARD_TARGETS,
  getLetterPoints,
} from './hungarianLexicon';
import type {
  LexiconMode,
  WordSeaCell,
  WordSeaDirection,
  WordSeaPuzzle,
  WordSeaTargetWord,
} from '../types/game';

export const WORD_SEA_SIZE = 7;
export const WORD_SEA_SECONDS = 150;
export const WORD_SEA_MAX_WORDS = 20;

interface DirectionVector {
  dr: number;
  dc: number;
  direction: WordSeaDirection;
  reversed: boolean;
}

const ALL_DIRECTIONS: DirectionVector[] = [
  { dr: 0, dc: 1, direction: 'horizontal', reversed: false },
  { dr: 0, dc: -1, direction: 'horizontal', reversed: true },
  { dr: 1, dc: 0, direction: 'vertical', reversed: false },
  { dr: -1, dc: 0, direction: 'vertical', reversed: true },
  { dr: 1, dc: 1, direction: 'diagonal', reversed: false },
  { dr: -1, dc: -1, direction: 'diagonal', reversed: true },
  { dr: 1, dc: -1, direction: 'diagonal', reversed: false },
  { dr: -1, dc: 1, direction: 'diagonal', reversed: true },
];

const HU_FILL_ALPHABET: string[] = Array.from(
  'EEEEEEEEEAAAAAAAAAATTTTTTTTLLLLLLLNNNNNNSSSSSSRRRRRRIIIIIIOOOOOOKKKKKKKMMMMDDDBBBGGGVHHÁÁÁÉÉÉPPPJJJZZZFFÖÓÜÚŐŰ',
);

const CLEAN_WORD_REGEX = /^[a-záéíóöőúüű]{3,7}$/;

let cachedStandardCandidates: string[] | null = null;
let cachedDialectCandidates: string[] | null = null;

function getCandidateWords(mode: LexiconMode): string[] {
  if (mode === 'dialect') {
    if (!cachedDialectCandidates) {
      cachedDialectCandidates = Array.from(DIALECT_WORD_SET).filter((w) =>
        CLEAN_WORD_REGEX.test(w),
      );
    }
    return cachedDialectCandidates;
  }

  if (!cachedStandardCandidates) {
    const pool = new Set<string>(SIX_LETTER_STANDARD_TARGETS);
    for (const w of HUNGARIAN_WORD_SET) {
      if (CLEAN_WORD_REGEX.test(w) && w.length >= 4 && w.length <= 7) {
        pool.add(w);
        if (pool.size >= 4500) break;
      }
    }
    cachedStandardCandidates = Array.from(pool);
  }
  return cachedStandardCandidates;
}

export function scoreWordSeaWord(
  word: string,
  direction: WordSeaDirection,
  reversed: boolean,
): number {
  const len = word.length;
  const base =
    len === 3
      ? 15
      : len === 4
        ? 35
        : len === 5
          ? 65
          : len === 6
            ? 110
            : len === 7
              ? 175
              : 175;
  let letterSum = 0;
  for (const ch of word) {
    letterSum += getLetterPoints(ch);
  }
  let raw = base + letterSum * 5;
  if (direction === 'diagonal') raw = Math.round(raw * 1.25);
  if (reversed) raw = Math.round(raw * 1.15);
  return raw;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function canPlaceWord(
  grid: string[][],
  chars: string[],
  row: number,
  col: number,
  vec: DirectionVector,
): boolean {
  for (let i = 0; i < chars.length; i++) {
    const r = row + vec.dr * i;
    const c = col + vec.dc * i;
    if (r < 0 || r >= WORD_SEA_SIZE || c < 0 || c >= WORD_SEA_SIZE) return false;
    const cur = grid[r][c];
    if (cur !== '' && cur !== chars[i]) return false;
  }
  return true;
}

/**
 * Canonical undirected line identifier for a placed word.
 * Two words share the exact same key iff they lie on the same straight row, column, or diagonal.
 */
function getWordLineKey(word: WordSeaTargetWord): string {
  const first = word.cells[0];
  if (word.direction === 'horizontal') {
    return `H:${first.row}`;
  }
  if (word.direction === 'vertical') {
    return `V:${first.col}`;
  }
  const second = word.cells[1];
  const dr = Math.sign(second.row - first.row);
  const dc = Math.sign(second.col - first.col);
  // Down-right / Up-left diagonal (dr === dc)
  if (dr === dc) {
    return `D1:${first.row - first.col}`;
  }
  // Down-left / Up-right diagonal (dr === -dc)
  return `D2:${first.row + first.col}`;
}

/**
 * Keeps only non-collinear-overlapping words (preferring longer words first, allowing
 * true crossings in different directions), and caps the result at WORD_SEA_MAX_WORDS (20)
 * with balanced horizontal/vertical/diagonal representation.
 */
function filterCollinearOverlapsAndCap(rawWords: WordSeaTargetWord[]): WordSeaTargetWord[] {
  // Prioritize longer words, then higher score
  const sorted = [...rawWords].sort(
    (a, b) =>
      b.word.length - a.word.length ||
      b.score - a.score ||
      a.word.localeCompare(b.word, 'hu-HU'),
  );

  const occupiedByLine = new Map<string, Set<string>>();
  const nonOverlapping: WordSeaTargetWord[] = [];

  for (const item of sorted) {
    const lineKey = getWordLineKey(item);
    let lineCells = occupiedByLine.get(lineKey);
    if (!lineCells) {
      lineCells = new Set<string>();
      occupiedByLine.set(lineKey, lineCells);
    }

    // Drop if ANY cell on this same straight line is already used by a longer word
    // (eliminates both strict substrings like ház/háza and partial collinear overlaps).
    // Words in DIFFERENT directions (crossings) have different lineKeys and are ALLOWED!
    const overlapsSameLine = item.cells.some((cell) => lineCells!.has(`${cell.row},${cell.col}`));
    if (overlapsSameLine) continue;

    for (const cell of item.cells) {
      lineCells.add(`${cell.row},${cell.col}`);
    }
    nonOverlapping.push(item);
  }

  if (nonOverlapping.length <= WORD_SEA_MAX_WORDS) {
    return nonOverlapping;
  }

  // Round-robin pick across directions (longest words first within each direction) up to 20
  const buckets: Record<WordSeaDirection, WordSeaTargetWord[]> = {
    diagonal: nonOverlapping.filter((w) => w.direction === 'diagonal'),
    horizontal: nonOverlapping.filter((w) => w.direction === 'horizontal'),
    vertical: nonOverlapping.filter((w) => w.direction === 'vertical'),
  };

  const selected: WordSeaTargetWord[] = [];
  const order: WordSeaDirection[] = ['diagonal', 'horizontal', 'vertical'];
  let idx = 0;

  while (selected.length < WORD_SEA_MAX_WORDS) {
    let addedAny = false;
    for (const dir of order) {
      if (selected.length >= WORD_SEA_MAX_WORDS) break;
      const bucket = buckets[dir];
      if (idx < bucket.length) {
        selected.push(bucket[idx]);
        addedAny = true;
      }
    }
    if (!addedAny) break;
    idx += 1;
  }

  return selected.sort(
    (a, b) =>
      b.word.length - a.word.length ||
      b.score - a.score ||
      a.word.localeCompare(b.word, 'hu-HU'),
  );
}

function scanAllWordsOnGrid(grid: string[][], lexiconMode: LexiconMode): WordSeaTargetWord[] {
  const dict = lexiconMode === 'dialect' ? DIALECT_WORD_SET : HUNGARIAN_WORD_SET;
  const found = new Map<string, WordSeaTargetWord>();

  for (let r = 0; r < WORD_SEA_SIZE; r++) {
    for (let c = 0; c < WORD_SEA_SIZE; c++) {
      for (const vec of ALL_DIRECTIONS) {
        let word = '';
        const cells: WordSeaCell[] = [];
        for (let step = 0; step < WORD_SEA_SIZE; step++) {
          const nr = r + vec.dr * step;
          const nc = c + vec.dc * step;
          if (nr < 0 || nr >= WORD_SEA_SIZE || nc < 0 || nc >= WORD_SEA_SIZE) break;
          word += grid[nr][nc];
          cells.push({ row: nr, col: nc });
          if (step >= 2 && dict.has(word)) {
            const existing = found.get(word);
            if (!existing || (existing.reversed && !vec.reversed)) {
              found.set(word, {
                word,
                cells: [...cells],
                direction: vec.direction,
                reversed: vec.reversed,
                score: scoreWordSeaWord(word, vec.direction, vec.reversed),
              });
            }
          }
        }
      }
    }
  }

  return filterCollinearOverlapsAndCap(Array.from(found.values()));
}

export function generateWordSeaPuzzle(lexiconMode: LexiconMode): WordSeaPuzzle {
  const candidates = getCandidateWords(lexiconMode);
  const longSeeds = shuffle(candidates.filter((w) => w.length >= 5 && w.length <= 7));
  const midSeeds = shuffle(candidates.filter((w) => w.length >= 3 && w.length <= 5));
  const seedQueue = [...longSeeds.slice(0, 60), ...midSeeds.slice(0, 60)];

  let bestPuzzle: WordSeaPuzzle | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const grid: string[][] = Array.from({ length: WORD_SEA_SIZE }, () =>
      Array.from({ length: WORD_SEA_SIZE }, () => ''),
    );
    const placedWords = new Set<string>();
    const directionOrder = shuffle(ALL_DIRECTIONS);
    let dirCursor = 0;

    // Seed up to 14 balanced words cycling through ALL 8 directions
    for (const candidate of shuffle(seedQueue)) {
      if (placedWords.size >= 14) break;
      if (placedWords.has(candidate)) continue;
      const chars = Array.from(candidate);
      if (chars.length > WORD_SEA_SIZE) continue;

      let placed = false;
      for (let dTry = 0; dTry < ALL_DIRECTIONS.length && !placed; dTry++) {
        const vec = directionOrder[(dirCursor + dTry) % ALL_DIRECTIONS.length];
        const rows = shuffle([0, 1, 2, 3, 4, 5, 6]);
        const cols = shuffle([0, 1, 2, 3, 4, 5, 6]);
        for (const r of rows) {
          for (const c of cols) {
            if (canPlaceWord(grid, chars, r, c, vec)) {
              for (let i = 0; i < chars.length; i++) {
                grid[r + vec.dr * i][c + vec.dc * i] = chars[i];
              }
              placedWords.add(candidate);
              dirCursor++;
              placed = true;
              break;
            }
          }
          if (placed) break;
        }
      }
    }

    // Fill remaining cells with Hungarian letter frequency distribution
    for (let r = 0; r < WORD_SEA_SIZE; r++) {
      for (let c = 0; c < WORD_SEA_SIZE; c++) {
        if (grid[r][c] === '') {
          const ch = HU_FILL_ALPHABET[Math.floor(Math.random() * HU_FILL_ALPHABET.length)];
          grid[r][c] = ch.toLocaleLowerCase('hu-HU');
        }
      }
    }

    const words = scanAllWordsOnGrid(grid, lexiconMode);
    const puzzle: WordSeaPuzzle = { grid, words, lexiconMode };
    if (!bestPuzzle || puzzle.words.length > bestPuzzle.words.length) {
      bestPuzzle = puzzle;
    }
    const minDesired = lexiconMode === 'dialect' ? 7 : 15;
    if (puzzle.words.length >= minDesired) {
      return puzzle;
    }
  }

  return bestPuzzle!;
}

/**
 * Snaps pointer start & current cells strictly onto the nearest of the 8 straight-line directions
 * (horizontal, vertical, or 45-degree diagonal) so touch dragging feels effortless and exact.
 */
export function getLineCellsBetween(start: WordSeaCell, end: WordSeaCell): WordSeaCell[] {
  const dr = end.row - start.row;
  const dc = end.col - start.col;
  if (dr === 0 && dc === 0) return [{ row: start.row, col: start.col }];

  const absR = Math.abs(dr);
  const absC = Math.abs(dc);
  let stepR = 0;
  let stepC = 0;
  let steps = 0;

  if (absR === 0) {
    stepC = Math.sign(dc);
    steps = absC;
  } else if (absC === 0) {
    stepR = Math.sign(dr);
    steps = absR;
  } else if (absR === absC) {
    stepR = Math.sign(dr);
    stepC = Math.sign(dc);
    steps = absR;
  } else {
    // Snap to closest of the 8 rays by angle
    const angle = Math.atan2(dr, dc);
    const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
    stepR = Math.round(Math.sin(snapped));
    stepC = Math.round(Math.cos(snapped));
    if (stepR !== 0 && stepC !== 0) {
      steps = Math.round((absR + absC) / 2);
    } else if (stepR !== 0) {
      steps = absR;
    } else {
      steps = absC;
    }
  }

  const cells: WordSeaCell[] = [];
  for (let i = 0; i <= steps; i++) {
    const r = start.row + stepR * i;
    const c = start.col + stepC * i;
    if (r < 0 || r >= WORD_SEA_SIZE || c < 0 || c >= WORD_SEA_SIZE) break;
    cells.push({ row: r, col: c });
  }
  return cells;
}

export function extractWordFromCells(grid: string[][], cells: WordSeaCell[]): string {
  return cells.map((cell) => grid[cell.row][cell.col]).join('');
}

export function getDirectionLabelHu(direction: WordSeaDirection, reversed: boolean): string {
  if (direction === 'horizontal') return reversed ? 'Visszafelé vízszintes' : 'Vízszintes';
  if (direction === 'vertical') return reversed ? 'Felfelé függőleges' : 'Függőleges';
  return reversed ? 'Visszafelé átlós' : 'Átlós';
}
