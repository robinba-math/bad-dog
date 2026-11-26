import type { PlayerStats, RackSizeOption, RoundOutcome, RoundRecords, TimerPreset } from './types';

const STATS_KEY = 'bad-dog-stats-v1';
const PREFS_KEY = 'bad-dog-prefs-v1';

export interface PlayerPrefs {
  timerPreset: TimerPreset;
  rackSize: RackSizeOption;
}

export const DEFAULT_STATS: PlayerStats = {
  roundsPlayed: 0,
  bestScore: 0,
  bestScoreByTimer: {
    60: 0,
    90: 0,
    120: 0,
  },
  bestPercent: 0,
  totalWordsFound: 0,
  longestWordFound: '',
  pangramFinds: 0,
  topDogRounds: 0,
};

export const DEFAULT_PREFS: PlayerPrefs = {
  timerPreset: 90,
  rackSize: 'mixed',
};

export function loadStats(): PlayerStats {
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS, bestScoreByTimer: { ...DEFAULT_STATS.bestScoreByTimer } };
    const parsed = JSON.parse(raw) as Partial<PlayerStats> & { fullLengthFinds?: number };
    return {
      roundsPlayed: Number(parsed.roundsPlayed) || 0,
      bestScore: Number(parsed.bestScore) || 0,
      bestScoreByTimer: {
        60: Number(parsed.bestScoreByTimer?.[60]) || 0,
        90: Number(parsed.bestScoreByTimer?.[90]) || 0,
        120: Number(parsed.bestScoreByTimer?.[120]) || 0,
      },
      bestPercent: Number(parsed.bestPercent) || 0,
      totalWordsFound: Number(parsed.totalWordsFound) || 0,
      longestWordFound: typeof parsed.longestWordFound === 'string' ? parsed.longestWordFound : '',
      pangramFinds: Number(parsed.pangramFinds ?? parsed.fullLengthFinds) || 0,
      topDogRounds: Number(parsed.topDogRounds) || 0,
    };
  } catch {
    return { ...DEFAULT_STATS, bestScoreByTimer: { ...DEFAULT_STATS.bestScoreByTimer } };
  }
}

export function saveStats(stats: PlayerStats): void {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function recordRoundStats(
  prev: PlayerStats,
  outcome: RoundOutcome,
): { nextStats: PlayerStats; records: RoundRecords } {
  const percent =
    outcome.totalWords > 0 ? Math.round((outcome.foundWords.length / outcome.totalWords) * 100) : 0;

  let longest = prev.longestWordFound;
  for (const w of outcome.foundWords) {
    if (w.length > longest.length) {
      longest = w;
    }
  }

  const isNewBestScore = outcome.score > 0 && outcome.score > prev.bestScore;
  const isNewTimerBest =
    outcome.score > 0 && outcome.score > (prev.bestScoreByTimer[outcome.timerPreset] ?? 0);
  const isNewBestPercent = percent > 0 && percent > prev.bestPercent;

  const nextStats: PlayerStats = {
    roundsPlayed: prev.roundsPlayed + 1,
    bestScore: Math.max(prev.bestScore, outcome.score),
    bestScoreByTimer: {
      ...prev.bestScoreByTimer,
      [outcome.timerPreset]: Math.max(
        prev.bestScoreByTimer[outcome.timerPreset] ?? 0,
        outcome.score,
      ),
    },
    bestPercent: Math.max(prev.bestPercent, percent),
    totalWordsFound: prev.totalWordsFound + outcome.foundWords.length,
    longestWordFound: longest,
    pangramFinds: prev.pangramFinds + (outcome.foundPangram ? 1 : 0),
    topDogRounds: prev.topDogRounds + (outcome.rank.id === 'top-dog' ? 1 : 0),
  };

  return {
    nextStats,
    records: { isNewBestScore, isNewTimerBest, isNewBestPercent },
  };
}

export function loadPrefs(): PlayerPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<PlayerPrefs>;
    const timerPreset: TimerPreset =
      parsed.timerPreset === 60 || parsed.timerPreset === 90 || parsed.timerPreset === 120
        ? parsed.timerPreset
        : 90;
    const rackSize: RackSizeOption =
      parsed.rackSize === 4 || parsed.rackSize === 5 || parsed.rackSize === 'mixed'
        ? parsed.rackSize
        : 'mixed';
    return { timerPreset, rackSize };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs: PlayerPrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
