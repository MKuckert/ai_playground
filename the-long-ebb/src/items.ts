import { Sound } from './audio.ts';
import { ROOM_H, SCREEN_W } from './canvas.ts';
import { hitFoe, hurtPlayer, kill } from './combat.ts';
import { say } from './dialog.ts';
import { blastRing, burst, vibrate } from './effects.ts';
import { DIR, TILE } from './grid.ts';
import { hideFromBell } from './hermit.ts';
import { hear } from './listener.ts';
import { cutBush } from './loot.ts';
import type { SpriteName } from './sprites.ts';
import { game, player } from './state.ts';
import { anyTile, inRoom, isSolid, playerOnWater, roomTile } from './tiles.ts';
import type { Bomb, Foe, Wave } from './types.ts';

export const MAX_PUFFERS = 10;
const MAX_SHELLS = 999;
const BLAST_RADIUS = 25;
const WAVE_REACH = Math.hypot(SCREEN_W, ROOM_H) + 10;

export const ITEMS = ['bell', 'bombs', 'feather'] as const;

export type Item = (typeof ITEMS)[number];

export const isItem = (name: string): name is Item => (ITEMS as readonly string[]).includes(name);

export const ITEM_SPRITES: Record<Item, SpriteName> = { bell: 'bell', bombs: 'bomb', feather: 'feather' };

export const addPuffers = (n: number) => {
  game.quest.bombs = Math.min(MAX_PUFFERS, game.quest.bombs + n);
};

export const addShells = (n: number) => {
  game.quest.shells = Math.min(MAX_SHELLS, game.quest.shells + n);
};

const USE: Record<Item, () => void> = {
  bell() {
    if (player.z) return;
    if (playerOnWater()) {
      Sound.fx('no');
      return say('The water would close over your head! Step onto dry ground first.');
    }
    Sound.fx('bell');
    vibrate(60);
    burst(player.x + 8, player.y, '#ffe45c', 8);
    game.wave = { radius: 0, oldTide: game.quest.tide, x: player.x + 8, y: player.y + 8 };
    game.heldUp = 'bell';
    hideFromBell();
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

export const useItem = (item: Item) => USE[item]();

export function updateWave(wave: Wave) {
  wave.radius += 4.2;
  if (wave.radius <= WAVE_REACH) return;
  game.quest.tide = 1 - wave.oldTide;
  game.wave = null;
  game.heldUp = null;
  for (const e of [...game.entities]) {
    if (!e.foe) continue;
    if (drowns(e)) {
      kill(e);
      burst(e.x + 8, e.y + 8, '#7cc0fa', 12);
    }
  }
  hear(wave.x, wave.y);
}

const neverDrowns = (e: Foe) => e.type === 'bat' || e.type === 'gnawer' || e.phase === 'fall';

function drowns(e: Foe) {
  if (neverDrowns(e)) return false;
  if (e.type === 'listener') return anyTile(e.x + 2, e.y + 5, e.w - 4, e.h - 7, tile => isSolid(tile));
  return isSolid(roomTile(Math.floor((e.x + 8) / TILE), Math.floor((e.y + 10) / TILE)), true);
}

export function explode(puffer: Bomb) {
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
  hear(x, y);
  for (const e of [...game.entities])
    if (e.foe && Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y) < BLAST_RADIUS + e.w / 2)
      hitFoe(e, 3, x, y, 'bomb');
  if (Math.hypot(player.x + 8 - x, player.y + 9 - y) < BLAST_RADIUS - 2) hurtPlayer(2, x, y);
  cutBushes(x, y);
}

function cutBushes(x: number, y: number) {
  anyTile(x - 21, y - 21, 42, 42, (tile, tx, ty) => {
    if (inRoom(tx, ty) && tile === 'b') cutBush(tx, ty);
  });
}
