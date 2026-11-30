import { describe, it, expect } from 'vitest';
import { validateLevelJson, levelToJson } from '../src/engine/schema';

const valid = {
  name: 'Test', width: 3, height: 3,
  pieces: [
    { type: 'rune', x: 0, y: 0, dir: 'right', color: 'red' },
    { type: 'target', x: 2, y: 2, color: 'red' },
    { type: 'mirror', x: 1, y: 1, rotation: 1 },
  ],
};

describe('validateLevelJson', () => {
  it('accepts a valid level', () => {
    const r = validateLevelJson(valid);
    expect(r.ok).toBe(true);
    expect(r.level?.pieces).toHaveLength(3);
  });
  it('rejects missing target color match', () => {
    const r = validateLevelJson({ ...valid, pieces: [valid.pieces[0], { type: 'target', x: 2, y: 2, color: 'blue' }] });
    expect(r.ok).toBe(false);
    expect(r.errors.join()).toMatch(/no matching target/);
  });
  it('rejects out-of-bounds and duplicates', () => {
    const r = validateLevelJson({ ...valid, pieces: [valid.pieces[0], { type: 'target', x: 9, y: 0, color: 'red' }, { type: 'mirror', x: 0, y: 0, rotation: 0 }] });
    expect(r.ok).toBe(false);
  });
  it('round-trips through levelToJson', () => {
    const r = validateLevelJson(valid);
    const j = levelToJson(r.level!);
    expect(j.name).toBe('Test');
    expect(j.pieces[0].dir).toBe('right');
  });
});
