// Interaction controller for RunePath: pointer + keyboard input, live trace.
// DOM-dependent (canvas/window), engine-agnostic.

import type { Level, Piece, Pos } from '../engine';
import { cloneLevel, pieceAt, traceLevel, normalizeRotation } from '../engine';
import { computeMetrics, render } from './renderer';
import type { SoundFX } from './sound';

export const ROTATABLE = new Set(['mirror', 'prism', 'lens', 'rune']);

export interface GameState {
  level: Level;
  moves: number;
  selected: Pos | null;
  hovered: Pos | null;
  complete: boolean;
}

export class Game {
  state: GameState;
  private canvas: HTMLCanvasElement;
  private onChange: () => void;
  private sound: SoundFX | null;

  private initial: Level;

  constructor(canvas: HTMLCanvasElement, level: Level, onChange: () => void, sound: SoundFX | null = null) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.sound = sound;
    this.initial = cloneLevel(level);
    this.state = {
      level: cloneLevel(level),
      moves: 0,
      selected: null,
      hovered: null,
      complete: false,
    };
    this.bindPointer();
    this.bindKeyboard();
  }

  private bindPointer() {
    this.canvas.addEventListener('pointerdown', (e) => {
      const p = this.cellFromEvent(e);
      if (!p) return;
      const piece = pieceAt(this.state.level, p);
      this.state.selected = p;
      if (piece && ROTATABLE.has(piece.type)) {
        this.rotatePiece(piece);
      }
      this.onChange();
    });
    this.canvas.addEventListener('pointermove', (e) => {
      const p = this.cellFromEvent(e);
      this.state.hovered = p;
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.state.hovered = null;
    });
  }

  private bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const s = this.state;
      const sel = s.selected;
      const moveSel = (dx: number, dy: number) => {
        const cur = sel ?? { x: 0, y: 0 };
        const next = {
          x: Math.min(s.level.width - 1, Math.max(0, cur.x + dx)),
          y: Math.min(s.level.height - 1, Math.max(0, cur.y + dy)),
        };
        s.selected = next;
        this.onChange();
      };
      switch (e.key) {
        case 'ArrowUp': e.preventDefault(); moveSel(0, -1); return;
        case 'ArrowDown': e.preventDefault(); moveSel(0, 1); return;
        case 'ArrowLeft': e.preventDefault(); moveSel(-1, 0); return;
        case 'ArrowRight': e.preventDefault(); moveSel(1, 0); return;
        case ' ':
        case 'Enter': {
          e.preventDefault();
          if (sel) {
            const piece = pieceAt(s.level, sel);
            if (piece && ROTATABLE.has(piece.type)) this.rotatePiece(piece);
          }
          this.onChange();
          return;
        }
        case 'q': case 'Q': {
          if (sel) {
            const piece = pieceAt(s.level, sel);
            if (piece && ROTATABLE.has(piece.type)) this.rotatePiece(piece, -1);
          }
          this.onChange();
          return;
        }
        case 'e': case 'E': {
          if (sel) {
            const piece = pieceAt(s.level, sel);
            if (piece && ROTATABLE.has(piece.type)) this.rotatePiece(piece, 1);
          }
          this.onChange();
          return;
        }
        case 'r': case 'R':
          this.reset();
          this.onChange();
          return;
        default:
          return;
      }
    });
  }

  private rotatePiece(piece: Piece, dir: 1 | -1 = 1) {
    if (piece.type === 'rune') {
      // rotate emission direction
      const dirs = ['right', 'down', 'left', 'up'] as const;
      const cur = dirs.indexOf((piece.dir ?? 'right') as typeof dirs[number]);
      const next = (cur + dir + 4) % 4;
      piece.dir = dirs[next];
    } else {
      piece.rotation = normalizeRotation(piece.rotation + dir);
    }
    this.state.moves += 1;
    this.sound?.rotate();
  }

  reset() {
    this.state.level = cloneLevel(this.initial);
    this.state.moves = 0;
    this.state.selected = null;
  }

  loadLevel(level: Level) {
    this.initial = cloneLevel(level);
    this.state.level = cloneLevel(level);
    this.state.moves = 0;
    this.state.selected = null;
    this.state.hovered = null;
    this.onChange();
  }

  cellFromEvent(e: PointerEvent): Pos | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const m = computeMetrics(this.state.level, this.canvas);
    const gx = Math.floor((x - m.offsetX) / m.cell);
    const gy = Math.floor((y - m.offsetY) / m.cell);
    if (gx < 0 || gy < 0 || gx >= this.state.level.width || gy >= this.state.level.height) return null;
    return { x: gx, y: gy };
  }

  trace() {
    return traceLevel(this.state.level);
  }

  draw(time: number) {
    const trace = this.trace();
    this.state.complete = trace.complete;
    render(this.canvas, this.state.level, trace, {
      time,
      highlight: this.state.selected ?? this.state.hovered,
    });
  }
}
