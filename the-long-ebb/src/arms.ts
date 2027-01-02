import { DIR } from './grid.ts';
import type { Quest } from './quest.ts';
import { game, input } from './state.ts';
import type { Point } from './types.ts';

// The arms of the direction pad. Their order is what quest.missing counts, a quarter turn each.
export const ARMS = ['left', 'up', 'right', 'down'] as const;
export type Arm = (typeof ARMS)[number];

// bitten: one arm gone. second: that one taped back, the next gone. taped: both taped.
export type ArmState = 'whole' | 'bitten' | 'second' | 'taped';

// The quarter turns of the room's puzzles, and of the first arm bitten off.
export const quarters = (quest: Quest = game.quest) => (quest.missing ?? 0) & 3;

export function lostArm(quest: Quest = game.quest): Arm | null {
  if (quest.arms === 'bitten') return ARMS[quarters(quest)];
  if (quest.arms === 'second') return ARMS[(quarters(quest) + 1) & 3];
  return null;
}

// The step in the missing direction, for the spitter and the lanes.
export const missingStep = (): Point => [DIR.L, DIR.U, DIR.R, DIR.D][quarters()];

// Which way Wren is steered: a bitten direction is dead, whatever holds it down.
export function walkInput() {
  const lost = lostArm();
  const held = (arm: Arm) => (arm !== lost && input.held[arm] ? 1 : 0);
  return { x: held('right') - held('left'), y: held('down') - held('up') };
}
