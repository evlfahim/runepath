import { describe, it, expect } from 'vitest';
import { traceLevel, isLevelComplete, type Level } from '../src/engine';

function baseLevel(pieces: Level['pieces'], w = 5, h = 5): Level {
  return { name: 'test', width: w, height: h, pieces };
}

describe('raytrace', () => {
  it('beam travels straight to a target', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right', id: 'r1' },
      { type: 'target', pos: { x: 4, y: 0 }, rotation: 0, color: 'red', id: 't1' },
    ]);
    const res = traceLevel(level);
    expect(res.complete).toBe(true);
    expect(res.beams[0].status).toBe('hit');
    expect(res.beams[0].hitTargetId).toBe('t1');
    expect(res.beams[0].path).toHaveLength(5);
  });

  it('mirror reflects beam', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 2 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'mirror', pos: { x: 2, y: 2 }, rotation: 0 },
      { type: 'target', pos: { x: 2, y: 0 }, rotation: 0, color: 'red' },
    ]);
    const res = traceLevel(level);
    // mirror rotation 0: line "/" (1,-1). Beam going right reflects up.
    expect(res.beams[0].status).toBe('hit');
  });

  it('prism bends beam 90 degrees', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'prism', pos: { x: 2, y: 0 }, rotation: 0 },
      { type: 'target', pos: { x: 2, y: 4 }, rotation: 0, color: 'red' },
    ]);
    const res = traceLevel(level);
    expect(res.beams[0].status).toBe('hit');
  });

  it('lens passes beam straight through', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'lens', pos: { x: 2, y: 0 }, rotation: 0 },
      { type: 'target', pos: { x: 4, y: 0 }, rotation: 0, color: 'red' },
    ]);
    expect(traceLevel(level).complete).toBe(true);
  });

  it('wrong-color target is a miss', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'target', pos: { x: 2, y: 0 }, rotation: 0, color: 'blue' },
    ]);
    const res = traceLevel(level);
    expect(res.beams[0].status).toBe('miss');
    expect(res.complete).toBe(false);
  });

  it('wall blocks beam', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'wall', pos: { x: 2, y: 0 }, rotation: 0 },
      { type: 'target', pos: { x: 4, y: 0 }, rotation: 0, color: 'red' },
    ]);
    expect(traceLevel(level).beams[0].status).toBe('blocked');
  });

  it('beam exits grid', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
    ]);
    expect(traceLevel(level).beams[0].status).toBe('out');
  });

  it('isLevelComplete false with no runes', () => {
    const level = baseLevel([{ type: 'target', pos: { x: 0, y: 0 }, rotation: 0, color: 'red' }]);
    expect(isLevelComplete(level)).toBe(false);
  });
});
