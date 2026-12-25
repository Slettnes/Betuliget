export type GameScreen =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'WORDLE'
  | 'ROUND_SUMMARY'
  | 'REWARD_WORLD'
  | 'LEADERBOARD'
  | 'RULES'
  | 'PRIVACY'
  | 'TERMS';

export type LexiconMode = 'standard' | 'dialect';

export interface DialectEntry {
  word: string;
  meaning: string;
  region: string;
}

export interface LetterTile {
  id: string;
  char: string;
  points: number;
}

export type DifficultyTier = 'Könnyű' | 'Közepes' | 'Haladó' | 'Mester';

export interface SolvedWord {
  word: string;
  score: number;
  baseLengthScore: number;
  letterPoints: number;
  comboMultiplier: number;
  difficulty: DifficultyTier;
  timestamp: number;
  overtime?: boolean;
}

export interface RoundPuzzle {
  anchorWord: string;
  tiles: LetterTile[];
  possibleWords: string[];
  lexiconMode: LexiconMode;
}

export interface RoundCompletionPayload {
  officialSolved: SolvedWord[];
  overtimeSolved: SolvedWord[];
  lexiconMode: LexiconMode;
}

export type WordleLetterState = 'correct' | 'present' | 'absent';

export interface UserProfile {
  uid: string;
  displayName: string;
  currentStreak: number;
  longestStreak: number;
  lastPlayedDay: string;
  totalGames: number;
  bestScore: number;
}

export interface LeaderboardEntry {
  id: string;
  uid: string;
  displayName: string;
  score: number;
  wordsCount: number;
  longestWord: string;
  highestWordScore: number;
  streakAtTime: number;
  createdAtMs: number;
}

export interface WorldPromptData {
  hungarianThemeTitle: string;
  hungarianDescription: string;
  worldPrompt: string;
}
