import { missingStep, walkInput } from './arms.ts';
import { Sound } from './audio.ts';
import { BELT_SPEED, beltAt } from './belts.ts';
import { camera, cameraFor } from './camera.ts';
import { ROOM_H, SCREEN_W } from './canvas.ts';
import { arriveInHush } from './causeway.ts';
import { hurtPlayer } from './combat.ts';
import { say } from './dialog.ts';
import { clamp, DIR, overlap, TILE } from './grid.ts';
import { hasRoomForHermit, pushHermit } from './hermit.ts';
import { interact, unlockDoor } from './interact.ts';
import { ITEMS, useItem } from './items.ts';
import { fieldOf } from './places.ts';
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
  roomAt,
  roomHas,
  roomRows,
  roomSize,
  roomTile,
  shuttersOpen,
  toIsland,
} from './tiles.ts';
import type { Block, Direction, Hermit, Point } from './types.ts';
import { backToStart, enterSluice, restartRoom, tileAtFeet, updateWorks } from './works.ts';
import { DOORS, EXITS, MAPS, SHUT, SIGNS } from './world.ts';

const VILLAGE_SQUARE: Quest['ret'] & {} = ['north', 0, 0, 88, 79];

export function updatePlayer() {
  if (player.safe > 0) player.safe--;
  if (player.fall) return climbOut();
  hopOn();
  useButtons();
  if (game.dialog || game.wave) return;
  updateSword();
  move();
  if (game.quest.map === 'sluice') {
    carry();
    if (updateWorks() || game.dialog || game.bite) return;
  }
  if (fallIntoPit() || useDoorway() || useExit()) return;
  closeShuttersBehindPlayer();
  leaveRoom();
}

function climbOut() {
  player.fall--;
  if (player.fall) return;
  // The Gnawer keeps its bruises while Wren climbs out of a pit.
  if (game.quest.map === 'sluice')
    return game.entities.some(e => e.type === 'gnawer') ? backToStart() : restartRoom();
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

// Wren is narrower than a tile. Off the middle of a lane, the wall beside it would stop belts and hits.
export function pullToLane(most: number) {
  const [x, y] = [player.x + 8, player.y + 11.5];
  const sideways = missingStep()[0];
  const off = ((sideways ? y : x) % TILE) - TILE / 2;
  const pull = -Math.sign(off) * Math.min(most, Math.abs(off));
  if (sideways) step(0, pull);
  else step(pull, 0);
}

// Carried a little past the end of a belt, or Wren would stop on its edge.
const CARRY_PAST_END = 7;

function beltUnderfoot() {
  const [x, y] = [player.x + 8, player.y + 11.5];
  const here = beltAt(x, y);
  if (here) return here;
  for (const [dx, dy] of Object.values(DIR)) {
    const behind = beltAt(x - dx * CARRY_PAST_END, y - dy * CARRY_PAST_END);
    if (behind && behind[0] === dx && behind[1] === dy) return behind;
  }
  return null;
}

function carry() {
  const belt = beltUnderfoot();
  if (belt) {
    const [dx, dy] = belt;
    if (!(dx ? step(dx * BELT_SPEED, 0) : step(0, dy * BELT_SPEED))) pullToLane(1);
  }
  // Over the edge of a pit: all the way in.
  if (tileAtFeet() === 'O') pullToLane(1);
}

function move() {
  const thrownBack = bePushed();
  const { x, y } = walkInput();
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
  const { cols, rows } = roomSize();
  if (player.x + pushX > -3 && player.x + pushX < cols * TILE - 13) step(pushX, 0);
  if (player.y + pushY > -6 && player.y + pushY < rows * TILE - 13) step(0, pushY);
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
    (e): e is Block | Hermit =>
      (e.type === 'block' || (e.type === 'hermit' && e.hidden && !e.gone)) &&
      !e.moving &&
      overlap(x - 1, y - 1, 2, 2, e.x, e.y, 16, 16),
  );
  player.push = block ? player.push + 1 : 0;
  if (!block || player.push <= 14) return;
  player.push = 0;
  const [bx, by] = [block.x / TILE + dx, block.y / TILE + dy];
  if (block.type === 'hermit') {
    if (!hasRoomForHermit(block, bx, by)) return;
    pushHermit(block, dx, dy);
  } else {
    if (!hasRoomFor(block, bx, by)) return;
    Object.assign(block, { moving: TILE, dx, dy });
  }
  Sound.fx('push');
}

function hasRoomFor(block: Block, tx: number, ty: number) {
  const tile = roomTile(tx, ty);
  const { cols, rows } = roomSize();
  const onRim = tx <= 0 || tx >= cols - 1 || ty <= 0 || ty >= rows - 1;
  if (isSolid(tile) || isOneOf('OCEo', tile) || onRim) return false;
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
  const door = isOneOf('Dd', tile) && !player.z && (`${quest.map}:${toIsland(tx, ty)}` as const);
  if (door && (!DOORS[door] || SHUT[door]?.(quest.flags)) && SIGNS[door]) {
    // Shut: Wren reads why, back on the doorstep.
    player.y = ty * TILE + 5;
    say(SIGNS[door]);
    return true;
  }
  const interior = door && DOORS[door];
  if (interior === 'sluice') {
    enterSluice();
    return true;
  }
  if (interior) {
    const { w, h } = MAPS[interior];
    quest.ret = [quest.map, quest.rx, quest.ry, tx * TILE, (ty + 1) * TILE - 1];
    warp(interior, w === 3 ? 1 : 0, h - 1, (SCREEN_W - TILE) / 2, ROOM_H - 38, 'U');
    return true;
  }
  if (tile !== 'E' || player.y <= roomSize().rows * TILE - 30) return false;
  warp(...(quest.ret || VILLAGE_SQUARE), 'D');
  return true;
}

function closeShuttersBehindPlayer() {
  if (game.shuttersMayClose || anyTile(player.x + 2, player.y + 6, 12, 11, tile => tile === 'C')) return;
  game.shuttersMayClose = true;
  if (roomHas('C') && !shuttersOpen()) Sound.fx('door');
}

// Beyond the edge of a map lies nothing to step on, so an exit is taken by pushing against that edge.
function useExit() {
  const { cols, rows } = roomSize();
  const { x, y } = player;
  const input = walkInput();
  const pushed: [Direction, boolean][] = [
    ['L', input.x < 0 && x < -3],
    ['R', input.x > 0 && x > cols * TILE - 13],
    ['U', input.y < 0 && y < -7],
    ['D', input.y > 0 && y > rows * TILE - 17],
  ];
  const [fx, fy] = fieldOf({ ...game.quest, x: player.x, y: player.y });
  for (const [side, atEdge] of pushed) {
    const exit = atEdge && EXITS[`${game.quest.map}:${fx},${fy}`]?.[side];
    if (!exit) continue;
    warp(...exit, game.quest.map === 'causeway' ? arriveInHush : undefined);
    return true;
  }
  return false;
}

function leaveRoom() {
  const { cols, rows } = roomSize();
  const [width, height] = [cols * TILE, rows * TILE];
  const nx = player.x < -4 ? -1 : player.x > width - 12 ? 1 : 0;
  const ny = player.y < -7 ? -1 : player.y > height - 12 ? 1 : 0;
  if (!nx && !ny) return;
  const [fx, fy] = fieldOf({ ...game.quest, x: player.x, y: player.y });
  const [tx, ty] = [fx + nx, fy + ny];
  if (!roomRows(tx, ty)) {
    player.x = clamp(player.x, -3, width - 13);
    player.y = clamp(player.y, -6, height - 13);
    return;
  }
  slideTo(tx, ty, nx, ny);
}

// Wren walks into the field tx,ty, which belongs to another room.
function slideTo(tx: number, ty: number, nx: number, ny: number) {
  const oldRoom = currentRoom();
  const [left, top] = roomAt(tx, ty);
  const shift: Point = [(oldRoom.rx - left) * SCREEN_W, (oldRoom.ry - top) * ROOM_H];
  const [cameraX, cameraY] = camera();
  const from: Point = [player.x + shift[0], player.y + shift[1]];
  const to: Point = [
    nx ? (tx - left) * SCREEN_W + (nx > 0 ? 1 : SCREEN_W - 17) : from[0],
    ny ? (ty - top) * ROOM_H + (ny > 0 ? -5 : ROOM_H - 16) : from[1],
  ];
  enterRoom(left, top);
  clearBushesAt(...to);
  game.particles = [];
  player.charge = 0;
  player.entry = to;
  game.slide = {
    ticks: 0,
    length: nx ? 34 : 28,
    oldRoom,
    from,
    to,
    cameraFrom: [cameraX + shift[0], cameraY + shift[1]],
    cameraTo: cameraFor(...to),
  };
}
