import { Sound } from './audio.ts';
import {
  ctx,
  drawBox,
  drawSprite,
  drawText,
  fillRect,
  GOLD,
  ROOM_H,
  SCREEN_W,
  TEXT_WIDTH,
} from './canvas.ts';
import { textWidth, wrapText } from './font.ts';
import { ROOM_COLS, ROOM_ROWS } from './grid.ts';
import { ITEM_SPRITES, ITEMS, type Item } from './items.ts';
import { tr } from './lang.ts';
import { COLUMN_LETTERS, fieldOf, placeName, playTime } from './places.ts';
import { INK } from './sprites.ts';
import { game, player, pressedAny } from './state.ts';
import { objective } from './story.ts';
import { roomAt } from './tiles.ts';
import { MAPS } from './world.ts';

const PANEL = '#0e1f4c';
const ITEM_NAMES: Record<Item, string> = { bell: 'Tidebell', bombs: 'Puffers', feather: 'Feather' };

const MAP_COLORS: Record<string, string> = {
  'W=': '#3f86ea',
  TbP: '#2f9a4e',
  RBQDgo: '#a06a55',
  ':s': '#fbe6a8',
  rhwd: '#ea5a48',
  k: '#8a5638',
};
const MEADOW = '#a9dd68';

const FIELDS = MAPS.south.w;
const CELL_W = 17;
const CELL_H = 15;
const TEXT_TOP = ROOM_H - 46;

const roomX = (column: number) => SCREEN_W - 8 - (FIELDS - column) * CELL_W;
const roomY = (row: number) => 22 + row * CELL_H;

export function openMenu() {
  game.mode = 'menu';
  Sound.fx('ok');
}

export function updateMenu() {
  if (!pressedAny()) return;
  game.mode = 'play';
  Sound.fx('ok');
}

export function drawMenu() {
  drawBackground();
  drawClock(8, 4);
  drawText(playTime(), 18, 4, GOLD);
  drawText(placeName(), SCREEN_W - 8 - textWidth(placeName()), 4, GOLD);
  for (const [i, item] of ITEMS.entries()) drawItem(item, 8, 17 + i * 21);
  if (game.quest.map === 'south') drawSouthMap();
  drawBox(4, TEXT_TOP, SCREEN_W - 8, 42);
  for (const [i, line] of wrapText(tr(objective()), TEXT_WIDTH).entries())
    drawText(line, 10, TEXT_TOP + 3 + i * 9);
}

function drawBackground() {
  fillRect(0, 0, SCREEN_W, ROOM_H, '#17306a');
  for (let y = 0; y < ROOM_H; y += 8)
    for (let x = ((y / 8) % 2) * 8; x < SCREEN_W; x += 16) fillRect(x, y, 6, 1, '#214290');
}

function drawClock(x: number, y: number) {
  fillRect(x + 1, y, 5, 7, GOLD);
  fillRect(x, y + 1, 7, 5, GOLD);
  fillRect(x + 3, y + 1, 1, 3, INK);
  fillRect(x + 3, y + 3, 2, 1, INK);
}

function drawItem(item: Item, x: number, y: number) {
  fillRect(x, y, 66, 19, PANEL);
  if (!game.quest.items.includes(item)) return drawText('- - -', x + 22, y + 6, '#4c6ab0');
  drawSprite(ITEM_SPRITES[item], x + 3, y + 1);
  drawText(tr(ITEM_NAMES[item]), x + 22, y + 6);
}

function drawSouthMap() {
  const [hereX, hereY] = fieldOf({ ...game.quest, x: player.x, y: player.y });
  for (let i = 0; i < FIELDS; i++) {
    drawText(COLUMN_LETTERS[i], roomX(i) + 6, 13, i === hereX ? GOLD : '#8cc4ff');
    drawText(String(i + 1), roomX(0) - 7, roomY(i) + 4, i === hereY ? GOLD : '#8cc4ff');
  }
  for (let ry = 0; ry < FIELDS; ry++) for (let rx = 0; rx < FIELDS; rx++) drawMapRoom(rx, ry);
  if (game.tick % 30 < 18) markRoom(roomX(hereX), roomY(hereY));
}

// Fields of one joined room close the gap between them.
function drawMapRoom(rx: number, ry: number) {
  const [left, top, w, h] = roomAt(rx, ry, MAPS.south);
  const width = rx < left + w - 1 ? CELL_W : CELL_W - 1;
  const height = ry < top + h - 1 ? CELL_H : CELL_H - 1;
  fillRect(roomX(rx), roomY(ry), width, height, PANEL);
  const rows = MAPS.south.rooms[`${rx},${ry}`];
  if (!rows || !game.quest.seen[`${rx},${ry}`]) return;
  for (let y = 0; y < height; y += 2)
    for (let x = 0; x < width; x += 2) {
      const tile = rows[Math.floor((y * ROOM_ROWS) / height)][Math.floor((x * ROOM_COLS) / width)];
      fillRect(roomX(rx) + x, roomY(ry) + y, Math.min(2, width - x), Math.min(2, height - y), mapColor(tile));
    }
}

function mapColor(tile: string) {
  if (tile === '~') return game.quest.tide ? '#7cc0fa' : '#dcb884';
  const tiles = Object.keys(MAP_COLORS).find(key => key.includes(tile));
  return tiles ? MAP_COLORS[tiles] : MEADOW;
}

function markRoom(x: number, y: number) {
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, 15, 13);
  fillRect(x + 6, y + 5, 4, 4, '#ef3b4a');
}
