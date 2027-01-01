import { overlap, ROOM_COLS, ROOM_ROWS, TILE } from './grid.ts';
import { game, player } from './state.ts';
import type { Entity, Point, Room, RoomPlace } from './types.ts';
import { MAPS } from './world.ts';

// undefined: outside the island.
export type Tile = string | undefined;

const SOLID = 'TPRWrhwSfnLQBXKZbq#te';
const SOLID_FOR_FOES = 'ODdE';

export const isOneOf = (tiles: string, tile: Tile) => tile !== undefined && tiles.includes(tile);

export const isWater = (tile: Tile) => tile === '~' || tile === '=';

export const inRoom = (tx: number, ty: number) => tx >= 0 && ty >= 0 && tx < ROOM_COLS && ty < ROOM_ROWS;

export const currentMap = () => MAPS[game.quest.map];

export const isIndoors = () => currentMap().dungeon || currentMap().theme === 'cave';

export const currentRoom = (): Room => ({
  rx: game.quest.rx,
  ry: game.quest.ry,
  changes: game.roomChanges,
  shuttersMayClose: game.shuttersMayClose,
});

export const roomRows = (rx: number, ry: number) => currentMap().rooms[`${rx},${ry}`];

export const currentRows = ({ rx, ry }: RoomPlace = game.quest) => roomRows(rx, ry) ?? [];

export const roomHas = (tile: string, room?: RoomPlace) => currentRows(room).some(row => row.includes(tile));

export const roomKey = ({ rx, ry }: RoomPlace = game.quest) => `${game.quest.map}:${rx},${ry}` as const;

export const toIsland = (tx: number, ty: number): Point => [
  game.quest.rx * ROOM_COLS + tx,
  game.quest.ry * ROOM_ROWS + ty,
];

const tileKey = (x: number, y: number) => `${game.quest.map}:${x},${y}`;

function drawnTile(x: number, y: number): string | undefined {
  const row = roomRows(Math.floor(x / ROOM_COLS), Math.floor(y / ROOM_ROWS))?.at(y % ROOM_ROWS);
  return row?.at(x % ROOM_COLS);
}

export function tileAt(x: number, y: number, changes = game.roomChanges): Tile {
  const key = tileKey(x, y);
  return changes[key] || game.quest.mod[key] || drawnTile(x, y);
}

export const changeForever = (x: number, y: number, tile: string) => {
  game.quest.mod[tileKey(x, y)] = tile;
};

export const clearUntilLeaving = (tx: number, ty: number) => {
  game.roomChanges[tileKey(...toIsland(tx, ty))] = '.';
};

const standsOnlyInCurrentRoom = (tile: Tile) => tile === 'C' || tile === 'b';

export const roomTile = (tx: number, ty: number) => {
  const tile = tileAt(...toIsland(tx, ty));
  return standsOnlyInCurrentRoom(tile) && !inRoom(tx, ty) ? '.' : tile;
};

const plateFlag = (room?: RoomPlace) => `plate:${roomKey(room)}`;
const clearedFlag = (room?: RoomPlace) => `clr:${roomKey(room)}`;

export const isPlateDown = (room?: RoomPlace) => !!game.quest.flags[plateFlag(room)];

export const isCleared = (room?: RoomPlace) => !!game.quest.flags[clearedFlag(room)];

export const pressPlate = () => {
  game.quest.flags[plateFlag()] = 1;
};

export const markCleared = () => {
  game.quest.flags[clearedFlag()] = 1;
};

export const shuttersOpen = (room = currentRoom()) =>
  roomHas('_', room) ? isPlateDown(room) : isCleared(room) || !room.shuttersMayClose;

export function isSolid(tile: Tile, forFoe?: boolean) {
  if (tile === undefined || SOLID.includes(tile)) return true;
  if (tile === '~') return !!game.quest.tide;
  if (tile === '=') return !game.quest.tide;
  if (tile === 'C') return !shuttersOpen();
  return !!forFoe && SOLID_FOR_FOES.includes(tile);
}

export function anyTile(
  x: number,
  y: number,
  w: number,
  h: number,
  test: (tile: Tile, tx: number, ty: number) => unknown,
) {
  for (let ty = Math.floor(y / TILE); ty <= Math.floor((y + h - 1) / TILE); ty++)
    for (let tx = Math.floor(x / TILE); tx <= Math.floor((x + w - 1) / TILE); tx++)
      if (test(roomTile(tx, ty), tx, ty)) return true;
  return false;
}

export const isObstacle = (e: Entity) =>
  (e.type === 'npc' && e.kind !== 'note') || (e.type === 'chest' && !e.hidden) || e.type === 'block';

const playerTouches = (e: Entity, x: number, y: number) =>
  overlap(x + 4, y + 8, 8, 7, e.x + 1, e.y + 2, 14, 13);

export const playerBlocked = (x: number, y: number) =>
  anyTile(x + 4, y + 8, 8, 7, tile => isSolid(tile)) ||
  game.entities.some(e => isObstacle(e) && playerTouches(e, x, y) && !playerTouches(e, player.x, player.y));

export const playerOnWater = () => anyTile(player.x + 4, player.y + 8, 8, 7, isWater);
