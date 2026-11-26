import { describe, expect, it } from 'vitest';
import {
  buildPuzzleFromRack,
  canBuildFromRack,
  createPuzzle,
  evaluateGuess,
  getDogRank,
  getValidWordsForRack,
  isPangramWord,
  PANGRAM_BONUS,
  scoreWord,
} from './engine';
import { DEFAULT_STATS, recordRoundStats } from './storage';

describe('Bad Dog reusable-letter anagram engine', () => {
  it('generates sorted ascending-length everyday words allowing repeated letters', () => {
    const words = getValidWordsForRack('AERT');
    expect(words).toContain('ARE');
    expect(words).toContain('TREAT');
    expect(words).toContain('TEETER');
    expect(words).toContain('TATTER');
    expect(words).toContain('RETREAT');
    // Words like EKE, CREEK, BARB, EAGLE, BEAGLE, LEDE, CORGI should all be accepted
    const cekr = getValidWordsForRack('CEKR');
    expect(cekr).toContain('EKE');
    expect(cekr).toContain('CREEK');
    expect(getValidWordsForRack('ABKR')).toContain('BARB');
    expect(getValidWordsForRack('ABEGL')).toContain('EAGLE');
    expect(getValidWordsForRack('ABEGL')).toContain('BEAGLE');
    expect(getValidWordsForRack('DELS')).toContain('LEDE');
    expect(getValidWordsForRack('CGIOR')).toContain('CORGI');
    // Real plurals are included; weird uncountable/Scrabble-only plurals are excluded
    const dgos = getValidWordsForRack('DGOS');
    expect(dgos).toContain('DODO');
    expect(dgos).toContain('DODOS');
    expect(dgos).toContain('SOD');
    expect(dgos).toContain('SODS');
    expect(dgos).not.toContain('DOSS');
    expect(dgos).not.toContain('GOOS');
    expect(getValidWordsForRack('EPSU')).not.toContain('PUSES');
    expect(getValidWordsForRack('DMSU')).not.toContain('MUDS');
    expect(getValidWordsForRack('BENOS')).toContain('BONBONS');
    expect(getValidWordsForRack('BENOS')).toContain('OBOES');
    expect(getValidWordsForRack('CEKRS')).toContain('CREEKS');
    // Obscure Scrabble jargon, subtitle fragments, and proper nouns should be excluded
    expect(words).not.toContain('TATE');
    expect(getValidWordsForRack('AELS')).not.toContain('AAL');
    expect(getValidWordsForRack('AEKZ')).not.toContain('KAE');
    expect(getValidWordsForRack('AINST')).not.toContain('AIN');
    // Verify strictly ascending length, then alphabetical
    for (let i = 1; i < words.length; i++) {
      const prev = words[i - 1];
      const curr = words[i];
      if (prev.length === curr.length) {
        expect(prev.localeCompare(curr)).toBeLessThan(0);
      } else {
        expect(prev.length).toBeLessThan(curr.length);
      }
    }
  });

  it('allows unlimited reuse of rack letters and rejects outside letters', () => {
    expect(canBuildFromRack('RETREAT', ['A', 'E', 'R', 'T'])).toBe(true);
    expect(canBuildFromRack('TATTERER', ['A', 'E', 'R', 'T'])).toBe(true);
    expect(canBuildFromRack('DOGGO', ['D', 'O', 'G', 'S'])).toBe(true);
    expect(canBuildFromRack('BARK', ['D', 'O', 'G', 'S'])).toBe(false);
  });

  it('detects pangrams and awards pangram bonus scoring', () => {
    expect(isPangramWord('BARK', ['A', 'B', 'K', 'R'])).toBe(true);
    expect(isPangramWord('BARB', ['A', 'B', 'K', 'R'])).toBe(false);
    expect(scoreWord('BARK', true)).toBe(250 + PANGRAM_BONUS);
    expect(scoreWord('RETREAT', true)).toBe(1300 + PANGRAM_BONUS);
    expect(scoreWord('ABRACADABRA', false)).toBe(1300 + 4 * 500);
  });

  it('evaluates all guess statuses accurately', () => {
    const puzzle = buildPuzzleFromRack('AERT');
    const validSet = new Set(puzzle.words);
    const foundSet = new Set<string>(['ARE']);

    expect(evaluateGuess('AR', puzzle.letters, validSet, foundSet).status).toBe('too_short');
    expect(evaluateGuess('DOG', puzzle.letters, validSet, foundSet).status).toBe('invalid_letters');
    expect(evaluateGuess('ARE', puzzle.letters, validSet, foundSet).status).toBe('duplicate');
    expect(evaluateGuess('RRR', puzzle.letters, validSet, foundSet).status).toBe('not_a_word');

    const repeated = evaluateGuess('TREE', puzzle.letters, validSet, foundSet);
    expect(repeated.status).toBe('found');
    expect(repeated.isPangram).toBe(false);
    expect(repeated.points).toBe(scoreWord('TREE', false));

    const pangram = evaluateGuess('TREAT', puzzle.letters, validSet, foundSet);
    expect(pangram.status).toBe('found');
    expect(pangram.isPangram).toBe(true);
    expect(pangram.points).toBe(500 + PANGRAM_BONUS);
  });

  it('creates sweet-spot 4- and 5-letter puzzles with 14-55 valid words and pangrams', () => {
    for (const size of [4, 5, 'mixed'] as const) {
      const puzzle = createPuzzle(size);
      expect(puzzle.words.length).toBeGreaterThanOrEqual(14);
      expect(puzzle.words.length).toBeLessThanOrEqual(55);
      expect(puzzle.pangrams.length).toBeGreaterThanOrEqual(1);
      if (size !== 'mixed') {
        expect(puzzle.letters.length).toBe(size);
      } else {
        expect([4, 5]).toContain(puzzle.letters.length);
      }
    }
  });

  it('assigns Good Boy / Bad Dog ranks appropriately', () => {
    expect(getDogRank(2, 40, false).id).toBe('bad-dog');
    expect(getDogRank(10, 40, false).id).toBe('cheeky-pup');
    expect(getDogRank(20, 40, false).id).toBe('good-boy');
    expect(getDogRank(28, 40, false).id).toBe('best-friend');
    expect(getDogRank(35, 40, false).id).toBe('top-dog');
    // 75% + pangram earns Top Dog
    expect(getDogRank(30, 40, true).id).toBe('top-dog');
  });

  it('records local stats and high scores accurately', () => {
    const rank = getDogRank(30, 40, true);
    const { nextStats, records } = recordRoundStats(DEFAULT_STATS, {
      score: 4200,
      timerPreset: 90,
      foundWords: ['BAR', 'BARB', 'BARK'],
      totalWords: 40,
      foundPangram: true,
      rank,
    });
    expect(nextStats.roundsPlayed).toBe(1);
    expect(nextStats.bestScore).toBe(4200);
    expect(nextStats.bestScoreByTimer[90]).toBe(4200);
    expect(nextStats.longestWordFound).toBe('BARB');
    expect(nextStats.pangramFinds).toBe(1);
    expect(nextStats.topDogRounds).toBe(1);
    expect(records.isNewBestScore).toBe(true);
    expect(records.isNewTimerBest).toBe(true);
  });
});
