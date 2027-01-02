import type { Put } from './canvas.ts';
import { INK } from './sprites.ts';
import { fill, type PlacedTile, type Random, stamp, type TilePainters } from './tile-kit.ts';
import { isOneOf } from './tiles.ts';

const MORTAR = '#9e998f';
const STONE = '#b6afa1';
const STONE_LIGHT = '#beb7a8';

// Rounded stones in staggered rows.
export function paintCobbles(put: Put, random: Random) {
  fill(put, MORTAR);
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 3; i++) {
      const x = i * 6 - (row % 2) * 3;
      const color = random(4) ? STONE : STONE_LIGHT;
      put(x + 1, row * 4, 3, 3, color);
      put(x, row * 4 + 1, 5, 1, color);
    }
}

// Hush from outside: a foundry town in grey and blue.
const drawCobbles = (t: PlacedTile) => stamp(t, `cobbles${(t.x * 3 + t.y) % 4}`, paintCobbles);

const weedy = (key: string, color: string) => (t: PlacedTile) => {
  drawCobbles(t);
  stamp(t, key, put => {
    for (const [x, y] of [
      [3, 4],
      [10, 10],
    ]) {
      put(x, y, 1, 3, '#4f7a58');
      put(x + 2, y - 1, 1, 4, '#4f7a58');
      put(x + 1, y + 1, 1, 2, '#6f9a6c');
      put(x + 2, y - 2, 1, 1, color);
    }
  });
};

function paintFlags(put: Put, random: Random) {
  fill(put, '#d6cfbc');
  put(0, 7, 16, 1, '#b3ac9c');
  put(0, 15, 16, 1, '#b3ac9c');
  put(5 + random(2), 0, 1, 7, '#b3ac9c');
  put(11 + random(2), 8, 1, 7, '#b3ac9c');
}

function drawTownWall({ put, south }: PlacedTile) {
  fill(put, '#7688ac');
  put(0, 0, 16, 2, '#c8d4ee');
  put(0, 7, 16, 1, '#465478');
  put(0, 15, 16, 1, '#465478');
  put(7, 2, 1, 5, '#465478');
  put(2, 8, 1, 7, '#465478');
  put(12, 8, 1, 7, '#465478');
  put(9, 4, 1, 1, '#c8d4ee');
  if (isOneOf('Qo', south)) return;
  put(0, 13, 16, 2, '#465478');
  put(0, 15, 16, 1, INK);
}

function drawSlateRoof({ put, west, east }: PlacedTile) {
  fill(put, '#55638c');
  for (let row = 0; row < 4; row++) {
    put(0, row * 4 + 3, 16, 1, '#333c60');
    for (let i = 0; i < 4; i++) {
      const left = i * 4 + (row % 2) * 2;
      put(left % 16, row * 4, 1, 3, '#333c60');
      put((left + 1) % 16, row * 4, 2, 1, '#8090b8');
    }
  }
  put(0, 0, 16, 1, INK);
  put(0, 15, 16, 1, INK);
  if (west !== 'r') put(0, 0, 1, 16, INK);
  if (east !== 'r') put(15, 0, 1, 16, INK);
}

function drawTownHouse({ put, west, east }: PlacedTile) {
  fill(put, '#a9b4cc');
  put(0, 0, 16, 2, '#6a7698');
  put(0, 13, 16, 3, '#6a7698');
  put(0, 15, 16, 1, INK);
  put(3, 6, 4, 1, '#8c98b8');
  put(9, 10, 4, 1, '#8c98b8');
  if (!isOneOf('hwd', west)) put(0, 0, 1, 16, INK);
  if (!isOneOf('hwd', east)) put(15, 0, 1, 16, INK);
}

// Curtains drawn: light behind, no sound out.
function drawTownWindow(t: PlacedTile) {
  const { put } = t;
  drawTownHouse(t);
  put(3, 3, 10, 9, INK);
  put(4, 4, 8, 7, '#ffd880');
  put(4, 4, 3, 7, '#8e4a62');
  put(9, 4, 3, 7, '#8e4a62');
}

function drawTownDoor(t: PlacedTile) {
  const { put } = t;
  drawTownHouse(t);
  put(3, 2, 10, 14, INK);
  put(4, 3, 8, 13, '#6a4c44');
  put(7, 3, 1, 13, '#4a3030');
  // The knocker, wrapped in cloth.
  put(9, 8, 3, 3, '#f3f0ff');
}

// A bell caster with a finger to their lips.
function drawCaster(t: PlacedTile) {
  drawCobbles(t);
  stamp(t, 'caster', put => {
    put(2, 11, 12, 5, INK);
    put(3, 12, 10, 3, '#7688ac');
    put(3, 12, 10, 1, '#c8d4ee');
    put(4, 0, 8, 7, INK);
    put(5, 1, 6, 5, '#c8d4ee');
    put(5, 1, 6, 2, '#8090b8');
    put(6, 3, 1, 1, INK);
    put(9, 3, 1, 1, INK);
    put(3, 6, 10, 6, INK);
    put(4, 7, 8, 4, '#9aa8c8');
    put(7, 4, 2, 6, INK);
    put(7, 4, 1, 5, '#eef2ff');
    put(6, 8, 3, 2, '#eef2ff');
  });
}

export const TOWN_TILES: TilePainters = {
  '.': drawCobbles,
  ',': weedy('weeds', '#6f9a6c'),
  '*': weedy('blooms', '#e8a8c8'),
  ':': t => stamp(t, `flags${(t.x + t.y * 3) % 4}`, paintFlags),
  Q: drawTownWall,
  r: drawSlateRoof,
  h: drawTownHouse,
  w: drawTownWindow,
  d: drawTownDoor,
  n: drawCaster,
};
