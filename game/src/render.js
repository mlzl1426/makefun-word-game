// Rendering: every screen is painted from game state here, so what a screenshot
// shows is exactly what the engine holds. Big type, strong contrast, HUD first.
import { LETTER_POINTS, LEXICON_SIZE } from './lexicon.js';
import { ACHIEVEMENTS, xpIntoLevel } from './progress.js';
import { DAILY_TARGET, MAX_CHAIN } from './duel.js';

const $ = (id) => document.getElementById(id);

const LEVEL_TITLES = ['Word Rookie', 'Letter Scout', 'Chain Novice', 'Tile Drafter', 'Word Duelist', 'Chain Adept', 'Lexicon Knight', 'Chain Master', 'Word Sage', 'Grand Leximancer'];

export function levelTitle(level) {
  return LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, level - 1)];
}

export function showScreen(name) {
  for (const id of ['screen-home', 'screen-play', 'screen-result', 'screen-progress']) {
    $(id).classList.toggle('active', id === `screen-${name}`);
  }
}

export function renderTop(progress) {
  const { level, into, span, pct } = xpIntoLevel(progress.xp);
  $('top-level').textContent = `Level ${level} · ${levelTitle(level)}`;
  $('top-xpfill').style.width = `${pct}%`;
  $('top-xptext').textContent = `${progress.xp} XP · ${into}/${span} to Lv ${level + 1} · ${progress.wins} duel wins`;
  const zen = $('zen-lexicon');
  if (zen) zen.textContent = LEXICON_SIZE.toLocaleString('en-US');
}

const MODE_CHIPS = { duel: '⚔ DUEL', blitz: '⚡ BLITZ 60s', daily: '☀ DAILY CHAIN', zen: '🌿 ZEN' };

export function renderModeChip(mode) {
  document.body.dataset.mode = mode;
  $('mode-chip').textContent = MODE_CHIPS[mode];
}

function tileHtml(tile, index, picked, phase) {
  const kindLabel = tile.kind === 'gold' ? '★ GOLD ×2' : tile.kind === 'wild' ? '✦ WILD' : 'TILE';
  const desc = tile.kind === 'gold' ? 'word scores double' : tile.kind === 'wild' ? 'counts as any letter' : 'must appear in your word';
  const pts = tile.kind === 'wild' ? '★' : LETTER_POINTS[tile.letter];
  const letter = tile.kind === 'wild' ? '★' : tile.letter.toUpperCase();
  const cls = ['tile', tile.kind, picked ? 'picked' : '', phase === 'type' && !picked ? 'dim' : ''].join(' ');
  return `<div class="${cls}" data-tile="${index}"><div class="pts">${pts}</div><div class="letter">${letter}</div><div class="kind">${kindLabel}</div><div class="desc">${desc}</div></div>`;
}

export function renderGame(game, ui) {
  const duel = game.mode === 'duel';
  $('you-hp').style.width = `${duel ? game.youHp : game.chain * 10}%`;
  $('you-hptext').textContent = duel ? `${game.youHp} HP` : `chain x${game.chain} · best x${game.bestChain}`;
  $('you-score').textContent = game.youScore.toLocaleString('en-US');
  if (duel) {
    $('vex-avatar').textContent = '🤖';
    $('vex-name').textContent = 'VEX';
    $('vex-hp').style.width = `${game.vexHp}%`;
    $('vex-hptext').textContent = `${game.vexHp} HP`;
    $('vex-score').textContent = game.vexScore.toLocaleString('en-US');
    $('vex-scorelabel').textContent = 'RIVAL SCORE';
  } else if (game.mode === 'blitz') {
    $('vex-avatar').textContent = '🎯';
    $('vex-name').textContent = 'TARGET 1,000';
    $('vex-hp').style.width = `${Math.min(100, game.youScore / 10)}%`;
    $('vex-hptext').textContent = `${game.youScore.toLocaleString('en-US')} / 1,000 pts`;
    $('vex-score').textContent = game.history.length;
    $('vex-scorelabel').textContent = 'WORDS CHAINED';
  } else if (game.mode === 'daily') {
    $('vex-avatar').textContent = '☀️';
    $('vex-name').textContent = 'CHAIN OF 12';
    $('vex-hp').style.width = `${(game.history.length / DAILY_TARGET) * 100}%`;
    $('vex-hptext').textContent = `${game.history.length} / ${DAILY_TARGET} links`;
    $('vex-score').textContent = DAILY_TARGET - game.history.length;
    $('vex-scorelabel').textContent = 'LINKS TO GO';
  } else {
    $('vex-avatar').textContent = '🌿';
    $('vex-name').textContent = 'ZEN GARDEN';
    $('vex-hp').style.width = `${game.chain * 10}%`;
    $('vex-hptext').textContent = `chain x${game.chain} of x10`;
    $('vex-score').textContent = game.history.length;
    $('vex-scorelabel').textContent = 'WORDS CHAINED';
  }
  $('need-letter').textContent = game.needLetter.toUpperCase();
  const last = game.history[game.history.length - 1];
  $('need-hint').textContent = last
    ? `last letter of ${last.by === 'you' ? 'your' : "VEX's"} “${last.word.toUpperCase()}”`
    : 'opening letter — any word may start the chain';
  $('timer').textContent = game.mode === 'zen' ? '🌿 no timer' : `⏱ ${Math.max(0, Math.ceil(game.timeLeft))}`;
  $('turn-info').textContent = game.mode === 'duel'
    ? `Turn ${game.turn} · ${game.phase === 'rival' ? 'VEX is thinking…' : 'your move'}`
    : game.mode === 'daily'
      ? `Chain link ${game.history.length} of ${DAILY_TARGET}`
      : game.mode === 'blitz'
        ? `${game.history.length} words chained`
        : `${game.history.length} words chained · endless`;

  // Chain meter x1..x10
  const segs = [];
  for (let i = 1; i <= MAX_CHAIN; i++) {
    const on = i <= game.chain;
    segs.push(`<div class="seg ${on ? 'on' : ''} ${on && i >= 8 ? 'hot' : ''}">x${i}</div>`);
  }
  $('chain-segments').innerHTML = segs.join('');
  $('chain-val').textContent = `x${game.chain}`;

  // Draft tiles
  $('draft-label').textContent = game.phase === 'draft'
    ? '① DRAFT A TILE — click one (or press 1–3)'
    : game.phase === 'type'
      ? `② TYPE A WORD starting with “${game.needLetter.toUpperCase()}”${game.pickedTile && game.pickedTile.kind !== 'wild' ? ` containing “${game.pickedTile.letter.toUpperCase()}”` : ''}`
      : game.phase === 'rival'
        ? 'VEX is answering…'
        : 'Game over';
  $('draft-row').innerHTML = game.tiles.map((t, i) => tileHtml(t, i, game.pickedTile === t, game.phase)).join('');

  // Word being typed, letter by letter; first letter gold, drafted-letter hits lit.
  const box = $('wordbox');
  box.classList.toggle('invalid', ui.invalidFlash);
  if (!ui.typed) {
    box.innerHTML = `<span class="placeholder">${game.phase === 'draft' ? 'draft a tile first…' : `type a word starting with ${game.needLetter.toUpperCase()}…`}</span>`;
  } else {
    box.innerHTML = ui.typed.split('').map((ch, i) => {
      const hit = game.pickedTile && game.pickedTile.kind !== 'wild' && ch === game.pickedTile.letter;
      return `<span class="wletter ${i === 0 ? 'first' : ''} ${hit ? 'tilehit' : ''}">${ch.toUpperCase()}</span>`;
    }).join('');
  }

  const ev = $('event-line');
  ev.textContent = game.lastEvent;
  ev.className = `eventline ${ui.eventKind}`;

  // Chain ribbon: the visible story of the game so far.
  const ribbon = $('ribbon');
  if (game.history.length === 0) {
    ribbon.innerHTML = '<span class="rlabel">CHAIN:</span><span style="color:var(--muted)">no words yet — your first word starts the chain</span>';
  } else {
    const tail = game.history.slice(-7);
    ribbon.innerHTML = '<span class="rlabel">CHAIN:</span>' + tail.map((h, i) =>
      `${i > 0 ? '<span class="arrow">→</span>' : ''}<span class="chip ${h.by}">${h.word.toUpperCase()}<span class="cpts">+${h.points}${h.gold ? ' ★' : ''}</span></span>`,
    ).join('');
  }

  // Daily banner
  const banner = $('daily-banner');
  if (game.mode === 'daily') {
    banner.style.display = 'flex';
    $('daily-title').textContent = ui.dailyTitle;
    $('daily-sub').textContent = `Link ${DAILY_TARGET} words to clear today's chain · seed letter ${ui.dailySeedLetter.toUpperCase()}`;
    $('daily-pips').innerHTML = Array.from({ length: DAILY_TARGET }, (_, i) =>
      `<div class="pip ${i < game.history.length ? 'on' : ''}"></div>`).join('');
    $('daily-streak').textContent = `🔥 streak ${ui.dailyStreak} day${ui.dailyStreak === 1 ? '' : 's'}`;
  } else {
    banner.style.display = 'none';
  }
}

let popupSlot = 0;
export function popup(text, color) {
  const host = $('popups');
  const el = document.createElement('div');
  el.className = 'popup';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${18 + (popupSlot % 4) * 22}%`;
  el.style.top = '-6px';
  popupSlot += 1;
  host.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

export function renderResult(game, xp, newly) {
  const title = $('result-title');
  const won = game.won;
  title.textContent = game.mode === 'duel' ? (won ? '🏆 VICTORY!' : '💀 DEFEAT') : game.mode === 'daily' ? (won ? '☀ DAILY CLEARED!' : '☀ CHAIN BROKEN') : '⚡ TIME!';
  title.className = `big ${won ? 'win' : 'lose'}`;
  $('result-sub').textContent = game.mode === 'duel'
    ? (won ? `VEX falls with ${game.youHp} HP to spare after ${game.turn} turns.` : 'VEX chained harder this time. Rematch?')
    : game.mode === 'daily'
      ? (won ? `All ${DAILY_TARGET} links chained. Streak alive!` : `The chain broke at link ${game.history.length} of ${DAILY_TARGET}.`)
      : `You chained ${game.history.length} words in 60 seconds.`;
  $('rs-score').textContent = game.youScore.toLocaleString('en-US');
  $('rs-chain').textContent = `x${game.bestChain}`;
  $('rs-words').textContent = game.history.filter((h) => h.by === 'you').length;
  $('rs-xp').textContent = `+${xp}`;
  $('result-unlocks').textContent = newly.length
    ? `🏆 Unlocked: ${newly.map((a) => `${a.icon} ${a.name}`).join(' · ')}`
    : '';
}

export function renderProgress(progress) {
  const { level, into, span, pct } = xpIntoLevel(progress.xp);
  $('prog-level').textContent = `Lv ${level} · ${levelTitle(level)}`;
  $('prog-xpfill').style.width = `${pct}%`;
  $('prog-stats').innerHTML = [
    ['Total XP', progress.xp],
    ['XP to next level', `${into} / ${span}`],
    ['Duel wins vs VEX', progress.wins],
    ['Duel losses', progress.losses],
    ['Best chain', `x${progress.bestChain}`],
    ['Gold-tile words', progress.goldWords],
    ['Best Blitz score', progress.bestBlitz.toLocaleString('en-US')],
    ['Daily chains finished', progress.dailyDone],
    ['Daily streak', `${progress.dailyStreak} days`],
    ['Words collected', `${progress.playedWords.length} / ${LEXICON_SIZE.toLocaleString('en-US')}`],
  ].map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('');
  $('ach-count').textContent = `(${progress.unlocked.length}/${ACHIEVEMENTS.length})`;
  $('ach-grid').innerHTML = ACHIEVEMENTS.map((a) => {
    const got = progress.unlocked.includes(a.id);
    return `<div class="ach ${got ? 'got' : ''}"><div class="aicon">${got ? a.icon : '🔒'}</div><div class="aname">${a.name}</div><div class="adesc">${a.desc}</div></div>`;
  }).join('');
}
