import { DICTIONARY_RAW } from '../data/dictionary';
import { FIVE_LETTER_RACKS, FOUR_LETTER_RACKS } from '../data/rootPool';
import type { DogRank, GuessResult, Puzzle, RackSizeOption } from './types';

let maskIndex: Map<number, string[]> | null = null;

export function wordToMask(word: string): number {
  const upper = word.toUpperCase();
  let mask = 0;
  for (let i = 0; i < upper.length; i++) {
    const code = upper.charCodeAt(i) - 65;
    if (code >= 0 && code < 26) {
      mask |= 1 << code;
    }
  }
  return mask;
}

function getMaskIndex(): Map<number, string[]> {
  if (maskIndex) return maskIndex;
  const map = new Map<number, string[]>();
  const words = DICTIONARY_RAW.split(' ');
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (!word) continue;
    const mask = wordToMask(word);
    const bucket = map.get(mask);
    if (bucket) {
      bucket.push(word);
    } else {
      map.set(mask, [word]);
    }
  }
  maskIndex = map;
  return map;
}

/**
 * Returns all valid 3+ letter Scrabble words that can be built using any
 * combination of letters from `rack` (reusing letters freely),
 * sorted in ascending length order and alphabetically within each length.
 */
export function getValidWordsForRack(rack: string): string[] {
  const index = getMaskIndex();
  const rackMask = wordToMask(rack);
  const results: string[] = [];

  for (let sub = rackMask; sub > 0; sub = (sub - 1) & rackMask) {
    const matches = index.get(sub);
    if (matches) {
      for (let i = 0; i < matches.length; i++) {
        results.push(matches[i]);
      }
    }
  }

  results.sort((a, b) => (a.length !== b.length ? a.length - b.length : a.localeCompare(b)));
  return results;
}

/**
 * Checks whether every letter in `guess` exists in `rackLetters`.
 * Letters on the rack may be reused any number of times.
 */
export function canBuildFromRack(guess: string, rackLetters: readonly string[]): boolean {
  const allowed = new Set(rackLetters.map((ch) => ch.toUpperCase()));
  const upper = guess.toUpperCase();
  if (upper.length === 0) return false;
  for (let i = 0; i < upper.length; i++) {
    if (!allowed.has(upper[i])) return false;
  }
  return true;
}

export function isPangramWord(word: string, rackLetters: readonly string[]): boolean {
  const rackMask = wordToMask(rackLetters.join(''));
  return rackMask > 0 && wordToMask(word) === rackMask;
}

const BASE_POINTS: Record<number, number> = {
  3: 100,
  4: 250,
  5: 500,
  6: 850,
  7: 1300,
};

export const PANGRAM_BONUS = 350;

export function scoreWord(word: string, isPangram: boolean): number {
  const len = word.length;
  const base = BASE_POINTS[len] ?? 1300 + Math.max(0, len - 7) * 500;
  return isPangram ? base + PANGRAM_BONUS : base;
}

export function scrambleLetters(
  letters: readonly string[],
  avoidWords?: ReadonlySet<string>,
): string[] {
  const arr = [...letters];
  if (arr.length <= 1) return arr;

  const original = arr.join('');
  for (let attempt = 0; attempt < 16; attempt++) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    const candidate = arr.join('');
    const isForbidden = avoidWords?.has(candidate) ?? false;
    if (candidate !== original && !isForbidden) {
      return arr;
    }
  }
  return arr;
}

export function buildPuzzleFromRack(rack: string): Puzzle {
  const uniqueLetters = Array.from(new Set(rack.trim().toUpperCase().replace(/[^A-Z]/g, '').split('')))
    .sort();
  const rackKey = uniqueLetters.join('');
  const rackMask = wordToMask(rackKey);

  const words = getValidWordsForRack(rackKey);
  const wordsByLength: Record<number, string[]> = {};
  const pangrams: string[] = [];
  const exactRackWords = new Set<string>();
  let maxLength = 0;
  let maxPossibleScore = 0;

  for (const w of words) {
    if (!wordsByLength[w.length]) {
      wordsByLength[w.length] = [];
    }
    wordsByLength[w.length].push(w);
    const isPan = wordToMask(w) === rackMask;
    if (isPan) pangrams.push(w);
    if (w.length === uniqueLetters.length) exactRackWords.add(w);
    if (w.length > maxLength) maxLength = w.length;
    maxPossibleScore += scoreWord(w, isPan);
  }

  const lengths = Object.keys(wordsByLength)
    .map(Number)
    .sort((a, b) => a - b);

  const letters = scrambleLetters(uniqueLetters, exactRackWords);

  return {
    id: `${rackKey}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    rackKey,
    letters,
    words,
    wordsByLength,
    lengths,
    pangrams,
    maxLength,
    maxPossibleScore,
  };
}

export function createPuzzle(
  sizeOption: RackSizeOption = 'mixed',
  recentRacks?: ReadonlySet<string>,
): Puzzle {
  let pool: readonly string[];
  if (sizeOption === 4) {
    pool = FOUR_LETTER_RACKS;
  } else if (sizeOption === 5) {
    pool = FIVE_LETTER_RACKS;
  } else {
    pool = Math.random() < 0.5 ? FOUR_LETTER_RACKS : FIVE_LETTER_RACKS;
  }

  let candidate = pool[Math.floor(Math.random() * pool.length)];
  if (recentRacks && recentRacks.size < pool.length) {
    for (let tries = 0; tries < 20; tries++) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (!recentRacks.has(pick)) {
        candidate = pick;
        break;
      }
    }
  }

  return buildPuzzleFromRack(candidate);
}

export function evaluateGuess(
  rawGuess: string,
  rackLetters: readonly string[],
  validWordSet: ReadonlySet<string>,
  foundWordSet: ReadonlySet<string>,
): GuessResult {
  const word = rawGuess.trim().toUpperCase().replace(/[^A-Z]/g, '');

  if (word.length < 3) {
    return { status: 'too_short', word, points: 0, isPangram: false };
  }

  if (!canBuildFromRack(word, rackLetters)) {
    return { status: 'invalid_letters', word, points: 0, isPangram: false };
  }

  if (foundWordSet.has(word)) {
    return { status: 'duplicate', word, points: 0, isPangram: false };
  }

  if (!validWordSet.has(word)) {
    return { status: 'not_a_word', word, points: 0, isPangram: false };
  }

  const isPangram = isPangramWord(word, rackLetters);
  const points = scoreWord(word, isPangram);
  return { status: 'found', word, points, isPangram };
}

export const DOG_RANKS: readonly DogRank[] = [
  {
    id: 'bad-dog',
    title: 'Bad Dog!',
    subtitle: 'Chewed up the dictionary instead of playing.',
    minPercent: 0,
  },
  {
    id: 'cheeky-pup',
    title: 'Cheeky Pup',
    subtitle: 'Dug up a few treats, left plenty buried in the yard.',
    minPercent: 20,
  },
  {
    id: 'good-boy',
    title: 'Good Boy',
    subtitle: 'Solid fetching! Ears perked and tail wagging.',
    minPercent: 40,
  },
  {
    id: 'best-friend',
    title: 'Best Friend',
    subtitle: 'Sharp nose for words — extra belly rubs earned!',
    minPercent: 65,
  },
  {
    id: 'top-dog',
    title: 'Top Dog',
    subtitle: 'Alpha wordsmith! Unstoppable leader of the pack.',
    minPercent: 85,
  },
];

export function getDogRank(
  foundCount: number,
  totalCount: number,
  foundPangram: boolean,
): DogRank {
  const pct = totalCount > 0 ? Math.round((foundCount / totalCount) * 100) : 0;
  // Bonus boost: hitting >= 75% AND nailing a pangram earns Top Dog!
  if (pct >= 85 || (pct >= 75 && foundPangram)) {
    return DOG_RANKS[4];
  }
  if (pct >= 65) return DOG_RANKS[3];
  if (pct >= 40) return DOG_RANKS[2];
  if (pct >= 20) return DOG_RANKS[1];
  return DOG_RANKS[0];
}

export const DOG_QUIPS = {
  idle: [
    'Reuse any letter as many times as you want!',
    'Sniff out every 3+ letter word!',
    'Use every letter once for a Top Dog bonus.',
  ],
  good: [
    'Good find! *wag wag*',
    'Fetched a tasty one!',
    'Nice sniff!',
    'Treat unlocked!',
    'Good boy energy!',
  ],
  big: [
    'TOP DOG PANGRAM! *zoomies*',
    'WHOA! Every single letter used!',
    'Alpha-level fetch!!',
    'Give that pup a steak!',
  ],
  bad: [
    'Bad dog! Not in the dictionary.',
    'Grrr... never heard of that one.',
    'Nice try, rascal — not a word!',
    'No treats for made-up words.',
  ],
  tooShort: [
    'Needs at least 3 letters, pup!',
    'Too tiny! Aim for 3+ letters.',
  ],
  invalidLetters: [
    'Stick to the letters on the rack!',
    'Hey! You stole a letter not on the rack.',
  ],
  duplicate: [
    'Already dug that one up!',
    'Sniffed that word already, pup.',
    'Double fetch! Try a new one.',
  ],
  hurry: [
    'Clock is ticking — fetch fast!',
    'Almost out of time! Bark louder!',
  ],
} as const;

export function pickQuip(list: readonly string[]): string {
  return list[Math.floor(Math.random() * list.length)];
}
