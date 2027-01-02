import { Sound } from './audio.ts';
import { say } from './dialog.ts';
import { vibrate } from './effects.ts';
import { SECOND_ARENA } from './puzzles.ts';
import { warp } from './rooms.ts';
import { saveQuest } from './save.ts';
import { startSpot } from './sluice.ts';
import { game, ignoreHeldButton, player } from './state.ts';
import type { ArmReturn, Gnawer } from './types.ts';
import { biteOffArm } from './works.ts';

export const TAKING = { gag: 40, back: 70, lunge: 130, bite: 150, breakFloor: 200, drop: 240 };
export const SLINKING = { gag: 40, back: 70, slink: 110, gone: 270 };
const FALL_AFTER_DROP = 34;

const REPAIRED = 'NOTICE: Repairs complete. Tape is not covered by the warranty.';

export const armIsBack = () => !!game.armReturn && game.armReturn.ticks >= TAKING.back;

export function startArmReturn(e: Gnawer) {
  e.dead = true;
  game.armReturn = { ticks: 0, x: e.x, y: e.y };
  game.shots = [];
  Object.assign(player, { walk: 0, push: 0, safe: 0 });
  ignoreHeldButton();
  Sound.fx('over');
}

function biteAgain() {
  const { quest } = game;
  const [x, y] = startSpot(SECOND_ARENA);
  quest.cp = { map: 'sluice', rx: SECOND_ARENA, ry: 0, x, y, tide: quest.tide };
  biteOffArm('second');
}

function giveBack() {
  Sound.fx('get');
  vibrate(30);
}

function slinkOff({ ticks }: ArmReturn) {
  if (ticks === SLINKING.back) {
    game.quest.arms = 'taped';
    game.quest.flags.gnawer = 1;
    saveQuest();
    giveBack();
  }
  if (ticks === SLINKING.slink) {
    Sound.fx('secret');
    Sound.fx('door');
    game.shake = 8;
  }
  if (ticks < SLINKING.gone) return;
  game.armReturn = null;
  ignoreHeldButton();
  say(REPAIRED);
}

function takeTheNext({ ticks }: ArmReturn) {
  const { back, bite, breakFloor, drop } = TAKING;
  if (ticks === back) giveBack();
  if (ticks === bite) biteAgain();
  if (ticks === breakFloor) Sound.fx('boom');
  if (ticks >= breakFloor && ticks < drop) game.shake = 6;
  if (ticks >= drop) player.fall = Math.max(1, 40 - (ticks - drop));
  if (ticks !== drop + FALL_AFTER_DROP) return;
  Sound.fx('fall');
  const [x, y] = startSpot(SECOND_ARENA);
  warp('sluice', SECOND_ARENA, 0, x, y, 'D', () => {
    game.armReturn = null;
    player.fall = 0;
  });
}

export function updateArmReturn(armReturn: ArmReturn) {
  armReturn.ticks++;
  const slinks = game.quest.rx === SECOND_ARENA;
  if (armReturn.ticks === (slinks ? SLINKING : TAKING).gag) Sound.fx('shot');
  if (slinks) slinkOff(armReturn);
  else takeTheNext(armReturn);
}
