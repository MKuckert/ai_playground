import { quarters } from './arms.ts';
import { Sound } from './audio.ts';
import { BELT_SPEED, beltAt } from './belts.ts';
import { burst } from './effects.ts';
import { overlap, TILE } from './grid.ts';
import { cellsOf, turned } from './puzzles.ts';
import { game, player } from './state.ts';
import { inRoom, isObstacle, isOneOf, isSolid, roomTile } from './tiles.ts';
import type { Hermit, Point } from './types.ts';

// A crab in a kettle. It walks its line, hides from Wren and noise, and is then a block that belts carry.
const WALK_SPEED = 0.2;
const WALK_REACH = 2 * TILE;
const HIDES_WITHIN = 34;
const HIDES_FROM_BELL = 240;
export const HERMIT_FALL = 40;
const GONE_TICKS = 120;

export function newHermit(tx: number, ty: number): Hermit {
  const [x, y] = [tx * TILE, ty * TILE];
  const idle = { moving: 0, dx: 0, dy: 0, speed: 0, bell: 0, gone: 0, hidden: true, pushed: false };
  return { type: 'hermit', x, y, home: [x, y], way: 1, ...idle };
}

export const hideFromBell = () => {
  for (const e of game.entities) if (e.type === 'hermit') e.bell = HIDES_FROM_BELL;
};

// The tile it is on, or is moving to.
export const hermitTile = (e: Hermit): Point => [
  Math.round((e.x + e.dx * e.moving) / TILE),
  Math.round((e.y + e.dy * e.moving) / TILE),
];

const touchesWren = (x: number, y: number) => overlap(player.x + 4, player.y + 8, 8, 7, x + 1, y + 2, 14, 13);

const isTaken = (e: Hermit, tx: number, ty: number) =>
  game.entities.some(other => {
    if (other === e || !(isObstacle(other) || other.type === 'hermit')) return false;
    if (other.type !== 'hermit')
      return overlap(tx * TILE + 1, ty * TILE + 1, 14, 14, other.x, other.y, 16, 16);
    const [x, y] = hermitTile(other);
    return !other.gone && x === tx && y === ty;
  });

const fits = (e: Hermit, tx: number, ty: number) =>
  inRoom(tx, ty) && !isSolid(roomTile(tx, ty)) && !isTaken(e, tx, ty);

// Outdoors it has no table to heed: it walks along its row.
const inWorks = () => game.quest.map === 'sluice';

const isStart = (tx: number, ty: number) =>
  inWorks() && cellsOf(game.quest.rx, quarters(), 'S').some(([x, y]) => x === tx && y === ty);

// Wren pushes it a tile on: not onto the stair, the shutter, the switch or the start.
export function hasRoomForHermit(e: Hermit, tx: number, ty: number) {
  return fits(e, tx, ty) && !isOneOf('CG%', roomTile(tx, ty)) && !isStart(tx, ty);
}

export function pushHermit(e: Hermit, dx: number, dy: number) {
  Object.assign(e, { moving: TILE, dx, dy, speed: 1, pushed: true });
}

function arrive(e: Hermit) {
  const [tx, ty] = [e.x / TILE, e.y / TILE];
  const tile = roomTile(tx, ty);
  if (tile === 'O') {
    e.gone = HERMIT_FALL + GONE_TICKS;
    Sound.fx('fall');
  } else if (tile === '_' && !game.works.pressed) {
    game.works.pressed = true;
    Sound.fx('door');
    Sound.fx('secret');
    game.shake = 6;
  }
}

// Never into Wren: it waits until the way is clear.
function advance(e: Hermit) {
  const far = Math.min(e.speed, e.moving);
  const [x, y] = [e.x + e.dx * far, e.y + e.dy * far];
  if (touchesWren(x, y) && !touchesWren(e.x, e.y)) return;
  e.moving -= far;
  [e.x, e.y] = e.moving > 0.001 ? [x, y] : [Math.round(x / TILE) * TILE, Math.round(y / TILE) * TILE];
  if (e.moving > 0.001) return;
  e.moving = 0;
  arrive(e);
}

function rideBelt(e: Hermit) {
  const way = beltAt(e.x + 8, e.y + 8);
  if (!way) return;
  const [dx, dy] = way;
  const [tx, ty] = [e.x / TILE + dx, e.y / TILE + dy];
  if (!fits(e, tx, ty) || touchesWren(tx * TILE, ty * TILE)) return;
  Object.assign(e, { moving: TILE, dx, dy, speed: BELT_SPEED, pushed: true });
}

// Up and down the table's line, turned with the room.
function walkLine(): Point {
  if (!inWorks()) return [1, 0];
  const [ax, ay] = turned([0, 0], quarters());
  const [bx, by] = turned([0, 1], quarters());
  return [Math.abs(bx - ax), Math.abs(by - ay)] as Point;
}

// Open to both sides of the line.
const isCrossing = (tx: number, ty: number, [ax, ay]: Point) =>
  [-1, 1].every(side => !isSolid(roomTile(tx + side * ay, ty + side * ax)));

// Plain floor that it may stroll onto: never the start, and no crossing unless it lives in the open.
function mayStroll(e: Hermit, x: number, y: number, line: Point) {
  const home = isCrossing(e.home[0] / TILE, e.home[1] / TILE, line);
  return [0, TILE - 1].every(dx =>
    [0, TILE - 1].every(dy => {
      const [tx, ty] = [Math.floor((x + dx) / TILE), Math.floor((y + dy) / TILE)];
      return (
        isOneOf(inWorks() ? '.' : '.,*:s', roomTile(tx, ty)) &&
        !isStart(tx, ty) &&
        (home || !isCrossing(tx, ty, line))
      );
    }),
  );
}

function walk(e: Hermit) {
  const [ax, ay] = walkLine();
  // Only on its own line, and near home.
  if ((e.x - e.home[0]) * ay || (e.y - e.home[1]) * ax) return;
  for (let tries = 0; tries < 2; tries++) {
    const x = e.x + ax * e.way * WALK_SPEED;
    const y = e.y + ay * e.way * WALK_SPEED;
    const strays = Math.abs(x - e.home[0]) + Math.abs(y - e.home[1]) > WALK_REACH;
    if (!strays && mayStroll(e, x, y, [ax, ay])) {
      Object.assign(e, { x, y });
      return;
    }
    e.way = -e.way;
  }
}

// Into the shell, on the nearest tile that Wren does not stand on.
function hide(e: Hermit) {
  e.hidden = true;
  const snaps = [Math.round, Math.floor, Math.ceil].map(
    round => [round(e.x / TILE) * TILE, round(e.y / TILE) * TILE] as Point,
  );
  const spot = snaps.find(([x, y]) => !touchesWren(x, y));
  if (spot) [e.x, e.y] = spot;
  else e.hidden = false;
}

function comeBack(e: Hermit) {
  const [x, y] = e.home;
  if (isTaken(e, x / TILE, y / TILE) || touchesWren(x, y)) {
    e.gone = 1;
    return;
  }
  Object.assign(e, { x, y, gone: 0, hidden: true, pushed: false });
  burst(x + 8, y + 8, '#cfe9e0', 10);
}

export function updateHermit(e: Hermit) {
  if (e.gone) {
    e.gone--;
    if (!e.gone) comeBack(e);
    return;
  }
  if (e.bell > 0) e.bell--;
  if (e.moving) return advance(e);
  const near = Math.hypot(player.x - e.x, player.y + 3 - e.y) < HIDES_WITHIN;
  const hides = near || e.bell > 0 || e.pushed;
  if (hides && !e.hidden) hide(e);
  else if (!hides) e.hidden = false;
  if (e.hidden) rideBelt(e);
  else walk(e);
}
