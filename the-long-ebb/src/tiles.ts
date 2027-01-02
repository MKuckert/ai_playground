import { quarters, SECOND_ARENA } from './arms.ts';
import { overlap, ROOM_COLS, ROOM_ROWS, TILE } from './grid.ts';
import { sluiceRows } from './puzzles.ts';
import { game, player } from './state.ts';
import type { Entity, Point, Rect, Room, RoomPlace } from './types.ts';
import { type IslandMap, MAPS } from './world.ts';

// undefined: outside the island.
export type Tile = string | undefined;

const SOLID = 'TPRWrhwSfnNQBXKZbq#teiglaFk';
const SOLID_FOR_FOES = 'ODdEo';

export const isOneOf = (tiles: string, tile: Tile) => tile !== undefined && tiles.includes(tile);

export const isWater = (tile: Tile) => tile === '~' || tile === '=';

export const currentMap = () => MAPS[game.quest.map];

export const isIndoors = () => currentMap().dungeon || currentMap().theme === 'cave';

export const currentRoom = (): Room => ({
  rx: game.quest.rx,
  ry: game.quest.ry,
  changes: game.roomChanges,
  shuttersMayClose: game.shuttersMayClose,
});

// The rooms of the Sluiceworks are turned to match the missing arm.
export const roomRows = (rx: number, ry: number) => {
  if (game.quest.map !== 'sluice') return currentMap().rooms[`${rx},${ry}`];
  // The second arena gets its stair once the Gnawer is beaten; the first never has one.
  const stair = rx !== 10 && (rx !== SECOND_ARENA || !!game.quest.flags.gnawer);
  return ry ? undefined : sluiceRows(rx, quarters(rx), stair);
};

// The fields of the room around a field: one of them, or the joined ones.
export const roomAt = (rx: number, ry: number, map: IslandMap = currentMap()): Rect =>
  map.joined?.find(([x, y, w, h]) => rx >= x && ry >= y && rx < x + w && ry < y + h) ?? [rx, ry, 1, 1];

export function roomSize({ rx, ry }: RoomPlace = game.quest) {
  const [, , w, h] = roomAt(rx, ry);
  return { cols: w * ROOM_COLS, rows: h * ROOM_ROWS };
}

export function inRoom(tx: number, ty: number) {
  const { cols, rows } = roomSize();
  return tx >= 0 && ty >= 0 && tx < cols && ty < rows;
}

export function currentRows({ rx, ry }: RoomPlace = game.quest) {
  const [, , w, h] = roomAt(rx, ry);
  return Array.from({ length: h * ROOM_ROWS }, (_, y) =>
    Array.from(
      { length: w },
      (_, x) => roomRows(rx + x, ry + Math.floor(y / ROOM_ROWS))?.[y % ROOM_ROWS] ?? '',
    ).join(''),
  );
}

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

// Nothing opens the way back: the sea is over whatever was there.
const isDrowned = (x: number, y: number) =>
  game.quest.map === 'causeway' && y >= 0 && y < game.quest.flood && x >= 0 && x < ROOM_COLS;

export function tileAt(x: number, y: number, changes = game.roomChanges): Tile {
  const key = tileKey(x, y);
  if (isDrowned(x, y)) return 'W';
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
  roomHas('_', room) ? isPlateDown(room) || game.works.pressed : isCleared(room) || !room.shuttersMayClose;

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
  (e.type === 'npc' && e.kind !== 'note') ||
  (e.type === 'chest' && !e.hidden) ||
  (e.type === 'hermit' && !e.gone) ||
  e.type === 'block';

const playerTouches = (e: Entity, x: number, y: number) =>
  overlap(x + 4, y + 8, 8, 7, e.x + 1, e.y + 2, 14, 13);

export const playerBlocked = (x: number, y: number) =>
  anyTile(x + 4, y + 8, 8, 7, tile => isSolid(tile)) ||
  game.entities.some(e => isObstacle(e) && playerTouches(e, x, y) && !playerTouches(e, player.x, player.y));

export const playerOnWater = () => anyTile(player.x + 4, player.y + 8, 8, 7, isWater);
