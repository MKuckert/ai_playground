import type { Direction, Direction8, Point } from './types.ts';

export const TILE = 16;

export const ROOM_COLS = 12;
export const ROOM_ROWS = 10;

export const DIR: Record<Direction, Point> = { D: [0, 1], U: [0, -1], L: [-1, 0], R: [1, 0] };

export const DIR8: Record<Direction8, Point> = {
  ...DIR,
  UR: [0.75, -0.75],
  UL: [-0.75, -0.75],
  DL: [-0.75, 0.75],
  DR: [0.75, 0.75],
};

export const overlap = (
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
