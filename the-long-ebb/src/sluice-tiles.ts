import { missingStep } from './arms.ts';
import { beltWay } from './belts.ts';
import type { Put } from './canvas.ts';
import { drawFloor } from './indoor-tiles.ts';
import { INK } from './sprites.ts';
import { game } from './state.ts';
import { fill, type PlacedTile, stamp, type TilePainters } from './tile-kit.ts';
import type { Tile } from './tiles.ts';
import { SPIT_WARNING } from './works.ts';

const BRASS = '#d8a84c';
const BRASS_LIGHT = '#ffe09a';
const BRASS_DARK = '#8a6420';
const RUBBER = '#241a3c';
const CHEVRON = '#ffd02e';

const isWall = (tile: Tile) => tile === '#' || tile === undefined;

// Stone with pipes along the side that faces the room.
function drawWall({ put, colors, north, south, west, east, x, y }: PlacedTile) {
  if (isWall(south)) {
    fill(put, colors.top);
    put(2 + ((x * 5) % 9), 4, 3, 1, colors.wallShade);
    put(3 + ((y * 7) % 8), 11, 2, 1, colors.wallShade);
    // A stone lip towards whatever is not wall.
    if (!isWall(north)) put(0, 0, 16, 3, colors.edge);
    if (!isWall(west)) put(0, 0, 3, 16, colors.edge);
    if (!isWall(east)) put(13, 0, 3, 16, colors.edge);
    return;
  }
  fill(put, colors.wall);
  put(0, 0, 16, 1, colors.edge);
  put(0, 7, 16, 1, colors.wallShade);
  put((x * 7) % 12, 1, 1, 6, colors.wallShade);
  put(0, 9, 16, 4, INK);
  put(0, 10, 16, 2, BRASS);
  put(0, 10, 16, 1, BRASS_LIGHT);
  if (x % 3 === 0) {
    put(5, 8, 4, 6, INK);
    put(6, 9, 2, 4, BRASS_DARK);
  }
  put(0, 15, 16, 1, INK);
}

// Arrows that move the way the belt carries. Drawn for a belt to the right, and turned.
function drawBelt(t: PlacedTile) {
  const [dx, dy] = beltWay(t.tile) ?? [1, 0];
  const put: Put = (x, y, w, h, color) => {
    if (dx > 0) t.put(x, y, w, h, color);
    else if (dx < 0) t.put(16 - x - w, y, w, h, color);
    else if (dy > 0) t.put(y, x, h, w, color);
    else t.put(y, 16 - x - w, h, w, color);
  };
  fill(put, RUBBER);
  put(0, 0, 16, 2, BRASS);
  put(0, 14, 16, 2, BRASS);
  put(0, 2, 16, 1, INK);
  put(0, 13, 16, 1, INK);
  const shift = Math.floor(game.tick * 0.6) % 8;
  for (const start of [-8, 0, 8])
    for (let i = 0; i < 5; i++)
      for (const y of [7 - i, 8 + i]) {
        const x = start + shift + 5 - i;
        const from = Math.max(0, x);
        const to = Math.min(16, x + 2);
        if (to > from) put(from, y, to - from, 1, CHEVRON);
      }
}

function drawPost(t: PlacedTile) {
  drawFloor(t);
  stamp(t, 'post', put => {
    put(3, 2, 10, 13, INK);
    put(4, 6, 8, 8, BRASS_DARK);
    put(5, 6, 3, 8, BRASS);
    put(3, 2, 10, 5, INK);
    put(4, 3, 8, 3, BRASS);
    put(5, 3, 4, 1, BRASS_LIGHT);
  });
}

// A stone head. Its mouth points the way it spits, and glows before it does.
function drawSpitter(t: PlacedTile) {
  const { put, colors } = t;
  drawFloor(t);
  put(1, 1, 14, 14, INK);
  put(2, 2, 12, 12, colors.edge);
  put(3, 3, 10, 10, colors.wall);
  const [dx, dy] = missingStep();
  put(8 + dx * 5 - 4, 8 + dy * 5 - 4, 8, 8, INK);
  const loads = game.works.spit < SPIT_WARNING;
  const size = loads ? 6 : 4;
  const color = loads && game.tick % 6 < 3 ? '#fff' : '#5ac8fa';
  put(8 + dx * 5 - size / 2, 8 + dy * 5 - size / 2, size, size, color);
  // Two eyes, away from the mouth.
  for (const side of [-3, 3]) {
    put(7 - dx * 2 + (dy ? side : 0), 7 - dy * 2 + (dx ? side : 0), 2, 2, '#ffe45c');
  }
}

function drawShutter(t: PlacedTile) {
  const { put } = t;
  drawFloor(t);
  if (t.open) {
    for (let i = 0; i < 4; i++) put(i * 4 + 1, 13, 2, 2, BRASS_DARK);
    return;
  }
  fill(put, INK);
  for (let i = 0; i < 4; i++) {
    put(i * 4 + 1, 0, 2, 16, BRASS);
    put(i * 4 + 1, 0, 1, 16, BRASS_LIGHT);
  }
  put(0, 2, 16, 2, BRASS_DARK);
  put(0, 11, 16, 2, BRASS_DARK);
}

// Iron, raised and rimmed in red until something heavy sits on it.
function drawPlate(t: PlacedTile) {
  const { put, open } = t;
  drawFloor(t);
  put(1, 1, 14, 14, INK);
  put(2, 2, 12, 12, open ? '#5fd08a' : '#ea4b35');
  put(4, open ? 4 : 3, 8, open ? 8 : 9, '#9aa6b8');
  put(4, open ? 4 : 3, 8, 1, '#e6ecff');
  for (const x of [5, 10]) for (const y of [5, 9]) put(x, y, 1, 1, INK);
}

// A lever that lies the way the belts currently run: green as built, red turned round.
function drawSwitch(t: PlacedTile) {
  const { put } = t;
  drawFloor(t);
  const flipped = game.works.flipped;
  put(2, 5, 12, 10, INK);
  put(3, 6, 10, 8, BRASS);
  put(3, 6, 10, 1, BRASS_LIGHT);
  put(4, 10, 8, 2, INK);
  const knob = flipped ? 10 : 2;
  put(flipped ? 8 : 6, 6, 2, 5, INK);
  put(flipped ? 9 : 5, 4, 2, 4, INK);
  put(knob, 1, 5, 5, INK);
  put(knob + 1, 2, 3, 3, flipped ? '#ff5a48' : '#8dff6a');
}

// Steps going down into the dark.
function drawStair(t: PlacedTile) {
  const { put } = t;
  drawFloor(t);
  put(0, 0, 16, 16, BRASS);
  put(1, 1, 14, 14, INK);
  for (let i = 0; i < 4; i++) {
    put(2 + i, 2 + i * 3, 12 - i * 2, 2, ['#c8dcd4', '#96b0a8', '#688480', '#425c5c'][i]);
  }
  if (game.tick % 40 < 20) put(7, 14, 2, 1, CHEVRON);
}

export const SLUICE_TILES: TilePainters = {
  '#': drawWall,
  n: drawPost,
  N: drawSpitter,
  C: drawShutter,
  _: drawPlate,
  '%': drawSwitch,
  l: drawSwitch,
  G: drawStair,
  '<': drawBelt,
  '^': drawBelt,
  '>': drawBelt,
  v: drawBelt,
};
