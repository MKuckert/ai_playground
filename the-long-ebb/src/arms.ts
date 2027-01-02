import { DIR } from './grid.ts';
import { SECOND_ARENA } from './puzzles.ts';
import type { Quest } from './quest.ts';
import { game, input } from './state.ts';
import type { Point } from './types.ts';

export const ARMS = ['left', 'up', 'right', 'down'] as const;
export type Arm = (typeof ARMS)[number];

export type ArmState = 'whole' | 'bitten' | 'second' | 'taped';

export const firstArm = (quest: Quest = game.quest) => (quest.missing ?? 0) & 3;
export const secondArm = (quest: Quest = game.quest) => (firstArm(quest) + 1) & 3;

export const quarters = (room = game.quest.rx) => (room === SECOND_ARENA ? secondArm() : firstArm());

export function lostArm(quest: Quest = game.quest): Arm | null {
  if (quest.arms === 'bitten') return ARMS[firstArm(quest)];
  if (quest.arms === 'second') return ARMS[secondArm(quest)];
  return null;
}

export const missingStep = (): Point => [DIR.L, DIR.U, DIR.R, DIR.D][quarters()];

export function walkInput() {
  const lost = lostArm();
  const held = (arm: Arm) => (arm !== lost && input.held[arm] ? 1 : 0);
  return { x: held('right') - held('left'), y: held('down') - held('up') };
}
