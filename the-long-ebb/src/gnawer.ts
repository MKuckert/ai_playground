import { missingStep, quarters, SECOND_ARENA } from './arms.ts';
import { Sound } from './audio.ts';
import { beltAt } from './belts.ts';
import { newCreature } from './creatures.ts';
import { say } from './dialog.ts';
import { burst } from './effects.ts';
import { moveFoe } from './foe-moves.ts';
import { DIR, TILE } from './grid.ts';
import { inField } from './puzzles.ts';
import { startSpit } from './spit.ts';
import { game, player } from './state.ts';
import { isSolid, roomTile } from './tiles.ts';
import type { Direction, Gnawer, Point } from './types.ts';

// Cells of the arena's table: where it waits at first, and where it climbs out again.
export const GNAWER_LAIR: Point = [3, 6];
const CLIMB_SPOTS: Point[] = [
  [3, 1],
  [3, 6],
];

// Calm, then angry.
const PACE = [0.7, 1];
const GRIND = [35, 26];
const CHARGE = [2.4, 2.9];
const DRAG_SPEED = 1.5;
const HANG_ON_POST = 200;
const HANG = 70;
export const FALL = 30;
const UNDER = 60;
export const CLIMB = 40;
const BREATH = 40;
const RETREAT = 4;
const HINT_AFTER = 25 * 60;

const HINT =
  'NOTICE: Stand on a belt before a post. Step aside when it grinds. Then pull the lever on the wall.';

const angry = (e: Gnawer) => (e.hp < 2 || game.quest.rx === SECOND_ARENA ? 1 : 0);

export function newGnawer([tx, ty]: Point) {
  const [x, y] = [tx * TILE, ty * TILE];
  return Object.assign(newCreature('gnawer', { x, y, timer: 90 }) as Gnawer, { goal: [x, y] });
}

const tileOf = (e: Gnawer) => [Math.round(e.x / TILE), Math.round(e.y / TILE)] as const;

// Where Wren is, seen from the middle of its tile.
const toWren = (e: Gnawer): Point => [player.x - e.x, player.y + 11.5 - (e.y + 8)];

// The way to charge, if Wren is within a lane's width of its row or column.
function aim(e: Gnawer): Direction | null {
  const [dx, dy] = toWren(e);
  const inRow = Math.abs(dy) < 12;
  const inColumn = Math.abs(dx) < 12;
  if (player.fall) return null;
  if (inRow && (!inColumn || Math.abs(dx) >= Math.abs(dy))) return dx > 0 ? 'R' : 'L';
  if (inColumn) return dy > 0 ? 'D' : 'U';
  return null;
}

// One tile towards Wren. It gets level with the belts first: it likes to charge along them.
function nextTile(e: Gnawer): Point {
  const at = tileOf(e);
  const diff = toWren(e).map(d => Math.round(d / TILE));
  const along = missingStep()[0] ? 0 : 1;
  for (const axis of [1 - along, along]) {
    const to: Point = [...at];
    to[axis] += Math.sign(diff[axis]);
    if (diff[axis] && !isSolid(roomTile(...to), true)) return [to[0] * TILE, to[1] * TILE];
  }
  return [at[0] * TILE, at[1] * TILE];
}

function pace(e: Gnawer) {
  const speed = PACE[angry(e)];
  const [dx, dy] = [e.goal[0] - e.x, e.goal[1] - e.y];
  if (dx || dy) {
    e.x += Math.sign(dx) * Math.min(speed, Math.abs(dx));
    e.y += Math.sign(dy) * Math.min(speed, Math.abs(dy));
    if (dx) e.dir = dx > 0 ? 'R' : 'L';
    else e.dir = dy > 0 ? 'D' : 'U';
    return;
  }
  // Catching its breath.
  if (e.timer > 0) return;
  const way = aim(e);
  if (way) Object.assign(e, { phase: 'grind', dir: way, timer: GRIND[angry(e)] });
  else e.goal = nextTile(e);
}

function grind(e: Gnawer) {
  if (e.timer % 7 === 0) {
    Sound.fx('grind');
    const [dx, dy] = DIR[e.dir];
    burst(e.x + 8 + dx * 11, e.y + 6 + dy * 10, '#ffe45c', 3, 1);
  }
  if (e.timer <= 0) e.phase = 'charge';
}

function charge(e: Gnawer) {
  const [dx, dy] = DIR[e.dir];
  burst(e.x + 8 - dx * 8, e.y + 13 - dy * 6, '#c8dcd4', 1, 0.6);
  for (let left = CHARGE[angry(e)]; left > 0; left--) {
    const length = Math.min(1, left);
    if (!moveFoe(e, dx * length, dy * length)) return bite(e);
  }
}

function onPost(e: Gnawer) {
  const [tx, ty] = tileOf(e);
  const [dx, dy] = DIR[e.dir];
  return roomTile(tx + dx, ty + dy) === 'n';
}

// Into whatever stopped it, and it does not let go at once.
function bite(e: Gnawer) {
  const [tx, ty] = tileOf(e);
  Object.assign(e, { x: tx * TILE, y: ty * TILE, phase: 'bite' });
  e.timer = onPost(e) && beltAt(e.x + 8, e.y + 8) ? HANG_ON_POST : HANG;
  const [dx, dy] = DIR[e.dir];
  burst(e.x + 8 + dx * 10, e.y + 8 + dy * 10, '#fff', 8);
  Sound.fx('hit');
  Sound.fx('door');
  game.shake = 8;
}

// It backs away from the posts before it looks for Wren again. In front of them Wren, who lacks the arm to
// step back with, could not get out of its way twice.
function letGo(e: Gnawer) {
  const [dx, dy] = missingStep();
  const to: Point = [...tileOf(e)];
  for (let i = 0; i < RETREAT && !isSolid(roomTile(to[0] + dx, to[1] + dy), true); i++) {
    to[0] += dx;
    to[1] += dy;
  }
  Object.assign(e, { phase: 'pace', timer: BREATH, goal: [to[0] * TILE, to[1] * TILE] satisfies Point });
}

function hang(e: Gnawer) {
  const belt = onPost(e) && beltAt(e.x + 8, e.y + 8);
  const [dx, dy] = DIR[e.dir];
  if (belt && belt[0] === -dx && belt[1] === -dy) {
    e.phase = 'drag';
    Sound.fx('hurt');
    game.shake = 8;
    return;
  }
  if (e.timer % 40 === 0) Sound.fx('grind');
  if (e.timer <= 0) letGo(e);
}

// Backwards along the belt, into the pit at its end.
function drag(e: Gnawer) {
  const [dx, dy] = DIR[e.dir];
  e.x -= dx * DRAG_SPEED;
  e.y -= dy * DRAG_SPEED;
  burst(e.x + 8 + dx * 8, e.y + 12, '#ffe45c', 1);
  if (roomTile(Math.round(e.x / TILE), Math.round(e.y / TILE)) !== 'O') return;
  const [tx, ty] = tileOf(e);
  Object.assign(e, { x: tx * TILE, y: ty * TILE, phase: 'fall', timer: FALL });
  Sound.fx('fall');
}

function fall(e: Gnawer) {
  if (e.timer > 0) return;
  e.hp--;
  e.patience = 0;
  Object.assign(e, { phase: 'under', timer: UNDER });
  Sound.fx('splash');
  game.shake = 10;
}

// It comes back up as far from Wren as it can.
function under(e: Gnawer) {
  if (e.timer > 0) return;
  const far = ([x, y]: Point) => Math.hypot(x * TILE - player.x, y * TILE - player.y);
  const [spot] = CLIMB_SPOTS.map(cell => inField(cell, quarters())).sort((a, b) => far(b) - far(a));
  Object.assign(e, { x: spot[0] * TILE, y: spot[1] * TILE, dir: 'D', phase: 'climb', timer: CLIMB });
  Sound.fx('jump');
}

function climb(e: Gnawer) {
  if (e.timer > 0) return;
  if (e.hp > 0) letGo(e);
  else startSpit(e);
}

const PHASES: Record<Gnawer['phase'], (e: Gnawer) => void> = {
  pace,
  grind,
  charge,
  bite: hang,
  drag,
  fall,
  under,
  climb,
};

export function updateGnawer(e: Gnawer) {
  PHASES[e.phase](e);
  e.patience++;
  const deaths = game.quest.deaths - (game.quest.flags['gnaw:deaths'] ?? 0);
  const stuck = e.patience > HINT_AFTER || (deaths >= 2 && e.patience > 60);
  if (game.works.hinted || !stuck) return;
  game.works.hinted = true;
  say(HINT);
}
