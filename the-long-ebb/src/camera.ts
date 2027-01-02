import { ROOM_H, SCREEN_W } from './canvas.ts';
import { clamp, TILE } from './grid.ts';
import { game, player } from './state.ts';
import { roomSize } from './tiles.ts';
import type { Point } from './types.ts';

// The top left corner of the screen in the current room, with Wren in the middle where the room allows.
export function cameraFor(x: number, y: number): Point {
  const { cols, rows } = roomSize();
  return [
    Math.round(clamp(x + TILE / 2 - SCREEN_W / 2, 0, cols * TILE - SCREEN_W)),
    Math.round(clamp(y + TILE / 2 - ROOM_H / 2, 0, rows * TILE - ROOM_H)),
  ];
}

export function camera(): Point {
  const { slide } = game;
  if (!slide) return cameraFor(player.x, player.y);
  const { cameraFrom, cameraTo } = slide;
  const done = slide.ticks / slide.length;
  return [
    Math.round(cameraFrom[0] + (cameraTo[0] - cameraFrom[0]) * done),
    Math.round(cameraFrom[1] + (cameraTo[1] - cameraFrom[1]) * done),
  ];
}
