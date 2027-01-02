import { Sound } from './audio.ts';
import { hitFoe, hurtPlayer } from './combat.ts';
import { updateFoe } from './creatures.ts';
import { burst } from './effects.ts';
import { DIR8, overlap, TILE } from './grid.ts';
import { updateHermit } from './hermit.ts';
import { addPuffers, addShells, explode } from './items.ts';
import { hear } from './listener.ts';
import { pullToLane } from './player.ts';
import { saveQuest } from './save.ts';
import { game, player } from './state.ts';
import { swordDirection } from './sword.ts';
import {
  anyTile,
  currentMap,
  isCleared,
  isIndoors,
  isSolid,
  markCleared,
  pressPlate,
  roomHas,
  roomSize,
  roomTile,
  type Tile,
} from './tiles.ts';
import type { Chest, Drop, Entity, Foe, Handler, Handlers, Shot } from './types.ts';

const COLLECT: Record<Drop['kind'], () => void> = {
  heart() {
    game.quest.hp = Math.min(game.quest.max, game.quest.hp + 2);
    Sound.fx('heart');
  },
  shell() {
    addShells(1 + Math.floor(Math.random() * 3));
    Sound.fx('shell');
  },
  bomb() {
    addPuffers(2);
    Sound.fx('shell');
  },
};

const UPDATE: Partial<Handlers<Entity>> = {
  hermit: updateHermit,
  bomb(e) {
    e.timer--;
    if (e.timer % 24 === 0) Sound.fx('fuse');
    if (e.timer <= 0) explode(e);
  },
  drop(e) {
    if (e.z > 0 || e.vz > 0) {
      e.z += e.vz;
      e.vz -= 0.14;
      if (e.z < 0) e.z = e.vz = 0;
    }
    e.life--;
    if (e.life <= 0) e.dead = true;
    if (!playerReaches(e) || (e.pie && game.quest.hp >= game.quest.max)) return;
    if (e.pie) game.quest.flags[`pie:${game.quest.rx}`] = 1;
    e.dead = true;
    COLLECT[e.kind]();
  },
  block(e) {
    if (!e.moving) return;
    e.moving--;
    e.x += e.dx;
    e.y += e.dy;
    if (e.moving || roomTile(e.x / TILE, e.y / TILE) !== '_') return;
    pressPlate();
    Sound.fx('door');
    Sound.fx('secret');
    game.shake = 6;
    saveQuest();
  },
};

const touchesDrop = (x: number, y: number, w: number, h: number, drop: Drop) =>
  overlap(x, y, w, h, drop.x + 3, drop.y + 3, 10, 11);

function playerReaches(drop: Drop) {
  if (touchesDrop(player.x + 2, player.y + 3, 12, 13, drop)) return true;
  const direction = swordDirection();
  if (!direction || drop.life >= 460) return false;
  const [dx, dy] = DIR8[direction];
  return touchesDrop(player.x + dx * 14, player.y + dy * 14, 16, 16, drop);
}

const stopsShot = (tile: Tile) => tile === undefined || (isSolid(tile) && !'W~='.includes(tile));

function updateShot(s: Shot) {
  s.x += s.vx;
  s.y += s.vy;
  s.life--;
  const { cols, rows } = roomSize();
  if (s.life <= 0 || s.x < -8 || s.y < -8 || s.x > cols * TILE || s.y > rows * TILE) s.dead = true;
  const hitsKettle = game.entities.some(
    e => e.type === 'hermit' && !e.gone && overlap(s.x + 2, s.y + 2, 4, 4, e.x + 1, e.y + 2, 14, 13),
  );
  if (hitsKettle || anyTile(s.x + 2, s.y + 2, 4, 4, stopsShot)) {
    s.dead = true;
    burst(s.x + 4, s.y + 4, '#7cc0fa', 4);
    hear(s.x + 4, s.y + 4);
  }
  if (s.back) return hitByShot(s);
  if (s.dead || player.z >= 8 || !overlap(player.x + 4, player.y + 4, 8, 10, s.x + 1, s.y + 1, 6, 6)) return;
  s.dead = true;
  hear(s.x + 4, s.y + 4);
  if (!s.spat) return hurtPlayer(1, s.x + 4, s.y + 4);
  // Thrown back straight along the lane.
  pullToLane(TILE / 2);
  hurtPlayer(1, player.x + 8 - Math.sign(s.vx) * 8, player.y + 8 - Math.sign(s.vy) * 8);
}

function hitByShot(s: Shot) {
  if (s.dead) return;
  const foe = game.entities.find(
    (e): e is Foe =>
      !!e.foe && !e.dead && overlap(s.x + 1, s.y + 1, 6, 6, e.x + 2, e.y + 3 - e.z, e.w - 4, e.h - 5),
  );
  if (!foe) return;
  s.dead = true;
  hear(s.x + 4, s.y + 4);
  // No sword in it: a guard cannot block it.
  hitFoe(foe, 2, s.x + 4 - s.vx, s.y + 4 - s.vy, 'bomb');
}

const foesLeft = () => game.entities.some(e => e.foe);

export function updateEntities() {
  for (const e of [...game.entities]) {
    if (e.dead) continue;
    if (e.foe) updateFoe(e);
    else (UPDATE[e.type] as Handler<Entity> | undefined)?.(e);
  }
  for (const s of game.shots) updateShot(s);
  const fought = foesLeft();
  game.entities = game.entities.filter(e => !e.dead);
  game.shots = game.shots.filter(s => !s.dead);
  if (fought && !foesLeft()) rewardVictory();
}

function rewardVictory() {
  const shutters = roomHas('C') && !roomHas('_');
  const chests = game.entities.filter((e): e is Chest => e.type === 'chest' && e.hidden);
  if (!isIndoors() || !(shutters || chests.length) || isCleared()) return;
  markCleared();
  for (const chest of chests) {
    chest.hidden = false;
    burst(chest.x + 8, chest.y + 8, '#fff', 14);
  }
  Sound.fx('secret');
  if (shutters) Sound.fx('door');
  Sound.play(currentMap().song);
  saveQuest();
}
