# Ember Ledger

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/gengwong633/roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/gengwong633/roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder about collecting debts in the afterlife. You are the
underworld's debt collector, climbing a burning tower of contracts: fifteen
floors of branching rooms, debtor spirits who telegraph every move, and
**The Auditor** waiting at the top with your name in his book.

## How to play

Open `game/index.html` through any static file server (for example
`python3 -m http.server -d game`) and play in a desktop browser. No build
step, no network, no dependencies.

- **Read the intent.** Every enemy shows its next move above its head —
  attack (with the number), guard, strength, or weak. Plan around it:
  block the big hits, race the small ones.
- **Mark → Collect.** *Mark* is a debt you brand onto an enemy. *Collect*
  cards cash it in for damage per Mark. *Burn* ticks every turn and ignores
  Block. *Weak* cuts attack damage, *Strength* raises it.
- **Draft and climb.** After each fight, draft 1 of 3 new clauses (29 cards
  in the pool: attacks, skills, powers, 0–3 energy, *Spent* and *Fading*
  keywords). The tower chart branches: fights, elites guarding relics,
  shrines to rest or forge an upgrade, a pawnbroker's shop, and strange
  landings with choices that cost blood or coin.
- **Settle or fall.** Beat The Auditor on floor 15 to settle the ledger.
  Hit 0 HP and the run ends with a summary of the climb.

Controls: click a card, then click its target (single-enemy fights skip the
second click). Keys **1–9** play cards / pick targets, **E** ends the turn,
**M** peeks at the map, **Esc** cancels. Sound is synthesized and mutable
from the top bar. Add `?seed=N` to replay a tower; the seed is shown on the
title and end screens.

## Structure

```
main.ts                  hand-in program: copies game/ + screenshots/ to the
                         output dir and writes dossier.json via the kit library
vendor/makefun-game.ts   the kit's dossier library, unchanged
game/index.html          page shell
game/style.css           ink, parchment and ember; fixed 1280×720 stage
game/src/main.js         run flow: title → map → rooms → draft → Auditor
game/src/combat.js       fights: energy, hands, intents, Mark/Collect/Burn
game/src/cards.js        29 clauses and 8 relics, as data
game/src/enemies.js      debtor spirits, intent tables, vector portraits
game/src/map.js          the branching tower chart, generated per seed
game/src/render.js       every screen as HTML, damage numbers, card fan
game/src/input.js        mouse + keyboard as named actions, stage scaling
game/src/audio.js        WebAudio bleeps, no audio files
game/src/rng.js          one seeded random stream for the whole run
screenshots/             real renders of the game (see ?shot= scenes in main.js)
```

Everything is original: names, art (hand-drawn inline SVG), sounds and
systems were written for this entry. MIT licensed.
