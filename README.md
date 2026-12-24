# Embervale — The Sunken Crown

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/mietrea519-cyber/best-open-world-entry/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/mietrea519-cyber/best-open-world-entry/reward.svg)

Entry for the make.fun bounty [Make the best open world game](https://make.fun/c/best-open-world-game-20261224-0000).

An original open-world adventure in one static page: cross a 3600×2600 vale
on foot, horseback and by sailboat. Help five villagers through a five-quest
story, discover ten landmarks, and wrest the Sunken Crown from the Ash Golem.

## The world

- **Places** — Emberfall Town (inn, bakery, smithy, library, clock tower),
  Old Windmill, Pinewatch Forest, Mirror Lake and its Sunken Shrine,
  Crystal Cave, Ember Peak, Dune Market, Rainbow Falls and Ashen Fort,
  joined by roads you can follow across the whole map.
- **Travel** — walk and sprint, ride the horse (R), or board Sella's
  sailboat at the dock (R) and sail Mirror Lake to the shrine island.
- **Quests** — gather ember herbs for Elder Mira, bonk slimes for Bram,
  fetch the Shrine Pearl for Sella, chart landmarks for Juno, then face
  Captain Kael's Ash Golem. A gold `!` marker, dashed route, quest tracker,
  minimap and big map (M) always show the way.
- **Living vale** — five named NPCs with dialogue, slimes and wolves,
  coins and glowing herbs, a full day/night cycle with lantern glow,
  passing rain, synthesized music and sound effects, levels and XP.
- **Win / lose** — defeat the golem to claim the Crown (victory screen with
  your stats, then free-roam); fall in battle and you wake at the inn.

## Controls

| Key | Action |
|---|---|
| WASD / arrows | Move |
| SHIFT | Sprint / gallop |
| E | Talk, gather herbs, take the pearl |
| SPACE / mouse click | Sword swing (mouse aims) |
| R | Ride horse / board boat / dismount / step ashore |
| M | Big map with route |
| P | Pause |

Touch drag also moves the hero.

## How to open

No build step, no network, no dependencies — plain canvas and ES modules:

```sh
node serve.ts          # then open http://localhost:8080
# or any static server over game/, e.g. python3 -m http.server -d game
```

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to
`/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the
vendored make.fun library, unchanged.

## Layout

- `game/src/config.js` — world size, landmarks, roads, NPCs, quests, buildings
- `game/src/world.js` — deterministic terrain, biomes, scatter, collision
- `game/src/render.js` — terrain, characters, HUD, minimap, big map, screens
- `game/src/main.js` — state, input, quest logic, combat, enemy AI, loop
- `game/src/audio.js` — synthesized music and sound effects (WebAudio)
- `game/src/shots.js` — `?shot=title|explore|quest|win` screenshot scenes
