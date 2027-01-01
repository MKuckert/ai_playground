import { tr } from './lang.js';
import { game } from './state.js';
import { MAPS } from './world.js';

const TICKS_PER_MINUTE = 60 * 60;

// Like a chessboard, from the top left: column letter, then row number.
export const COLUMN_LETTERS = 'ABCD';

const roomLabel = (rx, ry) => `${COLUMN_LETTERS[rx]}${ry + 1}`;

export const islandRoom = (quest = game.quest) =>
  quest.map === 'over' ? [quest.rx, quest.ry] : quest.ret || [1, 2];

// A dungeon has rooms of its own. A house is named after the island room it stands in.
export const placeName = (quest = game.quest) => {
  const { name, w, h } = MAPS[quest.map];
  return `${tr(name)} ${w * h > 1 ? roomLabel(quest.rx, quest.ry) : roomLabel(...islandRoom(quest))}`;
};

export const playTime = (quest = game.quest) => {
  const minutes = Math.floor(quest.time / TICKS_PER_MINUTE);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
};
