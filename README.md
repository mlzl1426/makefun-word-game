# LEXCHAIN — Chain-Draft Word Duels: 4 Modes, 2,800-Word Lexicon, x10 Chain Multipliers, Daily Quests, Rival AI

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mlzl1426/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mlzl1426/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

## The twist

LEXCHAIN is not another guess-the-hidden-word game. You **build** words from a letter rack, and every word must **start with the last letter of the word before it** — a living chain you can see growing across the screen. Each turn you may also **draft** one of three offered tiles into your rack, swapping out your weakest tile. Every link raises your chain multiplier up to **x10**; a failed word resets it. Gold tiles pay +10, WILD tiles (level 3+) stand for any letter, and long words earn length bonuses.

## Modes

- **Classic Duel** — 12 rounds against the Rival AI. First to 300 points wins; the Rival answers every word you play and steals your chain letter.
- **Blitz 60s** — 60 seconds to chain as fast as you can. Score 200+ to win.
- **Daily Quest** — a date-seeded quest with three missions (long words, chain multipliers, gold tiles, score targets) and a day-streak tracker.
- **Zen Endless** — no timer, no rival. Grow your word collection and climb levels at your own pace.

## Systems

- **2,800-word lexicon** split across five themed chunks (everyday words, nature, verbs, chain-friendly words for every starting letter).
- **Progression**: levels, XP, word collection, best scores per mode, daily streaks.
- **8 achievements**: First Word, Chain x5, Chain x10, 7-Letter Word, Gold Rush, 500 Club, Daily Done, 50 Words.
- **Helpers**: 3 hints and 3 shuffles per game; hints always find a real chain-valid word in your rack.
- **Share card**: every finished game produces a copyable summary with score, best chain, longest word and your chain.

## Controls

Click tiles or type letters. `Enter` plays the word, `Backspace` removes a letter, `Esc` clears the build row. Draft tiles swap into your rack with one click.

## Structure

- `game/index.html` — page shell and styles
- `game/src/words1.js` … `words5.js` — the lexicon
- `game/src/engine.js` — chain-draft rules, scoring, rival AI, daily quests, progression
- `game/src/ui.js` — menu, game board, results and share card
- `game/src/main.js` — boot and deterministic screenshot scenes
- `main.ts` — hand-in program (explicit file list, writes the dossier)

Pure vanilla JavaScript, no network requests, runs from any static file server. Open `game/index.html` in desktop Chrome to play.

## License

MIT — see `LICENSE`.
