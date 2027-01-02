import { type Arm, firstArm, lostArm, missingStep, walkInput } from './arms.ts';
import { Sound } from './audio.ts';
import { SCREEN_W } from './canvas.ts';
import { say } from './dialog.ts';
import { burst, vibrate } from './effects.ts';
import { shoot } from './foe-moves.ts';
import { overlap, ROOM_COLS, ROOM_ROWS, TILE } from './grid.ts';
import { press } from './input.ts';
import { openChest } from './interact.ts';
import { paintPad } from './pad.ts';
import { ROOMS, SECOND_ARENA } from './puzzles.ts';
import { checkpoint, enterRoom, warp } from './rooms.ts';
import { saveQuest } from './save.ts';
import { drawMissing, startSpot } from './sluice.ts';
import { calmPlayer, game, ignoreHeldButton, placePlayer, player, SPIT_EVERY } from './state.ts';
import { roomTile } from './tiles.ts';
import type { Bite } from './types.ts';

export const SPIT_WARNING = 28;
const SPIT_SPEED = 1.6;

const STEPS_BEFORE_BITE = 24;
const BITE_RUMBLE = 30;
const BITE_SPEED = 4;
const GNAWER_FROM = -40;

const SPRING = 240;

export function enterSluice() {
  drawMissing();
  const [x, y] = startSpot(0);
  warp('sluice', 0, 0, x, y, 'D', () => {
    if (game.quest.arms === 'whole') Sound.fx('door');
  });
}

export function backToStart() {
  const [x, y] = startSpot(game.quest.rx);
  placePlayer(x, y, player.dir);
  calmPlayer();
  player.safe = 60;
}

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
  if (--game.works.nextSpit > 0) return;
  game.works.nextSpit = SPIT_EVERY;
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

function wasTakenByStair(tile: string | undefined) {
  const on = tile === 'G';
  const stepsOn = on && !game.works.onStair;
  game.works.onStair = on;
  const next = game.quest.rx + 1;
  if (!stepsOn) return false;
  Sound.fx('secret');
  vibrate(30);
  burst(player.x + 8, player.y + 8, '#ffe45c', 16);
  if (next > SECOND_ARENA) {
    warp('south', 0, 1, 2 * TILE, 2 * TILE - 3, 'D');
    return true;
  }
  const [x, y] = startSpot(next);
  warp('sluice', next, 0, x, y, 'D');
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

export function biteOffArm(next: 'bitten' | 'second') {
  game.quest.arms = next;
  press(lostArm() as Arm, false, 'pad');
  paintPad(true);
  Sound.fx('boom');
  Sound.fx('hurt');
  game.shake = 16;
  vibrate(90);
  burst(player.x + 8, player.y + 8, '#fff', 14, 2.4);
  saveQuest();
}

function crunch() {
  drawMissing();
  biteOffArm('bitten');
}

export function updateBite(bite: Bite) {
  bite.ticks++;
  if (bite.ticks < BITE_RUMBLE) game.shake = 2;
  if (bite.ticks === crunchTick()) crunch();
  if (gnawerX(bite) < SCREEN_W + 60) return;
  game.bite = null;
  ignoreHeldButton();
}

function showPendingNotice() {
  const { flags, rx } = game.quest;
  const { hint } = ROOMS[rx];
  const flag = `hint:${rx}`;
  if (game.dialog || !lostArm() || !hint || flags[flag]) return;
  say(typeof hint === 'function' ? hint(firstArm()) : hint, {
    onClose() {
      flags[flag] = 1;
      saveQuest();
    },
  });
}

export function updateWorks() {
  const tile = tileAtFeet();
  updateSwitch(tile);
  updateSpitters();
  openTouchedChest();
  waitForBite();
  if (wasTakenByStair(tile)) return true;
  showPendingNotice();
  return false;
}
