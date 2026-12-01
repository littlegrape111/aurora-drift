# Aurora Drift — Polar Night Survival

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/littlegrape111/aurora-drift/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/littlegrape111/aurora-drift/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

A complete survival game for the [make.fun best survival game bounty](https://make.fun/c/best-survival-game-20261130-2200). You are a lone traveller caught in a polar night: gather wood, stone, berries and fibre while the sun is up, build a campfire and a lean-to before dark, and keep the wolves at bay until morning. Every day you survive scores; every night tests what you built.

## Play

Open `game/index.html` through a static server (ES modules do not run from `file://`):

```sh
node serve.ts
# then open http://localhost:8080
```

- **WASD / arrows** — move, **Shift** — sprint (burns hunger faster)
- **E** — gather / chop what is near (pine, rock, berry bush, fibre tuft)
- **Q** — eat a berry (+18 hunger)
- **C** — build a campfire (4 wood, 2 stone); its light holds the wolves off
- **V** — build a lean-to (6 wood, 4 fibre); rest near it to stay warm
- **B** — build a palisade wall (3 wood); wolves stop to chew through it
- **F** — feed the nearest campfire 1 wood (+60 s of fuel)
- **P** — pause, **M** — mute, **R / Enter** — try again after game over

Survive the night: hunger drains all the time, warmth drains in the open dark, and wolves hunt from dusk to dawn. A fire that runs out of fuel goes dark.

## Screenshots

The game stages its own screenshot scenes — see [SCREENSHOTS.md](SCREENSHOTS.md). Four shots: night cover (fire, lean-to, palisade, wolves, full HUD), daytime gathering, night campfire with wolves in another world, game over.

## Layout

- `game/` — the game itself, plain static files, no build step, no network
  - `game/index.html` — the page
  - `game/src/config.js` — every tuning number in one place
  - `game/src/random.js` — seeded RNG so `?seed=` replays a world
  - `game/src/world.js` — simulation: day/night, needs, gathering, building, wolves
  - `game/src/input.js` — keyboard + mouse
  - `game/src/render.js` — canvas drawing: snowfield, aurora, firelight, HUD
  - `game/src/audio.js` — synthesized WebAudio sounds, no audio files
  - `game/src/shots.js` — `?shot=start|day|night|end` staging autopilot
  - `game/src/main.js` — screens and the fixed-timestep loop
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `screenshots/` — 4 real renders of the game in a browser (first by name is the cover)

## License

MIT — see [LICENSE](LICENSE).
