import { hurtPlayer } from './combat.ts';
import { moveFoe, shoot } from './foe-moves.ts';
import { updateGnawer } from './gnawer.ts';
import { DIR, overlap } from './grid.ts';
import { updateListener } from './listener.ts';
import { game, player } from './state.ts';
import type {
  Bat,
  Crab,
  Direction,
  Foe,
  FoeState,
  Guard,
  Handler,
  Handlers,
  OfType,
  Slime,
  Target,
} from './types.ts';

const START: { [T in Foe['type']]: Partial<OfType<Foe, T>> & Pick<OfType<Foe, T>, 'phase' | 'hp'> } = {
  slime: { hp: 1, phase: 'rest' },
  crab: { hp: 2, phase: 'rest' },
  bat: { hp: 1, phase: 'hang' },
  guard: { hp: 4, phase: 'patrol' },
  listener: { hp: 2, phase: 'listen', goal: [0, 0], home: [0, 0], pause: 0, twitch: 0, stuck: 0 },
  gnawer: { hp: 2, phase: 'pace', patience: 0 },
};

type StartState = Partial<FoeState> & Pick<FoeState, 'x' | 'y' | 'timer'>;

export function newCreature(type: Foe['type'], state: StartState) {
  const creature = {
    type,
    foe: true,
    angle: 0,
    vx: 0,
    vy: 0,
    vz: 0,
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
  };
  return creature as Foe;
}

const HOP = { lift: 1.9, speed: 0.85, stray: 0.9 };

const between = (min: number, span: number) => Math.floor(min + Math.random() * span);

const pick = (directions: string) => directions[Math.floor(Math.random() * directions.length)] as Direction;

const towards = (dx: number, dy: number): Direction => {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'R' : 'L';
  return dy > 0 ? 'D' : 'U';
};

function slime(e: Slime, { dx, dy, distance }: Target) {
  if (e.phase === 'rest' && e.timer <= 0) {
    const towardsPlayer = distance < 90 || Math.random() < 0.5 ? HOP.speed : -HOP.speed;
    const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * HOP.stray;
    e.phase = 'hop';
    e.vz = HOP.lift;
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
  e.timer = between(35, 40);
}

function crab(e: Crab, { distance }: Target) {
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

function spit(e: Crab) {
  if (e.dead || !game.entities.includes(e) || game.mode !== 'play' || game.dialog || game.slide || game.theft)
    return;
  const [dx, dy] = DIR[towards(player.x - e.x, player.y - e.y)];
  shoot(e.x + 8, e.y + 8, dx * 1.25, dy * 1.25);
}

function bat(e: Bat, { dx, dy, distance }: Target) {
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

function guard(e: Guard, { dx, dy, distance }: Target) {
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

const BEHAVIOR: Handlers<Foe, [Target]> = {
  slime,
  crab,
  bat,
  guard,
  listener: updateListener,
  gnawer: updateGnawer,
};

export function updateFoe(e: Foe) {
  e.ticks++;
  if (e.safe > 0) e.safe--;
  if (Math.abs(e.pushX) + Math.abs(e.pushY) > 0.2) {
    moveFoe(e, e.pushX, e.pushY);
    e.pushX *= 0.82;
    e.pushY *= 0.82;
    return;
  }
  e.timer--;
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const wasDazed = e.phase === 'dazed';
  (BEHAVIOR[e.type] as Handler<Foe, [Target]>)(e, { dx, dy, distance: Math.hypot(dx, dy) || 1 });
  if (!wasDazed) touchPlayer(e);
}

// A foe in one of these states cannot hurt.
const HARMLESS = ['fall', 'bite', 'drag', 'under', 'climb'];

function touchPlayer(e: Foe) {
  if (e.dead || HARMLESS.includes(e.phase) || e.z >= 9 || player.z >= 7) return;
  const inset = 3;
  if (overlap(player.x + 4, player.y + 5, 8, 9, e.x + inset, e.y + inset, e.w - inset * 2, e.h - inset * 2))
    hurtPlayer(e.type === 'guard' ? 2 : 1, e.x + e.w / 2, e.y + e.h / 2);
}
