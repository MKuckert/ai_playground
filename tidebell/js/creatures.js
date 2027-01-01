import { Sound } from './audio.js';
import { updateBoss } from './boss.js';
import { hurtPlayer } from './combat.js';
import { burst } from './effects.js';
import { DIR, overlap } from './grid.js';
import { game, player } from './state.js';
import { anyTile, isSolid } from './tiles.js';

const START = {
  slime: { hp: 1, phase: 'rest' },
  mother: { hp: 8, phase: 'rest', w: 32, h: 32 },
  crab: { hp: 2, phase: 'rest' },
  bat: { hp: 1, phase: 'hang' },
  guard: { hp: 4, phase: 'patrol' },
  boss: { hp: 16, phase: 'wake', w: 40, h: 34, x: 60, y: 16 },
};

export const newCreature = (type, state) => ({
  type,
  foe: true,
  w: 16,
  h: 16,
  z: 0,
  dir: 'D',
  ticks: 0,
  safe: 0,
  pushX: 0,
  pushY: 0,
  ...state,
  ...START[type],
});

const SMALL_HOP = { lift: 1.9, speed: 0.85, stray: 0.9 };
const BIG_HOP = { lift: 2.9, speed: 1.15, stray: 0.3 };

const between = (min, span) => Math.floor(min + Math.random() * span);

const pick = directions => directions[Math.floor(Math.random() * directions.length)];

const towards = (dx, dy) => {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'R' : 'L';
  return dy > 0 ? 'D' : 'U';
};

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

function hop(e, { dx, dy, distance }, { lift, speed, stray }) {
  const big = e.type === 'mother';
  if (e.phase === 'rest' && e.timer <= 0) {
    const towardsPlayer = distance < 90 || big || Math.random() < 0.5 ? speed : -speed;
    const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * stray;
    e.phase = 'hop';
    e.vz = lift;
    e.vx = Math.cos(angle) * towardsPlayer;
    e.vy = Math.sin(angle) * towardsPlayer;
  }
  if (e.phase !== 'hop') return;
  e.z += e.vz;
  e.vz -= 0.16;
  moveFoe(e, e.vx, e.vy);
  if (e.z > 0) return;
  e.z = 0;
  e.phase = 'rest';
  e.timer = big ? 24 + e.hp * 4 : between(35, 40);
  if (big) landHeavily(e);
}

function landHeavily(e) {
  game.shake = 6;
  Sound.fx('push');
  burst(e.x + 16, e.y + 28, '#fff', 6);
  if (e.hp <= 5) for (const side of [-1, 1]) shoot(e.x + 16, e.y + 24, side * 1.2, 0);
}

function crab(e, { distance }) {
  if (e.timer <= 0 && e.phase === 'rest') {
    e.phase = 'walk';
    e.timer = between(50, 50);
    e.dir = pick('UDLRLR');
  } else if (e.timer <= 0) {
    e.phase = 'rest';
    e.timer = 34;
    if (distance < 100) setTimeout(() => spit(e), 280);
  }
  if (e.phase === 'rest') return;
  const [dx, dy] = DIR[e.dir];
  if (!moveFoe(e, dx * 0.6, dy * 0.4)) e.dir = pick('UDLR');
}

function spit(e) {
  if (e.dead || !game.entities.includes(e) || game.mode !== 'play' || game.dialog || game.slide) return;
  const [dx, dy] = DIR[towards(player.x - e.x, player.y - e.y)];
  shoot(e.x + 8, e.y + 8, dx * 1.25, dy * 1.25);
}

function bat(e, { dx, dy, distance }) {
  if (e.phase === 'hang') {
    if (distance < 62 || e.timer < -160) {
      e.phase = 'fly';
      e.timer = 100;
      e.angle = Math.atan2(dy, dx);
    }
    return;
  }
  e.angle += Math.sin(e.ticks * 0.06) * 0.09 + Math.sin(Math.atan2(dy, dx) - e.angle) * 0.03;
  if (!moveFoe(e, Math.cos(e.angle) * 1.05, Math.sin(e.angle) * 1.05)) e.angle += 1.7;
  if (e.timer <= 0) {
    e.phase = 'hang';
    e.timer = 40;
  }
}

function guard(e, { dx, dy, distance }) {
  if (e.phase === 'dazed') {
    if (e.timer <= 0) e.phase = 'patrol';
    return;
  }
  if (distance < 74) {
    if (e.ticks % 12 === 0) e.dir = towards(dx, dy);
    moveFoe(e, (dx / distance) * 0.66, 0);
    moveFoe(e, 0, (dy / distance) * 0.66);
    return;
  }
  if (e.timer <= 0) {
    e.timer = between(40, 50);
    e.dir = pick('UDLR');
  }
  const [stepX, stepY] = DIR[e.dir];
  if (!moveFoe(e, stepX * 0.45, stepY * 0.45)) e.timer = 0;
}

const BEHAVIOR = {
  slime: (e, target) => hop(e, target, SMALL_HOP),
  mother: (e, target) => hop(e, target, BIG_HOP),
  crab,
  bat,
  guard,
  boss: updateBoss,
};

export function updateFoe(e) {
  e.ticks++;
  if (e.safe > 0) e.safe--;
  if (Math.abs(e.pushX) + Math.abs(e.pushY) > 0.2) {
    moveFoe(e, e.pushX, e.pushY);
    e.pushX *= 0.82;
    e.pushY *= 0.82;
    if (e.w === 16) return;
  }
  e.timer--;
  const dx = player.x - e.x - (e.w - 16) / 2;
  const dy = player.y - e.y - (e.h - 16) / 2;
  const wasDazed = e.phase === 'dazed';
  BEHAVIOR[e.type](e, { dx, dy, distance: Math.hypot(dx, dy) || 1 });
  if (!wasDazed) touchPlayer(e);
}

function touchPlayer(e) {
  if (e.phase === 'stun' || e.phase === 'die' || e.dead || e.z >= 9 || player.z >= 7) return;
  const inset = { boss: 7, mother: 6 }[e.type] ?? 3;
  const size = [e.w - inset * 2, e.h - inset * 2];
  if (overlap(player.x + 4, player.y + 5, 8, 9, e.x + inset, e.y + inset, ...size))
    hurtPlayer(e.type === 'boss' || e.type === 'guard' ? 2 : 1, e.x + e.w / 2, e.y + e.h / 2);
}
