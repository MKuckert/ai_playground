import { Sound } from './audio.ts';
import { newCreature } from './creatures.ts';
import { burst, vibrate } from './effects.ts';
import { clamp, DIR, overlap } from './grid.ts';
import { cutBush, dropLoot } from './loot.ts';
import { game, player } from './state.ts';
import { anyTile } from './tiles.ts';
import type { Boss, Foe, Player, Point } from './types.ts';

const STUN_TICKS = 170;
const STUN_PROOF_TICKS = STUN_TICKS + 240;

const DEATH_COLORS: Partial<Record<Foe['type'], string>> = {
  slime: '#3fb6a8',
  mother: '#e8628a',
  crab: '#ea4b35',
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
  quest.deaths++;
  game.mode = 'over';
  game.overTicks = 0;
  Sound.play('');
  Sound.fx('over');
}

export function hitFoe(e: Foe, damage: number, fromX: number, fromY: number, weapon: 'sword' | 'bomb') {
  if (e.safe > 0 || e.dead || e.hp <= 0) return;
  const [x, y] = center(e);
  const angle = Math.atan2(y - fromY, x - fromX);
  if (e.type === 'boss' && e.phase !== 'stun') {
    if (weapon === 'bomb' && !e.stunProof) return stun(e);
    Sound.fx('clink');
    e.safe = 12;
    push(player, angle, -2.6);
    burst((x + fromX) / 2, (y + fromY) / 2, '#fff0a0', 4);
    return;
  }
  if (weapon === 'sword' && guardBlocks(e, angle)) return;
  e.hp -= damage;
  e.safe = e.type === 'boss' ? 14 : 20;
  push(e, angle, e.w > 16 ? 0.6 : 3);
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
  if (e.type === 'boss') {
    Object.assign(e, { phase: 'die', timer: 150 });
    game.shots = [];
    Sound.play('');
    return;
  }
  e.dead = true;
  const [x, y] = center(e);
  Sound.fx('die');
  burst(x, y, DEATH_COLORS[e.type] ?? '#fff', 12);
  burst(x, y, '#fff', 6);
  if (e.type === 'mother') splitIntoSlimes(x, y);
  else dropLoot(e.x, e.y, 1.1);
}

function splitIntoSlimes(x: number, y: number) {
  for (const side of [-1, 0, 1])
    game.entities.push(
      newCreature('slime', {
        pink: true,
        x: clamp(x - 8 + side * 18, 16, 128),
        y: clamp(y - 8, 16, 96),
        timer: 34 + side * 14,
        safe: 20,
        pushX: side * 2,
      }),
    );
  game.shake = 10;
}

export function stun(boss: Boss) {
  if (boss.stunProof || boss.phase === 'die') return;
  Object.assign(boss, {
    phase: 'stun',
    timer: STUN_TICKS,
    stunProof: STUN_PROOF_TICKS,
    safe: 0,
    pushX: 0,
    pushY: 0,
  });
  Sound.fx('boom');
  game.shake = 12;
  burst(boss.x + 20, boss.y + 8, '#ffe45c', 18, 2.4);
}

export function strike(x: number, y: number, damage: number) {
  for (const e of [...game.entities])
    if (e.foe && overlap(x, y, 16, 16, e.x + 1, e.y + (e.type === 'boss' ? 4 : 2) - e.z, e.w - 2, e.h - 3))
      hitFoe(e, damage, player.x + 8, player.y + 8, 'sword');
  for (const s of game.shots)
    if (overlap(x, y, 16, 16, s.x, s.y, 8, 8)) {
      s.dead = true;
      burst(s.x + 4, s.y + 4, '#7cc0fa', 5);
    }
  anyTile(x + 3, y + 3, 10, 10, (tile, tx, ty) => {
    if (tile === 'b') cutBush(tx, ty);
  });
}
