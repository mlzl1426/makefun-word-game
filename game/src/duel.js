// Duel engine: the chain-draft rules, the rival AI, and the four modes.
// One rule set powers every mode — draft a tile, chain the last letter, bank x10.
import { checkMove, isWord, lastLetter, wordPoints, wordsStartingWith } from './lexicon.js';
import { rngInt, rngPick } from './rng.js';

export const MAX_CHAIN = 10;
export const DUEL_HP = 100;
export const TURN_SECONDS = 30;
export const BLITZ_SECONDS = 60;
export const DAILY_TARGET = 12;

const DRAFT_LETTERS = 'etaoinsrhlducmfwygpbvkxjqz';

// Draw the 3 draft tiles for a turn. One slot can roll GOLD (word scores double)
// and one can roll WILD (any letter counts as drafted). At least one tile is
// always playable: a letter from some word that satisfies the chain.
export function drawTiles(rng, needLetter, usedWords) {
  const tiles = [];
  const playable = [];
  const pool = needLetter ? wordsStartingWith(needLetter) : [];
  for (const w of pool) {
    if (usedWords.has(w)) continue;
    for (const ch of new Set(w.slice(1))) playable.push(ch);
    if (playable.length > 40) break;
  }
  for (let i = 0; i < 3; i++) {
    const roll = rng();
    if (roll < 0.12) {
      tiles.push({ kind: 'wild', letter: '★' });
    } else if (roll < 0.3) {
      tiles.push({ kind: 'gold', letter: rngPick(rng, DRAFT_LETTERS.split('')) });
    } else {
      tiles.push({ kind: 'plain', letter: rngPick(rng, DRAFT_LETTERS.split('')) });
    }
  }
  // Guarantee one usable tile: swap slot 0 for a letter a real chain word contains.
  if (playable.length > 0 && tiles[0].kind !== 'wild') {
    tiles[0] = { kind: tiles[0].kind, letter: rngPick(rng, playable) };
  }
  return tiles;
}

export function newGame(mode, rng, seedLetter) {
  const start = seedLetter || rngPick(rng, 'etaoinsrhlducmfwygpb'.split(''));
  return {
    mode,
    rng,
    phase: 'draft', // draft -> type -> rival -> over
    needLetter: start,
    chain: 1,
    bestChain: 1,
    tiles: [],
    pickedTile: null,
    history: [], // { word, by: 'you' | 'vex', points, gold }
    usedWords: new Set(),
    youHp: DUEL_HP,
    vexHp: DUEL_HP,
    youScore: 0,
    vexScore: 0,
    turn: 1,
    timeLeft: mode === 'blitz' ? BLITZ_SECONDS : TURN_SECONDS,
    goldWords: 0,
    wildWin: false,
    lastEvent: '',
    over: false,
    won: false,
  };
}

export function startTurn(game) {
  game.phase = 'draft';
  game.pickedTile = null;
  game.tiles = drawTiles(game.rng, game.needLetter, game.usedWords);
  if (game.mode === 'duel') game.timeLeft = TURN_SECONDS;
  return game.tiles;
}

export function pickTile(game, index) {
  game.pickedTile = game.tiles[index];
  game.phase = 'type';
  return game.pickedTile;
}

// Damage from a scored word: letter points scaled by the chain multiplier,
// softened so a duel lasts several exchanges instead of ending on one long word.
export function damageFor(word, chain, gold) {
  const raw = wordPoints(word) * chain * (gold ? 2 : 1);
  return Math.max(3, Math.round(raw / 4));
}

// Play the human's word. Returns { ok, reason, damage, points }.
export function playWord(game, rawWord) {
  const word = (rawWord || '').toLowerCase().trim();
  const verdict = checkMove(word, game.needLetter, game.pickedTile, game.usedWords);
  if (!verdict.ok) {
    game.lastEvent = verdict.reason;
    return { ok: false, reason: verdict.reason, damage: 0, points: 0 };
  }
  const gold = game.pickedTile && game.pickedTile.kind === 'gold';
  const points = wordPoints(word) * game.chain * (gold ? 2 : 1);
  const damage = damageFor(word, game.chain, gold);
  game.usedWords.add(word);
  game.history.push({ word, by: 'you', points, gold });
  game.youScore += points;
  if (gold) game.goldWords += 1;
  if (game.pickedTile && game.pickedTile.kind === 'wild') game.wildWin = true;
  game.needLetter = lastLetter(word);
  game.bestChain = Math.max(game.bestChain, game.chain);
  game.lastEvent = `${word.toUpperCase()} +${points}${gold ? ' GOLD ×2' : ''} · chain x${game.chain}`;
  if (game.mode === 'duel') {
    game.vexHp = Math.max(0, game.vexHp - damage);
    if (game.vexHp <= 0) return finish(game, true, damage, points);
    game.phase = 'rival';
  } else if (game.mode === 'daily') {
    if (game.history.length >= DAILY_TARGET) return finish(game, true, damage, points);
    game.chain = Math.min(MAX_CHAIN, game.chain + 1);
    startTurn(game);
  } else {
    game.chain = Math.min(MAX_CHAIN, game.chain + 1);
    startTurn(game);
  }
  return { ok: true, reason: '', damage, points };
}

// The rival VEX answers: it shops the lexicon for a word on the chain letter,
// favouring longer words as the duel goes on, with a little seeded wobble.
export function rivalMove(game) {
  const candidates = wordsStartingWith(game.needLetter).filter((w) => !game.usedWords.has(w));
  if (candidates.length === 0) {
    game.lastEvent = 'VEX has no word for that letter — chain broken, you strike free!';
    game.vexHp = Math.max(0, game.vexHp - 8);
    if (game.vexHp <= 0) return finish(game, true, 8, 0);
    game.chain = Math.min(MAX_CHAIN, game.chain + 1);
    game.turn += 1;
    startTurn(game);
    return { word: '', damage: 0 };
  }
  const reach = Math.min(candidates.length, 4 + game.turn * 2);
  const word = candidates[rngInt(game.rng, reach)];
  const damage = damageFor(word, Math.min(MAX_CHAIN, 1 + Math.floor(game.turn / 2)), false);
  game.usedWords.add(word);
  game.history.push({ word, by: 'vex', points: wordPoints(word), gold: false });
  game.vexScore += wordPoints(word);
  game.youHp = Math.max(0, game.youHp - damage);
  game.needLetter = lastLetter(word);
  game.lastEvent = `VEX plays ${word.toUpperCase()} — ${damage} damage`;
  if (game.youHp <= 0) return finish(game, false, damage, 0);
  game.chain = Math.min(MAX_CHAIN, game.chain + 1);
  game.bestChain = Math.max(game.bestChain, game.chain);
  game.turn += 1;
  startTurn(game);
  return { word, damage };
}

// A missed turn (timer ran out): chain resets, rival still plays in a duel.
export function passTurn(game) {
  game.chain = 1;
  game.lastEvent = 'Time out — chain reset to x1.';
  if (game.mode === 'duel') {
    game.phase = 'rival';
    return rivalMove(game);
  }
  startTurn(game);
  return { word: '', damage: 0 };
}

function finish(game, won, damage, points) {
  game.over = true;
  game.won = won;
  game.phase = 'over';
  game.lastEvent = won ? 'Victory! VEX is out of words and HP.' : 'Defeat — VEX wins this duel.';
  return { ok: true, reason: '', damage, points, over: true, won };
}

export function gameXp(game) {
  if (game.mode === 'duel') return game.won ? 60 + game.youHp : 15 + game.history.length * 2;
  if (game.mode === 'daily') return game.won ? 80 : game.history.length * 4;
  if (game.mode === 'blitz') return Math.round(game.youScore / 25);
  return game.history.length * 3;
}

export { isWord };
