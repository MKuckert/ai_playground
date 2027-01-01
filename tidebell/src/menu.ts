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
import { ITEM_SPRITES, ITEMS, type Item } from './items.ts';
import { tr } from './lang.ts';
import { COLUMN_LETTERS, islandRoom, placeName, playTime } from './places.ts';
import { INK } from './sprites.ts';
import { game, pressedAny } from './state.ts';
import { objective } from './story.ts';
import { MAPS } from './world.ts';

const PANEL = '#0e1f4c';
const ITEM_NAMES: Record<Item, string> = { bell: 'Tidebell', bombs: 'Puffers', feather: 'Feather' };

const MAP_COLORS: Record<string, string> = {
  'W=': '#3f86ea',
  TbP: '#2f9a4e',
  RBQD: '#a06a55',
  ':s': '#fbe6a8',
  rhwd: '#ea5a48',
  L: '#fff',
};
const MEADOW = '#a9dd68';

const roomX = (column: number) => 84 + column * 17;
const roomY = (row: number) => 21 + row * 15;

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
  drawText(placeName(), 152 - textWidth(placeName()), 4, GOLD);
  for (const [i, item] of ITEMS.entries()) drawItem(item, 8, 17 + i * 21);
  drawIslandMap();
  drawBox(4, 82, 152, 42);
  for (const [i, line] of wrapText(tr(objective()), TEXT_WIDTH).entries()) drawText(line, 10, 85 + i * 9);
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

function drawIslandMap() {
  const [hereX, hereY] = islandRoom();
  for (let i = 0; i < 4; i++) {
    drawText(COLUMN_LETTERS[i], roomX(i) + 6, 13, i === hereX ? GOLD : '#8cc4ff');
    drawText(String(i + 1), 77, roomY(i) + 4, i === hereY ? GOLD : '#8cc4ff');
  }
  for (let ry = 0; ry < 4; ry++) for (let rx = 0; rx < 4; rx++) drawMapRoom(rx, ry);
  if (game.tick % 30 < 18) markRoom(roomX(hereX), roomY(hereY));
}

function drawMapRoom(rx: number, ry: number) {
  fillRect(roomX(rx), roomY(ry), 16, 14, PANEL);
  const rows = MAPS.over.rooms[`${rx},${ry}`];
  if (!rows || !game.quest.seen[`${rx},${ry}`]) return;
  for (let y = 0; y < 7; y++)
    for (let x = 0; x < 8; x++) {
      const tile = rows[Math.floor((y * 8) / 7)][Math.floor((x * 10) / 8)];
      fillRect(roomX(rx) + x * 2, roomY(ry) + y * 2, 2, 2, mapColor(tile));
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
