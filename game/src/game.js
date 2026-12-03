/* TWISTLE — sliding-letter word game logic */
(function () {
'use strict';
var root = typeof window !== 'undefined' ? window : globalThis;

/* ---------- pure helpers (also exposed for tests) ---------- */
function scoreGuess(guess, answer) {
  guess = String(guess).toLowerCase();
  answer = String(answer).toLowerCase();
  var res = ['absent', 'absent', 'absent', 'absent', 'absent'];
  var counts = {};
  var i, ch;
  for (i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) res[i] = 'correct';
    else { ch = answer[i]; counts[ch] = (counts[ch] || 0) + 1; }
  }
  for (i = 0; i < 5; i++) {
    if (res[i] === 'correct') continue;
    ch = guess[i];
    if (counts[ch] > 0) { res[i] = 'present'; counts[ch]--; }
  }
  return res;
}

function slideHint(guess, answer) {
  guess = String(guess).toLowerCase();
  answer = String(answer).toLowerCase();
  var out = [];
  for (var i = 0; i < 5; i++) {
    var d = answer.charCodeAt(i) - guess.charCodeAt(i);
    var a = Math.abs(d);
    var band = a === 0 ? 0 : a <= 5 ? 1 : a <= 13 ? 2 : 3;
    out.push({ dir: d > 0 ? 'up' : d < 0 ? 'down' : 'same', band: band });
  }
  return out;
}

function hashSeed(seed) {
  var s = String(seed), h = 2166136261 >>> 0;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pickAnswer(seed) {
  var list = (root.WORDS && root.WORDS.answers) || [];
  if (!list.length) return 'crane';
  if (seed === undefined || seed === null) seed = Math.floor(Math.random() * 1e9);
  var rnd = mulberry32(hashSeed(seed));
  return list[Math.floor(rnd() * list.length)];
}
root.GameAPI = { scoreGuess: scoreGuess, pickAnswer: pickAnswer, slideHint: slideHint };

/* ---------- state & storage ---------- */
var ROWS = 6, COLS = 5;
var els = {};
var state = null;
var msgTimer = null;
var search = typeof location !== 'undefined' ? location.search : '';
var params = new URLSearchParams(search);
var demoMode = params.get('demo'); // null | '1' | 'win' | 'stats'
var statsKey = demoMode ? 'twistle-demo-stats' : 'twistle-stats';
var wordSet = null;

function buildWordSet() {
  wordSet = {};
  var w = root.WORDS || { answers: [], extra: [] };
  (w.answers || []).concat(w.extra || []).forEach(function (x) { wordSet[String(x).toLowerCase()] = true; });
}
function todayStr() {
  var d = new Date();
  var m = ('0' + (d.getMonth() + 1)).slice(-2), day = ('0' + d.getDate()).slice(-2);
  return d.getFullYear() + '-' + m + '-' + day;
}
function defaultStats() { return { played: 0, wins: 0, streak: 0, maxStreak: 0, dist: [0, 0, 0, 0, 0, 0] }; }
function loadStats() {
  try {
    var raw = localStorage.getItem(statsKey);
    if (!raw) return defaultStats();
    var s = JSON.parse(raw), d = defaultStats();
    for (var k in d) if (s[k] !== undefined) d[k] = s[k];
    if (!Array.isArray(d.dist) || d.dist.length !== 6) d.dist = [0, 0, 0, 0, 0, 0];
    return d;
  } catch (e) { return defaultStats(); }
}
function saveStats(s) { try { localStorage.setItem(statsKey, JSON.stringify(s)); } catch (e) {} }

/* ---------- DOM building & rendering ---------- */
function $(id) { return document.getElementById(id); }
function cacheEls() {
  ['board', 'trail', 'keyboard', 'message', 'howto', 'statsPanel', 'endPanel', 'endTitle',
   'endAnswer', 'shareBtn', 'againBtn', 'shareText', 'statPlayed', 'statWinPct', 'statStreak',
   'statMaxStreak', 'distBars', 'dailyBtn', 'endlessBtn', 'hardToggle', 'howtoBtn', 'statsBtn'
  ].forEach(function (id) { els[id] = $(id); });
}
function buildBoard() {
  els.board.innerHTML = '';
  for (var r = 0; r < ROWS; r++) {
    for (var c = 0; c < COLS; c++) {
      var t = document.createElement('div');
      t.className = 'tile';
      t.dataset.row = r; t.dataset.col = c;
      els.board.appendChild(t);
    }
  }
}
function tileAt(r, c) { return els.board.children[r * COLS + c]; }
function buildKeyboard() {
  els.keyboard.innerHTML = '';
  var rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  rows.forEach(function (rowStr, ri) {
    var row = document.createElement('div');
    row.className = 'kb-row';
    if (ri === 2) row.appendChild(makeKey('enter', 'ENTER', true));
    rowStr.split('').forEach(function (ch) { row.appendChild(makeKey(ch, ch, false)); });
    if (ri === 2) row.appendChild(makeKey('backspace', '⌫', true));
    els.keyboard.appendChild(row);
  });
}
function makeKey(key, label, wide) {
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'key' + (wide ? ' wide' : '');
  b.textContent = label;
  b.dataset.key = key;
  b.addEventListener('click', function () { onKey(key); b.blur(); });
  return b;
}
function renderCurrentRow() {
  if (!state || state.over) return;
  var r = state.guesses.length;
  for (var c = 0; c < COLS; c++) {
    var t = tileAt(r, c), ch = state.current[c] || '';
    t.textContent = ch.toUpperCase();
    t.classList.toggle('filled', !!ch);
  }
}
function showMessage(text) {
  els.message.textContent = text;
  if (msgTimer) clearTimeout(msgTimer);
  msgTimer = setTimeout(function () { els.message.textContent = ''; }, 1800);
}
function shakeRow(r) {
  for (var c = 0; c < COLS; c++) {
    var t = tileAt(r, c);
    t.classList.remove('shake');
    void t.offsetWidth;
    t.classList.add('shake');
  }
}
var KEY_RANK = { absent: 1, present: 2, correct: 3 };
function paintKeyboard(guess, result) {
  for (var i = 0; i < COLS; i++) {
    var ch = guess[i], st = result[i];
    if (!state.keyStates[ch] || KEY_RANK[st] > KEY_RANK[state.keyStates[ch]]) state.keyStates[ch] = st;
  }
  els.keyboard.querySelectorAll('.key').forEach(function (k) {
    var st = state.keyStates[k.dataset.key];
    if (st) { k.classList.remove('correct', 'present', 'absent'); k.classList.add(st); }
  });
}
function appendTrail(guess, n) {
  var hints = slideHint(guess, state.answer);
  var row = document.createElement('div');
  row.className = 'trail-row';
  row.style.gridTemplateColumns = '24px repeat(5, 56px)';
  row.style.gap = '4px';
  var num = document.createElement('div');
  num.className = 'trail-cell';
  num.style.fontSize = '13px'; num.style.color = '#9aa3b8';
  num.textContent = '#' + n;
  row.appendChild(num);
  hints.forEach(function (h) {
    var cell = document.createElement('div');
    cell.className = 'trail-cell';
    cell.textContent = h.band === 0 ? '✓' : (h.dir === 'up' ? '↑' : '↓') + '●'.repeat(h.band);
    row.appendChild(cell);
  });
  els.trail.appendChild(row);
}

/* ---------- gameplay ---------- */
function hardViolation(guess) {
  var fixed = [null, null, null, null, null];
  var need = {};
  state.guesses.forEach(function (g, gi) {
    var res = state.results[gi], cnt = {};
    for (var i = 0; i < COLS; i++) {
      if (res[i] === 'correct') fixed[i] = g[i];
      if (res[i] === 'correct' || res[i] === 'present') cnt[g[i]] = (cnt[g[i]] || 0) + 1;
    }
    for (var ch in cnt) need[ch] = Math.max(need[ch] || 0, cnt[ch]);
  });
  var ord = ['1st', '2nd', '3rd', '4th', '5th'];
  for (var i = 0; i < COLS; i++) {
    if (fixed[i] && guess[i] !== fixed[i]) return ord[i] + ' letter must be ' + fixed[i].toUpperCase();
  }
  for (var ch2 in need) {
    var have = guess.split('').filter(function (x) { return x === ch2; }).length;
    if (have < need[ch2]) return 'Guess must contain ' + ch2.toUpperCase();
  }
  return null;
}
function onKey(key) {
  if (!state || state.over || state.animating) return;
  if (key === 'enter') { submitGuess(); return; }
  if (key === 'backspace') { state.current = state.current.slice(0, -1); renderCurrentRow(); return; }
  if (/^[a-z]$/.test(key) && state.current.length < COLS) { state.current += key; renderCurrentRow(); }
}
function submitGuess() {
  var guess = state.current;
  var r = state.guesses.length;
  if (guess.length < COLS) { showMessage('Not enough letters'); shakeRow(r); return; }
  if (!wordSet[guess]) { showMessage('Not in word list'); shakeRow(r); return; }
  if (els.hardToggle.checked) {
    var v = hardViolation(guess);
    if (v) { showMessage(v); shakeRow(r); return; }
  }
  state.current = '';
  applyGuess(guess, false);
}
function applyGuess(guess, instant) {
  var r = state.guesses.length;
  var result = scoreGuess(guess, state.answer);
  state.guesses.push(guess);
  state.results.push(result);
  for (var c = 0; c < COLS; c++) tileAt(r, c).textContent = guess[c].toUpperCase();
  function finish() {
    paintKeyboard(guess, result);
    appendTrail(guess, r + 1);
    state.animating = false;
    if (guess === state.answer) endGame(true);
    else if (state.guesses.length >= ROWS) endGame(false);
    else renderCurrentRow();
  }
  if (instant) {
    for (var i = 0; i < COLS; i++) tileAt(r, i).classList.add(result[i], 'filled');
    finish();
    return;
  }
  state.animating = true;
  result.forEach(function (st, i) {
    var t = tileAt(r, i);
    t.classList.add('flip');
    t.style.animationDelay = (i * 130) + 'ms';
    setTimeout(function () { t.classList.add(st); }, i * 130 + 260);
  });
  setTimeout(finish, (COLS - 1) * 130 + 600);
}
function endGame(won) {
  state.over = true;
  state.won = won;
  var n = state.guesses.length;
  if (!state.statsRecorded) {
    state.statsRecorded = true;
    var s = loadStats();
    s.played++;
    if (won) { s.wins++; s.streak++; s.maxStreak = Math.max(s.maxStreak, s.streak); s.dist[n - 1]++; }
    else s.streak = 0;
    saveStats(s);
  }
  els.endTitle.textContent = won ? (n === 1 ? 'Genius!' : 'You win in ' + n + (n === 1 ? ' try!' : ' tries!')) : 'Out of tries';
  els.endAnswer.textContent = state.answer.toUpperCase();
  els.shareText.value = buildShareText(won);
  els.endPanel.classList.remove('hidden');
  els.statsPanel.classList.remove('hidden');
  els.howto.classList.add('hidden');
  renderStats();
  showMessage(won ? 'Splendid!' : 'The word was ' + state.answer.toUpperCase());
}
function buildShareText(won) {
  var emoji = { correct: '🟩', present: '🟨', absent: '⬛' };
  var head = 'TWISTLE ' + (state.mode === 'daily' ? 'Daily' : 'Endless') + ' ' +
    (won ? state.guesses.length : 'X') + '/6' + (els.hardToggle.checked ? '*' : '');
  var grid = state.results.map(function (res) {
    return res.map(function (st) { return emoji[st]; }).join('');
  }).join('\n');
  return head + '\n' + grid;
}
function renderStats() {
  var s = loadStats();
  els.statPlayed.textContent = s.played;
  els.statWinPct.textContent = s.played ? Math.round((s.wins / s.played) * 100) : 0;
  els.statStreak.textContent = s.streak;
  els.statMaxStreak.textContent = s.maxStreak;
  var max = Math.max.apply(null, s.dist.concat([1]));
  els.distBars.innerHTML = '';
  s.dist.forEach(function (v, i) {
    var row = document.createElement('div');
    row.className = 'dist-row';
    var lab = document.createElement('span'); lab.textContent = i + 1;
    var bar = document.createElement('div');
    bar.className = 'dist-bar';
    bar.style.width = Math.max(8, Math.round((v / max) * 100)) + '%';
    bar.textContent = v;
    row.appendChild(lab); row.appendChild(bar);
    els.distBars.appendChild(row);
  });
}

/* ---------- game setup & demo ---------- */
function newGame(mode, seed) {
  state = {
    mode: mode, answer: pickAnswer(seed), guesses: [], results: [],
    current: '', over: false, won: false, animating: false,
    keyStates: {}, statsRecorded: false
  };
  buildBoard();
  buildKeyboard();
  els.trail.querySelectorAll('.trail-row').forEach(function (n) { n.remove(); });
  els.endPanel.classList.add('hidden');
  els.message.textContent = '';
  els.dailyBtn.classList.toggle('active', mode === 'daily');
  els.endlessBtn.classList.toggle('active', mode === 'endless');
  renderCurrentRow();
}
function sharedLetters(a, b) {
  var set = {}, n = 0;
  b.split('').forEach(function (ch) { set[ch] = true; });
  a.split('').forEach(function (ch) { if (set[ch]) { n++; delete set[ch]; } });
  return n;
}
function demoGuesses(answer) {
  var pool = ((root.WORDS && root.WORDS.answers) || []).filter(function (w) { return w !== answer; });
  var starters = ['crane', 'slate', 'stare', 'audio', 'raise', 'trace', 'crate', 'later'];
  var g1 = null;
  for (var i = 0; i < starters.length && !g1; i++) {
    if (wordSet[starters[i]] && starters[i] !== answer && sharedLetters(starters[i], answer) >= 1) g1 = starters[i];
  }
  if (!g1) {
    for (var j = 0; j < pool.length && !g1; j++) {
      var sh = sharedLetters(pool[j], answer);
      if (sh >= 1 && sh <= 2) g1 = pool[j];
    }
  }
  if (!g1) g1 = pool[0];
  var g2 = null, best = -1;
  pool.forEach(function (w) {
    if (w === g1) return;
    var pos = 0;
    for (var k = 0; k < COLS; k++) if (w[k] === answer[k]) pos++;
    var score = sharedLetters(w, answer) * 2 + pos * 3;
    if (score > best) { best = score; g2 = w; }
  });
  return [g1, g2 || pool[1] || g1];
}
function runDemo() {
  var gs = demoGuesses(state.answer);
  if (demoMode === 'win') {
    applyGuess(gs[0], true);
    applyGuess(gs[1], true);
    applyGuess(state.answer, true);
  } else if (demoMode === 'stats') {
    applyGuess(gs[0], true);
    applyGuess(gs[1], true);
    els.statsPanel.classList.remove('hidden');
    renderStats();
  } else {
    applyGuess(gs[0], true);
    applyGuess(gs[1], true);
  }
}
function seedDemoStats() {
  saveStats({ played: 9, wins: 7, streak: 3, maxStreak: 5, dist: [0, 1, 3, 2, 1, 0] });
}
function init() {
  cacheEls();
  buildWordSet();
  els.dailyBtn.addEventListener('click', function () { newGame('daily', todayStr()); });
  els.endlessBtn.addEventListener('click', function () { newGame('endless'); });
  els.howtoBtn.addEventListener('click', function () { els.howto.classList.toggle('hidden'); });
  els.statsBtn.addEventListener('click', function () {
    els.statsPanel.classList.toggle('hidden');
    renderStats();
  });
  els.againBtn.addEventListener('click', function () { newGame('endless'); });
  els.shareBtn.addEventListener('click', function () {
    var done = function () { showMessage('Copied to clipboard'); };
    var fail = function () { els.shareText.focus(); els.shareText.select(); showMessage('Press Ctrl+C to copy'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(els.shareText.value).then(done, fail);
    } else fail();
  });
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT') return;
    if (e.key === 'Enter') onKey('enter');
    else if (e.key === 'Backspace') onKey('backspace');
    else if (/^[a-zA-Z]$/.test(e.key)) onKey(e.key.toLowerCase());
    else return;
    e.preventDefault();
  });
  var seedParam = params.get('seed');
  if (demoMode) {
    seedDemoStats();
    newGame('endless', seedParam || 'twistle-demo');
    runDemo();
  } else if (seedParam) {
    newGame('endless', seedParam);
  } else {
    newGame('daily', todayStr());
  }
  renderStats();
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}
})();
