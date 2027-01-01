import { Sound } from './audio.js';
import { say } from './dialog.js';
import { burst } from './effects.js';
import { startEnding } from './ending.js';
import { moveFoe, shoot } from './foe-moves.js';
import { game } from './state.js';

const PHASES = {
  wake(e, target, angry) {
    e.heading = 1;
    walkFor(e, 90);
    PHASES.walk(e, target, angry);
  },
  walk(e, { dx, dy }, angry) {
    if (!moveFoe(e, e.heading * (angry ? 1.1 : 0.75), 0)) e.heading *= -1;
    moveFoe(e, 0, Math.sign(dy) * 0.3);
    if (e.timer % (angry ? 40 : 60) === 0) spray(e, Math.atan2(dy, dx), angry ? [-0.4, 0, 0.4] : [0]);
    if (e.timer <= 0) Object.assign(e, { phase: 'aim', timer: angry ? 26 : 40 });
  },
  aim(e, { dx, dy, distance }, angry) {
    if (e.timer > 0) return;
    const speed = angry ? 2.5 : 2;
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
    walkFor(e, 100);
    game.shake = 8;
    Sound.fx('push');
  },
  stun(e) {
    if (e.timer <= 0) walkFor(e, 70);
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

const walkFor = (e, ticks) => Object.assign(e, { phase: 'walk', timer: ticks });

function spray(e, angle, spread) {
  for (const offset of spread)
    shoot(e.x + 20, e.y + 26, Math.cos(angle + offset) * 1.35, Math.sin(angle + offset) * 1.35);
}

export function updateBoss(e, target) {
  PHASES[e.phase](e, target, e.hp <= 8);
}

function defeat(e) {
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
