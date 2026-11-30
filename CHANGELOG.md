# Changelog

All notable changes to RunePath are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-11-30

First public release.

### Added
- Grid-based prism/mirror/lens board with click-to-rotate pieces
- Real ray-tracing engine: reflection, refraction (bending), and absorption at targets
- Multiple colored runes, each with a matching target; live beam path preview
- Level editor with JSON export/import and live validation
- Built-in level picker and progression
- Move/time tracking, win detection, and per-level hints
- Pure TypeScript core engine (no DOM imports) separate from the canvas/DOM UI
- Keyboard + touch controls, responsive canvas rendering
- Optional WebAudio sound effects with mute toggle
- Animated beams and pulsing targets
- Vitest suite covering ray-tracing, schema validation, win detection, and starter levels
