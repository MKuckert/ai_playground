import type { Put } from './canvas.ts';
import { ROOM_COLS, ROOM_ROWS } from './grid.ts';
import { drawFloor, INDOOR_TILES } from './indoor-tiles.ts';
import { FOUNDRY_TILES, ISLAND_TILES, SEA_WALL_TILES, SEABED_TILES } from './island-tiles.ts';
import { SLUICE_TILES } from './sluice-tiles.ts';
import { INK } from './sprites.ts';
import {
  brushAt,
  COLORS,
  fill,
  type PlacedTile,
  paintMud,
  stamp,
  type ThemeColors,
  type TilePainters,
  type TileToDraw,
} from './tile-kit.ts';
import { isOneOf, type Tile } from './tiles.ts';
import { TOWN_TILES } from './town-tiles.ts';
import type { Theme } from './world.ts';

// Each row of a puddle: from where, and how wide.
const PUDDLES: [x: number, y: number, w: number][][] = [
  [
    [5, 9, 5],
    [3, 10, 10],
    [2, 11, 11],
    [6, 12, 6],
  ],
  [
    [8, 3, 4],
    [5, 4, 9],
    [4, 5, 8],
  ],
  [
    [2, 6, 3],
    [1, 7, 7],
    [3, 8, 9],
    [7, 9, 4],
  ],
];

const NO_COLORS = { floor: '', floorShade: '', top: '', wall: '', wallShade: '', edge: '' };

const TILESETS: Partial<Record<Theme, TilePainters[]>> = {
  over: [ISLAND_TILES],
  wall: [SEA_WALL_TILES, ISLAND_TILES],
  moor: [FOUNDRY_TILES, ISLAND_TILES],
  seabed: [SEABED_TILES, ISLAND_TILES],
  town: [TOWN_TILES, ISLAND_TILES],
  sluice: [SLUICE_TILES],
};

export type Roof = () => void;

const THEMES: Record<Theme, ThemeColors> = {
  over: { ...NO_COLORS, wall: '#8c98cc', wallShade: '#4c4a88', edge: '#dce6ff' },
  wall: { ...NO_COLORS, wall: '#66749a', wallShade: '#3c486c', edge: '#aab8da' },
  moor: { ...NO_COLORS, wall: '#8c98cc', wallShade: '#4c4a88', edge: '#dce6ff' },
  seabed: { ...NO_COLORS, wall: '#8c98cc', wallShade: '#4c4a88', edge: '#dce6ff' },
  town: { ...NO_COLORS, wall: '#7688ac', wallShade: '#465478', edge: '#c8d4ee' },
  hush: {
    floor: '#a3a68c',
    floorShade: '#8a8d76',
    top: '#33233c',
    wall: '#8e4a62',
    wallShade: '#63304a',
    edge: '#d8a05c',
  },
  house: {
    floor: '#e0a868',
    floorShade: '#c48a50',
    top: '#5a3448',
    wall: '#f0dca8',
    wallShade: '#b8885c',
    edge: '#7a4a48',
  },
  cave: {
    floor: '#c49a78',
    floorShade: '#a87e64',
    top: '#3a2540',
    wall: '#8a5f58',
    wallShade: '#5f3f4c',
    edge: '#e0bc94',
  },
  hollow: {
    floor: '#a8c88a',
    floorShade: '#86ac74',
    top: '#143a3a',
    wall: '#3f8a68',
    wallShade: '#266050',
    edge: '#b8e898',
  },
  sluice: {
    floor: '#7f9a8e',
    floorShade: '#6a857c',
    top: '#22363a',
    wall: '#47645e',
    wallShade: '#2c4442',
    edge: '#a8c8b8',
  },
  belfry: {
    floor: '#a4b4e0',
    floorShade: '#8494cc',
    top: '#221c50',
    wall: '#5a58ac',
    wallShade: '#3c3a80',
    edge: '#b8c8ff',
  },
};

// Gives back the roof of a low hole, to be painted later.
export function drawTile(placed: TileToDraw): Roof | undefined {
  const { tile, x, y, at, left, top, tide, map } = placed;
  const theme = map.themes?.[`${Math.floor(x / ROOM_COLS)},${Math.floor(y / ROOM_ROWS)}`] ?? map.theme;
  const t: PlacedTile = {
    ...placed,
    theme,
    colors: THEMES[theme],
    put: brushAt(left, top),
    north: at(x, y - 1),
    south: at(x, y + 1),
    west: at(x - 1, y),
    east: at(x + 1, y),
  };
  if (tile === 'o') return drawLowHole(t);
  // Under the wreck and its door lies the sea floor; the ship is painted over it.
  if (tile === 'k' || (tile === 'D' && theme === 'seabed')) t.tile = '~';
  if (isWet(t.tile, tide)) drawWater(t);
  else if (t.tile === '~') drawFlats(t);
  else if (tile === 'O') drawPit(t);
  else tilePainter(t)(t);
}

const tilePainter = ({ tile, theme }: PlacedTile) =>
  TILESETS[theme]?.find(set => set[tile])?.[tile] ?? INDOOR_TILES[tile] ?? drawFloor;

// A gap at the foot of a wall: the passage is painted now, the wall above it over whoever is in it.
function drawLowHole({ put, colors, north, south }: PlacedTile): Roof {
  const { wall, wallShade, edge } = colors;
  const crossesSideways = isOneOf('#XQRo', north) && isOneOf('#XQRo', south);
  fill(put, '#54495e');
  if (crossesSideways) {
    put(0, 12, 16, 4, wall);
    put(0, 12, 16, 1, edge);
    put(0, 15, 16, 1, INK);
  } else {
    put(0, 0, 3, 16, wall);
    put(13, 0, 3, 16, wall);
    put(3, 0, 1, 16, INK);
    put(12, 0, 1, 16, INK);
  }
  return () => {
    // Across a wall that runs up and down, the roof reaches higher, so that no hat sticks out over it.
    const top = crossesSideways ? -4 : 0;
    put(0, top, 16, 9 - top, wall);
    if (!crossesSideways) put(0, 0, 16, 2, edge);
    put(0, 7, 16, 1, wallShade);
    put(0, 8, 16, 1, INK);
    // Teeth of the arch.
    for (const x of [0, 13]) put(x, 9, 3, 2, wallShade);
    if (crossesSideways) put(7, 2, 1, 5, wallShade);
    else for (const x of [4, 11]) put(x, 2, 1, 5, wallShade);
  };
}

const isWet = (tile: Tile, tide: number) =>
  tile === 'W' || tile === '=' || tile === 'i' || (tile === '~' && !!tide);

function paintShallows(put: Put, frame: number) {
  fill(put, COLORS.water);
  for (const [x, y] of [
    [1, 3],
    [9, 7],
    [3, 12],
  ]) {
    put((x + frame * 3) % 13, y, 3, 1, COLORS.ripple);
    put((x + frame * 3 + 1) % 13, y - 1, 1, 1, COLORS.ripple);
  }
}

function paintDeep(put: Put, frame: number) {
  fill(put, COLORS.deep);
  put((2 + frame * 3) % 12, 4, 4, 1, COLORS.deepRipple);
  put((10 + frame * 3) % 12, 11, 4, 1, COLORS.deepRipple);
}

function drawWater(t: PlacedTile) {
  const { tile, frame, tide, west, east } = t;
  // At high tide the sea floor is open sea.
  const deep = tile === 'W' || t.theme === 'seabed' || (tile === 'i' && (west === 'W' || east === 'W'));
  if (deep) stamp(t, `deep${frame}`, (put: Put) => paintDeep(put, frame));
  else stamp(t, `water${frame}`, (put: Put) => paintShallows(put, frame));
  drawShore(t);
  if (tile === 'i') drawPost(t.put);
  if (tile !== '=') return;
  if (tide) drawFloatingLogs(t);
  else drawSunkenLogs(t);
}

function drawShore({ put, frame, tide, theme, north, south, west, east }: PlacedTile) {
  const { foam, ripple } = COLORS;
  // No foam where the map ends: the sea goes on.
  const isLand = (tile: Tile) => tile !== undefined && !isWet(tile, tide);
  if (isLand(north)) {
    put(0, 0, 16, 2, theme !== 'town' && north === 'R' ? COLORS.rockDark : '#2a4aa0');
    put(0, 2, 16, 1, foam);
    put(frame * 2, 3, 5, 1, ripple);
    put(9 + frame, 3, 4, 1, ripple);
  }
  if (isLand(south)) {
    put(0, 14, 16, 1, ripple);
    put(0, 15, 16, 1, foam);
  }
  if (isLand(west)) {
    put(0, 0, 1, 16, foam);
    put(1, frame * 2, 1, 7, ripple);
  }
  if (isLand(east)) {
    put(15, 0, 1, 16, foam);
    put(14, 6 - frame, 1, 8, ripple);
  }
}

function drawFloatingLogs({ put, frame }: PlacedTile) {
  const bob = frame % 2;
  put(1, 1 + bob, 14, 14, INK);
  for (let i = 0; i < 3; i++) {
    const y = 2 + bob + i * 4;
    put(2, y, 12, 3, '#c98a50');
    put(2, y, 12, 1, '#f0bc80');
    put(5 + i * 2, y + 1, 3, 1, '#8a5638');
  }
  put(3, 2 + bob, 1, 12, '#fff3d0');
  put(12, 2 + bob, 1, 12, '#fff3d0');
}

function drawPost(put: Put) {
  put(5, 2, 6, 12, INK);
  put(6, 3, 4, 10, '#8a5638');
  put(6, 3, 1, 10, '#c98a50');
  put(5, 2, 6, 2, '#f0bc80');
  put(3, 13, 10, 1, COLORS.foam);
}

function drawSunkenLogs({ put }: PlacedTile) {
  put(3, 4, 10, 2, '#24489a');
  put(3, 8, 10, 2, '#24489a');
  put(3, 12, 10, 1, '#24489a');
}

function drawFlats(t: PlacedTile) {
  const { put, x, y } = t;
  stamp(t, `flat${(x * 3 + y) % 3}`, paintMud);
  if (t.theme === 'seabed' && (x * 5 + y * 7) % 11 < 2) drawPuddle(put, (x + y) % PUDDLES.length);
  const hasSeaweed = (x * 7 + y * 5) % 6 === 0;
  const hasShell = (x * 5 + y * 3) % 7 === 0;
  if (hasSeaweed) {
    put(10, 8, 1, 4, '#2f8a6a');
    put(12, 7, 1, 5, '#2f8a6a');
    put(11, 10, 1, 2, '#5fc08a');
  }
  if (hasShell) {
    put(4, 5, 3, 2, '#fff');
    put(5, 4, 1, 1, '#f7a8c0');
  }
}

// Left behind by the ebb, with the sky in it.
function drawPuddle(put: Put, shape: number) {
  for (const [x, y, w] of PUDDLES[shape]) {
    put(x - 1, y, w + 2, 1, COLORS.mudShade);
    put(x, y, w, 1, COLORS.ripple);
  }
  const [x, y] = PUDDLES[shape][1];
  put(x + 2, y, 3, 1, '#e2f8ff');
}

function drawPit(t: PlacedTile) {
  const { put, north, south, west, east } = t;
  const island = t.map.theme === 'over';
  const inset = (neighbour: Tile) => (neighbour === 'O' ? 0 : 1);
  if (island) fill(put, t.theme === 'town' ? t.colors.wallShade : COLORS.rockDark);
  else drawFloor(t);
  const w = 16 - inset(west) - inset(east);
  const h = 16 - inset(north) - inset(south);
  put(inset(west), inset(north), w, h, COLORS.pit);
  // A brass rim in the works, so that no pit is taken for a wall.
  if (t.theme === 'sluice') {
    const rim = '#d8a84c';
    if (north !== 'O') put(0, 0, 16, 2, rim);
    if (south !== 'O') put(0, 14, 16, 2, rim);
    if (west !== 'O') put(0, 0, 2, 16, rim);
    if (east !== 'O') put(14, 0, 2, 16, rim);
    return;
  }
  if (north === 'O') return;
  // The far side of the pit, without a seam between neighboring tiles.
  const [from, to] = [inset(west), 16 - inset(east)];
  const outdoors = island && t.theme !== 'town';
  put(from, 1, to - from, 3, outdoors ? COLORS.rockShade : t.colors.wallShade);
  put(from + (west === 'O' ? 0 : 1), 4, w - (west === 'O' ? 0 : 1) - (east === 'O' ? 0 : 1), 1, INK);
}
