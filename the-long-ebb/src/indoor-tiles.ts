import type { Put } from './canvas.ts';
import { ROOM_COLS, ROOM_ROWS } from './grid.ts';
import { INK } from './sprites.ts';
import { fill, type PlacedTile, stamp, type TilePainters } from './tile-kit.ts';
import type { Tile } from './tiles.ts';

const SMALL_LOCK = { face: '#c9783c', light: '#f4b070' };
const GREAT_LOCK = { face: '#c83848', light: '#ff7c80' };

const isWall = (tile: Tile) => tile === '#' || tile === 'X' || tile === undefined;

export function drawFloor(t: PlacedTile) {
  const { theme, colors } = t;
  const odd = (t.x + t.y) % 2;
  stamp(t, `${theme}fl${odd}`, put => {
    fill(put, colors.floor);
    if (theme === 'house') {
      put(0, 7, 16, 1, colors.floorShade);
      put(0, 15, 16, 1, colors.floorShade);
      put(odd ? 4 : 11, 0, 1, 7, colors.floorShade);
      put(odd ? 12 : 3, 8, 1, 7, colors.floorShade);
    } else if (theme === 'hush') {
      // Felt, stitched together in squares.
      for (let i = 1; i < 16; i += 3) {
        put(i, 15, 2, 1, colors.floorShade);
        put(15, i, 1, 2, colors.floorShade);
      }
      put(odd ? 4 : 9, 5, 2, 1, colors.floorShade);
      put(odd ? 11 : 3, 10, 1, 1, colors.floorShade);
    } else if (theme === 'cave') {
      put(3, 4, 3, 1, colors.floorShade);
      put(10, 11, 2, 1, colors.floorShade);
      put(12, 3, 1, 1, colors.floorShade);
    } else {
      put(0, 15, 16, 1, colors.floorShade);
      put(15, 0, 1, 16, colors.floorShade);
      put(1, 1, 2, 1, '#ffffff55');
      put(1, 1, 1, 2, '#ffffff55');
      if (odd) put(6, 6, 3, 3, colors.floorShade);
    }
  });
}

function drawWall(t: PlacedTile) {
  const facesRoom = !isWall(t.south) && t.y % ROOM_ROWS !== ROOM_ROWS - 1;
  if (facesRoom) drawWallFace(t);
  else drawWallTop(t);
}

function drawWallFace({ put, colors, theme, x }: PlacedTile) {
  fill(put, colors.wall);
  put(0, 0, 16, 2, colors.edge);
  if (theme === 'hush') {
    // Curtains on a brass rod, so that no wall gives an echo.
    for (let i = 1; i < 16; i += 5) {
      put(i, 2, 2, 12, colors.wallShade);
      put(i + 2, 3, 1, 10, '#b06880');
    }
    put(0, 14, 16, 1, colors.wallShade);
    put(0, 15, 16, 1, INK);
    return;
  }
  if (theme === 'house') {
    put(0, 12, 16, 4, colors.wallShade);
    put(0, 15, 16, 1, INK);
    put(4, 5, 1, 4, colors.wallShade);
    put(12, 5, 1, 4, colors.wallShade);
    return;
  }
  put(0, 8, 16, 1, colors.wallShade);
  put(0, 14, 16, 2, INK);
  put(5, 2, 1, 6, colors.wallShade);
  put(13, 2, 1, 6, colors.wallShade);
  put(1, 9, 1, 5, colors.wallShade);
  put(9, 9, 1, 5, colors.wallShade);
  put(6, 3, 5, 1, colors.edge);
  if (theme === 'hollow' && x % 3 === 0) {
    put(3, 2, 2, 7, '#7fd060');
    put(5, 2, 2, 4, '#7fd060');
    put(4, 9, 1, 2, '#7fd060');
  }
}

function drawWallTop({ put, colors, x, y, north, west, east }: PlacedTile) {
  fill(put, colors.top);
  if (y % ROOM_ROWS === ROOM_ROWS - 1 && north !== '#') {
    put(0, 0, 16, 3, colors.wallShade);
    put(0, 3, 16, 1, colors.edge);
  }
  if (x % ROOM_COLS === ROOM_COLS - 1 && !isWall(west)) {
    put(0, 0, 3, 16, colors.wallShade);
    put(3, 0, 1, 16, colors.edge);
  }
  if (x % ROOM_COLS === 0 && !isWall(east)) {
    put(13, 0, 3, 16, colors.wallShade);
    put(12, 0, 1, 16, colors.edge);
  }
  put(5, 5, 2, 2, colors.wallShade);
  put(11, 11, 2, 2, colors.wallShade);
}

function drawCrackedWall(t: PlacedTile) {
  const { put, colors } = t;
  drawWall(t);
  put(4, 2, 1, 5, INK);
  put(5, 6, 4, 1, INK);
  put(8, 7, 1, 5, INK);
  put(9, 11, 4, 1, INK);
  put(11, 4, 1, 4, INK);
  put(5, 11, 2, 1, INK);
  put(5, 2, 1, 4, colors.edge);
}

// A bell with cloth stuffed into its mouth.
function paintStuffedBell(put: Put) {
  put(6, 1, 4, 3, INK);
  put(4, 3, 8, 2, INK);
  put(3, 5, 10, 6, INK);
  put(1, 11, 14, 3, INK);
  put(5, 4, 6, 1, '#e0a040');
  put(4, 5, 8, 6, '#e0a040');
  put(2, 12, 12, 1, '#c07c28');
  put(5, 5, 2, 5, '#ffd880');
  put(4, 13, 8, 3, INK);
  put(5, 13, 6, 2, '#f3f0ff');
  put(6, 15, 2, 1, '#f3f0ff');
  put(8, 13, 1, 2, '#8c98cc');
}

function drawStatue(t: PlacedTile) {
  const { theme, colors } = t;
  drawFloor(t);
  if (theme === 'hush') return stamp(t, 'stuffed', paintStuffedBell);
  stamp(t, `statue${theme}`, put => {
    put(2, 1, 12, 15, INK);
    put(3, 2, 10, 9, colors.wall);
    put(4, 2, 8, 2, colors.edge);
    put(4, 5, 3, 3, INK);
    put(9, 5, 3, 3, INK);
    put(5, 6, 1, 1, '#ffe45c');
    put(10, 6, 1, 1, '#ffe45c');
    put(6, 9, 4, 1, INK);
    put(3, 12, 10, 3, colors.wallShade);
    put(3, 12, 10, 1, colors.edge);
  });
}

const lockedDoor =
  ({ face, light }: typeof SMALL_LOCK) =>
  (t: PlacedTile) => {
    const { put } = t;
    if (t.open) return drawFloor(t);
    fill(put, INK);
    put(1, 1, 14, 14, face);
    put(1, 1, 14, 2, light);
    put(1, 8, 14, 1, INK);
    put(4, 4, 8, 8, INK);
    put(5, 5, 6, 6, '#ffd02e');
    put(7, 6, 2, 2, INK);
    put(7, 8, 1, 2, INK);
  };

function drawShutter(t: PlacedTile) {
  const { put } = t;
  if (t.open) return drawFloor(t);
  fill(put, INK);
  for (let i = 0; i < 4; i++) {
    put(i * 4 + 1, 1, 2, 14, '#c0ccf0');
    put(i * 4 + 2, 1, 1, 14, '#7884b8');
  }
  put(0, 5, 16, 1, INK);
  put(0, 10, 16, 1, INK);
}

function drawPlate(t: PlacedTile) {
  const { put } = t;
  drawFloor(t);
  put(2, 2, 12, 12, INK);
  put(3, 3, 10, 10, t.open ? '#c86a28' : '#ff9c3c');
  if (t.open) return;
  put(3, 3, 10, 2, '#ffd49c');
  put(6, 7, 4, 3, '#c83848');
}

function drawExit(t: PlacedTile) {
  drawFloor(t);
  t.put(0, 4, 16, 12, '#fff6c8');
  t.put(0, 2, 16, 2, '#ffffff88');
}

function drawShelf({ put }: PlacedTile) {
  fill(put, INK);
  put(1, 1, 14, 14, '#a5683a');
  put(2, 2, 12, 5, '#4a2433');
  put(2, 9, 12, 5, '#4a2433');
  put(3, 3, 2, 4, '#ea5a48');
  put(5, 3, 2, 4, '#3fb6a8');
  put(8, 4, 2, 3, '#ffd02e');
  put(10, 3, 3, 4, '#5aa8f0');
  put(3, 11, 4, 3, '#f0dca8');
  put(9, 10, 3, 4, '#e8628a');
}

function drawTable(t: PlacedTile) {
  const { put } = t;
  const left = t.west === 't' ? 0 : 1;
  drawFloor(t);
  put(0, 2, 16, 12, INK);
  put(left, 3, 15, 7, '#d8985c');
  put(left, 3, 15, 1, '#ffd49c');
  put(1, 11, 14, 2, '#8a5638');
}

function drawBed(t: PlacedTile) {
  const { put } = t;
  const isHead = t.south === 'e';
  drawFloor(t);
  put(1, isHead ? 1 : 0, 14, 15, INK);
  put(2, isHead ? 2 : 0, 12, 14, '#3f86d8');
  if (isHead) {
    put(2, 2, 12, 7, '#fff');
    put(3, 3, 10, 4, '#dce6ff');
  } else {
    put(2, 3, 12, 2, '#8cc4ff');
    put(2, 9, 12, 2, '#8cc4ff');
  }
}

function drawRug(t: PlacedTile) {
  const { put } = t;
  drawFloor(t);
  fill(put, '#c83848');
  if (t.north !== 'u') put(0, 1, 16, 1, '#ffd02e');
  if (t.south !== 'u') put(0, 14, 16, 1, '#ffd02e');
  put(6, 6, 4, 4, '#ff947c');
}

function drawAnvil(t: PlacedTile) {
  drawFloor(t);
  stamp(t, 'anvil', put => {
    put(1, 3, 14, 6, INK);
    put(2, 4, 12, 3, '#9aa6b8');
    put(2, 4, 12, 1, '#e6ecff');
    put(1, 4, 3, 2, '#9aa6b8');
    put(5, 8, 6, 5, INK);
    put(6, 8, 4, 4, '#6670a4');
    put(3, 12, 10, 4, INK);
    put(4, 13, 8, 2, '#8a5638');
  });
}

// The forge, with its fire.
function drawForge({ put, frame }: PlacedTile) {
  fill(put, INK);
  put(1, 1, 14, 14, '#8e4a62');
  for (const y of [4, 11]) put(1, y, 14, 1, '#63304a');
  put(3, 5, 10, 10, INK);
  put(4, 11, 8, 3, '#ef3b4a');
  put(5, 9 - (frame % 2), 3, 4 + (frame % 2), '#ff9c3c');
  put(9, 8 + (frame % 2), 2, 5 - (frame % 2), '#ff9c3c');
  put(6, 11, 2, 2, '#ffd02e');
}

export const INDOOR_TILES: TilePainters = {
  a: drawAnvil,
  F: drawForge,
  '#': drawWall,
  X: drawCrackedWall,
  n: drawStatue,
  K: lockedDoor(SMALL_LOCK),
  Z: lockedDoor(GREAT_LOCK),
  C: drawShutter,
  _: drawPlate,
  E: drawExit,
  q: drawShelf,
  t: drawTable,
  e: drawBed,
  u: drawRug,
};
