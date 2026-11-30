// Canvas 2D renderer for RunePath. DOM-dependent (canvas), engine-agnostic.

import type { Level, Piece, Pos, TraceResult } from '../engine';

export interface RenderOptions {
  /** Highlight a cell (e.g. hovered/selected). */
  highlight?: Pos | null;
  /** Pulsing animation phase 0..1 (optional). */
  time?: number;
}

export interface RenderMetrics {
  cell: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

const COLOR_MAP: Record<string, string> = {
  red: '#ff5566',
  blue: '#55aaff',
  green: '#55ff99',
  yellow: '#ffdd55',
  purple: '#cc77ff',
  orange: '#ffaa44',
  white: '#f5f5f5',
  cyan: '#55ffee',
};

export function beamColor(color: string): string {
  return COLOR_MAP[color] ?? color;
}

export function computeMetrics(level: Level, canvas: HTMLCanvasElement): RenderMetrics {
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || canvas.width / dpr;
  const cssH = canvas.clientHeight || canvas.height / dpr;
  const pad = 8;
  const cell = Math.floor(Math.min((cssW - pad * 2) / level.width, (cssH - pad * 2) / level.height));
  const gridW = cell * level.width;
  const gridH = cell * level.height;
  const offsetX = Math.floor((cssW - gridW) / 2);
  const offsetY = Math.floor((cssH - gridH) / 2);
  return { cell, offsetX, offsetY, width: cssW, height: cssH };
}

export function cellToPixel(m: RenderMetrics, p: Pos): { x: number; y: number } {
  return { x: m.offsetX + p.x * m.cell + m.cell / 2, y: m.offsetY + p.y * m.cell + m.cell / 2 };
}

function drawGrid(ctx: CanvasRenderingContext2D, level: Level, m: RenderMetrics) {
  const gridW = m.cell * level.width;
  const gridH = m.cell * level.height;
  ctx.fillStyle = '#0d1020';
  ctx.fillRect(m.offsetX - 6, m.offsetY - 6, gridW + 12, gridH + 12);
  ctx.strokeStyle = 'rgba(120,140,200,0.18)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= level.width; x++) {
    const px = m.offsetX + x * m.cell;
    ctx.beginPath();
    ctx.moveTo(px, m.offsetY);
    ctx.lineTo(px, m.offsetY + gridH);
    ctx.stroke();
  }
  for (let y = 0; y <= level.height; y++) {
    const py = m.offsetY + y * m.cell;
    ctx.beginPath();
    ctx.moveTo(m.offsetX, py);
    ctx.lineTo(m.offsetX + gridW, py);
    ctx.stroke();
  }
}

function drawRune(ctx: CanvasRenderingContext2D, piece: Piece, m: RenderMetrics, time: number) {
  const { x, y } = cellToPixel(m, piece.pos);
  const r = m.cell * 0.32;
  const color = beamColor(piece.color ?? 'white');
  const pulse = 1 + 0.08 * Math.sin(time * Math.PI * 2);
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
  // direction arrow
  const dir = piece.dir ?? 'right';
  const ang = dir === 'right' ? 0 : dir === 'down' ? Math.PI / 2 : dir === 'left' ? Math.PI : -Math.PI / 2;
  ctx.strokeStyle = '#0d1020';
  ctx.lineWidth = Math.max(2, m.cell * 0.07);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(ang) * r * 1.5, y + Math.sin(ang) * r * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawTarget(ctx: CanvasRenderingContext2D, piece: Piece, m: RenderMetrics, hit: boolean, time: number) {
  const { x, y } = cellToPixel(m, piece.pos);
  const r = m.cell * 0.36;
  const color = beamColor(piece.color ?? 'white');
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = hit ? 20 + 8 * Math.sin(time * Math.PI * 2) : 8;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, m.cell * 0.09);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = hit ? color : 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMirror(ctx: CanvasRenderingContext2D, piece: Piece, m: RenderMetrics) {
  const { x, y } = cellToPixel(m, piece.pos);
  const half = m.cell * 0.38;
  const ang = (piece.rotation * Math.PI) / 2;
  const dx = Math.cos(ang - Math.PI / 4) * half;
  const dy = Math.sin(ang - Math.PI / 4) * half;
  ctx.save();
  ctx.strokeStyle = '#e8ecff';
  ctx.lineWidth = Math.max(3, m.cell * 0.12);
  ctx.lineCap = 'round';
  ctx.shadowColor = '#aab4ff';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(x - dx, y - dy);
  ctx.lineTo(x + dx, y + dy);
  ctx.stroke();
  ctx.restore();
}

function drawPrism(ctx: CanvasRenderingContext2D, piece: Piece, m: RenderMetrics) {
  const { x, y } = cellToPixel(m, piece.pos);
  const s = m.cell * 0.36;
  const ang = (piece.rotation * Math.PI) / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = 'rgba(120,220,255,0.25)';
  ctx.strokeStyle = '#7ee0ff';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#7ee0ff';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s, s);
  ctx.lineTo(-s, s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLens(ctx: CanvasRenderingContext2D, piece: Piece, m: RenderMetrics) {
  const { x, y } = cellToPixel(m, piece.pos);
  const r = m.cell * 0.34;
  ctx.save();
  ctx.strokeStyle = '#ffd27e';
  ctx.fillStyle = 'rgba(255,210,126,0.18)';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#ffd27e';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.55, r, (piece.rotation * Math.PI) / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWall(ctx: CanvasRenderingContext2D, piece: Piece, m: RenderMetrics) {
  const px = m.offsetX + piece.pos.x * m.cell;
  const py = m.offsetY + piece.pos.y * m.cell;
  ctx.save();
  ctx.fillStyle = '#3a4160';
  ctx.fillRect(px + 2, py + 2, m.cell - 4, m.cell - 4);
  ctx.strokeStyle = '#5a648c';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 2, py + 2, m.cell - 4, m.cell - 4);
  ctx.restore();
}

function drawBeam(ctx: CanvasRenderingContext2D, path: Pos[], color: string, m: RenderMetrics, time: number) {
  if (path.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, m.cell * 0.14);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 14 + 6 * Math.sin(time * Math.PI * 2);
  ctx.beginPath();
  const start = cellToPixel(m, path[0]);
  ctx.moveTo(start.x, start.y);
  for (let i = 1; i < path.length; i++) {
    const p = cellToPixel(m, path[i]);
    ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  // flowing energy pulse along the beam
  const total = path.length - 1;
  if (total > 0) {
    const t = (time * 1.6) % 1;
    const seg = Math.min(total - 1, Math.floor(t * total));
    const frac = t * total - seg;
    const a = cellToPixel(m, path[seg]);
    const b = cellToPixel(m, path[seg + 1]);
    const px = a.x + (b.x - a.x) * frac;
    const py = a.y + (b.y - a.y) * frac;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2, m.cell * 0.09), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(1.5, m.cell * 0.05);
  ctx.stroke();
  ctx.restore();
}

export function render(
  canvas: HTMLCanvasElement,
  level: Level,
  trace: TraceResult | null,
  options: RenderOptions = {},
): void {
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth;
  const cssH = canvas.clientHeight;
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  ctx.fillStyle = '#070912';
  ctx.fillRect(0, 0, cssW, cssH);

  const m = computeMetrics(level, canvas);
  drawGrid(ctx, level, m);

  if (options.highlight) {
    const px = m.offsetX + options.highlight.x * m.cell;
    const py = m.offsetY + options.highlight.y * m.cell;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(px, py, m.cell, m.cell);
  }

  const hitTargetIds = new Set(
    trace ? trace.beams.filter((b) => b.status === 'hit').map((b) => b.hitTargetId).filter(Boolean) : [],
  );

  // beams under pieces
  if (trace) {
    for (const beam of trace.beams) {
      drawBeam(ctx, beam.path, beamColor(beam.color), m, options.time ?? 0);
    }
  }

  for (const piece of level.pieces) {
    switch (piece.type) {
      case 'rune': drawRune(ctx, piece, m, options.time ?? 0); break;
      case 'target': drawTarget(ctx, piece, m, hitTargetIds.has(piece.id ?? ''), options.time ?? 0); break;
      case 'mirror': drawMirror(ctx, piece, m); break;
      case 'prism': drawPrism(ctx, piece, m); break;
      case 'lens': drawLens(ctx, piece, m); break;
      case 'wall': drawWall(ctx, piece, m); break;
      default: break;
    }
  }
}
