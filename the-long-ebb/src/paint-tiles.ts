import type { Put } from './canvas.ts';
import { drawFloor, INDOOR_TILES } from './indoor-tiles.ts';
import { ISLAND_TILES } from './island-tiles.ts';
import { INK } from './sprites.ts';
import {
  brushAt,
  COLORS,
  fill,
  type PlacedTile,
  type Random,
  stamp,
  type ThemeColors,
  type TileToDraw,
} from './tile-kit.ts';
import type { Tile } from './tiles.ts';
import type { Theme } from './world.ts';

const NO_COLORS = { floor: '', floorShade: '', top: '', wall: '', wallShade: '', edge: '' };

const THEMES: Record<Theme, ThemeColors> = {
  over: NO_COLORS,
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
  belfry: {
    floor: '#a4b4e0',
    floorShade: '#8494cc',
    top: '#221c50',
    wall: '#5a58ac',
    wallShade: '#3c3a80',
    edge: '#b8c8ff',
  },
};

export function drawTile(placed: TileToDraw) {
  const { tile, x, y, at, left, top, tide, map } = placed;
  const t: PlacedTile = {
    ...placed,
    theme: map.theme,
    colors: THEMES[map.theme],
    put: brushAt(left, top),
    north: at(x, y - 1),
    south: at(x, y + 1),
    west: at(x - 1, y),
    east: at(x + 1, y),
  };
  if (isWet(tile, tide)) drawWater(t);
  else if (tile === '~') drawFlats(t);
  else if (tile === 'O') drawPit(t);
  else tilePainter(t)(t);
}

const tilePainter = ({ tile, theme }: PlacedTile) =>
  (theme === 'over' && ISLAND_TILES[tile]) || INDOOR_TILES[tile] || drawFloor;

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
  const deep = tile === 'W' || (tile === 'i' && (west === 'W' || east === 'W'));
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
    put(0, 0, 16, 2, theme === 'over' && north === 'R' ? COLORS.rockDark : '#2a4aa0');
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

function paintMud(put: Put, random: Random) {
  fill(put, COLORS.mud);
  for (let y = 2; y < 16; y += 5) {
    put(random(5), y, 6, 1, COLORS.mudShade);
    put(8 + random(4), y + 2, 4, 1, COLORS.mudShade);
  }
  put(4, 10, 2, 1, COLORS.sand);
  put(11, 4, 2, 1, COLORS.sand);
}

function drawFlats(t: PlacedTile) {
  const { put, x, y } = t;
  stamp(t, `flat${(x * 3 + y) % 3}`, paintMud);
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

function drawPit(t: PlacedTile) {
  const { put, north, south, west, east } = t;
  const island = t.theme === 'over';
  const inset = (neighbour: Tile) => (neighbour === 'O' ? 0 : 1);
  if (island) fill(put, COLORS.rockDark);
  else drawFloor(t);
  const w = 16 - inset(west) - inset(east);
  const h = 16 - inset(north) - inset(south);
  put(inset(west), inset(north), w, h, COLORS.pit);
  if (north === 'O') return;
  put(1, 1, 14, 3, island ? COLORS.rockShade : t.colors.wallShade);
  put(2, 4, 12, 1, INK);
}
