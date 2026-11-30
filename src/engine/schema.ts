// Level schema validation. Pure, DOM-free.

import type { Direction, Level, LevelJson, Piece, PieceType, Rotation } from './types';
import { DIRECTIONS, PIECE_TYPES, normalizeRotation } from './types';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  level?: Level;
}

const DIRECTION_SET = new Set<string>(DIRECTIONS);
const PIECE_TYPE_SET = new Set<string>(PIECE_TYPES);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function validateLevelJson(raw: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(raw)) return { ok: false, errors: ['level must be an object'] };

  const name = raw.name;
  if (typeof name !== 'string' || name.trim() === '') errors.push('name must be a non-empty string');

  const width = raw.width;
  const height = raw.height;
  if (typeof width !== 'number' || !Number.isInteger(width) || width < 1 || width > 64) {
    errors.push('width must be an integer between 1 and 64');
  }
  if (typeof height !== 'number' || !Number.isInteger(height) || height < 1 || height > 64) {
    errors.push('height must be an integer between 1 and 64');
  }

  const rawPieces = raw.pieces;
  if (!Array.isArray(rawPieces)) {
    errors.push('pieces must be an array');
    return { ok: false, errors };
  }

  const w = typeof width === 'number' ? width : 0;
  const h = typeof height === 'number' ? height : 0;
  const seen = new Set<string>();
  const pieces: Piece[] = [];

  rawPieces.forEach((rawPiece, i) => {
    const label = `pieces[${i}]`;
    if (!isRecord(rawPiece)) {
      errors.push(`${label} must be an object`);
      return;
    }
    const type = rawPiece.type;
    if (typeof type !== 'string' || !PIECE_TYPE_SET.has(type)) {
      errors.push(`${label}.type must be one of ${PIECE_TYPES.join(', ')}`);
      return;
    }
    const x = rawPiece.x;
    const y = rawPiece.y;
    if (typeof x !== 'number' || !Number.isInteger(x) || typeof y !== 'number' || !Number.isInteger(y)) {
      errors.push(`${label}.x/y must be integers`);
      return;
    }
    if (x < 0 || y < 0 || x >= w || y >= h) {
      errors.push(`${label} (${type}) out of bounds at (${x},${y})`);
    }
    const key = `${x},${y}`;
    if (seen.has(key)) errors.push(`${label} duplicates cell (${x},${y})`);
    seen.add(key);

    const rotation = rawPiece.rotation === undefined ? 0 : rawPiece.rotation;
    if (typeof rotation !== 'number' || !Number.isInteger(rotation)) {
      errors.push(`${label}.rotation must be an integer`);
      return;
    }

    const piece: Piece = {
      type: type as PieceType,
      pos: { x, y },
      rotation: normalizeRotation(rotation) as Rotation,
    };

    if (rawPiece.color !== undefined) {
      if (typeof rawPiece.color !== 'string' || rawPiece.color.trim() === '') {
        errors.push(`${label}.color must be a non-empty string`);
        return;
      }
      piece.color = rawPiece.color;
    }
    if (rawPiece.id !== undefined) {
      if (typeof rawPiece.id !== 'string' || rawPiece.id.trim() === '') {
        errors.push(`${label}.id must be a non-empty string`);
        return;
      }
      piece.id = rawPiece.id;
    }
    if (rawPiece.dir !== undefined) {
      if (typeof rawPiece.dir !== 'string' || !DIRECTION_SET.has(rawPiece.dir)) {
        errors.push(`${label}.dir must be one of ${DIRECTIONS.join(', ')}`);
        return;
      }
      piece.dir = rawPiece.dir as Direction;
    }

    if (piece.type === 'rune') {
      if (!piece.color) errors.push(`${label} rune requires color`);
      if (!piece.dir) errors.push(`${label} rune requires dir`);
    }
    if (piece.type === 'target' && !piece.color) {
      errors.push(`${label} target requires color`);
    }
    pieces.push(piece);
  });

  // Matching check: every rune color must have at least one target of the same color.
  const runeColors = new Set(pieces.filter((p) => p.type === 'rune').map((p) => p.color));
  const targetColors = new Set(pieces.filter((p) => p.type === 'target').map((p) => p.color));
  for (const c of runeColors) {
    if (!targetColors.has(c)) errors.push(`rune color "${c}" has no matching target`);
  }

  if (errors.length > 0) return { ok: false, errors };

  const level: Level = {
    name: (name as string).trim(),
    width: w,
    height: h,
    hint: typeof raw.hint === 'string' ? raw.hint : undefined,
    pieces,
  };
  return { ok: true, errors: [], level };
}

export function levelToJson(level: Level): LevelJson {
  return {
    name: level.name,
    width: level.width,
    height: level.height,
    hint: level.hint,
    pieces: level.pieces.map((p) => ({
      type: p.type,
      x: p.pos.x,
      y: p.pos.y,
      rotation: p.rotation,
      color: p.color,
      dir: p.dir,
      id: p.id,
    })),
  };
}
