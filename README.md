# The Ninth Bell — a four-suit card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/harvey500/makefun-ninth-bell/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/harvey500/makefun-ninth-bell/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Bounty: https://make.fun/bounty/best-card-game-20261218-0000

Eight bells answer to the tower's founders. You are the ninth claimant: climb five landings,
out-ring five rival bell-founders in turn-based card duels, and draft your deck stronger
after every win. 24 original cards across four suits — Bell (tolls and direct damage),
Wave (draw and healing), Ember (cheap aggression), Root (guards and growth) — with
energy that grows each turn, creatures that stay on the table and trade blows, Guards
that must be struck first, and a **Resonance** chain: play cards of one suit back to back
in a turn and each next card of that suit lands stronger.

## Play

Serve the `game/` folder with any static HTTP server and open `index.html` in desktop Chrome:

```
cd game && python3 -m http.server 8080
```

Mouse to play cards, pick targets and attack; keys 1–8 play a hand card, Enter ends the
turn, Esc cancels a selection, R restarts. `?seed=N` fixes the shuffle. No network
requests; art is CSS/SVG, bell sounds are synthesized with WebAudio.

## Hand in

`main.ts` at the root copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the kit's `buildDossier`:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game (`?shot=duel|title|win|loss` states in
`game/src/shots.js`), taken in headless Chrome at 1280×720.

## Layout

- `game/index.html`, `game/style.css` — the night-tower table
- `game/src/cards.js` — suits, the 24-card pool, starter deck, five rivals
- `game/src/engine.js` — turns, energy, resonance, combat, rival AI
- `game/src/render.js` — title, duel table, draft, win/loss screens
- `game/src/main.js` — mouse/keyboard input; `game/src/audio.js` — bell synth
- `vendor/makefun-game.ts` — the kit's dossier builder, unchanged

MIT licensed; see `LICENSE`.
