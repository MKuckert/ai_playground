import { Sound } from './audio.js';
import { burst } from './effects.js';
import { TILE } from './grid.js';
import { game } from './state.js';
import { clearUntilLeaving } from './tiles.js';

export function cutBush(tx, ty) {
  clearUntilLeaving(tx, ty);
  Sound.fx('cut');
  burst(tx * TILE + 8, ty * TILE + 8, '#2f9a4e', 8);
  burst(tx * TILE + 8, ty * TILE + 8, '#8edb5a', 5);
  if (Math.random() < 0.6) dropLoot(tx * TILE, ty * TILE);
}

export function dropLoot(x, y, luck = 1) {
  const roll = Math.random() / luck;
  const drop = kind => game.entities.push({ type: 'drop', kind, x, y, z: 6, vz: 1.2, life: 480 });
  if (roll < 0.22) drop('heart');
  else if (roll < 0.5) drop('shell');
  else if (roll < 0.62 && game.quest.items.includes('bombs')) drop('bomb');
}
