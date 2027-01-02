import { Sound } from './audio.ts';
import { burst, vibrate } from './effects.ts';
import { DIR, overlap } from './grid.ts';
import { addShells } from './items.ts';
import { hear } from './listener.ts';
import { cutBush, dropLoot } from './loot.ts';
import { announce } from './rooms.ts';
import { saveQuest } from './save.ts';
import { game, player } from './state.ts';
import { anyTile } from './tiles.ts';
import type { Foe, Player, Point, Shot } from './types.ts';

const DEATH_COLORS: Partial<Record<Foe['type'], string>> = {
  slime: '#3fb6a8',
  crab: '#ea4b35',
  listener: '#b9a6d8',
};

const center = (e: Foe): Point => [e.x + e.w / 2, e.y + e.h / 2];

const push = (body: Foe | Player, angle: number, force: number) => {
  body.pushX = Math.cos(angle) * force;
  body.pushY = Math.sin(angle) * force;
};

export function hurtPlayer(damage: number, fromX: number, fromY: number) {
  if (player.safe > 0 || game.dialog || game.fade || game.slide || player.fall) return;
  const { quest } = game;
  quest.hp = Math.max(0, quest.hp - damage);
  Object.assign(player, { safe: 70, charge: 0, swing: 0 });
  Sound.fx('hurt');
  game.shake = 6;
  vibrate(40);
  push(player, Math.atan2(player.y + 8 - fromY, player.x + 8 - fromX), 3.2);
  if (quest.hp > 0) return;
  if (quest.cushion) return landOnCushion();
  quest.deaths++;
  game.mode = 'over';
  game.overTicks = 0;
  Sound.play('');
  Sound.fx('over');
}

function landOnCushion() {
  const { quest } = game;
  quest.cushion = 0;
  quest.hp = Math.min(quest.max, 6);
  player.safe = 120;
  Sound.fx('secret');
  announce('The cushion caught you.');
  saveQuest();
}

function losePurse() {
  game.quest.flags.purse = 1;
  addShells(30);
  Sound.fx('get');
  announce('Your old purse! 30 shells.');
  saveQuest();
}

export function hitFoe(e: Foe, damage: number, fromX: number, fromY: number, weapon: 'sword' | 'bomb') {
  if (e.safe > 0 || e.dead || e.hp <= 0 || e.phase === 'fall') return;
  const [x, y] = center(e);
  // Nothing hurts the Gnawer but its own hunger and a belt.
  if (e.type === 'gnawer') {
    e.safe = 20;
    return Sound.fx('clink');
  }
  const angle = Math.atan2(y - fromY, x - fromX);
  if (weapon === 'sword') hear(x, y);
  if (weapon === 'sword' && guardBlocks(e, angle)) return;
  // A Listener is all ears and no armor.
  e.hp -= e.type === 'listener' ? e.hp : damage;
  e.safe = 20;
  push(e, angle, 3);
  game.hitStop = 3;
  Sound.fx('hit');
  vibrate(12);
  if (e.hp <= 0) kill(e);
}

function guardBlocks(e: Foe, angle: number) {
  if (e.type !== 'guard' || e.phase === 'dazed') return false;
  const [dx, dy] = DIR[e.dir];
  const facesBlow = dx * -Math.cos(angle) + dy * -Math.sin(angle) > 0.75;
  if (!facesBlow || Math.random() >= 0.5) return false;
  Sound.fx('clink');
  push(e, angle, 2);
  push(player, angle, -1.6);
  Object.assign(e, { safe: 14, phase: 'dazed', timer: 40 });
  return true;
}

export function kill(e: Foe) {
  e.hp = 0;
  e.dead = true;
  const [x, y] = center(e);
  Sound.fx('die');
  burst(x, y, DEATH_COLORS[e.type] ?? '#fff', 12);
  burst(x, y, '#fff', 6);
  dropLoot(e.x, e.y, 1.1);
  if (e.type === 'crab' && e.purse) losePurse();
}

// A plain swing bursts a shot. The spin sends it back the way it came, twice as fast.
function strikeShot(s: Shot) {
  if (player.spin) {
    Object.assign(s, { back: true, vx: s.vx * -2, vy: s.vy * -2, life: 160 });
    Sound.fx('clink');
  } else s.dead = true;
  burst(s.x + 4, s.y + 4, s.back ? '#fff' : '#7cc0fa', 5);
  hear(s.x + 4, s.y + 4);
}

export function strike(x: number, y: number, damage: number) {
  for (const e of [...game.entities])
    if (e.foe && overlap(x, y, 16, 16, e.x + 1, e.y + 2 - e.z, e.w - 2, e.h - 3))
      hitFoe(e, damage, player.x + 8, player.y + 8, 'sword');
  for (const s of game.shots) if (!s.back && overlap(x, y, 16, 16, s.x, s.y, 8, 8)) strikeShot(s);
  // Nothing gets through a kettle.
  for (const e of game.entities)
    if (e.type === 'hermit' && !e.gone && player.swing === 9 && overlap(x, y, 16, 16, e.x, e.y, 16, 16))
      Sound.fx('clink');
  anyTile(x + 3, y + 3, 10, 10, (tile, tx, ty) => {
    if (tile === 'b') cutBush(tx, ty);
  });
}
