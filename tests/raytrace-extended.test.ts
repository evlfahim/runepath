import { describe, it, expect } from 'vitest';
import { traceLevel, isLevelComplete, type Level } from '../src/engine';

function baseLevel(pieces: Level['pieces'], w = 6, h = 6): Level {
  return { name: 'test', width: w, height: h, pieces };
}

describe('raytrace extended', () => {
  it('prism rotation 1 bends 180 degrees', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'prism', pos: { x: 2, y: 0 }, rotation: 1 },
    ]);
    // beam goes right, prism rotation 1 => rotateDirection(dir, 2) => left, hits the rune cell
    const res = traceLevel(level);
    expect(res.beams[0].status).toBe('blocked');
  });

  it('prism rotation 2 bends 90 degrees ccw', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 3 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'prism', pos: { x: 2, y: 3 }, rotation: 2 },
      { type: 'target', pos: { x: 2, y: 1 }, rotation: 0, color: 'red' },
    ]);
    // rotation 2 => rotateDirection(dir, 3) => up
    const res = traceLevel(level);
    expect(res.beams[0].status).toBe('hit');
  });

  it('prism rotation 3 is straight', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'prism', pos: { x: 2, y: 0 }, rotation: 3 },
      { type: 'target', pos: { x: 4, y: 0 }, rotation: 0, color: 'red' },
    ]);
    expect(traceLevel(level).beams[0].status).toBe('hit');
  });

  it('mirror rotation 1 reflects beam down', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'mirror', pos: { x: 2, y: 0 }, rotation: 1 },
      { type: 'target', pos: { x: 2, y: 4 }, rotation: 0, color: 'red' },
    ]);
    const res = traceLevel(level);
    expect(res.beams[0].status).toBe('hit');
  });

  it('closed mirror ring sends the beam back into its own rune (blocked)', () => {
    // right -> up -> left -> down -> right, which re-enters the rune cell at (1,2).
    // Every piece maps directions one-to-one, so a beam can never cycle without
    // returning to its rune; the 'loop' status is only a step-limit guard.
    const level = baseLevel([
      { type: 'rune', pos: { x: 1, y: 2 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'mirror', pos: { x: 3, y: 2 }, rotation: 0 },
      { type: 'mirror', pos: { x: 3, y: 0 }, rotation: 1 },
      { type: 'mirror', pos: { x: 0, y: 0 }, rotation: 0 },
      { type: 'mirror', pos: { x: 0, y: 2 }, rotation: 1 },
    ]);
    const res = traceLevel(level);
    expect(res.beams[0].status).toBe('blocked');
    expect(res.beams[0].path[res.beams[0].path.length - 1]).toEqual({ x: 1, y: 2 });
    expect(res.beams[0].path).toHaveLength(11);
  });

  it('step limit guard reports loop on very long paths', () => {
    // Unvalidated level wider than the step limit (MAX_STEPS = 1000).
    const level = baseLevel(
      [{ type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' }],
      1500,
      1,
    );
    const res = traceLevel(level);
    expect(res.beams[0].status).toBe('loop');
    expect(res.beams[0].path).toHaveLength(1001);
    expect(res.complete).toBe(false);
  });

  it('beam blocked by another rune', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right', id: 'r1' },
      { type: 'rune', pos: { x: 2, y: 0 }, rotation: 0, color: 'blue', dir: 'right', id: 'r2' },
      { type: 'target', pos: { x: 4, y: 0 }, rotation: 0, color: 'red' },
    ]);
    const res = traceLevel(level);
    const r1 = res.beams.find((b) => b.runeId === 'r1');
    expect(r1?.status).toBe('blocked');
  });

  it('multiple runes each traced independently', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right', id: 'r1' },
      { type: 'rune', pos: { x: 0, y: 4 }, rotation: 0, color: 'blue', dir: 'right', id: 'r2' },
      { type: 'target', pos: { x: 4, y: 0 }, rotation: 0, color: 'red', id: 't1' },
      { type: 'target', pos: { x: 4, y: 4 }, rotation: 0, color: 'blue', id: 't2' },
    ]);
    const res = traceLevel(level);
    expect(res.beams).toHaveLength(2);
    expect(res.complete).toBe(true);
    expect(res.beams[0].hitTargetId).toBe('t1');
    expect(res.beams[1].hitTargetId).toBe('t2');
  });

  it('win detection requires ALL runes to hit', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right', id: 'r1' },
      { type: 'rune', pos: { x: 0, y: 4 }, rotation: 0, color: 'blue', dir: 'right', id: 'r2' },
      { type: 'target', pos: { x: 4, y: 0 }, rotation: 0, color: 'red' },
      // no blue target
    ]);
    const res = traceLevel(level);
    expect(res.complete).toBe(false);
    expect(isLevelComplete(level)).toBe(false);
  });

  it('path includes rune start and target cell', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 1, y: 1 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'target', pos: { x: 3, y: 1 }, rotation: 0, color: 'red' },
    ]);
    const res = traceLevel(level);
    expect(res.beams[0].path[0]).toEqual({ x: 1, y: 1 });
    expect(res.beams[0].path[res.beams[0].path.length - 1]).toEqual({ x: 3, y: 1 });
  });

  it('lens does not change direction', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 2 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'lens', pos: { x: 2, y: 2 }, rotation: 0 },
      { type: 'lens', pos: { x: 3, y: 2 }, rotation: 1 },
      { type: 'target', pos: { x: 5, y: 2 }, rotation: 0, color: 'red' },
    ]);
    expect(traceLevel(level).beams[0].status).toBe('hit');
  });

  it('isLevelComplete true for empty-ish level with single rune hitting target', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'target', pos: { x: 1, y: 0 }, rotation: 0, color: 'red' },
    ]);
    expect(isLevelComplete(level)).toBe(true);
  });
});
