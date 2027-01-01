import { Sound } from './audio.js';
import { hitFoe, hurtPlayer, kill, stun } from './combat.js';
import { say } from './dialog.js';
import { blastRing, burst, vibrate } from './effects.js';
import { DIR, TILE } from './grid.js';
import { saveQuest } from './save.js';
import { game, player } from './state.js';
import {
  anyTile,
  changeForever,
  clearUntilLeaving,
  inRoom,
  isSolid,
  playerOnWater,
  roomTile,
  tileAt,
  toIsland,
} from './tiles.js';

export const MAX_PUFFERS = 10;
const MAX_SHELLS = 999;
const BLAST_RADIUS = 25;

export const ITEMS = ['bell', 'bombs', 'feather'];

export const ITEM_SPRITES = { bell: 'bell', bombs: 'bomb', feather: 'feather' };

export const addPuffers = n => {
  game.quest.bombs = Math.min(MAX_PUFFERS, game.quest.bombs + n);
};

export const addShells = n => {
  game.quest.shells = Math.min(MAX_SHELLS, game.quest.shells + n);
};

const USE = {
  bell() {
    if (player.z) return;
    if (playerOnWater()) {
      Sound.fx('no');
      return say(
        game.quest.tide
          ? 'The log would sink with you on it! Step onto dry ground first.'
          : 'The water would close over your head! Step onto dry ground first.',
      );
    }
    Sound.fx('bell');
    vibrate(60);
    burst(player.x + 8, player.y, '#ffe45c', 8);
    game.wave = { radius: 0, oldTide: game.quest.tide, x: player.x + 8, y: player.y + 8 };
    game.heldUp = 'bell';
  },
  feather() {
    if (player.z) return;
    player.z = 0.1;
    player.vz = 2.25;
    Sound.fx('jump');
  },
  bombs() {
    if (game.quest.bombs <= 0) return Sound.fx('no');
    if (game.entities.some(e => e.type === 'bomb')) return;
    game.quest.bombs--;
    const [dx, dy] = DIR[player.dir];
    game.entities.push({ type: 'bomb', x: player.x + dx * 11, y: player.y + dy * 11 + 1, timer: 95 });
    Sound.fx('fuse');
  },
};

export const useItem = item => USE[item]();

export function updateWave() {
  game.wave.radius += 4.2;
  if (game.wave.radius <= 215) return;
  game.quest.tide = 1 - game.wave.oldTide;
  game.wave = null;
  game.heldUp = null;
  for (const e of game.entities.filter(e => e.foe)) {
    if (e.type === 'boss') stun(e);
    else if (drowns(e)) {
      kill(e);
      burst(e.x + 8, e.y + 8, '#7cc0fa', 12);
    }
  }
}

const drowns = e =>
  e.type !== 'bat' &&
  e.type !== 'mother' &&
  isSolid(roomTile(Math.floor((e.x + 8) / TILE), Math.floor((e.y + 10) / TILE)), true);

export function explode(puffer) {
  const x = puffer.x + 8;
  const y = puffer.y + 8;
  puffer.dead = true;
  Sound.fx('boom');
  game.shake = 10;
  vibrate(80);
  burst(x, y, '#ffe45c', 18, 2.6);
  burst(x, y, '#ff7a3c', 14, 2);
  burst(x, y, '#fff', 10, 1.6);
  blastRing(x, y);
  for (const e of [...game.entities])
    if (e.foe && Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y) < BLAST_RADIUS + e.w / 2)
      hitFoe(e, 3, x, y, 'bomb');
  if (Math.hypot(player.x + 8 - x, player.y + 9 - y) < BLAST_RADIUS - 2) hurtPlayer(2, x, y);
  if (breakWalls(x, y)) {
    setTimeout(() => Sound.fx('secret'), 350);
    saveQuest();
  }
}

function breakWalls(x, y) {
  let opened = false;
  anyTile(x - 21, y - 21, 42, 42, (tile, tx, ty) => {
    if (!inRoom(tx, ty)) return;
    const [gx, gy] = toIsland(tx, ty);
    if (tile === 'b') cutBush(tx, ty);
    if (tile === 'B') changeForever(gx, gy, 'D');
    if (tile === 'X')
      for (const d of [-1, 0, 1]) if (tileAt(gx, gy + d) === 'X') changeForever(gx, gy + d, '.');
    opened ||= tile === 'B' || tile === 'X';
  });
  return opened;
}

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
