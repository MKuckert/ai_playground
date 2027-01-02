import { ctx, type Put } from './canvas.ts';
import { ROOM_COLS } from './grid.ts';
import { INK, SPRITES, type SpriteName } from './sprites.ts';
import {
  COLORS,
  fill,
  type Paint,
  type PlacedTile,
  paintMud,
  type Random,
  stamp,
  type TilePainters,
} from './tile-kit.ts';
import { isOneOf, type Tile } from './tiles.ts';
import { paintCobbles } from './town-tiles.ts';
import type { Rect } from './types.ts';
import type { Theme } from './world.ts';

const isGrassy = (tile: Tile) => isOneOf('.,*bTfX', tile);
const isCliff = (tile: Tile) => isOneOf('RBDQg', tile);
const isHouse = (tile: Tile) => isOneOf('hwd', tile);

const ROOFS = {
  red: { face: '#ea5a48', light: '#ff947c', dark: '#a8304a' },
  blue: { face: '#3f86d8', light: '#8cc4ff', dark: '#28509c' },
};

const CRACK: Rect[] = [
  [7, 3, 1, 4],
  [6, 6, 1, 3],
  [8, 7, 3, 1],
  [10, 8, 1, 3],
  [5, 9, 1, 3],
  [7, 9, 1, 3],
];

interface Green {
  grass: string;
  shade: string;
  dark: string;
  petals: [string, string];
}

const MEADOW: Green = {
  grass: COLORS.grass,
  shade: COLORS.grassShade,
  dark: COLORS.grassDark,
  petals: ['#ff6a7a', '#fff'],
};

// Under the sea wall the grass is grey with salt; out on the moor it is brown, with heather.
const GREENS: Partial<Record<Theme, Green>> = {
  wall: { grass: '#9fbf8c', shade: '#82a478', dark: '#527860', petals: ['#fff', '#cfe0ff'] },
  moor: { grass: '#b9b56a', shade: '#98974e', dark: '#68703c', petals: ['#b0589c', '#d888c0'] },
};

const greenOf = (theme: Theme) => GREENS[theme] ?? MEADOW;

const paintGrass = (green: Green) => (put: Put) => {
  fill(put, green.grass);
  for (const [x, y] of [
    [2, 3],
    [10, 6],
    [5, 12],
    [13, 13],
  ]) {
    put(x, y, 1, 2, green.shade);
    put(x + 2, y, 1, 2, green.shade);
    put(x + 1, y + 1, 1, 1, green.shade);
  }
};

const paintTufts = (green: Green) => (put: Put) => {
  paintGrass(green)(put);
  for (const [x, y] of [
    [3, 5],
    [9, 9],
  ]) {
    put(x, y, 1, 4, green.dark);
    put(x + 2, y - 1, 1, 5, green.dark);
    put(x + 4, y, 1, 4, green.dark);
    put(x + 1, y + 2, 3, 2, green.shade);
  }
};

const paintFlowers = (green: Green) => (put: Put) => {
  paintGrass(green)(put);
  for (const { x, y, petals } of [
    { x: 2, y: 2, petals: green.petals[0] },
    { x: 9, y: 8, petals: green.petals[1] },
  ]) {
    put(x + 1, y, 2, 4, petals);
    put(x, y + 1, 4, 2, petals);
    put(x + 1, y + 1, 2, 2, '#ffd02e');
    put(x + 1, y + 4, 1, 2, green.dark);
  }
};

function paintPath(put: Put, random: Random) {
  fill(put, COLORS.path);
  for (let i = 0; i < 7; i++) put(random(15), random(15), 2, 1, COLORS.pathShade);
}

function paintSand(put: Put, random: Random) {
  fill(put, COLORS.sand);
  for (let i = 0; i < 6; i++) put(random(15), random(15), 1 + random(2), 1, COLORS.sandShade);
}

function paintBoulder(put: Put) {
  put(2, 2, 12, 13, INK);
  put(1, 5, 14, 8, INK);
  put(3, 3, 10, 11, COLORS.rockShade);
  put(2, 6, 12, 6, COLORS.rockShade);
  put(3, 4, 7, 5, COLORS.rock);
  put(4, 4, 4, 2, COLORS.rockLight);
  put(8, 5, 1, 4, INK);
  put(9, 8, 2, 1, INK);
  put(6, 8, 1, 4, INK);
}

function paintSign(put: Put) {
  put(6, 9, 4, 6, INK);
  put(7, 9, 2, 5, '#8a5638');
  put(1, 2, 14, 9, INK);
  put(2, 3, 12, 7, '#d8985c');
  put(2, 3, 12, 1, '#ffd49c');
  put(4, 5, 8, 1, '#6a3c34');
  put(4, 7, 6, 1, '#6a3c34');
}

function paintLamp(put: Put) {
  put(5, 3, 6, 12, INK);
  put(6, 4, 4, 5, '#ffe45c');
  put(7, 5, 2, 2, '#fff');
  put(6, 10, 4, 4, '#8c98cc');
  put(4, 14, 8, 2, INK);
}

function drawGround(t: PlacedTile) {
  if (t.theme === 'town') return stamp(t, 'cobbles', paintCobbles);
  const sandy = t.west === 's' || t.east === 's' || t.tile === 'P';
  if (sandy) stamp(t, 'sand', paintSand);
  else onGreen(t, 'grass', paintGrass);
}

const onGreen = (t: PlacedTile, key: string, paint: (green: Green) => Paint) =>
  stamp(t, key + t.theme, paint(greenOf(t.theme)));

const onGround = (key: string, paint: Paint) => (t: PlacedTile) => {
  drawGround(t);
  stamp(t, key, paint);
};

const plant = (sprite: SpriteName) => (t: PlacedTile) => {
  drawGround(t);
  ctx.drawImage(SPRITES[sprite].normal, t.left, t.top);
};

function drawWithGrassyEdges(t: PlacedTile, key: string, paint: Paint, meetsGrass: (tile: Tile) => boolean) {
  const { put } = t;
  const { grass, shade } = greenOf(t.theme);
  stamp(t, key + ((t.x * 3 + t.y) % 3), paint);
  if (meetsGrass(t.north)) {
    put(0, 0, 16, 2, grass);
    for (let i = 0; i < 16; i += 4) put(i, 2, 2, 1, shade);
  }
  if (meetsGrass(t.south)) {
    put(0, 14, 16, 2, grass);
    for (let i = 1; i < 16; i += 4) put(i, 13, 2, 1, shade);
  }
  if (meetsGrass(t.west)) {
    put(0, 0, 2, 16, grass);
    for (let i = 0; i < 16; i += 4) put(2, i, 1, 2, shade);
  }
  if (meetsGrass(t.east)) {
    put(14, 0, 2, 16, grass);
    for (let i = 1; i < 16; i += 4) put(13, i, 1, 2, shade);
  }
}

function drawTowerWall({ put, north }: PlacedTile) {
  fill(put, '#8c98cc');
  put(0, 0, 16, 1, '#dce6ff');
  put(0, 7, 16, 1, '#4c4a88');
  put(0, 15, 16, 1, '#4c4a88');
  put(7, 1, 1, 6, '#4c4a88');
  put(3, 8, 1, 7, '#4c4a88');
  put(12, 8, 1, 7, '#4c4a88');
  if (north !== 'R') return;
  put(0, 0, 16, 3, '#eea82a');
  put(0, 3, 16, 1, INK);
}

function drawCliffFace(t: PlacedTile) {
  const odd = t.x % 2;
  stamp(t, `face${odd}`, put => {
    fill(put, COLORS.rockShade);
    put(0, 0, 16, 3, COLORS.rockLight);
    put(0, 3, 16, 1, COLORS.rock);
    for (let i = 0; i < 4; i++) {
      put(i * 4 + odd, 4, 2, 9 - (i % 2) * 3, COLORS.rock);
      put(i * 4 + 3, 5, 1, 9, COLORS.rockDark);
    }
    put(0, 14, 16, 2, COLORS.rockDark);
  });
}

function drawCliffTop(t: PlacedTile) {
  const { put } = t;
  stamp(t, `top${(t.x + t.y * 3) % 4}`, (paint, random) => {
    fill(paint, COLORS.rock);
    for (let i = 0; i < 5; i++) {
      const x = random(13);
      const y = random(13);
      paint(x, y, 3, 1, COLORS.rockShade);
      paint(x, y - 1, 2, 1, COLORS.rockLight);
    }
  });
  if (!isCliff(t.west)) put(0, 0, 2, 16, COLORS.rockLight);
  if (!isCliff(t.east)) {
    put(14, 0, 1, 16, COLORS.rockShade);
    put(15, 0, 1, 16, COLORS.rockDark);
  }
  if (!isCliff(t.north)) put(0, 0, 16, 2, COLORS.rockLight);
}

function drawCliff(t: PlacedTile) {
  if (isCliff(t.south)) drawCliffTop(t);
  else drawCliffFace(t);
}

function drawCrackedCliff(t: PlacedTile) {
  drawCliffFace(t);
  for (const line of CRACK) t.put(...line, INK);
}

function drawCaveDoor(t: PlacedTile) {
  const { put } = t;
  if (t.west === 'Q' || t.east === 'Q') drawTowerWall(t);
  else drawCliffFace(t);
  put(2, 3, 12, 13, INK);
  put(3, 2, 10, 1, INK);
  put(4, 4, 8, 12, COLORS.pit);
  put(3, 14, 10, 2, COLORS.rockShade);
}

// Two halves of one great gate, each with its frame on the outer side.
function drawSeaGate(t: PlacedTile) {
  const { put, east } = t;
  const left = east === t.tile;
  drawTowerWall(t);
  const x = left ? 3 : 0;
  put(x, 1, 13, 15, INK);
  put(left ? x + 1 : x, 2, 12, 14, '#5a6488');
  for (const plank of [4, 8]) put(x + plank, 2, 1, 14, '#3c4468');
  for (const band of [4, 11]) {
    put(x, band, 13, 3, '#2c3050');
    for (let rivet = 2; rivet < 12; rivet += 4) put(x + rivet, band + 1, 1, 1, '#dce6ff');
  }
  put(left ? 15 : 0, 1, 1, 15, INK);
}

function drawRoof({ put, x, west, east }: PlacedTile) {
  const { face, light, dark } = x % ROOM_COLS < ROOM_COLS / 2 ? ROOFS.red : ROOFS.blue;
  fill(put, face);
  for (let row = 0; row < 4; row++) {
    put(0, row * 4 + 3, 16, 1, dark);
    for (let i = 0; i < 4; i++) {
      const left = i * 4 + (row % 2) * 2;
      put(left % 16, row * 4, 1, 3, dark);
      put((left + 1) % 16, row * 4, 2, 1, light);
    }
  }
  put(0, 0, 16, 1, INK);
  if (west !== 'r') put(0, 0, 1, 16, INK);
  if (east !== 'r') put(15, 0, 1, 16, INK);
  put(0, 15, 16, 1, INK);
}

function drawHouseWall({ put, west, east }: PlacedTile) {
  fill(put, '#fbeecb');
  put(0, 0, 16, 2, '#b89a88');
  put(0, 13, 16, 3, '#b89a88');
  put(0, 15, 16, 1, INK);
  put(4, 6, 3, 1, '#e0c8a4');
  put(10, 10, 3, 1, '#e0c8a4');
  if (!isHouse(west)) put(0, 0, 1, 16, INK);
  if (!isHouse(east)) put(15, 0, 1, 16, INK);
}

function drawWindow(t: PlacedTile) {
  const { put } = t;
  drawHouseWall(t);
  put(4, 4, 8, 7, INK);
  put(5, 5, 6, 5, '#7cd0fa');
  put(8, 5, 1, 5, INK);
  put(5, 5, 2, 1, '#fff');
}

function drawHouseDoor(t: PlacedTile) {
  const { put } = t;
  drawHouseWall(t);
  put(3, 2, 10, 14, INK);
  put(4, 3, 8, 13, '#5a2c34');
  put(5, 4, 6, 12, '#1c1028');
}

// The sea wall: great dark blocks, green at the foot.
function drawSeaWall({ put, x, south }: PlacedTile) {
  fill(put, '#66749a');
  put(0, 0, 16, 2, '#aab8da');
  put(0, 8, 16, 1, '#3c486c');
  put(0, 15, 16, 1, '#3c486c');
  put((x * 5) % 13, 2, 1, 6, '#3c486c');
  put((x * 5 + 7) % 14, 9, 1, 6, '#3c486c');
  if (isOneOf('QDg', south)) return;
  put(0, 12, 16, 3, '#4f7a58');
  put((x * 3) % 10, 10, 3, 2, '#4f7a58');
  put(0, 15, 16, 1, INK);
}

// Sealed, but for the gap in the middle, where something warm comes through.
function drawSealedDoor(t: PlacedTile) {
  drawSeaGate(t);
  t.put(t.east === 'D' ? 15 : 0, 3, 1, 12, t.frame ? '#ffb46a' : '#c8704a');
}

export const SEA_WALL_TILES: TilePainters = { Q: drawSeaWall, D: drawSealedDoor };

export const FOUNDRY_TILES: TilePainters = { D: drawSeaGate };

// A single rock out on the sea floor, where a cliff would look like a lost wall.
function drawRock(t: PlacedTile) {
  if ([t.north, t.south, t.west, t.east].some(isCliff)) return drawCliff(t);
  stamp(t, 'flat0', paintMud);
  stamp(t, 'boulder', paintBoulder);
}

export const SEABED_TILES: TilePainters = { R: drawRock };

export const ISLAND_TILES: TilePainters = {
  '.': t => onGreen(t, 'grass', paintGrass),
  ',': t => onGreen(t, 'tuft', paintTufts),
  '*': t => onGreen(t, 'flower', paintFlowers),
  ':': t => drawWithGrassyEdges(t, 'path', paintPath, (tile: Tile) => isGrassy(tile) || tile === 'S'),
  s: t => drawWithGrassyEdges(t, 'sand', paintSand, isGrassy),
  T: plant('tree'),
  P: plant('palm'),
  b: plant('bush'),
  R: drawCliff,
  B: drawCrackedCliff,
  D: drawCaveDoor,
  Q: drawTowerWall,
  g: drawSeaGate,
  X: onGround('boulder', paintBoulder),
  S: onGround('sign', paintSign),
  f: onGround('lamp', paintLamp),
  r: drawRoof,
  h: drawHouseWall,
  w: drawWindow,
  d: drawHouseDoor,
};
