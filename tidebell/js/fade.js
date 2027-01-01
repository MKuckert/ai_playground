import { fillRect, SCREEN_H, SCREEN_W } from './canvas.js';
import { INK } from './sprites.js';
import { game } from './state.js';

const DARK_AT = 14;

export const startFade = (whenDark, speed = 1) => {
  game.fade = { ticks: 0, speed, whenDark };
};

export function updateFade() {
  const { fade } = game;
  fade.ticks += fade.speed;
  if (fade.ticks === DARK_AT) fade.whenDark();
  if (fade.ticks >= DARK_AT * 2) game.fade = null;
}

export function drawFade() {
  const { ticks } = game.fade;
  const closed = (ticks < DARK_AT ? ticks : DARK_AT * 2 - ticks) / DARK_AT;
  const h = Math.ceil((closed * SCREEN_H) / 2);
  const w = Math.ceil((closed * SCREEN_W) / 2);
  fillRect(0, 0, SCREEN_W, h, INK);
  fillRect(0, SCREEN_H - h, SCREEN_W, h, INK);
  fillRect(0, 0, w, SCREEN_H, INK);
  fillRect(SCREEN_W - w, 0, w, SCREEN_H, INK);
}
