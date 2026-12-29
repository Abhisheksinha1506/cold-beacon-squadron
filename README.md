# Cold Beacon Squadron

![Concept art: A lone fighter dives past an ice-ringed planet toward a hostile squadron lit by a pale blue star.](docs/concept-art.svg)

Cockpit space dogfights against an insect-like swarm across three missions, with lasers, seekers and torpedoes.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://cold-beacon-squadron.vercel.app

![cold-beacon-squadron Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, sim.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["build, planet, forward, wrap"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Pseudo-3D dogfight sim** — original 3D-vector flight model
  with speed-scaled turning, afterburn multiplier, and a
  starfield rendered in true perspective.
- **Mixed ordnance** — pulse lasers, homing seeker missiles with
  limited ammo, enemy cannons, acid spit, and capital-ship
  torpedoes with splash damage.
- **Faithful HUD layout** — speed readout, throttle/afterburn
  bar, hull/armor/shield bars, weapon monitor, target box with
  range, objective line, and hit feedback.
- **Headless-testable sim** — pure JS core; `tests/smoke.js`
  validates flight, combat, death, mission completion, and
  long-run stability without a browser.
- **Zero dependencies** — plain HTML5 canvas and vanilla JS.

## How to play / controls

Open `game/index.html` directly in any modern browser — no server
required. Press ENTER through the title and mission briefing.

| Input | Action |
|---|---|
| W / S | Throttle up / down |
| Backspace, Numpad 0–6 | Throttle detents 0–100 |
| PgUp / PgDn | Smooth throttle |
| Shift | Afterburner |
| Arrow keys | Pitch / yaw |
| Numpad 7 / 9 | Bank left / right |
| Ctrl | Primary weapon (laser) |
| Space | Secondary weapon (missiles) |
| T | Cycle target |
| X | Cycle weapon |
| Enter / Esc | Advance screens / menu |

## Getting started

1. Clone or download this repository.
2. Open `game/index.html` in a browser, or run
   `python3 -m http.server` inside `game/` and visit
   `http://localhost:8000`.
3. Press ENTER, pick a mission, and engage.

To verify the simulation without a browser:

```
node game/tests/smoke.js
```

To lint all JavaScript:

```
for f in game/js/*.js game/tests/*.js; do node --check "$f"; done
```

## Game content

Each mission fields three waves of HIVE hostiles — fighters,
kamikaze drones, and heavy destroyers — around drifting asteroid
scenery. Enemies close to class-appropriate range, lead their
targets, and fire energy bolts; the destroyer mixes cannon,
acid-spit, and torpedo salvos. Your interceptor carries a pulse
laser and homing seeker missiles; T locks the nearest hostile for
the HUD box and missile guidance. Score rewards kills by class
(50 drone, 100 fighter, 500 destroyer) plus wave and mission
bonuses. Lose all three defense layers and the run ends; clear
all three missions to seal the Rift.

## Project structure

```
game/            Playable browser game (static site)
  index.html     Entry point
  css/style.css  Page styling
  js/data.js     Factions, ships, weapons, missions, scoring
  js/sim.js      Pure 3D-vector simulation (GF_SIM.step)
  js/render.js   Camera projection, sprites, HUD
  js/game.js     Keyboard input shell
  tests/smoke.js Headless Node smoke test
wiki/            Documentation wiki (open wiki/index.html)
  01-overview.md … 06-faq.md
docs/            Build plan, playtest notes, known issues
TITLE.txt        Canonical game title
DESCRIPTION.txt  One-line repo description
TOPICS.txt       GitHub topics
LICENSE          MIT license
TODO.md          Future work
BUILD_COMMANDS.txt  Lint/smoke commands used by the build gate
```

## Roadmap / known issues

See `docs/KNOWN_ISSUES.md` and `TODO.md`.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
