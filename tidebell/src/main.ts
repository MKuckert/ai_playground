import { Sound } from './audio.ts';
import { placeShownButton } from './buttons.ts';
import { canvas, SCREEN_H, SCREEN_W } from './canvas.ts';
import { CASES, paintCase } from './case.ts';
import { draw } from './draw.ts';
import { listen } from './input.ts';
import { prefs } from './save.ts';
import { applyPrefs } from './settings.ts';
import { input } from './state.ts';
import './test-handle.ts';
import { update } from './update.ts';

const TICK_MS = 1000 / 60;
const MAX_TICKS_PER_FRAME = 6;
const MAX_WASTE = 0.06;

const bay = document.getElementById('bay') as HTMLElement;

function sharpUnlessWasteful(scale: number) {
  const sharp = Math.floor(scale);
  return sharp < scale * (1 - MAX_WASTE) ? scale : sharp;
}

function fitScreen() {
  const { width, height } = bay.getBoundingClientRect();
  const largest = Math.min(width / SCREEN_W, height / SCREEN_H) * devicePixelRatio;
  const scale = sharpUnlessWasteful(largest) / devicePixelRatio;
  canvas.style.width = `${SCREEN_W * scale}px`;
  canvas.style.height = `${SCREEN_H * scale}px`;
  placeShownButton();
  if (CASES[prefs.case].clear) paintCase(prefs.case);
}

let lastFrame = 0;
let unspent = 0;

function runFrame(now: number) {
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
