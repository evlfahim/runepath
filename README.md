# RunePath

**A browser optics puzzle where you rotate prisms and mirrors to bend glowing runes through a maze of glass until each rune reaches its matching target.**

![RunePath desktop](docs/screenshots/desktop.png)

![RunePath mobile](docs/screenshots/mobile.png)

Light is the mechanic — runes emit beams, mirrors reflect them, prisms bend them, lenses redirect them, and targets absorb them. No hardware, no accounts, runs locally.

## Why RunePath?

| Alternative | What it does | What RunePath adds |
| --- | --- | --- |
| quantum-game | Real physics, no puzzle loop | A clear goal, levels, and scoring on top of real optics (reflection/refraction) |
| Fifteen_puzzle_maker | Single-mechanic sliding tiles | Multi-step light-path reasoning with multiple runes and targets |
| ar-browser-sudoku | Camera/OCR heavy, not game-first | Pure light-mechanic game, no hardware dependency |
| rungeon / ARC-Interactive | Generic puzzle shells | Light itself is the mechanic, with a live path preview and a level editor |

## Features

- Grid-based prism/mirror/lens board with click-to-rotate pieces
- Real ray-tracing: reflection, refraction (bending), and absorption at targets
- Multiple colored runes, each with a matching target; live beam path preview
- Level editor (JSON) plus a built-in level picker and progression
- Score/moves/time tracking, win detection, and per-level hints
- Pure TypeScript core engine separate from the DOM/canvas UI
- Keyboard + touch controls, responsive canvas rendering
- Export/import levels as JSON for sharing

## Install and run

```bash
npm install
npm run dev
```

Then open the printed local URL (default `http://localhost:5173/`).

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check (`tsc --noEmit`) and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the vitest suite (ray-tracing, schema, win detection, levels) |

## How to play

- **Click / tap** a mirror, prism, lens, or rune to rotate it 90° clockwise.
- **Keyboard**: arrow keys move the cursor, `Space`/`Enter`/`E` rotate clockwise, `Q` rotates counter-clockwise, `R` resets the level, `H` toggles the hint, `N` jumps to the next level.
- Each rune must reach the target of the **same color**. The live beam path is drawn on the board so you can see where the light goes.
- The HUD tracks moves and elapsed time; the win overlay appears when every rune reaches its target.
- Use the **Level picker** to jump between built-in levels, or **Next** after solving.

## Level editor

Press **Edit** to enter editor mode (the play HUD is replaced by the editor toolbar).

- **Palette** (top of the editor): select a piece type — rune, target, mirror, prism, lens, wall, or empty — then **click an empty cell** to place it.
- **Click** an existing mirror/prism/lens to rotate it; **click** a rune to cycle its emission direction.
- **Right-click** a rune/target to cycle its color; right-click other pieces to clear them.
- **Delete/Backspace** clears the selected cell.
- **1–7** selects the palette piece directly; **Space/E** rotates the selected piece.
- The status bar shows live validation (`ok` or the list of errors).
- **Export JSON** downloads the current level as a `.json` file (same format as the built-in levels). **Import** prompts for JSON text and loads it after validation.
- **Done** returns to play mode with the edited level.

Level JSON format:

```json
{
  "name": "My Level",
  "width": 6,
  "height": 6,
  "hint": "Optional hint text",
  "pieces": [
    { "type": "rune", "x": 0, "y": 2, "dir": "right", "color": "red", "id": "rune-red" },
    { "type": "mirror", "x": 2, "y": 2, "rotation": 0 },
    { "type": "target", "x": 5, "y": 2, "color": "red", "id": "target-red" }
  ]
}
```

- `type`: `rune` | `target` | `mirror` | `prism` | `lens` | `wall` | `empty`
- `rotation`: quarter-turns clockwise (0–3), for mirror/prism/lens
- `dir`: emission direction (`up`/`down`/`left`/`right`), required for runes
- `color`: required for runes and targets; a rune only hits a target of the same color
- `id`: optional stable id used for matching and hints

## Project structure

```
src/engine/   Pure, dependency-free TypeScript core (no DOM imports)
  types.ts      Grid/piece/level types, direction math
  level.ts      Bounds/index/clone helpers
  raytrace.ts   Beam tracing: reflection, refraction, absorption, win detection
  schema.ts     Level JSON validation + serialization
  levels.ts     Built-in starter levels + JSON loading
src/ui/       Thin DOM/canvas layer
  renderer.ts   Canvas 2D renderer (grid, pieces, glowing beams)
  game.ts       Play controller (input, moves, win state)
  editor.ts     Level editor controller
  sound.ts      Optional WebAudio sound effects
  main.ts       App wiring (play/edit modes, HUD, level picker)
tests/         Vitest suite for the engine
```

## Tests

```bash
npm test
```

The suite covers ray-tracing (reflection, refraction, absorption, loops), level schema validation, win detection, and starter-level integrity.

## Wrapping the engine as a plugin

The `src/engine` module is dependency-free and DOM-free — it can be imported into any host page, app, or extension. It exports the full public API from `src/engine/index.ts`:

```ts
import {
  traceLevel,        // trace all beams -> { beams, complete }
  isLevelComplete,   // boolean win check
  validateLevelJson, // validate raw JSON -> { ok, errors }
  parseLevelJson,    // parse + validate JSON text -> { level?, errors }
  levelToJson,       // Level -> LevelJson
  cloneLevel,        // deep-copy a level
  pieceAt, inBounds, buildIndex,
  STARTER_LEVELS, listStarterLevels, loadStarterLevel, loadStarterLevelByIndex,
} from './src/engine';
```

Minimal host adapter sketch:

```ts
import { loadStarterLevelByIndex, traceLevel, isLevelComplete } from './src/engine';

const level = loadStarterLevelByIndex(0)!;
const result = traceLevel(level);   // { beams: [{ path, status, hitTargetId }], complete }
console.log(result.complete);       // false until every rune reaches its target

// On user input (e.g. rotate a piece), mutate the level and re-trace:
const piece = level.pieces.find(p => p.type === 'mirror')!;
piece.rotation = ((piece.rotation + 1) % 4) as 0 | 1 | 2 | 3;
const next = traceLevel(level);
```

To ship it as a plugin:

1. Import the engine package (or copy `src/engine/`) into the host.
2. Provide a small adapter that maps host input (clicks, keys) to piece mutations and host rendering (canvas/DOM) to the beam paths returned by `traceLevel`.
3. Keep the host free of engine internals — the engine owns ray-tracing, validation, and win logic; the host owns input, rendering, and persistence.

The engine has no DOM imports, so it runs in browsers, Node, workers, and tests unchanged.
