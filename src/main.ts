import { loadStarterLevelByIndex, traceLevel } from './engine';
import { render } from './ui/renderer';

const app = document.getElementById('app');
if (app) {
  app.innerHTML = `
    <div class="stage">
      <canvas id="board"></canvas>
    </div>
    <p class="hint">RunePath — click pieces to rotate (coming soon)</p>
  `;
}

const canvas = document.getElementById('board') as HTMLCanvasElement | null;
const level = loadStarterLevelByIndex(0);

function frame(t: number) {
  if (canvas && level) {
    render(canvas, level, traceLevel(level), { time: (t % 2000) / 2000 });
  }
  requestAnimationFrame(frame);
}

if (canvas && level) {
  const resize = () => {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  };
  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}
