import { describe, it, expect } from 'vitest';
import {
  DIRECTIONS,
  DIRECTION_VECTORS,
  STARTER_LEVELS,
  cloneLevel,
  isLevelComplete,
  loadLevelJson,
  loadStarterLevel,
  traceLevel,
  type Direction,
  type Level,
  type Piece,
  type PieceType,
  type Pos,
  type Rotation,
} from '../src/engine';

function baseLevel(pieces: Piece[], w = 5, h = 5): Level {
  return { name: 'test', width: w, height: h, pieces };
}

function vecToDirection(from: Pos, to: Pos): Direction {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const found = DIRECTIONS.find((d) => DIRECTION_VECTORS[d].x === dx && DIRECTION_VECTORS[d].y === dy);
  if (!found) throw new Error(`not a unit step: (${dx},${dy})`);
  return found;
}

/**
 * Fire a beam travelling `incoming` into a single piece at the centre (2,2) of a 5x5 grid
 * and return the direction the beam leaves that piece.
 */
function deflect(type: PieceType, rotation: Rotation, incoming: Direction): Direction {
  const v = DIRECTION_VECTORS[incoming];
  const level = baseLevel([
    { type: 'rune', pos: { x: 2 - 2 * v.x, y: 2 - 2 * v.y }, rotation: 0, color: 'red', dir: incoming },
    { type, pos: { x: 2, y: 2 }, rotation },
  ]);
  const path = traceLevel(level).beams[0].path;
  expect(path[2]).toEqual({ x: 2, y: 2 });
  return vecToDirection(path[2], path[3]);
}

describe('mirror reflection rules', () => {
  // rotation 0/2 = "/", rotation 1/3 = "\"
  const slash: Record<Direction, Direction> = { right: 'up', up: 'right', left: 'down', down: 'left' };
  const backslash: Record<Direction, Direction> = { right: 'down', down: 'right', left: 'up', up: 'left' };
  const table: Array<[Rotation, Record<Direction, Direction>]> = [
    [0, slash],
    [1, backslash],
    [2, slash],
    [3, backslash],
  ];

  for (const [rotation, expected] of table) {
    for (const incoming of DIRECTIONS) {
      it(`rotation ${rotation}: ${incoming} -> ${expected[incoming]}`, () => {
        expect(deflect('mirror', rotation, incoming)).toBe(expected[incoming]);
      });
    }
  }
});

describe('prism refraction rules', () => {
  const cw: Record<Direction, Direction> = { up: 'right', right: 'down', down: 'left', left: 'up' };
  const flip: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const ccw: Record<Direction, Direction> = { up: 'left', left: 'down', down: 'right', right: 'up' };
  const straight: Record<Direction, Direction> = { up: 'up', down: 'down', left: 'left', right: 'right' };
  const table: Array<[Rotation, Record<Direction, Direction>]> = [
    [0, cw],
    [1, flip],
    [2, ccw],
    [3, straight],
  ];

  for (const [rotation, expected] of table) {
    for (const incoming of DIRECTIONS) {
      it(`rotation ${rotation}: ${incoming} -> ${expected[incoming]}`, () => {
        expect(deflect('prism', rotation, incoming)).toBe(expected[incoming]);
      });
    }
  }
});

describe('lens and empty cells', () => {
  for (const rotation of [0, 1, 2, 3] as Rotation[]) {
    for (const incoming of DIRECTIONS) {
      it(`lens rotation ${rotation} passes ${incoming} straight`, () => {
        expect(deflect('lens', rotation, incoming)).toBe(incoming);
      });
    }
  }

  it("an 'empty' piece does not affect the beam", () => {
    expect(deflect('empty', 0, 'down')).toBe('down');
  });
});

describe('beam path and absorption', () => {
  it('records every cell along a bent path in order', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 4 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'mirror', pos: { x: 2, y: 4 }, rotation: 0 },
      { type: 'prism', pos: { x: 2, y: 1 }, rotation: 0 },
      { type: 'target', pos: { x: 4, y: 1 }, rotation: 0, color: 'red', id: 't' },
    ]);
    const beam = traceLevel(level).beams[0];
    expect(beam.status).toBe('hit');
    expect(beam.path).toEqual([
      { x: 0, y: 4 },
      { x: 1, y: 4 },
      { x: 2, y: 4 },
      { x: 2, y: 3 },
      { x: 2, y: 2 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
      { x: 4, y: 1 },
    ]);
  });

  it('a wrong-colour target absorbs the beam before a matching target behind it', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'target', pos: { x: 2, y: 0 }, rotation: 0, color: 'blue' },
      { type: 'target', pos: { x: 4, y: 0 }, rotation: 0, color: 'red' },
    ]);
    const beam = traceLevel(level).beams[0];
    expect(beam.status).toBe('miss');
    expect(beam.hitTargetId).toBeUndefined();
    expect(beam.path[beam.path.length - 1]).toEqual({ x: 2, y: 0 });
  });

  it('targets absorb beams arriving from any side', () => {
    for (const incoming of DIRECTIONS) {
      const v = DIRECTION_VECTORS[incoming];
      const level = baseLevel([
        { type: 'rune', pos: { x: 2 - 2 * v.x, y: 2 - 2 * v.y }, rotation: 0, color: 'red', dir: incoming },
        { type: 'target', pos: { x: 2, y: 2 }, rotation: 0, color: 'red' },
      ]);
      const beam = traceLevel(level).beams[0];
      expect(beam.status, incoming).toBe('hit');
      expect(beam.path, incoming).toHaveLength(3);
    }
  });

  it('a rune facing the edge goes straight out with only its own cell in the path', () => {
    const level = baseLevel([{ type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'up' }]);
    const beam = traceLevel(level).beams[0];
    expect(beam.status).toBe('out');
    expect(beam.path).toEqual([{ x: 0, y: 0 }]);
  });

  it('wall stops the beam and is the last path cell', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'down' },
      { type: 'wall', pos: { x: 0, y: 3 }, rotation: 0 },
    ]);
    const beam = traceLevel(level).beams[0];
    expect(beam.status).toBe('blocked');
    expect(beam.path[beam.path.length - 1]).toEqual({ x: 0, y: 3 });
  });

  it('generates default rune and target ids from positions', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 1, y: 3 }, rotation: 0, color: 'green', dir: 'right' },
      { type: 'target', pos: { x: 4, y: 3 }, rotation: 0, color: 'green' },
    ]);
    const beam = traceLevel(level).beams[0];
    expect(beam.runeId).toBe('rune-1-3');
    expect(beam.hitTargetId).toBe('target-4-3');
    expect(beam.color).toBe('green');
  });
});

describe('win detection', () => {
  it('a level with no runes is never complete', () => {
    expect(traceLevel(baseLevel([])).complete).toBe(false);
    expect(isLevelComplete(baseLevel([]))).toBe(false);
  });

  it('is complete when every rune hits a matching target', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right', id: 'r' },
      { type: 'target', pos: { x: 4, y: 0 }, rotation: 0, color: 'red', id: 'tr' },
      { type: 'rune', pos: { x: 0, y: 2 }, rotation: 0, color: 'blue', dir: 'right', id: 'b' },
      { type: 'mirror', pos: { x: 2, y: 2 }, rotation: 1 },
      { type: 'target', pos: { x: 2, y: 4 }, rotation: 0, color: 'blue', id: 'tb' },
    ]);
    const res = traceLevel(level);
    expect(res.complete).toBe(true);
    expect(res.beams.map((b) => [b.runeId, b.status, b.hitTargetId])).toEqual([
      ['r', 'hit', 'tr'],
      ['b', 'hit', 'tb'],
    ]);
  });

  it('is not complete if any single rune misses, is blocked or leaves the grid', () => {
    const hitting: Piece[] = [
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'target', pos: { x: 4, y: 0 }, rotation: 0, color: 'red' },
    ];
    const failing: Piece[][] = [
      // miss: wrong colour target
      [
        { type: 'rune', pos: { x: 0, y: 2 }, rotation: 0, color: 'blue', dir: 'right' },
        { type: 'target', pos: { x: 4, y: 2 }, rotation: 0, color: 'red' },
      ],
      // blocked: wall
      [
        { type: 'rune', pos: { x: 0, y: 2 }, rotation: 0, color: 'blue', dir: 'right' },
        { type: 'wall', pos: { x: 2, y: 2 }, rotation: 0 },
        { type: 'target', pos: { x: 4, y: 2 }, rotation: 0, color: 'blue' },
      ],
      // out: exits the grid
      [
        { type: 'rune', pos: { x: 0, y: 2 }, rotation: 0, color: 'blue', dir: 'down' },
        { type: 'target', pos: { x: 4, y: 2 }, rotation: 0, color: 'blue' },
      ],
    ];
    for (const extra of failing) {
      const level = baseLevel([...hitting, ...extra]);
      const res = traceLevel(level);
      expect(res.beams[0].status).toBe('hit');
      expect(res.beams[1].status).not.toBe('hit');
      expect(res.complete).toBe(false);
      expect(isLevelComplete(level)).toBe(false);
    }
  });

  it('extra unlit targets do not prevent a win', () => {
    const level = baseLevel([
      { type: 'rune', pos: { x: 0, y: 0 }, rotation: 0, color: 'red', dir: 'right' },
      { type: 'target', pos: { x: 4, y: 0 }, rotation: 0, color: 'red' },
      { type: 'target', pos: { x: 4, y: 4 }, rotation: 0, color: 'blue' },
    ]);
    expect(isLevelComplete(level)).toBe(true);
  });

  it('rotating a piece away from the solution breaks the win, rotating back restores it', () => {
    const solved = loadStarterLevel('bend');
    expect(solved).toBeDefined();
    if (!solved) return;
    expect(isLevelComplete(solved)).toBe(true);

    const prismIndex = solved.pieces.findIndex((p) => p.type === 'prism');
    expect(prismIndex).toBeGreaterThanOrEqual(0);

    for (const rotation of [1, 2, 3] as Rotation[]) {
      const rotated = cloneLevel(solved);
      rotated.pieces[prismIndex].rotation = rotation;
      expect(isLevelComplete(rotated), `rotation ${rotation}`).toBe(false);
    }

    const restored = cloneLevel(solved);
    restored.pieces[prismIndex].rotation = 0;
    expect(isLevelComplete(restored)).toBe(true);
  });

  it('tracing does not mutate the level', () => {
    const solved = loadStarterLevel('two-runes');
    expect(solved).toBeDefined();
    if (!solved) return;
    const before = JSON.stringify(solved);
    traceLevel(solved);
    isLevelComplete(solved);
    expect(JSON.stringify(solved)).toBe(before);
  });

  it('isLevelComplete agrees with traceLevel().complete for every starter level', () => {
    for (const raw of STARTER_LEVELS) {
      const result = loadLevelJson(raw);
      expect(result.ok, raw.name).toBe(true);
      if (!result.level) continue;
      expect(isLevelComplete(result.level), raw.name).toBe(traceLevel(result.level).complete);
      expect(isLevelComplete(result.level), raw.name).toBe(true);
    }
  });
});
