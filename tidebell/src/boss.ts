import { Sound } from './audio.ts';
import { say } from './dialog.ts';
import { burst } from './effects.ts';
import { startEnding } from './ending.ts';
import { moveFoe, shoot } from './foe-moves.ts';
import { game } from './state.ts';
import type { Boss, Target } from './types.ts';

const WALK_TICKS = 150;
const LOADING_TICKS = 28;

const CALM = { walk: 0.6, charge: 1.6, aimTicks: 52, shotEvery: 80, spread: [0] };
const ANGRY: typeof CALM = { walk: 0.85, charge: 2, aimTicks: 38, shotEvery: 50, spread: [-0.4, 0, 0.4] };

export const ticksToShot = (e: Boss) => {
  const { shotEvery } = moodOf(e);
  return e.phase === 'walk' && e.timer >= shotEvery ? e.timer % shotEvery : Infinity;
};

export const loadedShot = (e: Boss) => Math.max(0, 1 - ticksToShot(e) / LOADING_TICKS);

const moodOf = (e: Boss) => (e.hp <= 8 ? ANGRY : CALM);

const PHASES: Record<Boss['phase'], (e: Boss, target: Target, mood: typeof CALM) => void> = {
  wake(e) {
    e.heading = 1;
    startWalking(e);
  },
  walk(e, { dx, dy }, mood) {
    if (ticksToShot(e) === 0) spray(e, Math.atan2(dy, dx), mood.spread);
    if (loadedShot(e)) return;
    if (!moveFoe(e, e.heading * mood.walk, 0)) e.heading *= -1;
    moveFoe(e, 0, Math.sign(dy) * 0.2);
    if (e.timer <= 0) Object.assign(e, { phase: 'aim', timer: mood.aimTicks });
  },
  aim(e, { dx, dy, distance }, mood) {
    if (e.timer > 0) return;
    const speed = mood.charge;
    Object.assign(e, {
      phase: 'charge',
      timer: 80,
      vx: (dx / distance) * speed,
      vy: (dy / distance) * speed,
    });
    Sound.fx('spin');
  },
  charge(e) {
    const freeX = moveFoe(e, e.vx, 0);
    const freeY = moveFoe(e, 0, e.vy);
    const crashed = (!freeX && !freeY) || (!freeX && Math.abs(e.vx) > 1) || (!freeY && Math.abs(e.vy) > 1);
    if (e.timer > 0 && !crashed) return;
    startWalking(e);
    game.shake = 8;
    Sound.fx('push');
  },
  stun(e) {
    if (e.timer <= 0) startWalking(e);
  },
  die(e) {
    if (e.timer % 10 === 0) {
      const x = e.x + Math.random() * 40;
      const y = e.y + Math.random() * 34;
      burst(x, y, '#ffe45c', 10, 2);
      burst(x, y, '#fff', 6);
      Sound.fx('hit');
      game.shake = 5;
    }
    if (e.timer <= 0) defeat(e);
  },
};

const startWalking = (e: Boss) => Object.assign(e, { phase: 'walk', timer: WALK_TICKS });

function spray(e: Boss, angle: number, spread: number[]) {
  for (const offset of spread)
    shoot(e.x + 20, e.y + 26, Math.cos(angle + offset) * 1.35, Math.sin(angle + offset) * 1.35);
}

export function updateBoss(e: Boss, target: Target) {
  if (e.stunProof > 0) e.stunProof--;
  PHASES[e.phase](e, target, moodOf(e));
}

function defeat(e: Boss) {
  e.dead = true;
  Sound.fx('boom');
  game.shake = 16;
  game.quest.won = 1;
  game.quest.hp = game.quest.max;
  game.heldUp = 'bell';
  say(
    [
      'The old crab drops its stolen shell, says something rude in Crab, and scuttles off sideways.',
      'The great bell is free. Wren sets a shoulder to it, and pushes...',
    ],
    { onClose: startEnding },
  );
}
