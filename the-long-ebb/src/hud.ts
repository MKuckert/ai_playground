import { dimScreen, drawIcon, drawText, fillRect, GOLD, ROOM_H, SCREEN_W, SHOWN_BUTTON_Y } from './canvas.ts';
import { CASES } from './case.ts';
import { prefs } from './save.ts';
import { INK } from './sprites.ts';
import { game } from './state.ts';
import type { Rect } from './types.ts';
import { isDungeon, MAPS, type MapId } from './world.ts';

const HEARTS_PER_ROW = 7;
const RED = '#ef3b4a';
const EMPTY = '#6a4a7c';

const OUTLINE: Rect[] = [
  [1, 0, 2, 1],
  [4, 0, 2, 1],
  [0, 1, 7, 3],
  [1, 4, 5, 1],
  [2, 5, 3, 1],
  [3, 6, 1, 1],
];
const LEFT_HALF: Rect[] = [
  [1, 1, 2, 2],
  [1, 3, 2, 1],
  [2, 4, 1, 1],
];
const RIGHT_HALF: Rect[] = [
  [4, 1, 2, 2],
  [3, 2, 1, 3],
  [4, 3, 2, 1],
  [4, 4, 1, 1],
  [3, 5, 1, 1],
];

export function drawButtonPlate() {
  const housing = CASES[prefs.case];
  dimScreen(ROOM_H);
  const [x, y] = [SCREEN_W / 2 - 44, SHOWN_BUTTON_Y - 19];
  fillRect(x, y, 88, 42, INK);
  fillRect(x + 1, y - 1, 86, 44, INK);
  fillRect(x + 1, y, 86, 42, housing.face);
  fillRect(x + 1, y + 39, 86, 3, housing.edge);
  fillRect(x + 1, y, 86, 1, '#ffffffa0');
}

const hasLocks = (map: MapId) =>
  Object.values(MAPS[map].rooms).some(rows => rows?.some(r => r.includes('K')));

export function drawHud() {
  const { shells, keys, map, max, cushion } = game.quest;
  fillRect(0, ROOM_H, SCREEN_W, 16, GOLD);
  fillRect(0, ROOM_H, SCREEN_W, 1, INK);
  drawIcon('shell', 4, ROOM_H + 3, [3, 4, 10, 11]);
  drawText(String(shells), 16, ROOM_H + 5, INK);
  if (isDungeon(map) && hasLocks(map)) {
    drawIcon('key', 42, ROOM_H + 1, [4, 1, 8, 14]);
    drawText(String(keys[map]), 51, ROOM_H + 5, INK);
  }
  if (cushion) drawIcon('cushion', 66, ROOM_H + 1, [0, 2, 16, 12]);
  const top = ROOM_H + (max > HEARTS_PER_ROW * 2 ? 1 : 4);
  for (let i = 0; i < max / 2; i++)
    drawHeart(
      SCREEN_W - 57 + (i % HEARTS_PER_ROW) * 8,
      top + Math.floor(i / HEARTS_PER_ROW) * 8,
      game.quest.hp - i * 2,
    );
}

function drawHeart(x: number, y: number, halves: number) {
  const paint = (shape: Rect[], color: string) => {
    for (const [dx, dy, w, h] of shape) fillRect(x + dx, y + dy, w, h, color);
  };
  paint(OUTLINE, INK);
  paint(LEFT_HALF, halves >= 1 ? RED : EMPTY);
  paint(RIGHT_HALF, halves >= 2 ? RED : EMPTY);
  if (halves >= 1) paint([[1, 1, 1, 1]], '#ffc0c8');
}
