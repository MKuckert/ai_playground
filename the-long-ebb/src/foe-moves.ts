import { Sound } from './audio.ts';
import { overlap, TILE } from './grid.ts';
import { game } from './state.ts';
import { anyTile, isSolid, roomSize, type Tile } from './tiles.ts';
import type { Foe } from './types.ts';

// Listeners closer than this stand in each other.
const APART = 13;

// A Listener does not see the pit it is lured to.
const isWallFor = (e: Foe) => (tile: Tile) => isSolid(tile, e.type !== 'listener' || tile !== 'O');

const crowds = (e: Foe, x: number, y: number) =>
  e.type === 'listener' &&
  game.entities.some(other => {
    if (other === e || other.type !== 'listener' || other.dead || other.phase === 'fall') return false;
    const distance = Math.hypot(other.x - x, other.y - y);
    return distance < APART && distance < Math.hypot(other.x - e.x, other.y - e.y);
  });

function foeFits(e: Foe, x: number, y: number) {
  const { cols, rows } = roomSize();
  if (x < 8 || y < 8 || x + e.w > cols * TILE - 8 || y + e.h > rows * TILE - 6) return false;
  if (e.type === 'bat') return true;
  return (
    !anyTile(x + 2, y + 5, e.w - 4, e.h - 7, isWallFor(e)) &&
    !crowds(e, x, y) &&
    !game.entities.some(b => b.type === 'block' && overlap(x + 2, y + 4, 12, 11, b.x, b.y, 16, 16))
  );
}

export function moveFoe(e: Foe, dx: number, dy: number) {
  const fitsX = !dx || foeFits(e, e.x + dx, e.y);
  if (fitsX) e.x += dx;
  const fitsY = !dy || foeFits(e, e.x, e.y + dy);
  if (fitsY) e.y += dy;
  return fitsX && fitsY;
}

export function shoot(x: number, y: number, vx: number, vy: number) {
  game.shots.push({ x: x - 4, y: y - 4, vx, vy, life: 160 });
  Sound.fx('shot');
}
