import { loadStarterLevelByIndex } from './engine';
import { Game } from './ui/game';

const app = document.getElementById('app');
if (app) {
  app.innerHTML = `
    <header class="hud">
      <h1>RunePath</h1>
      <div class="stats">
        <span id="moves">Moves: 0</span>
        <span id="status">Playing</span>
      </div>
    </header>
    <div class="stage">
      <canvas id="board"></canvas>
    </div>
    <p class="hint">Click / tap a piece to rotate · Arrows move cursor · Space/E rotate · Q rotate back · R reset</p>
  `;
}

const canvas = document.getElementById('board') as HTMLCanvasElement | null;
const movesEl = document.getElementById('moves');
const statusEl = document.getElementById('status');
const level = loadStarterLevelByIndex(0);

if (canvas && level) {
  const game = new Game(canvas, level, () => {
    if (movesEl) movesEl.textContent = `Moves: ${game.state.moves}`;
    if (statusEl) {
      const trace = game.trace();
      statusEl.textContent = trace.complete ? 'Solved!' : 'Playing';
      statusEl.classList.toggle('solved', trace.complete);
    }
  });

  const resize = () => {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  };
  window.addEventListener('resize', resize);
  resize();

  const frame = (t: number) => {
    game.draw((t % 2000) / 2000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
