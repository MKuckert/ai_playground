import { ARMS, firstArm, missingStep, quarters, SECOND_ARENA, walkInput } from './arms.ts';
import { Sound } from './audio.ts';
import { SCREEN_W } from './canvas.ts';
import { say } from './dialog.ts';
import { burst, vibrate } from './effects.ts';
import { shoot } from './foe-moves.ts';
import { overlap, ROOM_COLS, ROOM_ROWS, TILE } from './grid.ts';
import { press } from './input.ts';
import { openChest } from './interact.ts';
import { paintPad } from './pad.ts';
import { checkpoint, enterRoom, warp } from './rooms.ts';
import { saveQuest } from './save.ts';
import { drawMissing, startSpot } from './sluice.ts';
import { calmPlayer, game, ignoreHeldButton, placePlayer, player, SPIT_EVERY } from './state.ts';
import { roomTile } from './tiles.ts';
import type { Bite } from './types.ts';

export const SPIT_WARNING = 28;
const SPIT_SPEED = 1.6;

// The Gnawer shows up once Wren has walked this long, rumbles, and dashes across.
const STEPS_BEFORE_BITE = 24;
export const BITE_RUMBLE = 30;
export const BITE_SPEED = 4;
export const GNAWER_FROM = -40;

const BITE_HINTS = [
  'NOTICE: Your LEFT has been removed. The belts still run all four ways. Use them.',
  'NOTICE: Your UP has been removed. The belts still run all four ways. Use them.',
  'NOTICE: Your RIGHT has been removed. The belts still run all four ways. Use them.',
  'NOTICE: Your DOWN has been removed. The belts still run all four ways. Use them.',
];

// One sign for each room after the first.
const HINTS = [
  '',
  'NOTICE: Belts carry a little past their end. Pits cost nothing but time.',
  'NOTICE: The plate wants weight. Kettle crabs are weight. They hide when you come close: then push.',
  'NOTICE: Something on the works hears bells. The belts carry it too.',
  'NOTICE: One switch turns ALL the belts round.',
  'NOTICE: The spitting statue throws you back a step. No complaints are taken.',
  'NOTICE: Belts carry kettles. Let them do the walking.',
  'NOTICE: Staff rations are stored behind the belt. Not for visitors.',
  'NOTICE: The short way is out of order. So is the other short way.',
  'NOTICE: Everything at once. Good luck has been removed for repairs.',
  'NOTICE: Something is chewing the works. Do not feed it any more of yourself.',
];

// Ticks the lever of the arena stays pulled.
const SPRING = 240;

export function showHint() {
  const { flags, rx } = game.quest;
  const key = `hint:${rx}`;
  if (flags[key]) return;
  flags[key] = 1;
  if (rx === SECOND_ARENA) return;
  say(rx ? HINTS[rx] : ['Behind you, a grille has crashed down.', BITE_HINTS[firstArm()]]);
}

// The sluice door: one way in.
export function enterSluice() {
  drawMissing();
  const [x, y] = startSpot(0);
  warp('sluice', 0, 0, x, y, 'D', () => {
    if (game.quest.arms !== 'whole') showHint();
    else Sound.fx('door');
  });
}

export function backToStart() {
  const [x, y] = startSpot(game.quest.rx);
  placePlayer(x, y, player.dir);
  calmPlayer();
  player.safe = 60;
}

// A pit costs nothing: Wren climbs out at the start, and the room starts over.
export function restartRoom() {
  backToStart();
  player.safe = 0;
  enterRoom(game.quest.rx, 0);
  checkpoint();
}

const feet = () => [player.x + 8, player.y + 11.5] as const;

export const tileAtFeet = () => {
  const [x, y] = feet();
  return roomTile(Math.floor(x / TILE), Math.floor(y / TILE));
};

// The lever is in the wall: Wren pulls it by walking into it.
function pushesLever() {
  const { x, y } = walkInput();
  const [px, py] = feet();
  const lever = (dx: number, dy: number) =>
    roomTile(Math.floor((px + dx * 6) / TILE), Math.floor((py + dy * 6) / TILE)) === 'l';
  return (!!x && lever(x, 0)) || (!!y && lever(0, y));
}

function flip() {
  game.works.flipped = !game.works.flipped;
  Sound.fx('door');
  game.shake = 5;
}

function updateSwitch(tile: string | undefined) {
  const { works } = game;
  const lever = pushesLever();
  const on = tile === '%' || lever;
  if (on && !works.onSwitch) {
    flip();
    works.spring = lever && works.flipped ? SPRING : 0;
  }
  works.onSwitch = on;
  if (works.spring && !--works.spring) flip();
}

function updateSpitters() {
  if (--game.works.spit > 0) return;
  game.works.spit = SPIT_EVERY;
  const [dx, dy] = missingStep();
  currentSpitters().forEach(([tx, ty]) => {
    const [x, y] = [tx * TILE + 8 + dx * 14, ty * TILE + 8 + dy * 14];
    shoot(x, y, dx * SPIT_SPEED, dy * SPIT_SPEED);
    game.shots[game.shots.length - 1].spat = true;
  });
}

function currentSpitters() {
  const found: [number, number][] = [];
  for (let ty = 0; ty < ROOM_ROWS; ty++)
    for (let tx = 0; tx < ROOM_COLS; tx++) if (roomTile(tx, ty) === 'N') found.push([tx, ty]);
  return found;
}

function openTouchedChest() {
  for (const e of game.entities)
    if (e.type === 'chest' && !e.open && overlap(player.x + 4, player.y + 8, 8, 7, e.x - 1, e.y, 18, 17))
      return openChest(e);
}

// Gives back whether the stair has taken Wren along.
function useStair(tile: string | undefined) {
  const on = tile === 'G';
  const stepsOn = on && !game.works.onStair;
  game.works.onStair = on;
  const next = game.quest.rx + 1;
  if (!stepsOn) return false;
  Sound.fx('secret');
  vibrate(30);
  burst(player.x + 8, player.y + 8, '#ffe45c', 16);
  // Out of the works: into daylight, before the sluice door.
  if (next > SECOND_ARENA) {
    warp('south', 0, 1, 2 * TILE, 2 * TILE - 3, 'D');
    return true;
  }
  const [x, y] = startSpot(next);
  warp('sluice', next, 0, x, y, 'D', showHint);
  return true;
}

function waitForBite() {
  const { quest, works } = game;
  if (quest.rx || quest.arms !== 'whole' || !player.walk) return;
  if (++works.walked < STEPS_BEFORE_BITE) return;
  game.bite = { ticks: 0, y: player.y };
  player.walk = 0;
  ignoreHeldButton();
  Sound.fx('over');
}

export const gnawerX = ({ ticks }: Bite) => GNAWER_FROM + Math.max(0, ticks - BITE_RUMBLE) * BITE_SPEED;

const crunchTick = () => BITE_RUMBLE + Math.ceil((player.x - GNAWER_FROM) / BITE_SPEED);

function crunch() {
  drawMissing();
  game.quest.arms = 'bitten';
  // Whatever the finger on the pad was doing, that arm is gone.
  press(ARMS[quarters()], false, 'pad');
  paintPad(true);
  Sound.fx('boom');
  Sound.fx('hurt');
  game.shake = 16;
  vibrate(90);
  burst(player.x + 8, player.y + 8, '#fff', 14, 2.4);
  saveQuest();
}

export function updateBite(bite: Bite) {
  bite.ticks++;
  if (bite.ticks < BITE_RUMBLE) game.shake = 2;
  if (bite.ticks === crunchTick()) crunch();
  if (gnawerX(bite) < SCREEN_W + 60) return;
  game.bite = null;
  ignoreHeldButton();
  showHint();
}

// Everything in the works that is not a creature, once Wren has moved.
export function updateWorks() {
  const tile = tileAtFeet();
  updateSwitch(tile);
  updateSpitters();
  openTouchedChest();
  waitForBite();
  return useStair(tile);
}
