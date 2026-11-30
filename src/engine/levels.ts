// Level loading: starter levels + JSON parsing/validation. Pure, DOM-free.

import type { Level, LevelJson } from './types';
import { validateLevelJson } from './schema';

export interface StarterLevelMeta {
  id: string;
  name: string;
  width: number;
  height: number;
}

/** Built-in starter levels. Each is designed to be solved with the rotations as given. */
export const STARTER_LEVELS: LevelJson[] = [
  {
    name: 'First Light',
    width: 5,
    height: 5,
    hint: 'A straight beam. Runes travel in a straight line until they hit something.',
    pieces: [
      { type: 'rune', x: 0, y: 2, dir: 'right', color: 'red', id: 'rune-red' },
      { type: 'target', x: 4, y: 2, color: 'red', id: 'target-red' },
    ],
  },
  {
    name: 'Bend',
    width: 5,
    height: 5,
    hint: 'A prism bends the beam. Rotation 0 bends 90° clockwise.',
    pieces: [
      { type: 'rune', x: 0, y: 0, dir: 'right', color: 'red', id: 'rune-red' },
      { type: 'prism', x: 2, y: 0, rotation: 0 },
      { type: 'target', x: 2, y: 4, color: 'red', id: 'target-red' },
    ],
  },
  {
    name: 'Mirror Maze',
    width: 6,
    height: 6,
    hint: 'A mirror reflects the beam. Rotation 0 sends a rightward beam upward.',
    pieces: [
      { type: 'rune', x: 0, y: 5, dir: 'right', color: 'red', id: 'rune-red' },
      { type: 'mirror', x: 2, y: 5, rotation: 0 },
      { type: 'target', x: 2, y: 0, color: 'red', id: 'target-red' },
    ],
  },
  {
    name: 'Two Runes',
    width: 6,
    height: 6,
    hint: 'Each rune must reach its matching target. Colors must match.',
    pieces: [
      { type: 'rune', x: 0, y: 0, dir: 'right', color: 'red', id: 'rune-red' },
      { type: 'prism', x: 3, y: 0, rotation: 0 },
      { type: 'target', x: 3, y: 4, color: 'red', id: 'target-red' },
      { type: 'rune', x: 0, y: 5, dir: 'right', color: 'blue', id: 'rune-blue' },
      { type: 'target', x: 5, y: 5, color: 'blue', id: 'target-blue' },
    ],
  },
];

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function listStarterLevels(): StarterLevelMeta[] {
  return STARTER_LEVELS.map((l) => ({
    id: slugify(l.name),
    name: l.name,
    width: l.width,
    height: l.height,
  }));
}

export function loadStarterLevel(id: string): Level | undefined {
  for (const raw of STARTER_LEVELS) {
    if (slugify(raw.name) === id) {
      const result = validateLevelJson(raw);
      return result.ok ? result.level : undefined;
    }
  }
  return undefined;
}

export function loadStarterLevelByIndex(index: number): Level | undefined {
  const raw = STARTER_LEVELS[index];
  if (!raw) return undefined;
  const result = validateLevelJson(raw);
  return result.ok ? result.level : undefined;
}

/** Parse a JSON string and validate it. Returns the ValidationResult (level on success). */
export function parseLevelJson(text: string) {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    return { ok: false, errors: [`invalid JSON: ${err instanceof Error ? err.message : String(err)}`] };
  }
  return validateLevelJson(raw);
}

/** Validate an already-parsed JSON value. */
export function loadLevelJson(raw: unknown) {
  return validateLevelJson(raw);
}
