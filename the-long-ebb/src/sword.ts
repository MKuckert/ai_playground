import { Sound } from './audio.ts';
import { strike } from './combat.ts';
import { DIR8 } from './grid.ts';
import { hear } from './listener.ts';
import { BLOCKED_UNTIL_RELEASE, game, input, player } from './state.ts';
import type { Direction, Direction8 } from './types.ts';

const SWING_TICKS = 15;
const SPIN_TICKS = 24;
export const FULL_CHARGE = 45;
const READY_CHARGE = 8;

const SWING: Record<Direction, Direction8[]> = {
  R: ['U', 'UR', 'R'],
  L: ['U', 'UL', 'L'],
  U: ['R', 'UR', 'U'],
  D: ['L', 'DL', 'D'],
};
const SPIN: Direction8[] = ['D', 'DR', 'R', 'UR', 'U', 'UL', 'L', 'DL', 'D'];

export const spinDirection = () =>
  SPIN[Math.min(8, Math.floor(((SPIN_TICKS - player.spin) / SPIN_TICKS) * SPIN.length))];

export const isReady = () => player.charge > READY_CHARGE;

export function swordDirection(): Direction8 | null {
  if (player.spin) return spinDirection();
  if (player.swing) return SWING[player.dir][Math.min(2, Math.floor((SWING_TICKS - player.swing) / 3))];
  return isReady() ? player.dir : null;
}

export const isBusy = () => !!(player.swing || player.spin);

export function swing() {
  player.swing = SWING_TICKS;
  player.charge = 0;
  Sound.fx('sword');
  hear(player.x + 8, player.y + 8);
}

export function updateSword() {
  if (player.swing) player.swing--;
  if (player.spin) player.spin--;
  chargeSpin();
  const direction = swordDirection();
  if (!isBusy() || !direction) return;
  const [dx, dy] = DIR8[direction];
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
