import { ARMS, SECOND_ARENA, secondArm } from './arms.ts';
import { Sound } from './audio.ts';
import { say } from './dialog.ts';
import { burst, vibrate } from './effects.ts';
import { press } from './input.ts';
import { paintPad } from './pad.ts';
import { warp } from './rooms.ts';
import { saveQuest } from './save.ts';
import { startSpot } from './sluice.ts';
import { game, ignoreHeldButton, player } from './state.ts';
import type { Gnawer, Spit } from './types.ts';

// When the beaten Gnawer does what, in ticks.
export const GAG = 40;
export const BACK = 70;
// In the first arena it then takes the next arm, and the floor gives way.
export const LUNGE = 130;
export const BITE = 150;
export const BREAK = 200;
export const DROP = 240;
// In the second it slinks off.
export const SLINK = 110;
const GONE = 270;

const REPAIRED = 'NOTICE: Repairs complete. Tape is not covered by the warranty.';

// The first arm is back on the case before the quest knows of the next one.
export const armIsBack = () => !!game.spit && game.spit.ticks >= BACK;

export function startSpit(e: Gnawer) {
  e.dead = true;
  game.spit = { ticks: 0, x: e.x, y: e.y };
  game.shots = [];
  Object.assign(player, { walk: 0, push: 0, safe: 0 });
  ignoreHeldButton();
  Sound.fx('over');
}

// Bites off the next arm. From here on a reload starts in the arena below.
function biteAgain() {
  const { quest } = game;
  const [x, y] = startSpot(SECOND_ARENA);
  quest.arms = 'second';
  quest.cp = { map: 'sluice', rx: SECOND_ARENA, ry: 0, x, y, tide: quest.tide };
  // Whatever the finger on the pad was doing, that arm is gone.
  press(ARMS[secondArm()], false, 'pad');
  paintPad(true);
  Sound.fx('boom');
  Sound.fx('hurt');
  game.shake = 16;
  vibrate(90);
  burst(player.x + 8, player.y + 8, '#fff', 14, 2.4);
  saveQuest();
}

function giveBack() {
  Sound.fx('get');
  vibrate(30);
}

function slinkOff({ ticks }: Spit) {
  if (ticks === BACK) {
    game.quest.arms = 'taped';
    game.quest.flags.gnawer = 1;
    saveQuest();
    giveBack();
  }
  if (ticks === SLINK) {
    Sound.fx('secret');
    Sound.fx('door');
    game.shake = 8;
  }
  if (ticks < GONE) return;
  game.spit = null;
  ignoreHeldButton();
  say(REPAIRED);
}

function takeTheNext({ ticks }: Spit) {
  if (ticks === BACK) giveBack();
  if (ticks === BITE) biteAgain();
  if (ticks === BREAK) Sound.fx('boom');
  if (ticks >= BREAK && ticks < DROP) game.shake = 6;
  if (ticks >= DROP) player.fall = Math.max(1, 40 - (ticks - DROP));
  if (ticks !== DROP + 34) return;
  Sound.fx('fall');
  const [x, y] = startSpot(SECOND_ARENA);
  warp('sluice', SECOND_ARENA, 0, x, y, 'D', () => {
    game.spit = null;
    player.fall = 0;
  });
}

export function updateSpit(spit: Spit) {
  spit.ticks++;
  if (spit.ticks === GAG) Sound.fx('shot');
  if (game.quest.rx === SECOND_ARENA) slinkOff(spit);
  else takeTheNext(spit);
}
