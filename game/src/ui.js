// LEXCHAIN UI: menu, game board, results and share card rendering.
(function () {
  "use strict";
  var E = window.LexEngine;
  var state = null;
  var progress = E.loadProgress();
  var timerId = null;

  function el(id) { return document.getElementById(id); }
  function show(screenId) {
    ["screen-menu", "screen-game", "screen-end"].forEach(function (id) {
      el(id).classList.toggle("on", id === screenId);
    });
  }
  function updateHud() {
    el("hud-score").textContent = state ? state.score : 0;
    el("hud-mult").textContent = "x" + (state ? state.multiplier : 1);
    el("hud-words").textContent = state ? state.wordsPlayed : 0;
    el("hud-level").textContent = state ? state.level : progress.level;
  }

  function renderMenu() {
    stopTimer();
    state = null;
    updateHud();
    var modesHtml = Object.keys(E.MODES).map(function (id) {
      var m = E.MODES[id];
      var best = progress.best[id] ? "Best: " + progress.best[id] + " pts" : "Not played yet";
      var extra = id === "daily" ? " · " + progress.streak + "-day streak" : "";
      return '<div class="modecard m-' + id + '" data-mode="' + id + '"><h3>' + m.name + '</h3><p>' + m.desc + '</p><span class="best">' + best + extra + '</span></div>';
    }).join("");
    var badgesHtml = E.ACHIEVEMENTS.map(function (a) {
      var got = a.test(progress);
      return '<span class="badge' + (got ? " got" : "") + '">' + a.icon + " " + a.text + "</span>";
    }).join("");
    var levelsHtml = "";
    for (var lv = 1; lv <= 10; lv++) {
      var cls = lv < progress.level ? "lvl done" : lv === progress.level ? "lvl now" : "lvl";
      levelsHtml += '<div class="' + cls + '">' + lv + "</div>";
    }
    el("screen-menu").innerHTML =
      '<div class="modes">' + modesHtml + "</div>" +
      '<div class="panels">' +
      '<div class="panel"><h4>HOW TO PLAY — THE CHAIN-DRAFT TWIST</h4><ul>' +
      "<li><b>Build</b> a word from your letter rack (click tiles or type).</li>" +
      "<li><b>Chain:</b> every word must START with the last letter of the word before it.</li>" +
      "<li><b>Draft:</b> swap in 1 of 3 offered tiles each turn to fix a bad rack.</li>" +
      "<li><b>Multiplier:</b> each link raises your chain multiplier, up to <b>x10</b>. A failed word resets it.</li>" +
      "<li><b>Gold tiles</b> add +10, <b>WILD tiles</b> (level 3+) stand for any letter.</li>" +
      "<li>Long words pay length bonuses: 5 letters +8, 6 letters +15, 7+ letters +25.</li></ul></div>" +
      '<div class="panel"><h4>YOUR PROGRESS</h4><div class="streak">Daily streak <b>' + progress.streak + '</b> · Words collected <b>' + progress.collected.length + "</b></div>" +
      '<div class="levelrow">' + levelsHtml + "</div>" +
      "<p style=\"margin-top:8px\">Level " + progress.level + " · Best score " + progress.bestScore + " · Best chain x" + progress.bestChain + " · Longest word " + progress.longest + " letters</p>" +
      '<p style="margin-top:6px">Lexicon: <b>' + E.wordCount().toLocaleString("en-US") + " words</b> · 4 modes · Rival AI duels · Daily quests</p></div>" +
      '<div class="panel"><h4>ACHIEVEMENTS</h4><div class="badges">' + badgesHtml + "</div>" +
      '<p style="margin-top:10px">Earn badges for long chains, gold tiles, 7-letter words and daily quests. Finish a game to see your share card!</p></div>' +
      "</div>";
    var cards = el("screen-menu").querySelectorAll(".modecard");
    cards.forEach(function (card) {
      card.addEventListener("click", function () { startGame(card.getAttribute("data-mode")); });
    });
    show("screen-menu");
  }

  function startGame(modeId, seedOverride) {
    var seed = seedOverride != null ? seedOverride : (modeId === "daily" ? E.dateSeed(new Date()) : Math.floor(Math.random() * 1e9));
    state = E.newGame(modeId, seed);
    renderGame();
    show("screen-game");
    if (modeId === "blitz") startTimer();
  }
  function startTimer() {
    stopTimer();
    timerId = setInterval(function () {
      if (!state || state.over) { stopTimer(); return; }
      state.timeLeft -= 0.25;
      if (state.timeLeft <= 0) { state.timeLeft = 0; E.checkEnd(state); finishGame(); return; }
      var t = el("timer-num");
      if (t) t.textContent = Math.ceil(state.timeLeft) + "s";
    }, 250);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

  function tileHtml(tile, idx, used) {
    var label = tile.wild ? "★" : tile.letter;
    var cls = "tile" + (tile.kind === "gold" ? " gold" : "") + (tile.wild ? " wild" : "") + (used ? " used" : "");
    return '<button class="' + cls + '" data-rack="' + idx + '">' + label + "<small>" + (tile.wild ? "WILD" : tile.points) + "</small></button>";
  }
  function renderGame() {
    updateHud();
    var usedIdx = {};
    state.build.forEach(function (b) { usedIdx[b.rackIndex] = true; });
    var chainHtml = state.chain.length
      ? state.chain.slice(-8).map(function (w) { return '<span class="chainword">' + w.slice(0, -1) + "<b>" + w.slice(-1) + "</b></span>"; }).join('<span class="chainlink">›</span>')
      : '<span class="chainword">Your chain starts here — any word goes first!</span>';
    var needHtml = state.chainLetter
      ? 'Next word must start with <b>' + state.chainLetter + "</b>"
      : "First word: any letter starts the chain";
    var buildHtml = "";
    var slots = Math.max(7, state.build.length + 1);
    for (var s = 0; s < slots; s++) {
      var b = state.build[s];
      buildHtml += '<div class="buildslot' + (b ? " filled" : "") + '">' + (b ? (b.tile.wild ? "★" : b.tile.letter) : "·") + "</div>";
    }
    var rackHtml = state.rack.map(function (tile, idx) { return tileHtml(tile, idx, !!usedIdx[idx]); }).join("");
    var draftHtml = state.draft.map(function (tile, idx) {
      return '<button class="drafttile" data-draft="' + idx + '">' + (tile.wild ? "★" : tile.letter) + "</button>";
    }).join("");
    var multPct = state.multiplier * 10;
    var sideHtml = "";
    if (state.modeId === "blitz") {
      sideHtml += '<div class="panel"><h4>TIME LEFT</h4><div class="timerbig" id="timer-num">' + Math.ceil(state.timeLeft) + 's</div><p>Score 200+ to win the blitz. Chain fast!</p></div>';
    }
    if (state.mode.rival) {
      var total = Math.max(1, state.score + state.rivalScore);
      var youPct = Math.round((state.score / total) * 100);
      sideHtml += '<div class="panel"><h4>RIVAL DUEL — FIRST TO ' + state.mode.target + '</h4><div class="vsbar"><span>YOU ' + state.score + '</span><div class="bar"><div class="you" style="width:' + youPct + '%"></div><div class="rival" style="width:' + (100 - youPct) + '%"></div></div><span>RIVAL ' + state.rivalScore + "</span></div>" +
        "<p style=\"margin-top:6px\">Round " + Math.min(state.round, state.mode.rounds) + " of " + state.mode.rounds + " — the Rival answers every word you play and steals your chain letter!</p></div>";
    }
    if (state.modeId === "daily") {
      var questsHtml = state.quests.map(function (q) {
        return "<div>" + (q.done ? "✅" : "⬜") + " " + q.text + "</div>";
      }).join("");
      sideHtml += '<div class="quest"><b>DAILY QUESTS</b> — round ' + Math.min(state.round, state.mode.rounds) + " of " + state.mode.rounds + questsHtml + "</div>";
    }
    if (state.modeId === "zen") {
      sideHtml += '<div class="panel"><h4>ZEN COLLECTION</h4><p>Words collected this session: <b>' + state.collected.length + "</b> · Level " + state.level + " · XP " + state.xp + "</p><p>Play as long as you like, then press Finish to bank your collection.</p></div>";
    }
    var logHtml = state.log.slice(0, 8).map(function (entry) {
      var who = entry.who === "rival" ? "🤖 " : "✏️ ";
      return "<div><span>" + who + entry.word + '</span><span class="pts">+' + entry.points + "</span></div>";
    }).join("") || "<div><span>No words yet</span><span></span></div>";
    sideHtml += '<div class="panel"><h4>CHAIN MULTIPLIER x' + state.multiplier + '</h4><div class="multbar"><div class="multfill" style="width:' + multPct + '%"></div></div><p style="margin-top:6px">Best chain this game: x' + state.bestChain + " · Longest word: " + (state.longestWord || "—") + "</p></div>";
    sideHtml += '<div class="panel"><h4>RECENT WORDS</h4><div class="wordlog">' + logHtml + "</div></div>";

    el("screen-game").innerHTML =
      '<div class="board"><div class="stage">' +
      '<div class="chainlabel">THE CHAIN — ' + state.mode.name.toUpperCase() + "</div>" +
      '<div class="chain">' + chainHtml + "</div>" +
      '<div class="needletter">' + needHtml + "</div>" +
      '<div class="buildrow">' + buildHtml + "</div>" +
      '<div class="rack">' + rackHtml + "</div>" +
      '<div class="draftrow"><span class="dlabel">DRAFT 1 TILE →</span>' + draftHtml + '<span style="font-size:13px;color:#cfc6ff">swaps out your weakest rack tile</span></div>' +
      '<div class="actions">' +
      '<button class="act play" id="btn-play">▶ PLAY WORD</button>' +
      '<button class="act clearb" id="btn-clear">Clear</button>' +
      '<button class="act hintb" id="btn-hint">💡 Hint (' + state.hintsLeft + ")</button>" +
      '<button class="act shuffleb" id="btn-shuffle">🔀 Shuffle (' + state.shufflesLeft + ")</button>" +
      '<button class="act clearb" id="btn-skip">Skip turn</button>' +
      '<button class="act quitb" id="btn-quit">' + (state.modeId === "zen" ? "Finish & bank" : "Quit") + "</button>" +
      "</div>" +
      '<div class="msg ' + state.messageKind + '">' + state.message + "</div>" +
      "</div><div class=\"side\">" + sideHtml + "</div></div>";
    bindGameButtons();
  }
  function bindGameButtons() {
    el("screen-game").querySelectorAll("[data-rack]").forEach(function (btn) {
      btn.addEventListener("click", function () { addTile(parseInt(btn.getAttribute("data-rack"), 10)); });
    });
    el("screen-game").querySelectorAll("[data-draft]").forEach(function (btn) {
      btn.addEventListener("click", function () { E.draftTile(state, parseInt(btn.getAttribute("data-draft"), 10)); renderGame(); });
    });
    el("btn-play").addEventListener("click", submitBuild);
    el("btn-clear").addEventListener("click", function () { state.build = []; renderGame(); });
    el("btn-hint").addEventListener("click", function () { E.useHint(state); renderGame(); });
    el("btn-shuffle").addEventListener("click", function () { E.shuffleRack(state); renderGame(); });
    el("btn-skip").addEventListener("click", function () { E.skipTurn(state); afterTurn(); });
    el("btn-quit").addEventListener("click", function () {
      if (state.modeId === "zen") { state.over = true; state.won = state.wordsPlayed >= 5; finishGame(); }
      else renderMenu();
    });
  }
  function addTile(idx) {
    if (!state || state.over) return;
    if (state.build.some(function (b) { return b.rackIndex === idx; })) return;
    state.build.push({ rackIndex: idx, tile: state.rack[idx] });
    renderGame();
  }
  function buildWord() {
    return state.build.map(function (b) { return b.tile.wild ? pickWildLetter(b) : b.tile.letter; }).join("");
  }
  function pickWildLetter(buildItem) {
    // A WILD tile plays as the letter that makes a valid chain word, if one exists.
    var letters = state.build.map(function (b) { return b.tile.wild ? null : b.tile.letter; });
    var wildPos = letters.indexOf(null);
    for (var c = 65; c <= 90; c++) {
      var ch = String.fromCharCode(c);
      var trial = letters.slice(); trial[wildPos] = ch;
      var w = trial.join("");
      if (E.isWord(w) && (!state.chainLetter || w[0] === state.chainLetter)) return ch;
    }
    return state.chainLetter || "A";
  }
  function submitBuild() {
    if (!state || state.over) return;
    if (state.build.length < 3) { state.message = "Build at least 3 letters first."; state.messageKind = "bad"; renderGame(); return; }
    var word = buildWord();
    var usedTiles = state.build.map(function (b) { return b.tile; });
    var res = E.playWord(state, word, usedTiles);
    if (!res.ok) state.build = [];
    afterTurn();
  }
  function afterTurn() {
    if (state.over) finishGame();
    else renderGame();
  }
  function finishGame() {
    stopTimer();
    progress = E.recordResult(state, progress);
    updateHud();
    var title = state.won ? "🏆 YOU WIN!" : state.modeId === "zen" ? "🌿 ZEN SESSION BANKED" : "💥 GAME OVER";
    var subtitle = "";
    if (state.modeId === "classic") subtitle = state.won ? "You out-chained the Rival " + state.score + " to " + state.rivalScore + "!" : "The Rival takes it " + state.rivalScore + " to " + state.score + ". Draft smarter next time!";
    else if (state.modeId === "blitz") subtitle = state.won ? "Blitz champion — 200+ points in 60 seconds!" : "So close! Chain faster to raise the multiplier sooner.";
    else if (state.modeId === "daily") subtitle = state.won ? "All daily quests complete — streak now " + progress.streak + " days!" : "Quests incomplete. Tomorrow brings a fresh seeded quest.";
    else subtitle = state.wordsPlayed + " words added to your collection (" + progress.collected.length + " total).";
    var chainLine = state.chain.slice(-10).join(" › ") || "—";
    var share = "LEXCHAIN " + state.mode.name + "\nScore " + state.score + " · Best chain x" + state.bestChain + " · " + state.wordsPlayed + " words\nLongest: " + (state.longestWord || "—") + "\nChain: " + chainLine;
    var newBadges = E.ACHIEVEMENTS.filter(function (a) { return a.test(progress); }).map(function (a) { return a.icon + " " + a.text; }).join(" · ");
    el("screen-end").innerHTML =
      '<div class="stage endbox"><h2>' + title + "</h2><p style=\"font-size:17px\">" + subtitle + "</p>" +
      '<div class="stats">' +
      '<div class="stat"><div class="n">' + state.score + '</div><div class="l">FINAL SCORE</div></div>' +
      '<div class="stat"><div class="n">x' + state.bestChain + '</div><div class="l">BEST CHAIN</div></div>' +
      '<div class="stat"><div class="n">' + state.wordsPlayed + '</div><div class="l">WORDS PLAYED</div></div>' +
      '<div class="stat"><div class="n">' + (state.longestWord || "—") + '</div><div class="l">LONGEST WORD</div></div>' +
      "</div>" +
      '<p style="font-weight:800;color:#ffd54d">Badges earned: ' + (newBadges || "keep playing!") + "</p>" +
      '<p style="margin:12px 0 6px;font-weight:800">SHARE CARD</p><div class="sharecard">' + share + "</div>" +
      '<div class="actions" style="justify-content:center;margin-top:16px">' +
      '<button class="act play" id="btn-again">↻ PLAY AGAIN</button>' +
      '<button class="act clearb" id="btn-menu">Main menu</button>' +
      '<button class="act hintb" id="btn-copy">Copy share card</button>' +
      "</div><div class=\"msg info\" id=\"copy-msg\"></div></div>";
    show("screen-end");
    el("btn-again").addEventListener("click", function () { startGame(state.modeId); });
    el("btn-menu").addEventListener("click", renderMenu);
    el("btn-copy").addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText(share);
      el("copy-msg").textContent = "Share card copied!";
    });
  }

  document.addEventListener("keydown", function (ev) {
    if (!state || state.over || !el("screen-game").classList.contains("on")) return;
    if (ev.key === "Enter") { submitBuild(); return; }
    if (ev.key === "Escape") { state.build = []; renderGame(); return; }
    if (ev.key === "Backspace") { state.build.pop(); renderGame(); return; }
    if (/^[a-zA-Z]$/.test(ev.key)) {
      var letter = ev.key.toUpperCase();
      for (var i = 0; i < state.rack.length; i++) {
        if (state.rack[i].letter === letter && !state.build.some(function (b) { return b.rackIndex === i; })) { addTile(i); return; }
      }
      state.message = "No free " + letter + " tile in your rack — draft one!";
      state.messageKind = "bad";
      renderGame();
    }
  });

  window.LexUI = {
    renderMenu: renderMenu, startGame: startGame, renderGame: renderGame,
    getState: function () { return state; }, setProgress: function (p) { progress = p; },
    submitBuild: submitBuild, addTile: addTile, finishGame: finishGame
  };
})();
