import { ctx, fillRect, type Put } from './canvas.ts';
import { TILE } from './grid.ts';
import { context2d, newCanvas } from './sprites.ts';
import type { Tile } from './tiles.ts';
import type { IslandMap, Theme } from './world.ts';

export interface ThemeColors {
  floor: string;
  floorShade: string;
  top: string;
  wall: string;
  wallShade: string;
  edge: string;
}

export interface TileToDraw {
  tile: string;
  x: number;
  y: number;
  at: (x: number, y: number) => Tile;
  map: IslandMap;
  frame: number;
  left: number;
  top: number;
  tide: number;
  open: boolean;
}

export interface PlacedTile extends TileToDraw {
  theme: Theme;
  colors: ThemeColors;
  put: Put;
  north: Tile;
  south: Tile;
  west: Tile;
  east: Tile;
}

export type Random = (below: number) => number;
export type Paint = (put: Put, random: Random) => void;
export type TilePainters = Record<string, (t: PlacedTile) => void>;

export const COLORS = {
  grass: '#a9dd68',
  grassShade: '#7fc452',
  grassDark: '#4b9c48',
  sand: '#fbe6a8',
  sandShade: '#e8c47c',
  water: '#3f86ea',
  ripple: '#7cc0fa',
  foam: '#fff',
  deep: '#2a5cc4',
  deepRipple: '#4c86e0',
  mud: '#dcb884',
  mudShade: '#c09a6c',
  path: '#e8c888',
  pathShade: '#cda468',
  rock: '#d9a877',
  rockShade: '#a06a55',
  rockDark: '#5a3546',
  rockLight: '#f6d8a4',
  pit: '#0c0820',
};

export const fill = (put: Put, color: string) => put(0, 0, TILE, TILE, color);

export function paintMud(put: Put, random: Random) {
  fill(put, COLORS.mud);
  for (let y = 2; y < 16; y += 5) {
    put(random(5), y, 6, 1, COLORS.mudShade);
    put(8 + random(4), y + 2, 4, 1, COLORS.mudShade);
  }
  put(4, 10, 2, 1, COLORS.sand);
  put(11, 4, 2, 1, COLORS.sand);
}

export const brushAt =
  (left: number, top: number): Put =>
  (x, y, w, h, color) =>
    fillRect(left + x, top + y, w, h, color);

const cache: Record<string, HTMLCanvasElement> = {};

function randomFor(key: string): Random {
  let seed = 7;
  for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  return below => {
    seed = (seed * 137 + 71) % 9973;
    return seed % below;
  };
}

function paintOnce(key: string, paint: Paint) {
  const image = newCanvas(TILE, TILE);
  const g = context2d(image);
  const put: Put = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  paint(put, randomFor(key));
  return image;
}

export function stamp(t: PlacedTile, key: string, paint: Paint) {
  cache[key] ??= paintOnce(key, paint);
  ctx.drawImage(cache[key], t.left, t.top);
}
