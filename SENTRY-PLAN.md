# RunePath

> A browser optics puzzle where you rotate prisms and mirrors to bend glowing runes through a maze of glass until each rune reaches its matching target.

Task: RunePath: browser optics puzzle where you bend runes through prisms to reach targets; better than generic puzzles by making light the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- quantum-game: real physics but no puzzle-solving loop — RunePath keeps the optics real (refraction/reflection) while adding a clear goal, levels, and scoring
- Fifteen_puzzle_maker: single-mechanic sliding tiles — RunePath adds multi-step light-path reasoning with multiple runes and targets
- ar-browser-sudoku: camera/OCR heavy, not game-first — RunePath is a pure light-mechanic game with no hardware dependency
- rungeon/ARC-Interactive: generic puzzle shells — RunePath makes light itself the mechanic, with a visual path preview and level editor

## Features
- Grid-based prism/mirror/lens board with click-to-rotate pieces
- Real ray-tracing: reflection, refraction (bending), and absorption at targets
- Multiple colored runes, each with a matching target; path preview shows live beam
- Level editor (JSON/level file) plus a built-in level picker and progression
- Score/moves/time tracking, win detection, and per-level hints
- Pure TypeScript core engine separate from the DOM/canvas UI
- Keyboard + touch controls, responsive canvas rendering
- Export/import levels as JSON for sharing

## Stack
TypeScript + Vite + Canvas 2D (no paid services, runs locally via npm)

## Becoming a plugin
Core engine (ray-tracing, level model, win logic) is a dependency-free TypeScript module with no DOM imports; the UI is a thin canvas/DOM layer on top. Wrap as a plugin by importing the engine package and mounting it into any host page/app (e.g., a browser extension or game shell) with a small adapter for input and rendering.

## Steps
- [x] 1. Scaffold project: npm init, install typescript, vite, vitest; add tsconfig and vitest config
- [ ] 2. Write core engine types: grid, pieces (prism/mirror/lens/target/rune), level schema
- [ ] 3. Implement ray-tracing: step the beam cell-by-cell, apply reflection/refraction rules, detect target hit and absorption
- [ ] 4. Implement level loading/validation from JSON and a few starter levels
- [ ] 5. Write unit tests for ray-tracing and win detection (vitest)
- [ ] 6. Build canvas renderer: draw grid, pieces, and the live beam path with glow
- [ ] 7. Add interaction: click/tap to rotate pieces, keyboard shortcuts, live path preview
- [ ] 8. Add level picker, move/time tracking, win overlay, and hint system
- [ ] 9. Add level editor: edit pieces/targets on canvas, export level JSON
- [ ] 10. Add responsive layout, touch support, and polish (animations, sound optional)
- [ ] 11. Add README: how to run (npm install && npm run dev), how to build, how to use the level editor, and how to wrap the engine as a plugin
