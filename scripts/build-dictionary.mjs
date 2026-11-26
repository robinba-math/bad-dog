import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import wordlist from 'wordlist-english';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../src/data');
const nwlPath = path.resolve(__dirname, '../node_modules/@herbcaudill/scrabble-words/nwl2018.json');
fs.mkdirSync(outDir, { recursive: true });

// Pure curated American English: SCOWL tiers <= 50 intersected with NWL2018.
// SCOWL <= 50 already includes proper countable plurals (BONBONS, OBOES, DODOS, SODS, CREEKS, EKES)
// while excluding uncountable/Scrabble-only plurals (PUSES, MUDS, GOOS, FUNS) and obscure jargon.
const SCOWL_TIERS = [
  'english/10',
  'english/20',
  'english/35',
  'english/40',
  'english/50',
  'english/american/10',
  'english/american/20',
  'english/american/35',
  'english/american/40',
  'english/american/50',
];

// Tiny list of unmistakably everyday modern/variant words that SCOWL50 omits (verified against NWL2018)
const EVERYDAY_EXTRAS = [
  'AXE', 'AXES', 'BLOG', 'BLOGS', 'BRO', 'BROS', 'CAFE', 'CAFES',
  'CORGI', 'CORGIS', 'EMOJI', 'EMOJIS', 'LEDE', 'LEDES', 'MEME', 'MEMES',
  'SNUCK', 'TATER', 'TATERS', 'TECH', 'TECHS', 'VIBE', 'VIBES', 'ZEN',
];

function stripDiacritics(str) {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function wordToMask(word) {
  let mask = 0;
  for (let i = 0; i < word.length; i++) {
    mask |= 1 << (word.charCodeAt(i) - 65);
  }
  return mask;
}

function popcount(n) {
  let c = 0;
  let x = n;
  while (x) {
    c++;
    x &= x - 1;
  }
  return c;
}

function maskToLetters(mask) {
  let out = '';
  for (let i = 0; i < 26; i++) {
    if (mask & (1 << i)) out += String.fromCharCode(65 + i);
  }
  return out;
}

const nwlEntries = JSON.parse(fs.readFileSync(nwlPath, 'utf8'));
const nwlSet = new Set();
for (const entry of nwlEntries) {
  const raw = typeof entry === 'string' ? entry : entry.word;
  const word = raw.trim().toUpperCase();
  if (word.length >= 3 && /^[A-Z]+$/.test(word)) {
    nwlSet.add(word);
  }
}

const acceptedWords = new Set();

for (const tier of SCOWL_TIERS) {
  const list = wordlist[tier] ?? [];
  for (const raw of list) {
    // Only keep lowercase words (excludes proper nouns like London, John, Tuesday)
    if (raw !== raw.toLowerCase()) continue;
    const normalized = stripDiacritics(raw);
    if (!/^[a-z]{3,}$/.test(normalized)) continue;
    const word = normalized.toUpperCase();
    if (nwlSet.has(word)) {
      acceptedWords.add(word);
    }
  }
}

for (const extra of EVERYDAY_EXTRAS) {
  if (nwlSet.has(extra)) {
    acceptedWords.add(extra);
  }
}

const eligibleSet = new Set();
const byMask = new Map();

for (const word of acceptedWords) {
  const mask = wordToMask(word);
  if (popcount(mask) > 5) continue;
  eligibleSet.add(word);
  let bucket = byMask.get(mask);
  if (!bucket) {
    bucket = [];
    byMask.set(mask, bucket);
  }
  bucket.push(word);
}

const eligibleWords = Array.from(eligibleSet).sort();

/**
 * Returns all valid 3+ letter words whose unique letter set is a subset of `rackMask`.
 */
function getWordsForRackMask(rackMask) {
  const words = [];
  for (let sub = rackMask; sub > 0; sub = (sub - 1) & rackMask) {
    const bucket = byMask.get(sub);
    if (bucket) {
      for (const w of bucket) words.push(w);
    }
  }
  return words;
}

const DOG_FAVORITE_WORDS = [
  'BARK', 'BONE', 'DOGS', 'PAWS', 'TAIL', 'HOWL', 'MUTT', 'GOOD', 'PUPS',
  'WOOF', 'HOUND', 'FETCH', 'TREAT', 'SNIFF', 'GROWL', 'LEASH', 'BEAGLE',
  'CORGI', 'POODLE', 'COLLAR', 'KENNEL', 'PUPPY', 'CHEWS', 'YAPPY', 'FLUFF',
  'BADDOG', 'RASCAL', 'BANDIT', 'CANINE', 'DANGER', 'PAWING', 'BARKED',
];

const dogFavoriteMasks = new Set(
  DOG_FAVORITE_WORDS.map((w) => wordToMask(w)).filter((m) => {
    const bits = popcount(m);
    return bits === 4 || bits === 5;
  }),
);

const fourLetterRacks = [];
const fiveLetterRacks = [];

for (const [mask, pangrams] of byMask.entries()) {
  const bits = popcount(mask);
  if (bits !== 4 && bits !== 5) continue;
  if (pangrams.length < 1) continue;

  const letters = maskToLetters(mask);
  let vowels = 0;
  for (const ch of letters) {
    if ('AEIOU'.includes(ch)) vowels++;
  }
  if (vowels < 1) continue;

  const words = getWordsForRackMask(mask);
  const count = words.length;
  const minWords = bits === 4 ? 14 : 18;
  const maxWords = bits === 4 ? 50 : 55;
  if (count < minWords || count > maxWords) continue;

  let len3 = 0;
  let len4 = 0;
  let len5plus = 0;
  let maxLen = 0;
  for (const w of words) {
    if (w.length === 3) len3++;
    else if (w.length === 4) len4++;
    else if (w.length >= 5) len5plus++;
    if (w.length > maxLen) maxLen = w.length;
  }
  if (bits === 4 && (len3 < 2 || len4 < 2 || len5plus < 1)) continue;
  if (bits === 5 && (len3 < 3 || len4 < 3 || len5plus < 2)) continue;

  const entry = {
    letters,
    count,
    maxLen,
    pangramCount: pangrams.length,
    isDog: dogFavoriteMasks.has(mask),
  };

  if (bits === 4) fourLetterRacks.push(entry);
  else fiveLetterRacks.push(entry);
}

function seededShuffle(arr, seed = 42069) {
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function selectPool(list, maxSize) {
  const dogs = list.filter((x) => x.isDog);
  const others = seededShuffle(list.filter((x) => !x.isDog), maxSize * 17 + 11);
  const ideal = others.filter((x) => x.count >= 20 && x.count <= 45 && x.pangramCount >= 2);
  const rest = others.filter((x) => !(x.count >= 20 && x.count <= 45 && x.pangramCount >= 2));
  return [...dogs, ...ideal, ...rest].slice(0, maxSize).map((x) => x.letters);
}

const selected4 = selectPool(fourLetterRacks, 1500);
const selected5 = selectPool(fiveLetterRacks, 1500);

const dictContent = `// Auto-generated from SCOWL American English (tiers <= 50) intersected with NWL2018.
// Contains ${eligibleWords.length} vetted everyday 3+ letter English words using at most 5 distinct letters.
export const DICTIONARY_RAW = "${eligibleWords.join(' ')}";
`;

const poolContent = `// Auto-generated sweet-spot everyday reusable-letter racks (14-55 valid 3+ letter words each).
// Every rack consists of 4 or 5 distinct letters, allows unlimited letter reuse, and has at least one pangram.
export const FOUR_LETTER_RACKS: readonly string[] = ${JSON.stringify(selected4)};
export const FIVE_LETTER_RACKS: readonly string[] = ${JSON.stringify(selected5)};
`;

fs.writeFileSync(path.join(outDir, 'dictionary.ts'), dictContent, 'utf8');
fs.writeFileSync(path.join(outDir, 'rootPool.ts'), poolContent, 'utf8');

const dogHits4 = fourLetterRacks.filter((x) => x.isDog).map((x) => `${x.letters}(${x.count}w)`);
const dogHits5 = fiveLetterRacks.filter((x) => x.isDog).map((x) => `${x.letters}(${x.count}w)`);

console.log(`Total accepted everyday words: ${acceptedWords.size}`);
console.log(`Dictionary generated: ${eligibleWords.length} words (3+ letters, <=5 unique letters)`);
console.log(`Eligible 4-letter racks: ${fourLetterRacks.length} -> selected ${selected4.length}`);
console.log(`Eligible 5-letter racks: ${fiveLetterRacks.length} -> selected ${selected5.length}`);
console.log(`Dog-themed 4-letter racks (${dogHits4.length}): ${dogHits4.join(', ')}`);
console.log(`Dog-themed 5-letter racks (${dogHits5.length}): ${dogHits5.join(', ')}`);
