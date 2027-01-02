import { Sound } from './audio.ts';
import { burst } from './effects.ts';
import { TILE } from './grid.ts';
import { hear } from './listener.ts';
import { game } from './state.ts';
import { clearUntilLeaving } from './tiles.ts';
import type { Drop } from './types.ts';

export function cutBush(tx: number, ty: number) {
  clearUntilLeaving(tx, ty);
  Sound.fx('cut');
  hear(tx * TILE + 8, ty * TILE + 8);
  burst(tx * TILE + 8, ty * TILE + 8, '#2f9a4e', 8);
  burst(tx * TILE + 8, ty * TILE + 8, '#8edb5a', 5);
  if (Math.random() < 0.6) dropLoot(tx * TILE, ty * TILE);
}

export function dropLoot(x: number, y: number, luck = 1) {
  const roll = Math.random() / luck;
  const drop = (kind: Drop['kind']) =>
    game.entities.push({ type: 'drop', kind, x, y, z: 6, vz: 1.2, life: 480 });
  if (roll < 0.22) drop('heart');
  else if (roll < 0.5) drop('shell');
  else if (roll < 0.62 && game.quest.items.includes('bombs')) drop('bomb');
}
