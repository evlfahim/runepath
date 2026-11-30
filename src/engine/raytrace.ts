// Ray-tracing for RunePath. Pure, DOM-free.

import type { Direction, Level, Piece, Pos, Vec2 } from './types';
import { directionVector, rotateDirection, normalizeRotation } from './types';
import { buildIndex } from './level';

export type BeamStatus = 'hit' | 'miss' | 'blocked' | 'out' | 'loop';

export interface BeamTrace {
  runeId: string;
  color: string;
  path: Pos[];
  status: BeamStatus;
  hitTargetId?: string;
}

export interface TraceResult {
  beams: BeamTrace[];
  complete: boolean;
}

const MAX_STEPS = 1000;

function rotateVec(v: Vec2, times: number): Vec2 {
  let cur = { ...v };
  const t = ((times % 4) + 4) % 4;
  for (let i = 0; i < t; i++) {
    // screen coords (y down): clockwise quarter-turn
    cur = { x: -cur.y, y: cur.x };
  }
  return cur;
}

/** Reflect a direction vector across a mirror line with base direction (1,-1) ("/") rotated by rotation. */
function reflectDirection(dir: Direction, rotation: number): Direction {
  const d = directionVector(dir);
  const line = rotateVec({ x: 1, y: -1 }, rotation);
  const len = Math.hypot(line.x, line.y);
  const ux = line.x / len;
  const uy = line.y / len;
  const dot = d.x * ux + d.y * uy;
  const rx = 2 * dot * ux - d.x;
  const ry = 2 * dot * uy - d.y;
  // snap to nearest cardinal
  const dirs: Direction[] = ['up', 'down', 'left', 'right'];
  let best: Direction = 'up';
  let bestDist = Infinity;
  for (const dd of dirs) {
    const v = directionVector(dd);
    const dist = (v.x - rx) ** 2 + (v.y - ry) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = dd;
    }
  }
  return best;
}

/** Prism bend: rotation 0 = 90° cw, 1 = 180°, 2 = 90° ccw, 3 = straight. */
function prismDirection(dir: Direction, rotation: number): Direction {
  return rotateDirection(dir, rotation + 1);
}

function traceRune(level: Level, rune: Piece, index: Map<string, Piece>): BeamTrace {
  const color = rune.color ?? 'white';
  const runeId = rune.id ?? `rune-${rune.pos.x}-${rune.pos.y}`;
  const path: Pos[] = [{ ...rune.pos }];
  let dir = rune.dir ?? 'right';
  let cur: Pos = { ...rune.pos };
  let status: BeamStatus = 'out';
  let hitTargetId: string | undefined;

  for (let step = 0; step < MAX_STEPS; step++) {
    const v = directionVector(dir);
    const next: Pos = { x: cur.x + v.x, y: cur.y + v.y };
    if (next.x < 0 || next.y < 0 || next.x >= level.width || next.y >= level.height) {
      status = 'out';
      return { runeId, color, path, status };
    }
    const piece = index.get(`${next.x},${next.y}`);
    if (!piece) {
      // empty cell: continue
      path.push(next);
      cur = next;
      continue;
    }
    switch (piece.type) {
      case 'wall':
        path.push(next);
        status = 'blocked';
        return { runeId, color, path, status };
      case 'target':
        path.push(next);
        if (piece.color === color) {
          status = 'hit';
          hitTargetId = piece.id ?? `target-${piece.pos.x}-${piece.pos.y}`;
        } else {
          status = 'miss';
        }
        return { runeId, color, path, status, hitTargetId };
      case 'mirror': {
        path.push(next);
        dir = reflectDirection(dir, normalizeRotation(piece.rotation));
        cur = next;
        continue;
      }
      case 'prism': {
        path.push(next);
        dir = prismDirection(dir, normalizeRotation(piece.rotation));
        cur = next;
        continue;
      }
      case 'lens': {
        // lens passes the beam straight through
        path.push(next);
        cur = next;
        continue;
      }
      case 'rune': {
        // beam passes over another rune cell? treat as blocked-ish: stop
        path.push(next);
        status = 'blocked';
        return { runeId, color, path, status };
      }
      default: {
        path.push(next);
        cur = next;
        continue;
      }
    }
  }
  status = 'loop';
  return { runeId, color, path, status };
}

export function traceLevel(level: Level): TraceResult {
  const index = buildIndex(level);
  const beams: BeamTrace[] = [];
  for (const piece of level.pieces) {
    if (piece.type !== 'rune') continue;
    beams.push(traceRune(level, piece, index));
  }
  const complete = beams.length > 0 && beams.every((b) => b.status === 'hit');
  return { beams, complete };
}

export function isLevelComplete(level: Level): boolean {
  return traceLevel(level).complete;
}
