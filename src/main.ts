import { listStarterLevels, loadStarterLevelByIndex, parseLevelJson } from './engine';
import { Game } from './ui/game';
import { Editor, EDITOR_PALETTE } from './ui/editor';
import { SoundFX } from './ui/sound';

const app = document.getElementById('app');
if (app) {
  app.innerHTML = `
    <header class="hud">
      <h1>RunePath</h1>
      <div class="stats">
        <span id="moves">Moves: 0</span>
        <span id="time">Time: 0:00</span>
        <span id="status">Playing</span>
      </div>
    </header>
    <div class="toolbar">
      <select id="level-picker" aria-label="Level picker"></select>
      <button id="hint-btn" type="button">Hint</button>
      <button id="reset-btn" type="button">Reset</button>
      <button id="next-btn" type="button">Next</button>
      <button id="edit-btn" type="button">Edit</button>
      <button id="mute-btn" type="button" aria-label="Toggle sound">Sound: on</button>
    </div>
    <div class="toolbar editor-toolbar hidden">
      <span class="editor-label">Piece:</span>
      <span id="palette" class="palette"></span>
      <button id="export-btn" type="button">Export JSON</button>
      <button id="import-btn" type="button">Import JSON</button>
      <button id="editor-done-btn" type="button">Done</button>
    </div>
    <div class="stage">
      <canvas id="board"></canvas>
      <div id="win-overlay" class="win-overlay hidden">
        <div class="win-card">
          <h2>Solved!</h2>
          <p id="win-stats"></p>
          <button id="win-next" type="button">Next Level</button>
        </div>
      </div>
    </div>
    <div id="hint-panel" class="hint-panel hidden"></div>
    <div id="editor-status" class="editor-status hidden"></div>
    <p class="hint">Click / tap a piece to rotate · Arrows move cursor · Space/E rotate · Q rotate back · R reset · H hint</p>
  `;
}

const canvas = document.getElementById('board') as HTMLCanvasElement | null;
const movesEl = document.getElementById('moves');
const timeEl = document.getElementById('time');
const statusEl = document.getElementById('status');
const picker = document.getElementById('level-picker') as HTMLSelectElement | null;
const hintBtn = document.getElementById('hint-btn');
const resetBtn = document.getElementById('reset-btn');
const nextBtn = document.getElementById('next-btn');
const editBtn = document.getElementById('edit-btn');
const muteBtn = document.getElementById('mute-btn');
const editorToolbar = document.querySelector('.editor-toolbar');
const paletteEl = document.getElementById('palette');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const editorDoneBtn = document.getElementById('editor-done-btn');
const editorStatus = document.getElementById('editor-status');
const winOverlay = document.getElementById('win-overlay');
const winStats = document.getElementById('win-stats');
const winNext = document.getElementById('win-next');
const hintPanel = document.getElementById('hint-panel');

const sound = new SoundFX();
const levels = listStarterLevels();
let levelIndex = 0;
let startTime = performance.now();
let elapsed = 0;
let completed = false;
let game: Game | null = null;
let editor: Editor | null = null;
let mode: 'play' | 'edit' = 'play';

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function updateHud() {
  if (!game) return;
  const trace = game.trace();
  if (movesEl) movesEl.textContent = `Moves: ${game.state.moves}`;
  if (statusEl) {
    statusEl.textContent = trace.complete ? 'Solved!' : 'Playing';
    statusEl.classList.toggle('solved', trace.complete);
  }
  if (trace.complete && !completed) {
    completed = true;
    elapsed = performance.now() - startTime;
    if (winStats) winStats.textContent = `${game.state.moves} moves · ${formatTime(elapsed)}`;
    winOverlay?.classList.remove('hidden');
  } else if (!trace.complete && completed) {
    completed = false;
    startTime = performance.now() - elapsed;
    winOverlay?.classList.add('hidden');
  }
}

function loadLevel(index: number) {
  const level = loadStarterLevelByIndex(index);
  if (!level) return;
  levelIndex = index;
  startTime = performance.now();
  elapsed = 0;
  completed = false;
  winOverlay?.classList.add('hidden');
  hintPanel?.classList.add('hidden');
  if (picker) picker.value = String(index);
  if (game) {
    game.loadLevel(level);
  } else if (canvas) {
    game = new Game(canvas, level, updateHud, sound);
  }
  if (editor) editor.loadLevel(level);
  updateHud();
}

function setMode(next: 'play' | 'edit') {
  mode = next;
  const isEdit = next === 'edit';
  editorToolbar?.classList.toggle('hidden', !isEdit);
  hintBtn?.classList.toggle('hidden', isEdit);
  resetBtn?.classList.toggle('hidden', isEdit);
  nextBtn?.classList.toggle('hidden', isEdit);
  picker?.classList.toggle('hidden', isEdit);
  winOverlay?.classList.add('hidden');
  hintPanel?.classList.add('hidden');
  if (isEdit) {
    if (!editor && canvas) {
      editor = new Editor(canvas, game?.state.level ?? loadStarterLevelByIndex(levelIndex)!, () => updateEditorStatus(), sound);
    }
    if (editor && game) editor.loadLevel(game.state.level);
    renderPalette();
    updateEditorStatus();
    if (statusEl) statusEl.textContent = 'Editing';
  } else {
    if (game && editor) {
      game.loadLevel(editor.level);
    }
    updateHud();
  }
}

function renderPalette() {
  if (!paletteEl || !editor) return;
  paletteEl.innerHTML = EDITOR_PALETTE.map((t, i) =>
    `<button type="button" data-type="${t}" class="${editor!.selectedType === t ? 'active' : ''}">${i + 1} ${t}</button>`,
  ).join('');
  paletteEl.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = (btn as HTMLButtonElement).dataset.type as typeof EDITOR_PALETTE[number];
      if (editor && t) {
        editor.selectedType = t;
        renderPalette();
      }
    });
  });
}

function updateEditorStatus() {
  if (!editor || !editorStatus) return;
  const v = editor.validate();
  if (v.ok) {
    editorStatus.textContent = 'Level valid ✓';
    editorStatus.className = 'editor-status ok';
  } else {
    editorStatus.textContent = 'Errors: ' + v.errors.join('; ');
    editorStatus.className = 'editor-status error';
  }
  editorStatus.classList.remove('hidden');
}

function exportJson() {
  if (!editor) return;
  const json = editor.exportJson();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${editor.level.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'level'}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importJson() {
  const text = prompt('Paste level JSON:', editor?.exportJson() ?? '{}');
  if (!text) return;
  const result = parseLevelJson(text);
  if (!result.ok || !result.level) {
    if (editorStatus) {
      editorStatus.textContent = 'Import failed: ' + result.errors.join('; ');
      editorStatus.className = 'editor-status error';
      editorStatus.classList.remove('hidden');
    }
    return;
  }
  if (editor) editor.loadLevel(result.level);
  updateEditorStatus();
}

if (canvas && levels.length > 0) {
  if (picker) {
    picker.innerHTML = levels.map((l, i) => `<option value="${i}">${l.name}</option>`).join('');
    picker.addEventListener('change', () => loadLevel(Number(picker.value)));
  }
  hintBtn?.addEventListener('click', () => toggleHint());
  muteBtn?.addEventListener('click', () => {
    sound.muted = !sound.muted;
    if (muteBtn) muteBtn.textContent = sound.muted ? 'Sound: off' : 'Sound: on';
  });
  resetBtn?.addEventListener('click', () => {
    game?.reset();
    startTime = performance.now();
    elapsed = 0;
    completed = false;
    winOverlay?.classList.add('hidden');
    updateHud();
  });
  nextBtn?.addEventListener('click', () => loadLevel((levelIndex + 1) % levels.length));
  winNext?.addEventListener('click', () => loadLevel((levelIndex + 1) % levels.length));
  editBtn?.addEventListener('click', () => setMode(mode === 'edit' ? 'play' : 'edit'));
  editorDoneBtn?.addEventListener('click', () => setMode('play'));
  exportBtn?.addEventListener('click', exportJson);
  importBtn?.addEventListener('click', importJson);
  window.addEventListener('keydown', (e) => {
    if (mode === 'edit') return;
    if (e.key === 'h' || e.key === 'H') toggleHint();
    if (e.key === 'n' || e.key === 'N') loadLevel((levelIndex + 1) % levels.length);
  });

  function toggleHint() {
    if (!game || !hintPanel) return;
    const hint = game.state.level.hint;
    if (hintPanel.classList.contains('hidden')) {
      hintPanel.textContent = hint ?? 'No hint available for this level.';
      sound.hint();
      hintPanel.classList.remove('hidden');
    } else {
      hintPanel.classList.add('hidden');
    }
  }

  loadLevel(0);

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
  };
  window.addEventListener('resize', resize);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(resize).observe(canvas);
  }
  resize();

  const frame = (t: number) => {
    if (mode === 'edit' && editor) {
      editor.draw((t % 2000) / 2000);
    } else if (game) {
      game.draw((t % 2000) / 2000);
      if (!completed) {
        if (timeEl) timeEl.textContent = `Time: ${formatTime(performance.now() - startTime)}`;
      } else if (timeEl) {
        timeEl.textContent = `Time: ${formatTime(elapsed)}`;
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
