export type GameScreen =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'WORDLE'
  | 'WORD_SEA'
  | 'ROUND_SUMMARY'
  | 'REWARD_WORLD'
  | 'LEADERBOARD'
  | 'RULES'
  | 'ACCOUNT'
  | 'ADMIN'
  | 'PRIVACY'
  | 'TERMS';

export type LexiconMode = 'standard' | 'dialect';

export type SeasonTheme = 'default' | 'christmas' | 'new_year' | 'easter';

export interface AppSettings {
  theme: SeasonTheme;
  effectsEnabled: boolean;
  roundSeconds: number;
  leaderboardLimit: number;
  enableWordBuilder: boolean;
  enableWordle: boolean;
  enableWordSea: boolean;
  enableDialectMode: boolean;
  enableOvertime: boolean;
  wordleDailyLimit: number;
  maintenanceMode: boolean;
  announcementEnabled: boolean;
  announcementText: string;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'christmas',
  effectsEnabled: true,
  roundSeconds: 90,
  leaderboardLimit: 10,
  enableWordBuilder: true,
  enableWordle: true,
  enableWordSea: true,
  enableDialectMode: true,
  enableOvertime: true,
  wordleDailyLimit: 3,
  maintenanceMode: false,
  announcementEnabled: false,
  announcementText: '',
};

export interface AdminEmailRecord {
  id: string;
  email: string;
  addedByUid: string;
  addedAtMs: number;
}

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

export type WordSeaDirection = 'horizontal' | 'vertical' | 'diagonal';

export interface WordSeaCell {
  row: number;
  col: number;
}

export interface WordSeaTargetWord {
  word: string;
  cells: WordSeaCell[];
  direction: WordSeaDirection;
  reversed: boolean;
  score: number;
}

export interface WordSeaPuzzle {
  grid: string[][];
  words: WordSeaTargetWord[];
  lexiconMode: LexiconMode;
}

export interface WordSeaLeaderboardEntry {
  id: string;
  uid: string;
  displayName: string;
  score: number;
  wordsCount: number;
  longestWord: string;
  lexiconMode: LexiconMode;
  createdAtMs: number;
}

export interface DailyStatsRecord {
  day: string;
  month: string;
  builderCount: number;
  builderScoreSum: number;
  wordleCount: number;
  wordleWins: number;
  wordSeaCount: number;
  wordSeaScoreSum: number;
  guestCount: number;
}
