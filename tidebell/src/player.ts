import { Sound } from './audio.ts';
import { ROOM_H, SCREEN_W } from './canvas.ts';
import { hurtPlayer } from './combat.ts';
import { clamp, DIR, overlap, TILE } from './grid.ts';
import { interact, unlockDoor } from './interact.ts';
import { ITEMS, useItem } from './items.ts';
import type { Quest } from './quest.ts';
import { clearBushesAt, enterRoom, turnTide, warp } from './rooms.ts';
import { game, input, player } from './state.ts';
import { isBusy, isReady, swing, updateSword } from './sword.ts';
import {
  anyTile,
  currentRoom,
  isObstacle,
  isOneOf,
  isSolid,
  playerBlocked,
  roomHas,
  roomRows,
  roomTile,
  shuttersOpen,
  toIsland,
} from './tiles.ts';
import type { Block, Point } from './types.ts';
import { DOORS, MAPS } from './world.ts';

const VILLAGE_SQUARE: Quest['ret'] & {} = [1, 2, 48, 95];

export function updatePlayer() {
  if (player.safe > 0) player.safe--;
  if (player.fall) return climbOut();
  hopOn();
  useButtons();
  if (game.dialog || game.wave) return;
  updateSword();
  move();
  if (fallIntoPit() || useDoorway()) return;
  closeShuttersBehindPlayer();
  leaveRoom();
}

function climbOut() {
  player.fall--;
  if (player.fall) return;
  [player.x, player.y] = player.entry;
  player.safe = 0;
  if (playerBlocked(player.x, player.y)) turnTide();
  hurtPlayer(1, player.x + 8, player.y + 8);
  player.pushX = player.pushY = 0;
}

function hopOn() {
  if (player.z <= 0) return;
  player.z = Math.max(0, player.z + player.vz);
  player.vz -= 0.165;
}

function useButtons() {
  if (input.hit.A && !interact() && game.quest.sword && !isBusy()) swing();
  for (const item of ITEMS) {
    if (game.dialog || game.wave) return;
    if (input.hit[item] && game.quest.items.includes(item) && !isBusy()) useItem(item);
  }
}

function step(dx: number, dy: number) {
  const [signX, signY] = [Math.sign(dx), Math.sign(dy)];
  for (let left = Math.abs(dx + dy); left > 0; left--) {
    const length = Math.min(1, left);
    const x = player.x + signX * length;
    const y = player.y + signY * length;
    if (playerBlocked(x, y)) return false;
    player.x = x;
    player.y = y;
  }
  return true;
}

function move() {
  const thrownBack = bePushed();
  const { x, y } = input;
  const standsToSwing = (player.swing && !player.z) || player.spin;
  if (thrownBack || standsToSwing || !(x || y)) {
    player.push = 0;
    player.walk = 0;
    return;
  }
  if (!isReady()) turn(x, y);
  player.walk++;
  const speed = 1.2 * (x && y ? 0.76 : 1) * (isReady() ? 0.75 : 1);
  const freeX = !x || step(x * speed, 0);
  const freeY = !y || step(0, y * speed);
  const againstWall = x && y ? false : !freeX || !freeY;
  if (!againstWall) {
    player.push = 0;
    return;
  }
  slideRoundCorner(x, y);
  pushAhead();
}

function bePushed() {
  const { pushX, pushY } = player;
  if (Math.abs(pushX) + Math.abs(pushY) <= 0.3) return false;
  if (player.x + pushX > -3 && player.x + pushX < 147) step(pushX, 0);
  if (player.y + pushY > -6 && player.y + pushY < 115) step(0, pushY);
  player.pushX *= 0.8;
  player.pushY *= 0.8;
  return player.safe > 56;
}

function turn(x: number, y: number) {
  const [dx, dy] = DIR[player.dir];
  const sideways = x > 0 ? 'R' : 'L';
  if (x && !y) player.dir = sideways;
  else if (y && !x) player.dir = y > 0 ? 'D' : 'U';
  else if (dx * x + dy * y <= 0) player.dir = sideways;
}

function slideRoundCorner(x: number, y: number) {
  for (const side of [1, -1])
    for (let gap = 1; gap <= 7; gap++) {
      const aside = x ? [0, side] : [side, 0];
      if (playerBlocked(player.x + x + aside[0] * gap, player.y + y + aside[1] * gap)) continue;
      step(aside[0] * 0.8, aside[1] * 0.8);
      break;
    }
}

function pushAhead() {
  const [dx, dy] = DIR[player.dir];
  const x = player.x + 8 + dx * 8;
  const y = player.y + 11 + dy * 8;
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (isOneOf('KZ', roomTile(tx, ty))) unlockDoor(tx, ty);
  const block = game.entities.find(
    (e): e is Block => e.type === 'block' && !e.moving && overlap(x - 1, y - 1, 2, 2, e.x, e.y, 16, 16),
  );
  player.push = block ? player.push + 1 : 0;
  if (!block || player.push <= 14) return;
  player.push = 0;
  if (!hasRoomFor(block, block.x / TILE + dx, block.y / TILE + dy)) return;
  Object.assign(block, { moving: TILE, dx, dy });
  Sound.fx('push');
}

function hasRoomFor(block: Block, tx: number, ty: number) {
  const tile = roomTile(tx, ty);
  if (isSolid(tile) || isOneOf('OCE', tile) || tx <= 0 || tx >= 9 || ty <= 0 || ty >= 7) return false;
  return !game.entities.some(
    e =>
      e !== block &&
      (isObstacle(e) || e.foe) &&
      overlap(tx * TILE + 1, ty * TILE + 1, 14, 14, e.x, e.y, 16, 16),
  );
}

const tileUnderfoot = () => [Math.floor((player.x + 8) / TILE), Math.floor((player.y + 12) / TILE)];

function fallIntoPit() {
  const [tx, ty] = tileUnderfoot();
  const isPit = (x: number, y: number) => roomTile(Math.floor(x / TILE), Math.floor(y / TILE)) === 'O';
  const overPit = [-3, 3].every(
    d => isPit(player.x + 8 + d, player.y + 12) && isPit(player.x + 8, player.y + 12 + d),
  );
  if (player.z || !overPit) return false;
  Object.assign(player, { fall: 40, charge: 0, swing: 0, x: tx * TILE, y: ty * TILE - 2 });
  Sound.fx('fall');
  return true;
}

function useDoorway() {
  const { quest } = game;
  const [tx, ty] = tileUnderfoot();
  const tile = roomTile(tx, ty);
  const interior = isOneOf('Dd', tile) && !player.z && DOORS[`${toIsland(tx, ty)}`];
  if (interior) {
    const { w, h } = MAPS[interior];
    quest.ret = [quest.rx, quest.ry, tx * TILE, (ty + 1) * TILE - 1];
    warp(interior, w === 3 ? 1 : 0, h - 1, 72, 90, 'U');
    return true;
  }
  if (tile !== 'E' || player.y <= 98) return false;
  warp('over', ...(quest.ret || VILLAGE_SQUARE), 'D');
  return true;
}

function closeShuttersBehindPlayer() {
  if (game.shuttersMayClose || anyTile(player.x + 2, player.y + 6, 12, 11, tile => tile === 'C')) return;
  game.shuttersMayClose = true;
  if (roomHas('C') && !shuttersOpen()) Sound.fx('door');
}

function leaveRoom() {
  const nx = player.x < -4 ? -1 : player.x > 148 ? 1 : 0;
  const ny = player.y < -7 ? -1 : player.y > 116 ? 1 : 0;
  if (!nx && !ny) return;
  const { rx, ry } = game.quest;
  if (!roomRows(rx + nx, ry + ny)) {
    player.x = clamp(player.x, -3, 147);
    player.y = clamp(player.y, -6, 115);
    return;
  }
  const oldRoom = currentRoom();
  const from: Point = [player.x - nx * SCREEN_W, player.y - ny * ROOM_H];
  const to: Point = [nx ? (nx > 0 ? 1 : 143) : player.x, ny ? (ny > 0 ? -5 : 112) : player.y];
  enterRoom(rx + nx, ry + ny);
  clearBushesAt(...to);
  game.particles = [];
  player.charge = 0;
  player.entry = to;
  game.slide = { nx, ny, ticks: 0, length: nx ? 34 : 28, oldRoom, from, to };
}
