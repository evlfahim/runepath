import { describe, it, expect } from 'vitest';
import {
  STARTER_LEVELS,
  listStarterLevels,
  loadStarterLevel,
  loadStarterLevelByIndex,
  parseLevelJson,
  loadLevelJson,
  slugify,
  traceLevel,
} from '../src/engine';

describe('starter levels', () => {
  it('all starter levels validate', () => {
    for (const raw of STARTER_LEVELS) {
      const result = loadLevelJson(raw);
      expect(result.ok, `${raw.name}: ${result.errors.join('; ')}`).toBe(true);
    }
  });

  it('all starter levels are complete as given (solvable)', () => {
    for (const raw of STARTER_LEVELS) {
      const result = loadLevelJson(raw);
      expect(result.ok).toBe(true);
      if (result.level) {
        expect(traceLevel(result.level).complete, raw.name).toBe(true);
      }
    }
  });

  it('listStarterLevels returns metadata with unique ids', () => {
    const list = listStarterLevels();
    expect(list.length).toBe(STARTER_LEVELS.length);
    const ids = list.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('loadStarterLevel resolves by slug', () => {
    const level = loadStarterLevel('first-light');
    expect(level?.name).toBe('First Light');
    expect(loadStarterLevel('nonexistent')).toBeUndefined();
  });

  it('loadStarterLevelByIndex resolves by index', () => {
    expect(loadStarterLevelByIndex(0)?.name).toBe('First Light');
    expect(loadStarterLevelByIndex(99)).toBeUndefined();
  });

  it('slugify produces url-safe ids', () => {
    expect(slugify('First Light')).toBe('first-light');
    expect(slugify('Two Runes!')).toBe('two-runes');
  });
});

describe('parseLevelJson', () => {
  it('parses valid JSON', () => {
    const text = JSON.stringify(STARTER_LEVELS[0]);
    const result = parseLevelJson(text);
    expect(result.ok).toBe(true);
    expect(result.level?.name).toBe('First Light');
  });

  it('reports invalid JSON', () => {
    const result = parseLevelJson('{not json');
    expect(result.ok).toBe(false);
    expect(result.errors[0]).toMatch(/invalid JSON/);
  });

  it('reports validation errors', () => {
    const result = parseLevelJson(JSON.stringify({ name: '', width: 0, height: 0, pieces: [] }));
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
