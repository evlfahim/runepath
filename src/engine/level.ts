// Grid helpers for the RunePath engine. Pure, DOM-free.

import type { Level, Piece, Pos } from './types';
import { posKey } from './types';

export function inBounds(level: Level, p: Pos): boolean {
  return p.x >= 0 && p.y >= 0 && p.x < level.width && p.y < level.height;
}

export function pieceAt(level: Level, p: Pos): Piece | undefined {
  return level.pieces.find((pc) => pc.pos.x === p.x && pc.pos.y === p.y);
}

export function buildIndex(level: Level): Map<string, Piece> {
  const map = new Map<string, Piece>();
  for (const pc of level.pieces) map.set(posKey(pc.pos), pc);
  return map;
}

export function cloneLevel(level: Level): Level {
  return {
    name: level.name,
    width: level.width,
    height: level.height,
    hint: level.hint,
    pieces: level.pieces.map((pc) => ({ ...pc, pos: { ...pc.pos } })),
  };
}
