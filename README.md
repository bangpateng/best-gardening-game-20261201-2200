# Sunnypatch Garden 🌻

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/bangpateng/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/bangpateng/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete, original gardening game for the [make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200). Play it offline in a desktop browser — no build step, no network requests, all art drawn in code and all sounds synthesised with WebAudio.

## The game

You are Pip, a gardener with a watering can and 16 plots across 4 beds. Plant seeds, water them every day, and harvest ripe crops to earn coins — across a full year of four seasons.

- **Garden beds with crops at 5 growth stages** — seed → sprout → growing → mature → ready to harvest, drawn differently for each of the 5 crops (carrot, strawberry, tomato, sunflower, pumpkin).
- **A watering can in hand** — Pip stands at the bottom of the garden holding it; watering a plot sends a visible arc of droplets, and watered soil turns dark and moist.
- **Seed + harvest inventory** — seed counts, harvested produce, coins, and a shop: click a seed row to buy more or select it for planting.
- **Season calendar on screen** — day counter, season name and icon, a 10-day progress bar, and the next season. Each season rewards one crop with a 1.5× sell price; winter grows crops at half speed. Water carries between days only if you watered — dry crops wilt and stall.
- **Depth** — crops pay off on different schedules (2–4 days), so every planting is a choice between a quick carrot and a slow, valuable pumpkin; the season bonus changes the right answer every 10 days.
- **Complete loop** — title screen, HUD, day-end summary card, and a year-end screen with a final score after 40 days. Restart with R.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Plant / water / harvest / clear a plot, pick a tool, buy or select seeds, end the day |
| `1`–`5` | Select a seed (carrot, strawberry, tomato, sunflower, pumpkin) |
| `W` / `H` / `X` / `P` | Watering can / harvest / shovel / plant tool |
| `Space` | End the day |
| `M` | Mute / unmute sound |
| `Enter` | Start · `R` | Play again |

## Files

- `game/index.html` — the page; `game/style.css` — page styling
- `game/src/config.js` — crops, seasons, layout and economy
- `game/src/random.js` — seeded RNG behind the screenshot scenes
- `game/src/state.js` — the game state (beds, inventory, calendar)
- `game/src/rules.js` — planting, watering, harvesting, shop, day-end growth
- `game/src/render.js` — all canvas drawing + hit-testing rectangles
- `game/src/input.js` — mouse and keyboard, translated into game actions
- `game/src/audio.js` — synthesised WebAudio bleeps (no sound files)
- `game/src/shots.js` — the deterministic screenshot scenes (`?shot=start|play|end`)
- `game/src/main.js` — entry point: game loop and wiring
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 3 real renders of the game's own code (`shots.json` lists the `?shot=` scene behind each)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Hand it in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
