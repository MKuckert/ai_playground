import { fillRect, SCREEN_H, SCREEN_W } from './canvas.ts';
import { INK } from './sprites.ts';
import { game } from './state.ts';
import type { Fade } from './types.ts';

const DARK_AT = 14;

export const startFade = (whenDark: () => void, speed = 1) => {
  game.fade = { ticks: 0, speed, whenDark };
};

export function updateFade(fade: Fade) {
  fade.ticks += fade.speed;
  if (fade.ticks === DARK_AT) fade.whenDark();
  if (fade.ticks >= DARK_AT * 2) game.fade = null;
}

export function drawFade({ ticks }: Fade) {
  const closed = (ticks < DARK_AT ? ticks : DARK_AT * 2 - ticks) / DARK_AT;
  const h = Math.ceil((closed * SCREEN_H) / 2);
  const w = Math.ceil((closed * SCREEN_W) / 2);
  fillRect(0, 0, SCREEN_W, h, INK);
  fillRect(0, SCREEN_H - h, SCREEN_W, h, INK);
  fillRect(0, 0, w, SCREEN_H, INK);
  fillRect(SCREEN_W - w, 0, w, SCREEN_H, INK);
}
