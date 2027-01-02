import { DIR } from './grid.ts';
import type { Quest } from './quest.ts';
import { game, input } from './state.ts';
import type { Point } from './types.ts';

// The arms of the direction pad. Their order is what quest.missing counts, a quarter turn each.
export const ARMS = ['left', 'up', 'right', 'down'] as const;
export type Arm = (typeof ARMS)[number];

// bitten: one arm gone. second: that one taped back, the next gone. taped: both taped.
export type ArmState = 'whole' | 'bitten' | 'second' | 'taped';

// The field of the Sluiceworks in which the Gnawer has already bitten off the second arm.
export const SECOND_ARENA = 11;

export const firstArm = (quest: Quest = game.quest) => (quest.missing ?? 0) & 3;
export const secondArm = (quest: Quest = game.quest) => (firstArm(quest) + 1) & 3;

// Which way a room of the Sluiceworks is turned: every room for the first arm, the second arena for the next.
export const quarters = (room = game.quest.rx) => (room === SECOND_ARENA ? secondArm() : firstArm());

export function lostArm(quest: Quest = game.quest): Arm | null {
  if (quest.arms === 'bitten') return ARMS[firstArm(quest)];
  if (quest.arms === 'second') return ARMS[secondArm(quest)];
  return null;
}

// The step in the direction this room is turned to, for the spitter and the lanes.
export const missingStep = (): Point => [DIR.L, DIR.U, DIR.R, DIR.D][quarters()];

// Which way Wren is steered: a bitten direction is dead, whatever holds it down.
export function walkInput() {
  const lost = lostArm();
  const held = (arm: Arm) => (arm !== lost && input.held[arm] ? 1 : 0);
  return { x: held('right') - held('left'), y: held('down') - held('up') };
}
