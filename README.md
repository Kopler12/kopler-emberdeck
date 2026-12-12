# 🔥 Emberdeck — Ashes of the Hollow Spire

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Kopler12/kopler-emberdeck/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Kopler12/kopler-emberdeck/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

A complete **roguelike deckbuilder** in the browser: climb a branching map of
13 floors — battles, elites, merchants, rest sites, shrines and treasure —
drafting one card of three after every fight, until the Hollow Warden waits
at the top. Every seed builds a different spire, and every run builds a
different deck.

![Combat: hand, energy, enemy intents](screenshots/1-play.jpg)
![Title and the spire map](screenshots/2-start.jpg)
![Map with a card reward](screenshots/3-map.jpg)
![Victory summary](screenshots/4-end.jpg)

## How to play

- **Combat:** draw 5 cards a turn, spend 3 Energy. Click a card, then click an
  enemy to strike it. The bubble above each enemy is its **intent** — exactly
  what it will do when you end your turn. The banner totals incoming damage
  against your Block, so every guard decision is informed.
- **Deckbuilding:** after each battle choose **1 of 3 cards** (or skip to stay
  lean). Elites drop relics, shops sell cards/relics/card removal, rest sites
  heal 30% or forge an upgrade, events trade HP for power.
- **Statuses:** Strength, Dexterity, Weak (−25% damage dealt), Vulnerable
  (+50% damage taken), Poison (ticks each turn), Block (fades each turn).
- **Content:** 36 cards (Attacks / Skills / Powers, common → rare, all
  upgradeable), 14 enemy types with intent patterns, elites and a multi-phase
  boss, 12 relics, 6 potions, 6 events, seeded runs, run summary.

## Controls

| Input | Action |
|---|---|
| Click card → click enemy | Play a targeted card |
| Click card | Play a self / all-enemy card |
| `1`–`5` | Select / play hand card |
| `E` or `Space` | End turn |
| `Esc` | Deselect |
| Click piles, Deck, potions | Inspect / use |

## Run it

Static files, no build step, no network requests — everything is under `game/`.

```sh
node serve.ts          # http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/, writes dossier.json
```

Screenshot states: `?shot=play|start|map|end&seed=1` (see `shots.json`).

## Structure

- `game/index.html` — page shell
- `game/src/data.js` — every card, enemy, relic, potion and event table
- `game/src/engine.js` — seeded RNG, branching map generation, combat maths
- `game/src/main.js` — run state, screens (title/map/combat/reward/shop/rest/event/summary), input
- `game/src/style.css` — dark-fantasy card-table styling, fixed 1280×720 stage
- `main.ts` — hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
