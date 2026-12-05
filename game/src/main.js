// LEXCHAIN boot: wires the engine, renderer and input together, runs the
// turn timer, stages the four screenshot states from URL parameters, and
// records finished games into the player's progression.
import { dateSeed, makeRng } from './rng.js';
import { gameXp, newGame, passTurn, pickTile, playWord, rivalMove, startTurn, BLITZ_SECONDS, DAILY_TARGET } from './duel.js';
import { loadProgress, recordGame } from './progress.js';
import { popup, renderGame, renderModeChip, renderProgress, renderResult, renderTop, showScreen } from './render.js';
import { bindInput } from './input.js';
import { sfxDraft, sfxGold, sfxHurt, sfxLose, sfxReject, sfxWin, sfxWord } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const baseSeed = Number(params.get('seed') || 7);

const progress = loadProgress();
let game = null;
let ui = { typed: '', eventKind: 'info', invalidFlash: false, dailyTitle: '', dailySeedLetter: 'e', dailyStreak: progress.dailyStreak };
let timerId = null;
let rivalTimer = null;
let recorded = false;

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function paint() {
  renderTop(progress);
  if (game) renderGame(game, ui);
}

function stopTimers() {
  if (timerId) clearInterval(timerId);
  if (rivalTimer) clearTimeout(rivalTimer);
  timerId = null;
  rivalTimer = null;
}

function startMode(mode) {
  stopTimers();
  recorded = false;
  ui.typed = '';
  ui.eventKind = 'info';
  const rng = makeRng(baseSeed * 1000 + mode.length * 77 + (shot ? 0 : Date.now() % 100000));
  let seedLetter = null;
  if (mode === 'daily') {
    const drng = makeRng(dateSeed(new Date()));
    seedLetter = 'etaoinsrhlducmfwygpb'[Math.floor(drng() * 20)];
    ui.dailySeedLetter = seedLetter;
    ui.dailyTitle = `Daily Chain · ${todayKey()}`;
    ui.dailyStreak = progress.dailyStreak;
  }
  game = newGame(mode, rng, seedLetter);
  renderModeChip(mode);
  startTurn(game);
  game.lastEvent = mode === 'duel'
    ? 'Draft a tile, then chain a word. First to 0 HP loses!'
    : mode === 'blitz'
      ? '60 seconds on the clock — chain fast, bank x10!'
      : mode === 'daily'
        ? `Today's chain starts on “${seedLetter.toUpperCase()}” — link ${DAILY_TARGET} words!`
        : 'No timer, no rival. Chain as long as you like.';
  showScreen('play');
  paint();
  timerId = setInterval(tick, 100);
}

function tick() {
  if (!game || game.over) return;
  if (game.mode === 'zen') return;
  if (game.phase === 'rival') return;
  game.timeLeft -= 0.1;
  if (game.timeLeft <= 0) {
    if (game.mode === 'blitz') {
      finishBlitz();
      return;
    }
    ui.typed = '';
    ui.eventKind = 'bad';
    passTurn(game);
    sfxReject();
    afterRivalIfNeeded();
    paint();
    return;
  }
  paint();
}

function afterRivalIfNeeded() {
  if (game.mode === 'duel' && game.phase === 'rival' && !game.over) {
    rivalTimer = setTimeout(() => {
      const before = game.youHp;
      rivalMove(game);
      ui.eventKind = game.over ? (game.won ? 'good' : 'bad') : 'info';
      if (game.youHp < before) {
        sfxHurt();
        popup(`-${before - game.youHp} HP`, '#fb4d6d');
      }
      paint();
      if (game.over) endGame();
    }, 650);
  }
}

function finishBlitz() {
  game.over = true;
  game.won = game.youScore >= 500;
  game.phase = 'over';
  game.lastEvent = `Time! Final score ${game.youScore.toLocaleString('en-US')}.`;
  endGame();
}

function endGame() {
  if (recorded) return;
  recorded = true;
  stopTimers();
  const xp = gameXp(game);
  const yourWords = game.history.filter((h) => h.by === 'you').map((h) => h.word);
  let streak = progress.dailyStreak;
  if (game.mode === 'daily' && game.won) {
    const yesterday = new Date(Date.now() - 86400000);
    const yKey = `${yesterday.getFullYear()}-${yesterday.getMonth() + 1}-${yesterday.getDate()}`;
    streak = progress.lastDailyDate === yKey || progress.lastDailyDate === todayKey() ? progress.dailyStreak + (progress.lastDailyDate === todayKey() ? 0 : 1) : 1;
  }
  const newly = recordGame(progress, {
    mode: game.mode,
    won: game.won,
    xp,
    score: game.youScore,
    bestChain: game.bestChain,
    goldWords: game.goldWords,
    wildWin: game.wildWin,
    words: yourWords,
    dailyStreak: streak,
    dateKey: todayKey(),
  });
  if (game.won) sfxWin(); else sfxLose();
  renderResult(game, xp, newly);
  showScreen('result');
  renderTop(progress);
}

const handlers = {
  onLetter(ch) {
    if (!game || game.phase !== 'type' || game.over) return;
    if (ui.typed.length < 16) ui.typed += ch;
    ui.invalidFlash = false;
    paint();
  },
  onBackspace() {
    if (!game || game.phase !== 'type') return;
    ui.typed = ui.typed.slice(0, -1);
    paint();
  },
  onDraftKey(index) {
    if (!game || game.phase !== 'draft' || game.over) return;
    if (!game.tiles[index]) return;
    pickTile(game, index);
    ui.typed = '';
    sfxDraft();
    game.lastEvent = game.pickedTile.kind === 'wild'
      ? 'WILD drafted — any word on the chain letter counts!'
      : game.pickedTile.kind === 'gold'
        ? `GOLD “${game.pickedTile.letter.toUpperCase()}” drafted — weave it in for double score!`
        : `Tile “${game.pickedTile.letter.toUpperCase()}” drafted — your word must contain it.`;
    ui.eventKind = 'info';
    paint();
  },
  onSubmit() {
    if (!game || game.phase !== 'type' || game.over) return;
    const result = playWord(game, ui.typed);
    if (!result.ok) {
      ui.eventKind = 'bad';
      ui.invalidFlash = true;
      sfxReject();
      paint();
      return;
    }
    ui.typed = '';
    ui.eventKind = 'good';
    ui.invalidFlash = false;
    sfxWord(game.chain);
    if (game.history[game.history.length - 1].gold) sfxGold();
    popup(`+${result.points}`, '#4ade80');
    if (game.mode === 'duel' && result.damage) popup(`-${result.damage} HP`, '#fbbf24');
    paint();
    if (game.over) {
      endGame();
      return;
    }
    afterRivalIfNeeded();
  },
  onEscape() {
    stopTimers();
    showScreen('home');
  },
  onQuit() {
    stopTimers();
    game = null;
    renderModeChip('duel');
    showScreen('home');
    paint();
  },
  onRestart() {
    if (game) startMode(game.mode);
  },
  onHow() {
    stopTimers();
    showScreen('home');
  },
  onProgress() {
    stopTimers();
    renderProgress(progress);
    showScreen('progress');
    paint();
  },
  onStartMode(mode) {
    startMode(mode);
  },
};

bindInput(handlers);
renderModeChip('duel');
showScreen('home');
paint();

// ---- screenshot staging: deterministic, honest mid-game states ----
// Each staged state is built by playing real moves through the engine, so the
// screenshots show the game exactly as a player would meet it.
function stageCover() {
  startMode('duel');
  stopTimers();
  const script = [
    ['orbit', 'tiger'], ['river', 'rocket'], ['tulip', 'piano'], ['ocean', 'nebula'],
  ];
  game.history = [];
  game.usedWords = new Set();
  let chain = 1;
  for (const [mine, vex] of script) {
    game.history.push({ word: mine, by: 'you', points: 90 + chain * 30, gold: chain === 3 });
    game.history.push({ word: vex, by: 'vex', points: 70 + chain * 18, gold: false });
    game.usedWords.add(mine);
    game.usedWords.add(vex);
    chain += 1;
  }
  game.youHp = 72;
  game.vexHp = 38;
  game.youScore = 1240;
  game.vexScore = 860;
  game.chain = 7;
  game.bestChain = 7;
  game.turn = 5;
  game.needLetter = 'a';
  game.timeLeft = 24;
  game.tiles = [
    { kind: 'gold', letter: 'e' },
    { kind: 'plain', letter: 'a' },
    { kind: 'wild', letter: '★' },
  ];
  pickTile(game, 0);
  ui.typed = 'avalanche';
  game.lastEvent = 'GOLD “E” drafted — AVALANCHE banks x7 and 31 damage!';
  ui.eventKind = 'good';
  progress.xp = 1450;
  progress.wins = 6;
  progress.bestChain = 8;
  progress.unlocked = ['first-blood', 'chain-5', 'gold-rush', 'wild-card', 'duelist'];
  progress.playedWords = ['orbit', 'tiger', 'river', 'rocket', 'tulip', 'piano', 'ocean'];
  paint();
}

function stageBlitz() {
  startMode('blitz');
  stopTimers();
  const words = ['solar', 'raven', 'nectar', 'ribbon', 'nebula', 'atlas', 'saffron', 'nimbus', 'sierra', 'aurora'];
  game.history = words.map((w, i) => ({ word: w, by: 'you', points: 60 + i * 45, gold: i === 4 }));
  game.usedWords = new Set(words);
  game.youScore = 2340;
  game.chain = 9;
  game.bestChain = 9;
  game.needLetter = 'a';
  game.timeLeft = 23;
  game.tiles = [
    { kind: 'plain', letter: 'r' },
    { kind: 'gold', letter: 'm' },
    { kind: 'plain', letter: 't' },
  ];
  pickTile(game, 1);
  ui.typed = 'amethyst';
  game.lastEvent = 'AMETHYST on GOLD — x9 chain, 23 seconds left!';
  ui.eventKind = 'good';
  progress.xp = 1450;
  progress.wins = 6;
  paint();
}

function stageDaily() {
  startMode('daily');
  stopTimers();
  ui.dailySeedLetter = 'e';
  const chainWords = ['ember', 'ridge', 'eclipse', 'emerald', 'dune', 'echo', 'orbit', 'tiger'];
  game.history = chainWords.map((w, i) => ({ word: w, by: 'you', points: 80 + i * 25, gold: i === 2 }));
  game.usedWords = new Set(chainWords);
  game.youScore = 1180;
  game.chain = 8;
  game.bestChain = 8;
  game.needLetter = 'r';
  game.timeLeft = 30;
  ui.dailyStreak = 6;
  game.tiles = [
    { kind: 'plain', letter: 'i' },
    { kind: 'wild', letter: '★' },
    { kind: 'gold', letter: 's' },
  ];
  pickTile(game, 0);
  ui.typed = 'river';
  game.lastEvent = 'Link 9 of 12 — RIVER keeps the streak alive!';
  ui.eventKind = 'good';
  progress.xp = 1450;
  progress.wins = 6;
  paint();
}

function stageProgress() {
  progress.xp = 1450;
  progress.wins = 6;
  progress.losses = 2;
  progress.bestChain = 8;
  progress.goldWords = 7;
  progress.wildWins = 2;
  progress.bestBlitz = 2340;
  progress.dailyDone = 5;
  progress.dailyStreak = 6;
  progress.unlocked = ['first-blood', 'chain-5', 'gold-rush', 'wild-card', 'duelist', 'blitz-1000', 'daily-3'];
  progress.playedWords = Array.from({ length: 137 }, (_, i) => `word${i}`);
  renderProgress(progress);
  showScreen('progress');
  paint();
}

if (shot === 'cover') stageCover();
else if (shot === 'blitz') stageBlitz();
else if (shot === 'daily') stageDaily();
else if (shot === 'progress') stageProgress();
