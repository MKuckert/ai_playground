import { paintText, textWidth } from './font.js';
import { INK, SPRITES } from './sprites.js';

export const SCREEN_W = 160;
export const SCREEN_H = 144;
export const ROOM_H = 128;
export const TEXT_WIDTH = 140;
export const GOLD = '#ffd02e';

const OUTLINE = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [1, 1],
  [-1, 1],
  [0, 3],
  [1, 3],
  [-1, 3],
  [1, 2],
  [-1, 2],
];

export const canvas = document.getElementById('screen');

export const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

export function drawSprite(name, x, y, { flip = false, white = false } = {}) {
  const { normal, flipped, whitened, whitenedFlipped } = SPRITES[name];
  const image = white ? (flip ? whitenedFlipped : whitened) : flip ? flipped : normal;
  ctx.drawImage(image, Math.round(x), Math.round(y));
}

export const drawIcon = (name, x, y, [fromX, fromY, w, h]) =>
  ctx.drawImage(SPRITES[name].normal, fromX, fromY, w, h, x, y, w, h);

export const fillRect = (x, y, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

export const drawShadow = (x, y, w) => {
  const left = Math.round(x - w / 2);
  const top = Math.round(y);
  fillRect(left, top, w, 2, 'rgba(20,12,50,.38)');
  fillRect(left + 1, top - 1, w - 2, 4, 'rgba(20,12,50,.38)');
};

export const dimScreen = (h = SCREEN_H) => fillRect(0, 0, SCREEN_W, h, 'rgba(27,18,51,.6)');

export function drawBox(x, y, w, h) {
  fillRect(x, y, w, h, INK);
  fillRect(x + 1, y + 1, w - 2, h - 2, GOLD);
  fillRect(x + 2, y + 2, w - 4, h - 4, INK);
}

export const drawText = (text, x, y, color = '#fff', scale = 1) =>
  paintText(ctx, text, Math.floor(x), y, color, scale);

export function drawOutlined(text, x, y, color = '#fff', scale = 1) {
  for (const [dx, dy] of OUTLINE) drawText(text, x + dx, y + dy, INK, scale);
  drawText(text, x, y, color, scale);
}

export const centered = (text, scale = 1) => Math.floor((SCREEN_W - textWidth(text) * scale) / 2);
