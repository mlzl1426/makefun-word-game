// LEXCHAIN engine: chain-draft rules, scoring, rival AI, daily quests, progression.
(function () {
  "use strict";
  var LETTER_POINTS = { A:1,B:3,C:3,D:2,E:1,F:4,G:2,H:4,I:1,J:8,K:5,L:1,M:3,N:1,O:1,P:3,Q:10,R:1,S:1,T:1,U:1,V:4,W:4,X:8,Y:4,Z:10 };
  var LETTER_BAG = "AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ";
  var VOWELS = "AEIOU";

  function makeRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function dateSeed(d) {
    var y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
    return y * 10000 + m * 100 + day;
  }
  function pickLetter(rng) {
    return LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)];
  }

  var DICT = new Set();
  var BY_START = {};
  var ALL_WORDS = [];
  function buildDictionary() {
    var chunks = window.LEX_WORD_CHUNKS || [];
    for (var c = 0; c < chunks.length; c++) {
      var parts = chunks[c].split(" ");
      for (var i = 0; i < parts.length; i++) {
        var w = parts[i].trim().toUpperCase();
        if (w.length >= 3 && w.length <= 9 && !DICT.has(w)) {
          DICT.add(w);
          ALL_WORDS.push(w);
          var k = w[0];
          if (!BY_START[k]) BY_START[k] = [];
          BY_START[k].push(w);
        }
      }
    }
    ALL_WORDS.sort();
  }
  function isWord(w) { return DICT.has(w); }
  function wordCount() { return ALL_WORDS.length; }

  function canBuild(word, rackLetters, wildCount) {
    var need = {};
    for (var i = 0; i < word.length; i++) need[word[i]] = (need[word[i]] || 0) + 1;
    var have = {};
    for (var j = 0; j < rackLetters.length; j++) have[rackLetters[j]] = (have[rackLetters[j]] || 0) + 1;
    var missing = 0;
    for (var k in need) {
      var short = need[k] - (have[k] || 0);
      if (short > 0) missing += short;
    }
    return missing <= wildCount;
  }
  function findWord(rng, rackLetters, wildCount, startLetter, minLen, usedSet) {
    var pool = startLetter ? (BY_START[startLetter] || []) : ALL_WORDS;
    var best = null;
    var tries = Math.min(pool.length, 400);
    var startIdx = pool.length ? Math.floor(rng() * pool.length) : 0;
    for (var t = 0; t < tries; t++) {
      var w = pool[(startIdx + t) % pool.length];
      if (w.length < minLen) continue;
      if (usedSet && usedSet.has(w)) continue;
      if (canBuild(w, rackLetters, wildCount)) {
        if (!best || w.length > best.length) best = w;
        if (best.length >= 7) break;
      }
    }
    return best;
  }
  function hintWord(state) {
    return findWord(state.rng, rackLettersOf(state), wildCountOf(state), state.chainLetter, 3, state.usedWords);
  }
  function rackLettersOf(state) {
    var out = [];
    for (var i = 0; i < state.rack.length; i++) if (!state.rack[i].wild) out.push(state.rack[i].letter);
    return out;
  }
  function wildCountOf(state) {
    var n = 0;
    for (var i = 0; i < state.rack.length; i++) if (state.rack[i].wild) n++;
    return n;
  }

  function newTile(rng, letter, kind) {
    return { letter: letter, kind: kind || "plain", wild: kind === "wild", points: kind === "wild" ? 0 : (LETTER_POINTS[letter] || 1) };
  }
  function dealRack(state, size) {
    state.rack = [];
    var rng = state.rng;
    // Guarantee at least one playable word: seed the rack from a real dictionary word.
    var seedWord = null;
    var pool = state.chainLetter ? (BY_START[state.chainLetter] || []) : ALL_WORDS;
    for (var t = 0; t < 60 && pool.length; t++) {
      var cand = pool[Math.floor(rng() * pool.length)];
      if (cand.length >= 4 && cand.length <= 7 && !state.usedWords.has(cand)) { seedWord = cand; break; }
    }
    if (!seedWord && pool.length) seedWord = pool[Math.floor(rng() * pool.length)];
    var letters = [];
    if (seedWord) {
      for (var i = 0; i < seedWord.length && letters.length < size; i++) letters.push(seedWord[i]);
    }
    var vowelCount = letters.filter(function (l) { return VOWELS.indexOf(l) >= 0; }).length;
    while (letters.length < size) {
      var l = pickLetter(rng);
      letters.push(l);
      if (VOWELS.indexOf(l) >= 0) vowelCount++;
    }
    if (vowelCount < 2) letters[size - 1] = VOWELS[Math.floor(rng() * VOWELS.length)];
    // Shuffle.
    for (var s = letters.length - 1; s > 0; s--) {
      var j = Math.floor(rng() * (s + 1));
      var tmp = letters[s]; letters[s] = letters[j]; letters[j] = tmp;
    }
    for (var k = 0; k < letters.length; k++) {
      var roll = rng();
      var kind = roll < 0.08 ? "gold" : "plain";
      state.rack.push(newTile(rng, letters[k], kind));
    }
    if (state.level >= 3 && rng() < 0.35) {
      var idx = Math.floor(rng() * state.rack.length);
      state.rack[idx] = newTile(rng, "?", "wild");
    }
    state.draft = [newTile(rng, pickLetter(rng)), newTile(rng, pickLetter(rng)), newTile(rng, pickLetter(rng))];
    if (rng() < 0.25) state.draft[0] = newTile(rng, pickLetter(rng), "gold");
  }

  var MODES = {
    classic: { name: "Classic Duel", rounds: 12, rackSize: 8, rival: true, target: 300, desc: "12 rounds vs the Rival. First to 300 points wins the duel." },
    blitz: { name: "Blitz 60s", seconds: 60, rackSize: 8, rival: false, desc: "60 seconds. Chain fast — every link raises your multiplier up to x10." },
    daily: { name: "Daily Quest", rounds: 8, rackSize: 8, rival: false, desc: "Today's seeded quest: complete the chain missions before your rounds run out." },
    zen: { name: "Zen Endless", rackSize: 9, rival: false, desc: "No timer, no rival. Grow your word collection and climb levels at your pace." }
  };

  var QUESTS = [
    { id: "long5", text: "Play a word of 5+ letters", test: function (w) { return w.length >= 5; } },
    { id: "long6", text: "Play a word of 6+ letters", test: function (w) { return w.length >= 6; } },
    { id: "chain4", text: "Reach a x4 chain multiplier", test: function (w, s) { return s.multiplier >= 4; } },
    { id: "words5", text: "Play 5 words in one quest", test: function (w, s) { return s.wordsPlayed >= 5; } },
    { id: "gold", text: "Use a GOLD tile in a word", test: function (w, s, usedGold) { return usedGold; } },
    { id: "score150", text: "Score 150+ points", test: function (w, s) { return s.score >= 150; } }
  ];

  function newGame(modeId, seed) {
    var mode = MODES[modeId];
    var state = {
      modeId: modeId, mode: mode, rng: makeRng(seed), seed: seed,
      score: 0, rivalScore: 0, round: 1, wordsPlayed: 0,
      chain: [], chainLetter: null, multiplier: 1, bestChain: 1,
      rack: [], draft: [], build: [], usedWords: new Set(),
      log: [], level: 1, xp: 0, hintsLeft: 3, shufflesLeft: 3,
      timeLeft: mode.seconds || 0, over: false, won: false,
      quests: [], questsDone: 0, message: "", messageKind: "info",
      longestWord: "", goldUsed: 0, collected: []
    };
    if (modeId === "daily") {
      var rng = state.rng;
      var picked = [];
      var idxs = [0, 1, 2, 3, 4, 5];
      for (var i = 0; i < 3; i++) {
        var j = Math.floor(rng() * idxs.length);
        picked.push(QUESTS[idxs.splice(j, 1)[0]]);
      }
      state.quests = picked.map(function (q) { return { id: q.id, text: q.text, test: q.test, done: false }; });
    }
    dealRack(state, mode.rackSize);
    state.message = "Draft a tile or build your first word from the rack!";
    return state;
  }

  function scoreWord(state, word, usedTiles) {
    var base = 0, goldBonus = 0;
    for (var i = 0; i < usedTiles.length; i++) {
      base += usedTiles[i].points;
      if (usedTiles[i].kind === "gold") goldBonus += 10;
    }
    var lengthBonus = word.length >= 7 ? 25 : word.length >= 6 ? 15 : word.length >= 5 ? 8 : 0;
    var total = (base + lengthBonus) * state.multiplier + goldBonus;
    return { base: base, lengthBonus: lengthBonus, goldBonus: goldBonus, total: total };
  }

  function playWord(state, word, usedTiles) {
    word = word.toUpperCase();
    if (word.length < 3) return fail(state, "Words need at least 3 letters.");
    if (state.chainLetter && word[0] !== state.chainLetter) {
      return fail(state, "Chain break! Your word must start with " + state.chainLetter + ".");
    }
    if (!isWord(word)) return fail(state, "\"" + word + "\" is not in the 2,400-word lexicon.");
    if (state.usedWords.has(word)) return fail(state, "\"" + word + "\" was already played this game.");
    var usedGold = usedTiles.some(function (t) { return t.kind === "gold"; });
    var sc = scoreWord(state, word, usedTiles);
    state.score += sc.total;
    state.wordsPlayed++;
    state.usedWords.add(word);
    state.collected.push(word);
    if (word.length > state.longestWord.length) state.longestWord = word;
    if (usedGold) state.goldUsed++;
    state.chain.push(word);
    state.chainLetter = word[word.length - 1];
    state.multiplier = Math.min(10, state.multiplier + 1);
    state.bestChain = Math.max(state.bestChain, state.multiplier);
    state.xp += word.length * 2 + (usedGold ? 5 : 0);
    state.level = 1 + Math.floor(state.xp / 60);
    state.log.unshift({ word: word, points: sc.total, who: "you", mult: state.multiplier - 1 });
    state.message = "+" + sc.total + " pts! " + word + " links the chain to " + state.chainLetter + ".";
    state.messageKind = "good";
    // Quests.
    for (var q = 0; q < state.quests.length; q++) {
      var quest = state.quests[q];
      if (!quest.done && quest.test(word, state, usedGold)) { quest.done = true; state.questsDone++; }
    }
    // Rival answers in Classic.
    if (state.mode.rival) rivalTurn(state);
    state.round++;
    checkEnd(state);
    if (!state.over) dealRack(state, state.mode.rackSize);
    state.build = [];
    return { ok: true, points: sc.total };
  }
  function fail(state, msg) {
    state.message = msg;
    state.messageKind = "bad";
    state.multiplier = 1;
    return { ok: false };
  }
  function rivalTurn(state) {
    var rng = state.rng;
    var letters = [];
    var n = 8;
    for (var i = 0; i < n; i++) letters.push(pickLetter(rng));
    var w = findWord(rng, letters, 1, state.chainLetter, 3, state.usedWords);
    if (!w) {
      // Rival draws a fresh rack seeded from the chain letter.
      var pool = state.chainLetter ? (BY_START[state.chainLetter] || []) : ALL_WORDS;
      if (pool.length) w = pool[Math.floor(rng() * pool.length)];
    }
    if (w && !state.usedWords.has(w)) {
      var pts = 0;
      for (var k = 0; k < w.length; k++) pts += LETTER_POINTS[w[k]] || 1;
      pts = pts * (1 + Math.floor(rng() * 3)) + (w.length >= 6 ? 10 : 0);
      state.rivalScore += pts;
      state.usedWords.add(w);
      state.log.unshift({ word: w, points: pts, who: "rival", mult: 1 });
      state.chainLetter = w[w.length - 1];
      state.chain.push(w);
    }
  }
  function checkEnd(state) {
    if (state.modeId === "classic") {
      if (state.score >= state.mode.target) { state.over = true; state.won = true; }
      else if (state.rivalScore >= state.mode.target) { state.over = true; state.won = false; }
      else if (state.round > state.mode.rounds) { state.over = true; state.won = state.score > state.rivalScore; }
    } else if (state.modeId === "daily") {
      if (state.questsDone >= state.quests.length) { state.over = true; state.won = true; }
      else if (state.round > state.mode.rounds) { state.over = true; state.won = false; }
    } else if (state.modeId === "blitz") {
      if (state.timeLeft <= 0) { state.over = true; state.won = state.score >= 200; }
    }
  }
  function draftTile(state, idx) {
    if (idx < 0 || idx >= state.draft.length) return;
    var tile = state.draft[idx];
    // Replace the weakest plain rack tile (lowest points, not in current build).
    var worstIdx = -1, worstPts = 99;
    for (var i = 0; i < state.rack.length; i++) {
      var inBuild = state.build.some(function (b) { return b.rackIndex === i; });
      if (!inBuild && state.rack[i].points < worstPts) { worstPts = state.rack[i].points; worstIdx = i; }
    }
    if (worstIdx >= 0) state.rack[worstIdx] = tile;
    state.draft[idx] = newTile(state.rng, pickLetter(state.rng));
    state.message = "Drafted " + (tile.wild ? "WILD" : tile.letter) + " into your rack.";
    state.messageKind = "info";
  }
  function shuffleRack(state) {
    if (state.shufflesLeft <= 0) { state.message = "No shuffles left!"; state.messageKind = "bad"; return; }
    state.shufflesLeft--;
    state.build = [];
    dealRack(state, state.mode.rackSize);
    state.message = "Fresh rack dealt. Chain letter stays " + (state.chainLetter || "free") + ".";
    state.messageKind = "info";
  }
  function useHint(state) {
    if (state.hintsLeft <= 0) { state.message = "No hints left!"; state.messageKind = "bad"; return null; }
    var w = hintWord(state);
    if (!w) { state.message = "No hint found — try drafting or shuffling."; state.messageKind = "info"; return null; }
    state.hintsLeft--;
    state.message = "Hint: try \"" + w + "\" (" + w.length + " letters).";
    state.messageKind = "info";
    return w;
  }
  function skipTurn(state) {
    state.multiplier = 1;
    state.round++;
    state.message = "Turn skipped — chain multiplier resets to x1.";
    state.messageKind = "info";
    if (state.mode.rival) rivalTurn(state);
    checkEnd(state);
    if (!state.over) dealRack(state, state.mode.rackSize);
    state.build = [];
  }

  var ACHIEVEMENTS = [
    { id: "first", icon: "★", text: "First Word", test: function (p) { return p.totalWords >= 1; } },
    { id: "chain5", icon: "🔗", text: "Chain x5", test: function (p) { return p.bestChain >= 5; } },
    { id: "chain10", icon: "⛓", text: "Chain x10", test: function (p) { return p.bestChain >= 10; } },
    { id: "long7", icon: "📏", text: "7-Letter Word", test: function (p) { return p.longest >= 7; } },
    { id: "gold3", icon: "✨", text: "Gold Rush x3", test: function (p) { return p.goldUsed >= 3; } },
    { id: "score500", icon: "🏆", text: "500 Club", test: function (p) { return p.bestScore >= 500; } },
    { id: "daily1", icon: "📅", text: "Daily Done", test: function (p) { return p.dailiesDone >= 1; } },
    { id: "words50", icon: "📚", text: "50 Words", test: function (p) { return p.totalWords >= 50; } }
  ];

  function loadProgress() {
    var p = { totalWords: 0, bestChain: 1, longest: 0, goldUsed: 0, bestScore: 0, dailiesDone: 0, streak: 0, lastDaily: "", best: {}, level: 1, collected: [] };
    try {
      var raw = localStorage.getItem("lexchain-progress");
      if (raw) p = JSON.parse(raw);
    } catch (e) { /* fresh profile */ }
    return p;
  }
  function saveProgress(p) {
    try { localStorage.setItem("lexchain-progress", JSON.stringify(p)); } catch (e) { /* storage unavailable */ }
  }
  function recordResult(state, progress) {
    progress.totalWords += state.wordsPlayed;
    progress.bestChain = Math.max(progress.bestChain, state.bestChain);
    progress.longest = Math.max(progress.longest, state.longestWord.length);
    progress.goldUsed += state.goldUsed;
    progress.bestScore = Math.max(progress.bestScore, state.score);
    progress.level = Math.max(progress.level, state.level);
    var prevBest = progress.best[state.modeId] || 0;
    if (state.score > prevBest) progress.best[state.modeId] = state.score;
    for (var i = 0; i < state.collected.length; i++) {
      if (progress.collected.indexOf(state.collected[i]) < 0) progress.collected.push(state.collected[i]);
    }
    if (state.modeId === "daily" && state.won) {
      var today = new Date();
      var key = today.getFullYear() + "-" + (today.getMonth() + 1) + "-" + today.getDate();
      if (progress.lastDaily !== key) { progress.dailiesDone++; progress.streak++; progress.lastDaily = key; }
    }
    saveProgress(progress);
    return progress;
  }

  buildDictionary();
  window.LexEngine = {
    MODES: MODES, ACHIEVEMENTS: ACHIEVEMENTS, LETTER_POINTS: LETTER_POINTS,
    newGame: newGame, playWord: playWord, draftTile: draftTile, shuffleRack: shuffleRack,
    useHint: useHint, skipTurn: skipTurn, isWord: isWord, wordCount: wordCount,
    loadProgress: loadProgress, saveProgress: saveProgress, recordResult: recordResult,
    dateSeed: dateSeed, checkEnd: checkEnd, hintWord: hintWord
  };
})();
