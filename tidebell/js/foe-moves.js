import { Sound } from './audio.js';
import { overlap } from './grid.js';
import { game } from './state.js';
import { anyTile, isSolid } from './tiles.js';

function foeFits(e, x, y) {
  if (x < 8 || y < 8 || x + e.w > 152 || y + e.h > 122) return false;
  if (e.type === 'bat') return true;
  const inset = e.w > 16 ? 4 : 2;
  return (
    !anyTile(x + inset, y + 5, e.w - inset * 2, e.h - 7, tile => isSolid(tile, true)) &&
    !game.entities.some(b => b.type === 'block' && overlap(x + 2, y + 4, 12, 11, b.x, b.y, 16, 16))
  );
}

export function moveFoe(e, dx, dy) {
  const fitsX = !dx || foeFits(e, e.x + dx, e.y);
  if (fitsX) e.x += dx;
  const fitsY = !dy || foeFits(e, e.x, e.y + dy);
  if (fitsY) e.y += dy;
  return fitsX && fitsY;
}

export function shoot(x, y, vx, vy) {
  game.shots.push({ x: x - 4, y: y - 4, vx, vy, life: 160 });
  Sound.fx('shot');
}
