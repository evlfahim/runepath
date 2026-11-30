// Level editor: edit pieces on canvas, export/import level JSON.
// DOM-dependent, engine-agnostic.

import type { Level, Piece, PieceType, Pos } from '../engine';
import { cloneLevel, pieceAt, traceLevel, validateLevelJson, levelToJson, normalizeRotation } from '../engine';
import { computeMetrics, render } from './renderer';
import type { SoundFX } from './sound';

export const EDITOR_PALETTE: PieceType[] = ['rune', 'target', 'mirror', 'prism', 'lens', 'wall', 'empty'];

const COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'cyan', 'white'];

export class Editor {
  level: Level;
  selectedType: PieceType = 'mirror';
  selected: Pos | null = null;
  hovered: Pos | null = null;
  private canvas: HTMLCanvasElement;
  private onChange: () => void;
  private sound: SoundFX | null;

  constructor(canvas: HTMLCanvasElement, level: Level, onChange: () => void, sound: SoundFX | null = null) {
    this.canvas = canvas;
    this.level = cloneLevel(level);
    this.onChange = onChange;
    this.sound = sound;
    this.bindPointer();
    this.bindKeyboard();
  }

  loadLevel(level: Level) {
    this.level = cloneLevel(level);
    this.selected = null;
    this.hovered = null;
    this.onChange();
  }

  private cellFromEvent(e: PointerEvent): Pos | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const m = computeMetrics(this.level, this.canvas);
    const gx = Math.floor((x - m.offsetX) / m.cell);
    const gy = Math.floor((y - m.offsetY) / m.cell);
    if (gx < 0 || gy < 0 || gx >= this.level.width || gy >= this.level.height) return null;
    return { x: gx, y: gy };
  }

  private bindPointer() {
    this.canvas.addEventListener('pointerdown', (e) => {
      const p = this.cellFromEvent(e);
      if (!p) return;
      this.selected = p;
      if (e.button === 2) {
        // right-click: cycle color for rune/target, otherwise clear
        const piece = pieceAt(this.level, p);
        if (piece && (piece.type === 'rune' || piece.type === 'target')) {
          const cur = COLORS.indexOf(piece.color ?? 'red');
          piece.color = COLORS[(cur + 1) % COLORS.length];
        } else {
          this.clearCell(p);
          this.sound?.clear();
        }
        this.onChange();
        return;
      }
      const piece = pieceAt(this.level, p);
      if (!piece) {
        this.place(p, this.selectedType);
        this.sound?.place();
      } else if (piece.type === 'mirror' || piece.type === 'prism' || piece.type === 'lens') {
        piece.rotation = normalizeRotation(piece.rotation + 1);
      } else if (piece.type === 'rune') {
        const dirs = ['right', 'down', 'left', 'up'] as const;
        const cur = dirs.indexOf((piece.dir ?? 'right') as typeof dirs[number]);
        piece.dir = dirs[(cur + 1) % 4];
      }
      this.sound?.rotate();
      this.onChange();
    });
    this.canvas.addEventListener('pointermove', (e) => {
      this.hovered = this.cellFromEvent(e);
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.hovered = null;
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const sel = this.selected;
      if (e.key >= '1' && e.key <= String(EDITOR_PALETTE.length)) {
        this.selectedType = EDITOR_PALETTE[Number(e.key) - 1];
        this.onChange();
        return;
      }
      if (!sel) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        this.clearCell(sel);
        this.sound?.clear();
        this.onChange();
        return;
      }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        const piece = pieceAt(this.level, sel);
        if (piece && (piece.type === 'mirror' || piece.type === 'prism' || piece.type === 'lens')) {
          piece.rotation = normalizeRotation(piece.rotation + 1);
        } else if (piece && piece.type === 'rune') {
          const dirs = ['right', 'down', 'left', 'up'] as const;
          const cur = dirs.indexOf((piece.dir ?? 'right') as typeof dirs[number]);
          piece.dir = dirs[(cur + 1) % 4];
        }
        this.onChange();
      }
    });
  }

  private place(p: Pos, type: PieceType) {
    if (type === 'empty') return;
    const piece: Piece = { type, pos: { ...p }, rotation: 0 };
    if (type === 'rune') {
      piece.color = 'red';
      piece.dir = 'right';
    } else if (type === 'target') {
      piece.color = 'red';
    }
    this.level.pieces.push(piece);
  }

  private clearCell(p: Pos) {
    this.level.pieces = this.level.pieces.filter((pc) => !(pc.pos.x === p.x && pc.pos.y === p.y));
  }

  exportJson(): string {
    return JSON.stringify(levelToJson(this.level), null, 2);
  }

  validate(): { ok: boolean; errors: string[] } {
    const result = validateLevelJson(levelToJson(this.level));
    return { ok: result.ok, errors: result.errors };
  }

  draw(time: number) {
    const trace = traceLevel(this.level);
    render(this.canvas, this.level, trace, {
      time,
      highlight: this.selected ?? this.hovered,
    });
  }
}
