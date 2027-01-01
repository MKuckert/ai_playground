import { overlap, ROOM_COLS, ROOM_ROWS, TILE } from './grid.js';
import { game, player } from './state.js';
import { MAPS } from './world.js';

const SOLID = 'TPRWrhwSfnLQBXKZbq#te';
const SOLID_FOR_FOES = 'ODdE';

export const isWater = tile => tile === '~' || tile === '=';

export const inRoom = (tx, ty) => tx >= 0 && ty >= 0 && tx < ROOM_COLS && ty < ROOM_ROWS;

export const currentMap = () => MAPS[game.quest.map];

export const isIndoors = () => currentMap().dungeon || currentMap().theme === 'cave';

export const currentRoom = () => ({
  rx: game.quest.rx,
  ry: game.quest.ry,
  changes: game.roomChanges,
  shuttersMayClose: game.shuttersMayClose,
});

export const roomRows = (rx, ry) => currentMap().rooms[`${rx},${ry}`];

export const roomHas = (tile, { rx, ry } = game.quest) => roomRows(rx, ry).some(row => row.includes(tile));

export const roomKey = ({ rx, ry } = game.quest) => `${game.quest.map}:${rx},${ry}`;

export const toIsland = (tx, ty) => [game.quest.rx * ROOM_COLS + tx, game.quest.ry * ROOM_ROWS + ty];

const tileKey = (x, y) => `${game.quest.map}:${x},${y}`;

function drawnTile(x, y) {
  const row = roomRows(Math.floor(x / ROOM_COLS), Math.floor(y / ROOM_ROWS))?.at(y % ROOM_ROWS);
  return row?.at(x % ROOM_COLS);
}

export function tileAt(x, y, changes = game.roomChanges) {
  const key = tileKey(x, y);
  return changes[key] || game.quest.mod[key] || drawnTile(x, y);
}

export const changeForever = (x, y, tile) => {
  game.quest.mod[tileKey(x, y)] = tile;
};

export const clearUntilLeaving = (tx, ty) => {
  game.roomChanges[tileKey(...toIsland(tx, ty))] = '.';
};

const standsOnlyInCurrentRoom = tile => tile === 'C' || tile === 'b';

export const roomTile = (tx, ty) => {
  const tile = tileAt(...toIsland(tx, ty));
  return standsOnlyInCurrentRoom(tile) && !inRoom(tx, ty) ? '.' : tile;
};

const plateFlag = room => `plate:${roomKey(room)}`;
const clearedFlag = room => `clr:${roomKey(room)}`;

export const isPlateDown = room => !!game.quest.flags[plateFlag(room)];

export const isCleared = room => !!game.quest.flags[clearedFlag(room)];

export const pressPlate = () => {
  game.quest.flags[plateFlag()] = 1;
};

export const markCleared = () => {
  game.quest.flags[clearedFlag()] = 1;
};

export const shuttersOpen = (room = currentRoom()) =>
  roomHas('_', room) ? isPlateDown(room) : isCleared(room) || !room.shuttersMayClose;

export function isSolid(tile, forFoe) {
  if (tile === undefined || SOLID.includes(tile)) return true;
  if (tile === '~') return !!game.quest.tide;
  if (tile === '=') return !game.quest.tide;
  if (tile === 'C') return !shuttersOpen();
  return !!forFoe && SOLID_FOR_FOES.includes(tile);
}

export function anyTile(x, y, w, h, test) {
  for (let ty = Math.floor(y / TILE); ty <= Math.floor((y + h - 1) / TILE); ty++)
    for (let tx = Math.floor(x / TILE); tx <= Math.floor((x + w - 1) / TILE); tx++)
      if (test(roomTile(tx, ty), tx, ty)) return true;
  return false;
}

export const isObstacle = e =>
  (e.type === 'npc' && e.kind !== 'note') || (e.type === 'chest' && !e.hidden) || e.type === 'block';

const playerTouches = (e, x, y) => overlap(x + 4, y + 8, 8, 7, e.x + 1, e.y + 2, 14, 13);

export const playerBlocked = (x, y) =>
  anyTile(x + 4, y + 8, 8, 7, tile => isSolid(tile)) ||
  game.entities.some(e => isObstacle(e) && playerTouches(e, x, y) && !playerTouches(e, player.x, player.y));

export const playerOnWater = () => anyTile(player.x + 4, player.y + 8, 8, 7, isWater);
