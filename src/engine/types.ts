// Core engine types for RunePath. No DOM imports allowed here.

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Pos {
  x: number;
  y: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];

export const DIRECTION_VECTORS: Record<Direction, Vec2> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function directionVector(d: Direction): Vec2 {
  return DIRECTION_VECTORS[d];
}

export function oppositeDirection(d: Direction): Direction {
  switch (d) {
    case 'up': return 'down';
    case 'down': return 'up';
    case 'left': return 'right';
    case 'right': return 'left';
  }
}

/** Rotate a direction by 90° clockwise, `times` times (0-3). */
export function rotateDirection(d: Direction, times: number): Direction {
  let cur = d;
  const t = ((times % 4) + 4) % 4;
  for (let i = 0; i < t; i++) {
    cur = rotateDirectionOnce(cur);
  }
  return cur;
}

function rotateDirectionOnce(d: Direction): Direction {
  switch (d) {
    case 'up': return 'right';
    case 'right': return 'down';
    case 'down': return 'left';
    case 'left': return 'up';
  }
}

/** Rotation index 0-3 (quarter turns clockwise). */
export type Rotation = 0 | 1 | 2 | 3;

export function normalizeRotation(r: number): Rotation {
  return (((r % 4) + 4) % 4) as Rotation;
}

export type PieceType = 'rune' | 'target' | 'mirror' | 'prism' | 'lens' | 'wall' | 'empty';

export const PIECE_TYPES: readonly PieceType[] = ['rune', 'target', 'mirror', 'prism', 'lens', 'wall', 'empty'];

/** A single cell occupant. Runes emit light; targets absorb it; mirrors/prisms/lenses bend it. */
export interface Piece {
  type: PieceType;
  pos: Pos;
  /** Quarter-turns clockwise from the piece's base orientation. */
  rotation: Rotation;
  /** Rune/target color key (e.g. 'red', '#ff5555'). Required for rune and target. */
  color?: string;
  /** Emission direction for runes. Required for rune. */
  dir?: Direction;
  /** Optional stable id for runes/targets (used for matching and hints). */
  id?: string;
}

export interface Level {
  name: string;
  width: number;
  height: number;
  pieces: Piece[];
  /** Optional hint shown when the player asks for help. */
  hint?: string;
}

export interface LevelJson {
  name: string;
  width: number;
  height: number;
  hint?: string;
  pieces: Array<{
    type: PieceType;
    x: number;
    y: number;
    rotation?: number;
    color?: string;
    dir?: Direction;
    id?: string;
  }>;
}

export function posEquals(a: Pos, b: Pos): boolean {
  return a.x === b.x && a.y === b.y;
}

export function posKey(p: Pos): string {
  return `${p.x},${p.y}`;
}
