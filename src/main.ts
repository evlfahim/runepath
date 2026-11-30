import { listStarterLevels, loadStarterLevelByIndex } from './engine';
import { Game } from './ui/game';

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
const winOverlay = document.getElementById('win-overlay');
const winStats = document.getElementById('win-stats');
const winNext = document.getElementById('win-next');
const hintPanel = document.getElementById('hint-panel');

const levels = listStarterLevels();
let levelIndex = 0;
let startTime = performance.now();
let elapsed = 0;
let completed = false;
let game: Game | null = null;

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
    game = new Game(canvas, level, updateHud);
  }
  updateHud();
}

if (canvas && levels.length > 0) {
  if (picker) {
    picker.innerHTML = levels.map((l, i) => `<option value="${i}">${l.name}</option>`).join('');
    picker.addEventListener('change', () => loadLevel(Number(picker.value)));
  }
  hintBtn?.addEventListener('click', () => toggleHint());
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
  window.addEventListener('keydown', (e) => {
    if (e.key === 'h' || e.key === 'H') toggleHint();
    if (e.key === 'n' || e.key === 'N') loadLevel((levelIndex + 1) % levels.length);
  });

  function toggleHint() {
    if (!game || !hintPanel) return;
    const hint = game.state.level.hint;
    if (hintPanel.classList.contains('hidden')) {
      hintPanel.textContent = hint ?? 'No hint available for this level.';
      hintPanel.classList.remove('hidden');
    } else {
      hintPanel.classList.add('hidden');
    }
  }

  loadLevel(0);

  const resize = () => {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  };
  window.addEventListener('resize', resize);
  resize();

  const frame = (t: number) => {
    if (game) {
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
