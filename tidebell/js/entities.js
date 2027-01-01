import { Sound } from './audio.js';
import { ROOM_H, SCREEN_W } from './canvas.js';
import { hurtPlayer } from './combat.js';
import { updateFoe } from './creatures.js';
import { burst } from './effects.js';
import { DIR8, overlap, TILE } from './grid.js';
import { addPuffers, addShells, explode } from './items.js';
import { saveQuest } from './save.js';
import { game, player } from './state.js';
import { swordDirection } from './sword.js';
import { anyTile, currentMap, isCleared, isIndoors, isSolid, roomHas, roomKey, roomTile } from './tiles.js';

const COLLECT = {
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

const UPDATE = {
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
    if (!playerReaches(e)) return;
    e.dead = true;
    COLLECT[e.kind]();
  },
  block(e) {
    if (!e.moving) return;
    e.moving--;
    e.x += e.dx;
    e.y += e.dy;
    if (e.moving || roomTile(e.x / TILE, e.y / TILE) !== '_') return;
    game.quest.flags[`plate:${roomKey()}`] = 1;
    Sound.fx('door');
    Sound.fx('secret');
    game.shake = 6;
    saveQuest();
  },
};

const touchesDrop = (x, y, w, h, drop) => overlap(x, y, w, h, drop.x + 3, drop.y + 3, 10, 11);

function playerReaches(drop) {
  if (touchesDrop(player.x + 2, player.y + 3, 12, 13, drop)) return true;
  const direction = swordDirection();
  if (!direction || drop.life >= 460) return false;
  const [dx, dy] = DIR8[direction];
  return touchesDrop(player.x + dx * 14, player.y + dy * 14, 16, 16, drop);
}

const stopsShot = tile => tile === undefined || (isSolid(tile) && !'W~='.includes(tile));

function updateShot(s) {
  s.x += s.vx;
  s.y += s.vy;
  s.life--;
  if (s.life <= 0 || s.x < -8 || s.y < -8 || s.x > SCREEN_W || s.y > ROOM_H) s.dead = true;
  if (anyTile(s.x + 2, s.y + 2, 4, 4, stopsShot)) {
    s.dead = true;
    burst(s.x + 4, s.y + 4, '#7cc0fa', 4);
  }
  if (s.dead || player.z >= 8 || !overlap(player.x + 4, player.y + 4, 8, 10, s.x + 1, s.y + 1, 6, 6)) return;
  s.dead = true;
  hurtPlayer(1, s.x + 4, s.y + 4);
}

const foesLeft = () => game.entities.some(e => e.foe);

export function updateEntities() {
  for (const e of [...game.entities]) {
    if (e.dead) continue;
    if (e.foe) updateFoe(e);
    else UPDATE[e.type]?.(e);
  }
  for (const s of game.shots) updateShot(s);
  const fought = foesLeft();
  game.entities = game.entities.filter(e => !e.dead);
  game.shots = game.shots.filter(s => !s.dead);
  if (fought && !foesLeft()) rewardVictory();
}

function rewardVictory() {
  const shutters = roomHas('C') && !roomHas('_');
  const chests = game.entities.filter(e => e.type === 'chest' && e.hidden);
  if (!isIndoors() || !(shutters || chests.length) || isCleared()) return;
  game.quest.flags[`clr:${roomKey()}`] = 1;
  for (const chest of chests) {
    chest.hidden = false;
    burst(chest.x + 8, chest.y + 8, '#fff', 14);
  }
  Sound.fx('secret');
  if (shutters) Sound.fx('door');
  Sound.play(currentMap().song);
  saveQuest();
}
