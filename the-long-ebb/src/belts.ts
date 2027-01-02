import { DIR, TILE } from './grid.ts';
import { game } from './state.ts';
import { roomTile, type Tile } from './tiles.ts';
import type { Point } from './types.ts';

export const BELT_SPEED = 0.6;

const BELTS: Record<string, Point> = { '<': DIR.L, '^': DIR.U, '>': DIR.R, v: DIR.D };

// Which way a belt tile runs. The switch turns all of them round.
export function beltWay(tile: Tile): Point | null {
  const way = tile === undefined ? undefined : BELTS[tile];
  if (!way) return null;
  return game.works.flipped ? [-way[0], -way[1]] : way;
}

// x,y in pixels of the room.
export const beltAt = (x: number, y: number) => beltWay(roomTile(Math.floor(x / TILE), Math.floor(y / TILE)));
