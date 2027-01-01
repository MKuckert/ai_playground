import { dimScreen, drawIcon, drawText, fillRect, ROOM_H, SCREEN_W } from './canvas.js';
import { CASES } from './case.js';
import { prefs } from './save.js';
import { INK } from './sprites.js';
import { game } from './state.js';
import { currentMap } from './tiles.js';

const HEARTS_PER_ROW = 7;
const RED = '#ef3b4a';
const EMPTY = '#6a4a7c';

const OUTLINE = [
  [1, 0, 2, 1],
  [4, 0, 2, 1],
  [0, 1, 7, 3],
  [1, 4, 5, 1],
  [2, 5, 3, 1],
  [3, 6, 1, 1],
];
const LEFT_HALF = [
  [1, 1, 2, 2],
  [1, 3, 2, 1],
  [2, 4, 1, 1],
];
const RIGHT_HALF = [
  [4, 1, 2, 2],
  [3, 2, 1, 3],
  [4, 3, 2, 1],
  [4, 4, 1, 1],
  [3, 5, 1, 1],
];

// A piece of the housing for a new button to lie on, see showButton.
export function drawButtonPlate() {
  const housing = CASES[prefs.case];
  dimScreen(ROOM_H);
  fillRect(36, 23, 88, 42, INK);
  fillRect(37, 22, 86, 44, INK);
  fillRect(37, 23, 86, 42, housing.face);
  fillRect(37, 62, 86, 3, housing.edge);
  fillRect(37, 23, 86, 1, '#ffffffa0');
}

export function drawHud() {
  const { shells, keys, map, max } = game.quest;
  fillRect(0, ROOM_H, SCREEN_W, 16, '#ffd02e');
  fillRect(0, ROOM_H, SCREEN_W, 1, INK);
  drawIcon('shell', 4, ROOM_H + 3, [3, 4, 10, 11]);
  drawText(String(shells), 16, ROOM_H + 5, INK);
  if (currentMap().dungeon) {
    drawIcon('key', 42, ROOM_H + 1, [4, 1, 8, 14]);
    drawText(String(keys[map]), 51, ROOM_H + 5, INK);
  }
  const top = ROOM_H + (max > HEARTS_PER_ROW * 2 ? 1 : 4);
  for (let i = 0; i < max / 2; i++)
    drawHeart(
      103 + (i % HEARTS_PER_ROW) * 8,
      top + Math.floor(i / HEARTS_PER_ROW) * 8,
      game.quest.hp - i * 2,
    );
}

function drawHeart(x, y, halves) {
  const paint = (shape, color) => {
    for (const [dx, dy, w, h] of shape) fillRect(x + dx, y + dy, w, h, color);
  };
  paint(OUTLINE, INK);
  paint(LEFT_HALF, halves >= 1 ? RED : EMPTY);
  paint(RIGHT_HALF, halves >= 2 ? RED : EMPTY);
  if (halves >= 1) paint([[1, 1, 1, 1]], '#ffc0c8');
}
