import { Sound } from './audio.ts';
import { BELT_SPEED, beltAt } from './belts.ts';
import { moveFoe } from './foe-moves.ts';
import { TILE } from './grid.ts';
import { game } from './state.ts';
import { roomTile, type Tile } from './tiles.ts';
import type { Listener, Point } from './types.ts';

export const FALL_TICKS = 40;
const TWITCH_TICKS = 24;
const WALK_SPEED = 1;
const GIVES_UP_AFTER = 60;
const SEARCH_TICKS = 360;
const SEARCH_SPEED = 0.45;
const SEARCH_REACH = 26;
const ROOM_TO_BREATHE = 16;
const NUDGE = 0.25;

// Every noise in a room goes through here. x and y are where it was made.
export function hear(x: number, y: number) {
  for (const e of game.entities)
    if (e.type === 'listener' && !e.dead && e.phase !== 'fall')
      Object.assign(e, { phase: 'walk', goal: [x - 8, y - 8], twitch: TWITCH_TICKS, stuck: 0 });
}

const underfoot = (e: Listener) => roomTile(Math.floor((e.x + 8) / TILE), Math.floor((e.y + 11) / TILE));

const isDanger = (tile: Tile) => tile === 'O' || tile === '~';

// A step it takes unprompted: never from safe ground into a pit or onto the flats.
function feel(e: Listener, dx: number, dy: number) {
  const [x, y, wasIn] = [e.x, e.y, isDanger(underfoot(e))];
  const moved = moveFoe(e, dx, dy);
  if (wasIn || !isDanger(underfoot(e))) return moved;
  Object.assign(e, { x, y });
  return false;
}

const somewhereNear = ([x, y]: Point): Point => {
  const angle = Math.random() * Math.PI * 2;
  const reach = SEARCH_REACH * (0.5 + Math.random() / 2);
  return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
};

const startSearch = (e: Listener) =>
  Object.assign(e, { phase: 'search', home: [e.x, e.y], goal: [e.x, e.y], timer: SEARCH_TICKS, pause: 25 });

function search(e: Listener) {
  if (e.timer <= 0) e.phase = 'listen';
  if (e.pause > 0) {
    e.pause--;
    return;
  }
  const [dx, dy] = [e.goal[0] - e.x, e.goal[1] - e.y];
  const distance = Math.hypot(dx, dy);
  if (distance >= 1 && feel(e, (dx / distance) * SEARCH_SPEED, (dy / distance) * SEARCH_SPEED)) return;
  e.goal = somewhereNear(e.home);
  e.pause = 15 + Math.floor(Math.random() * 30);
}

// Straight at the sound, whatever lies between.
function rush(e: Listener) {
  const [x, y] = [e.x, e.y];
  const [dx, dy] = [e.goal[0] - x, e.goal[1] - y];
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return startSearch(e);
  moveFoe(e, (dx / distance) * WALK_SPEED, (dy / distance) * WALK_SPEED);
  e.stuck = Math.hypot(e.x - x, e.y - y) < 0.05 ? e.stuck + 1 : 0;
  if (e.stuck > GIVES_UP_AFTER) startSearch(e);
}

function makeRoom(e: Listener) {
  for (const other of game.entities) {
    if (other === e || other.type !== 'listener' || other.phase === 'fall') continue;
    const [dx, dy] = [e.x - other.x, e.y - other.y];
    const distance = Math.hypot(dx, dy);
    if (distance < ROOM_TO_BREATHE) feel(e, (dx / (distance || 1)) * NUDGE, (dy / (distance || 1)) * NUDGE);
  }
}

export function updateListener(e: Listener) {
  if (e.phase === 'fall') {
    if (e.timer <= 0) e.dead = true;
    return;
  }
  if (e.twitch > 0) e.twitch--;
  else if (e.phase === 'walk') rush(e);
  else if (e.phase === 'search') search(e);
  makeRoom(e);
  const belt = beltAt(e.x + 8, e.y + 11);
  if (belt) moveFoe(e, belt[0] * BELT_SPEED, belt[1] * BELT_SPEED);
  if (underfoot(e) !== 'O') return;
  Object.assign(e, { phase: 'fall', timer: FALL_TICKS });
  Sound.fx('fall');
}
