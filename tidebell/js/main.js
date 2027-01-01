import { Sound } from './audio.js';
import { placeShownButton } from './buttons.js';
import { canvas, SCREEN_H, SCREEN_W } from './canvas.js';
import { CASES, paintCase } from './case.js';
import { draw } from './draw.js';
import { listen } from './input.js';
import { prefs } from './save.js';
import { applyPrefs } from './settings.js';
import { game, input } from './state.js';
import './test-handle.js';
import { update } from './update.js';

const TICK_MS = 1000 / 60;
const MAX_TICKS_PER_FRAME = 6;
const MAX_WASTE = 0.06;

const bay = document.getElementById('bay');

// Whole device pixels keep the pixel art even, unless that would waste too much of the screen.
function fitScreen() {
  const { width, height } = bay.getBoundingClientRect();
  const largest = Math.min(width / SCREEN_W, height / SCREEN_H) * devicePixelRatio;
  const whole = Math.floor(largest);
  const scale = (whole < largest * (1 - MAX_WASTE) ? largest : whole) / devicePixelRatio;
  canvas.style.width = `${SCREEN_W * scale}px`;
  canvas.style.height = `${SCREEN_H * scale}px`;
  if (game.shownButton) placeShownButton();
  if (CASES[prefs.case].clear) paintCase(prefs.case);
}

let lastFrame = 0;
let unspent = 0;

function runFrame(now) {
  requestAnimationFrame(runFrame);
  unspent += Math.min(100, now - lastFrame);
  lastFrame = now;
  let ticks = 0;
  // Frames come slightly early at times: without the tolerance a 60 Hz display would skip some.
  while (unspent >= TICK_MS - 0.1 && ticks < MAX_TICKS_PER_FRAME) {
    update();
    input.hit = {};
    unspent -= TICK_MS;
    ticks++;
  }
  if (ticks) draw();
}

applyPrefs();
listen();
new ResizeObserver(fitScreen).observe(bay);
fitScreen();
Sound.play('title');
requestAnimationFrame(runFrame);
