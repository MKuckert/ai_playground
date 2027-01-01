import { tr } from './lang.ts';
import type { Checkpoint, Quest } from './quest.ts';
import { game } from './state.ts';
import type { Point } from './types.ts';
import { MAPS } from './world.ts';

const TICKS_PER_MINUTE = 60 * 60;

export const COLUMN_LETTERS = 'ABCD';

const roomLabel = (rx: number, ry: number) => `${COLUMN_LETTERS[rx]}${ry + 1}`;

export const islandRoom = (quest: Checkpoint & Pick<Quest, 'ret'> = game.quest): Point =>
  quest.map === 'over' ? [quest.rx, quest.ry] : quest.ret ? [quest.ret[0], quest.ret[1]] : [1, 2];

export const placeName = (quest = game.quest) => {
  const { name, w, h } = MAPS[quest.map];
  return `${tr(name)} ${w * h > 1 ? roomLabel(quest.rx, quest.ry) : roomLabel(...islandRoom(quest))}`;
};

export const playTime = (quest = game.quest) => {
  const minutes = Math.floor(quest.time / TICKS_PER_MINUTE);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
};
