# TWISTLE — The Sliding-Letter Word Game
[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mlzl1426/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mlzl1426/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Guess the hidden 5-letter word in 6 tries. Twist Trail adds an alphabet-direction and distance-band hint for every letter, so even beginners can reason their way to a win.

## How to play

- Type a valid 5-letter word and press Enter. You have 6 guesses.
- Green: correct letter in the correct spot. Yellow: letter is in the word but in a different spot. Gray: letter is not in the word.
- Twist Trail: each tile also shows ↑, ↓, or = to indicate whether the target letter comes after, before, or exactly matches your letter in the alphabet.
- Small dots show the alphabet distance band: 1 dot = 1–5 steps away, 2 dots = 6–13 steps, 3 dots = 14–25 steps.
- Daily mode: one shared puzzle per day. Endless mode: play new words back-to-back anytime.
- Hard mode: revealed hints must be reused in later guesses.
- Stats & sharing: track wins, streaks, and guess distribution, then share your result grid.

## Run

Serve the game with any static server:

```bash
cd game && python3 -m http.server
```

Then open http://localhost:8000 in your browser (or open `game/index.html` directly).

Handover / build run:

```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## File structure

- `game/index.html` — game page and styles
- `game/src/words.js` — word lists
- `game/src/game.js` — game logic and UI
- `vendor/makefun-game.ts` — make.fun game integration
- `main.ts` — handover entry point
- `screenshots/` — preview screenshots

## License

MIT
