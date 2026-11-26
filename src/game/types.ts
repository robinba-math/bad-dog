export type TimerPreset = 60 | 90 | 120;

export type RackSizeOption = 'mixed' | 4 | 5;

export type GamePhase = 'playing' | 'ended';

export type DogMood =
  | 'idle'
  | 'typing'
  | 'good'
  | 'big'
  | 'bad'
  | 'duplicate'
  | 'hurry'
  | 'sad'
  | 'roundOver';

export interface Puzzle {
  id: string;
  rackKey: string;
  letters: string[];
  words: string[];
  wordsByLength: Record<number, string[]>;
  lengths: number[];
  pangrams: string[];
  maxLength: number;
  maxPossibleScore: number;
}

export type GuessStatus =
  | 'found'
  | 'duplicate'
  | 'too_short'
  | 'invalid_letters'
  | 'not_a_word';

export interface GuessResult {
  status: GuessStatus;
  word: string;
  points: number;
  isPangram: boolean;
}

export type DogRankId =
  | 'bad-dog'
  | 'cheeky-pup'
  | 'good-boy'
  | 'best-friend'
  | 'top-dog';

export interface DogRank {
  id: DogRankId;
  title: string;
  subtitle: string;
  minPercent: number;
}

export interface PlayerStats {
  roundsPlayed: number;
  bestScore: number;
  bestScoreByTimer: Record<TimerPreset, number>;
  bestPercent: number;
  totalWordsFound: number;
  longestWordFound: string;
  pangramFinds: number;
  topDogRounds: number;
}

export interface RoundOutcome {
  score: number;
  timerPreset: TimerPreset;
  foundWords: string[];
  totalWords: number;
  foundPangram: boolean;
  rank: DogRank;
}

export interface RoundRecords {
  isNewBestScore: boolean;
  isNewTimerBest: boolean;
  isNewBestPercent: boolean;
}
