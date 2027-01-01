import { Sound } from './audio.js';
import { strike } from './combat.js';
import { DIR8 } from './grid.js';
import { BLOCKED_UNTIL_RELEASE, game, input, player } from './state.js';

const SWING_TICKS = 15;
const SPIN_TICKS = 24;
export const FULL_CHARGE = 45;
const READY_CHARGE = 8;

const SWING = { R: ['U', 'UR', 'R'], L: ['U', 'UL', 'L'], U: ['R', 'UR', 'U'], D: ['L', 'DL', 'D'] };
const SPIN = ['D', 'DR', 'R', 'UR', 'U', 'UL', 'L', 'DL', 'D'];

export const spinDirection = () =>
  SPIN[Math.min(8, Math.floor(((SPIN_TICKS - player.spin) / SPIN_TICKS) * SPIN.length))];

export const isReady = () => player.charge > READY_CHARGE;

export function swordDirection() {
  if (player.spin) return spinDirection();
  if (player.swing) return SWING[player.dir][Math.min(2, Math.floor((SWING_TICKS - player.swing) / 3))];
  return isReady() ? player.dir : null;
}

export const isBusy = () => !!(player.swing || player.spin);

export function swing() {
  player.swing = SWING_TICKS;
  player.charge = 0;
  Sound.fx('sword');
}

export function updateSword() {
  if (player.swing) player.swing--;
  if (player.spin) player.spin--;
  chargeSpin();
  if (!isBusy()) return;
  const [dx, dy] = DIR8[swordDirection()];
  strike(
    player.x + 8 + dx * 14 - 8,
    player.y + 8 + dy * 14 - 8 - player.z,
    game.quest.sword * (player.spin ? 2 : 1),
  );
}

function chargeSpin() {
  if (!input.held.A) {
    if (player.charge >= FULL_CHARGE && !player.swing) {
      player.spin = SPIN_TICKS;
      Sound.fx('spin');
    }
    player.charge = 0;
  } else if (game.quest.sword && !isBusy() && player.charge !== BLOCKED_UNTIL_RELEASE) {
    player.charge++;
    if (player.charge === FULL_CHARGE) Sound.fx('charge');
  }
}
