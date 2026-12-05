// Lexicon: merges the four word-list parts into one set, scores words, and
// answers the questions the duel asks every turn (valid? starts with? best reply?).
import { WORDS_CORE_1 } from './words-core-1.js';
import { WORDS_CORE_2 } from './words-core-2.js';
import { WORDS_EXTENDED } from './words-extended.js';
import { WORDS_LONG, WORDS_CHAIN_EXTRA } from './words-long.js';

const ALL_WORDS = [
  ...WORDS_CORE_1,
  ...WORDS_CORE_2,
  ...WORDS_EXTENDED,
  ...WORDS_LONG,
  ...WORDS_CHAIN_EXTRA,
];

export const LEXICON_SIZE = ALL_WORDS.length;

const WORD_SET = new Set(ALL_WORDS);

// Letter values: common letters pay little, awkward letters pay more.
export const LETTER_POINTS = {
  a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3,
  n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10,
};

// Words grouped by first letter, longest first, so the rival AI can shop for replies.
const BY_START = new Map();
for (const w of ALL_WORDS) {
  const c = w[0];
  if (!BY_START.has(c)) BY_START.set(c, []);
  BY_START.get(c).push(w);
}
for (const list of BY_START.values()) {
  list.sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
}

export function isWord(word) {
  return WORD_SET.has(word);
}

export function wordsStartingWith(letter) {
  return BY_START.get(letter) || [];
}

export function wordPoints(word) {
  let sum = 0;
  for (const ch of word) sum += LETTER_POINTS[ch] || 1;
  return sum + Math.max(0, word.length - 4) * 2;
}

export function lastLetter(word) {
  return word[word.length - 1];
}

// Validate a player's move against the chain rule and the drafted tile.
// Returns { ok, reason } so the UI can explain every rejection in plain words.
export function checkMove(word, needLetter, tile, usedWords) {
  if (!word) return { ok: false, reason: 'Type a word first.' };
  if (word.length < 3) return { ok: false, reason: 'Words need at least 3 letters.' };
  if (needLetter && word[0] !== needLetter) {
    return { ok: false, reason: `Chain broken: start with “${needLetter.toUpperCase()}”.` };
  }
  if (!isWord(word)) return { ok: false, reason: `“${word.toUpperCase()}” is not in the lexicon.` };
  if (usedWords.has(word)) return { ok: false, reason: 'Already played in this chain.' };
  if (tile && tile.kind !== 'wild' && !word.includes(tile.letter)) {
    return { ok: false, reason: `Your drafted tile “${tile.letter.toUpperCase()}” must appear in the word.` };
  }
  return { ok: true, reason: '' };
}
