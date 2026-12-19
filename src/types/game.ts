export type GameScreen =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'ROUND_SUMMARY'
  | 'REWARD_WORLD'
  | 'LEADERBOARD'
  | 'RULES'
  | 'PRIVACY'
  | 'TERMS';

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
}

export interface RoundPuzzle {
  anchorWord: string;
  tiles: LetterTile[];
  possibleWords: string[];
}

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
