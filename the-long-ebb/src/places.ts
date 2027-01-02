import { ROOM_H, SCREEN_W } from './canvas.ts';
import { TILE } from './grid.ts';
import { tr } from './lang.ts';
import type { Checkpoint } from './quest.ts';
import { game, player } from './state.ts';
import type { Point } from './types.ts';
import { MAPS } from './world.ts';

const TICKS_PER_MINUTE = 60 * 60;

// Hush has five columns, the Sluiceworks a row of twelve fields.
export const COLUMN_LETTERS = 'ABCDEFGHIJKL';

// The field Wren stands in, which in a joined room is not always the room's first one.
export const fieldOf = ({ rx, ry, x, y }: Checkpoint): Point => [
  rx + Math.floor((x + TILE / 2) / SCREEN_W),
  ry + Math.floor((y + TILE / 2) / ROOM_H),
];

export const placeName = (at: Checkpoint = { ...game.quest, x: player.x, y: player.y }) => {
  const name = tr(MAPS[at.map].name);
  if (at.map !== 'south' && at.map !== 'sluice') return name;
  const [rx, ry] = fieldOf(at);
  return `${name} ${COLUMN_LETTERS[rx]}${ry + 1}`;
};

export const playTime = (quest: { time: number } = game.quest) => {
  const minutes = Math.floor(quest.time / TICKS_PER_MINUTE);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
};
