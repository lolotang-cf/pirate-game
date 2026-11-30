[![make.fun bounty](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun/c/best-pirate-game-20261130-1000)
[![Make the best pirate game](https://img.shields.io/badge/bounty-Make%20the%20best%20pirate%20game-gold)](https://make.fun/c/best-pirate-game-20261130-1000)

# Saltwind Seas — a pirate game

An original 2D canvas pirate game in vanilla JavaScript — no libraries, no network, no external assets. Sail a charted sea, mind the wind, blast enemy ships with broadside cannons, dig up buried treasure, trade cargo in port, and sink Captain Morvain, the Pirate King.

## How to play

**Win:** dig up all **5 buried treasures** and sink the **Pirate King** — or hoard **10,000 gold**.
**Lose:** your hull reaches 0.

- **W / ↑** — raise sail (faster) · **S / ↓** — slow sail
- **A / D or ← / →** — steer
- **Mouse** — aim the cannons (the orange arc on the water shows range)
- **Space or Click** — fire a broadside toward the mouse
- **E** — dock at a port and trade
- **P** — pause · **M** — mute

## The sea has opinions

- **Wind** veers and gusts. Sailing straight into it crawls — fall off the wind and tack. The wind compass (top right) shows direction and strength.
- **Cargo vs speed:** a full hold trades speed for profit. **Crew** mans the guns — more crew, more cannonballs per volley.
- **Currents** drift you; **islands** hurt if you run aground.
- **Ports** (Saltwind Port, Coral Haven, Blackrock Anchorage) buy and sell Rum, Spice and Silk, repair your hull, hire crew, and sell cannon, sail and hull upgrades.
- **Treasure:** X marks on the chart and minimap. Sail onto an X to dig it up.
- **Enemies:** raider ships patrol, chase and broadside you. Sink them for salvage gold. The Pirate King guards the far east — his black-sailed flagship is worth 1,500 gold.

## Features

- Sailing physics with wind, tacking, currents and cargo load
- Cannon combat with a visible aiming arc drawn on the water
- Treasure hunting, 3 trading ports, crew/cargo panel (always visible), minimap
- Score, gold, progression and upgrades; start / pause / game-over / victory screens
- Synthesised WebAudio sounds and a sea-shanty loop (no audio files)
- Deterministic screenshot mode: `?shot=start|play|treasure|end&seed=N` gives reproducible scenes

## How to run

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged).

## Files

| File | Job |
|---|---|
| `game/index.html` | Page, canvas and HUD styling |
| `game/src/main.js` | Entry, game loop, states, win/lose, screenshot scenes |
| `game/src/config.js` | Tuning: world, ships, prices, ports, islands |
| `game/src/random.js` | Seeded RNG and math helpers |
| `game/src/world.js` | Sea, islands, ports, wind, currents, treasure |
| `game/src/ship.js` | Player sailing physics and enemy AI captains |
| `game/src/combat.js` | Cannons, ball flight, damage, aiming arc |
| `game/src/render.js` | Canvas drawing, charted-sea look |
| `game/src/input.js` | Keyboard + mouse |
| `game/src/audio.js` | WebAudio synth sounds and shanty |
| `game/src/ui.js` | HUD, crew/cargo panel, minimap, trade dock |

Original work: all names, art, sounds and code are original. MIT licensed.
