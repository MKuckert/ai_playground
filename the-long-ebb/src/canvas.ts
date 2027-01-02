import { paintText, textWidth } from './font.ts';
import { ROOM_COLS, ROOM_ROWS, TILE } from './grid.ts';
import { context2d, INK, SPRITES, type SpriteName } from './sprites.ts';
import type { Rect } from './types.ts';

export const SCREEN_W = ROOM_COLS * TILE;
export const ROOM_H = ROOM_ROWS * TILE;
export const SCREEN_H = ROOM_H + TILE;
export const TEXT_WIDTH = SCREEN_W - 20;
// Where a new button shows itself on the screen before it drops into the case.
export const SHOWN_BUTTON_Y = ROOM_H / 2 - 22;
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

export type Put = (x: number, y: number, w: number, h: number, color: string) => void;

export const canvas = document.getElementById('screen') as HTMLCanvasElement;

export const ctx = context2d(canvas);
ctx.imageSmoothingEnabled = false;

export function drawSprite(name: SpriteName, x: number, y: number, { flip = false, white = false } = {}) {
  const { normal, flipped, whitened, whitenedFlipped } = SPRITES[name];
  const image = white ? (flip ? whitenedFlipped : whitened) : flip ? flipped : normal;
  ctx.drawImage(image, Math.round(x), Math.round(y));
}

export const drawIcon = (name: SpriteName, x: number, y: number, [fromX, fromY, w, h]: Rect) =>
  ctx.drawImage(SPRITES[name].normal, fromX, fromY, w, h, x, y, w, h);

export const fillRect: Put = (x, y, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

export const drawShadow = (x: number, y: number, w: number) => {
  const left = Math.round(x - w / 2);
  const top = Math.round(y);
  fillRect(left, top, w, 2, 'rgba(20,12,50,.38)');
  fillRect(left + 1, top - 1, w - 2, 4, 'rgba(20,12,50,.38)');
};

export const dimScreen = (h = SCREEN_H) => fillRect(0, 0, SCREEN_W, h, 'rgba(27,18,51,.6)');

export function drawBox(x: number, y: number, w: number, h: number) {
  fillRect(x, y, w, h, INK);
  fillRect(x + 1, y + 1, w - 2, h - 2, GOLD);
  fillRect(x + 2, y + 2, w - 4, h - 4, INK);
}

export const drawText = (text: string, x: number, y: number, color = '#fff', scale = 1) =>
  paintText(ctx, text, Math.floor(x), y, color, scale);

export function drawOutlined(text: string, x: number, y: number, color = '#fff', scale = 1) {
  for (const [dx, dy] of OUTLINE) drawText(text, x + dx, y + dy, INK, scale);
  drawText(text, x, y, color, scale);
}

export const centered = (text: string, scale = 1) => Math.floor((SCREEN_W - textWidth(text) * scale) / 2);
