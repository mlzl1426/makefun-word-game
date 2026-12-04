// LEXCHAIN boot: menu first, plus deterministic screenshot scenes via ?shot= and ?seed=.
(function () {
  "use strict";
  var E = window.LexEngine;
  var UI = window.LexUI;
  var params = new URLSearchParams(window.location.search);
  var shot = params.get("shot");
  var seed = parseInt(params.get("seed") || "7", 10);

  function autoPlay(state, turns) {
    for (var t = 0; t < turns && !state.over; t++) {
      var hint = E.hintWord(state);
      if (!hint) { E.shuffleRack(state); hint = E.hintWord(state); }
      if (!hint) { E.skipTurn(state); continue; }
      var usedTiles = [];
      var rackCopy = state.rack.slice();
      for (var i = 0; i < hint.length; i++) {
        var found = null;
        for (var j = 0; j < rackCopy.length; j++) {
          if (rackCopy[j] && rackCopy[j].letter === hint[i]) { found = rackCopy[j]; rackCopy[j] = null; break; }
        }
        if (!found) {
          for (var k = 0; k < rackCopy.length; k++) {
            if (rackCopy[k] && rackCopy[k].wild) { found = rackCopy[k]; rackCopy[k] = null; break; }
          }
        }
        if (found) usedTiles.push(found);
      }
      E.playWord(state, hint, usedTiles);
    }
  }

  if (shot === "menu") {
    var p = E.loadProgress();
    p.level = 6; p.streak = 5; p.bestScore = 612; p.bestChain = 8; p.longest = 8; p.goldUsed = 4;
    p.totalWords = 87; p.dailiesDone = 3;
    p.best = { classic: 340, blitz: 512, daily: 288, zen: 430 };
    p.collected = ["CHAIN", "LEXICON", "QUEST", "RIVER", "GOLDEN", "LETTER", "WORD", "DUEL", "SPARK", "BRIDGE"];
    UI.setProgress(p);
    UI.renderMenu();
  } else if (shot === "play") {
    UI.startGame("classic", seed);
    var s1 = UI.getState();
    autoPlay(s1, 5);
    s1.multiplier = 8;
    s1.bestChain = 8;
    var nextWord = E.hintWord(s1);
    if (nextWord) {
      var rackCopy = s1.rack.slice();
      for (var wi = 0; wi < Math.min(nextWord.length, 5); wi++) {
        for (var rj = 0; rj < rackCopy.length; rj++) {
          if (rackCopy[rj] && rackCopy[rj].letter === nextWord[wi]) {
            s1.build.push({ rackIndex: rj, tile: rackCopy[rj] });
            rackCopy[rj] = null;
            break;
          }
        }
      }
      s1.message = "Building " + nextWord + "… press PLAY WORD to link it at x8!";
    }
    s1.messageKind = "good";
    UI.renderGame();
  } else if (shot === "daily") {
    UI.startGame("daily", seed);
    var s2 = UI.getState();
    autoPlay(s2, 4);
    if (s2.quests[0]) s2.quests[0].done = true;
    if (s2.quests[1]) s2.quests[1].done = true;
    s2.questsDone = 2;
    var dw = E.hintWord(s2);
    if (dw) {
      var drack = s2.rack.slice();
      for (var di = 0; di < Math.min(dw.length, 5); di++) {
        for (var dj = 0; dj < drack.length; dj++) {
          if (drack[dj] && drack[dj].letter === dw[di]) { s2.build.push({ rackIndex: dj, tile: drack[dj] }); drack[dj] = null; break; }
        }
      }
      s2.message = "Building " + dw + "… one more quest to go!";
      s2.messageKind = "good";
    }
    UI.renderGame();
  } else if (shot === "end") {
    UI.startGame("blitz", seed);
    var s3 = UI.getState();
    autoPlay(s3, 9);
    s3.score = Math.max(s3.score, 512);
    s3.bestChain = 9;
    s3.over = true;
    s3.won = true;
    UI.finishGame();
  } else {
    UI.renderMenu();
  }
})();
