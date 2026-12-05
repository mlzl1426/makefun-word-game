# LEXCHAIN — draft a tile, chain the rival's last letter, bank x10

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mlzl1426/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mlzl1426/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word duel built on one rule: **your word must start with the last letter of your rival's word.**

Each turn you draft 1 of 3 letter tiles, weave that letter into a word that chains off
VEX's last word, and every clean link raises your chain multiplier toward **x10**.
GOLD tiles double your word's score; WILD tiles count as any letter. In a duel, your
score is also damage — drop VEX to 0 HP before your 30-second turn timer runs out.

## Modes

- **⚔ Duel** — head-to-head against VEX, HP bars and turn timers.
- **⚡ Blitz 60s** — sixty seconds, one endless chain, score attack.
- **☀ Daily Chain** — a date-seeded chain of 12 links, with a streak to protect.
- **🌿 Zen** — no timer, no rival, just the chain.

## Depth

- 4,202-word lexicon across four hand-built word lists, every starting letter covered.
- Letter-point scoring (rare letters pay more), length bonuses, gold ×2, chain x1–x10.
- Levels, XP, 12 achievements, a word-collection counter, daily streaks — all persisted.
- A rival AI that shops the same lexicon and answers harder as the duel goes on.
- Synthesized WebAudio feedback; no audio files, no network, no build step.

## Run it

Serve `game/` with any static server and open `index.html`, or locally:

```
node serve.ts
```

`main.ts` hands the entry in: it copies `game/` and the four screenshots to `/output`
and writes `dossier.json` with the vendored make.fun library.

## Layout

- `game/src/words-*.js` — the lexicon, in four parts.
- `game/src/lexicon.js` — word set, scoring, move validation.
- `game/src/duel.js` — chain-draft rules, rival AI, the four modes.
- `game/src/render.js` — every screen, painted from game state.
- `game/src/progress.js` — XP, levels, achievements.
- `game/src/input.js`, `game/src/audio.js`, `game/src/rng.js`, `game/src/main.js` — input, synth, seeded RNG, boot.

MIT licensed. Built for the make.fun word-game bounty.
