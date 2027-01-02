import { Sound } from './audio.ts';
import { centered, ctx, drawOutlined, drawSprite, fillRect, SCREEN_H, SCREEN_W } from './canvas.ts';
import { say } from './dialog.ts';
import { startFade } from './fade.ts';
import { clamp } from './grid.ts';
import { tr } from './lang.ts';
import { resume } from './rooms.ts';
import { drawSea, drawShore, HORIZON } from './sea.ts';
import { INK } from './sprites.ts';
import { game, pressedAny } from './state.ts';

const TOLLS = [40, 170];
const PEEK_AT = 290;
const GRAB_AT = 345;
const STOLEN_AT = 370;
const FLOOD_AT = 410;
const OVER_AT = 740;

const STONE = '#2c2a5c';
const STONE_LIT = '#4a4a8c';
const SILL_Y = 72;
// The headland and the belfry are drawn for a screen of 160 x 144 and moved to the middle of this one.
const SCENE_X = (SCREEN_W - 160) / 2;
const SCENE_Y = HORIZON - 76;

export function startIntro() {
  game.mode = 'intro';
  game.introTicks = 0;
  Sound.play('');
}

export function updateIntro() {
  const ticks = ++game.introTicks;
  if (TOLLS.includes(ticks)) Sound.fx('bell');
  if (ticks === GRAB_AT) Sound.fx('clink');
  if (ticks === STOLEN_AT) Sound.fx('fall');
  if (ticks >= OVER_AT || pressedAny()) startFade(wakeUp);
}

function wakeUp() {
  resume(game.quest);
  say([
    'Murrow Isle. Morning. The lowest ebb yet.',
    'Move with the pad. The hand talks, opens things and turns the page.',
  ]);
}

export function drawIntro() {
  const ticks = game.introTicks;
  drawSea(game.tick, 'night');
  ctx.save();
  ctx.translate(SCENE_X, SCENE_Y);
  drawHeadland();
  drawThief(ticks);
  drawBelfry();
  ctx.restore();
  drawShore(beachHeight(ticks), 3, '#8f83a8');
  const line = subtitle(ticks);
  if (line) drawOutlined(line, centered(line), 12);
}

function subtitle(ticks: number) {
  if (ticks > 20 && ticks < 260) return tr('The sea breathed to a bell.');
  if (ticks > 390 && ticks < 540) return tr('Then, one night, no bell.');
  if (ticks > 570) return tr('And the sea held its breath.');
}

const progress = (ticks: number, from: number, length: number) => {
  const done = clamp((ticks - from) / length, 0, 1);
  return done * done * (3 - 2 * done);
};

const beachHeight = (ticks: number) =>
  10 +
  22 * (progress(ticks, TOLLS[0], 120) - progress(ticks, TOLLS[1], 120)) -
  18 * progress(ticks, FLOOD_AT, 200);

function bellSway(ticks: number) {
  if (ticks >= GRAB_AT) return ticks % 4 < 2 ? -1 : 1;
  const sinceToll = ticks - (TOLLS.findLast(toll => toll <= ticks) ?? Infinity);
  return sinceToll < 0 ? 0 : Math.sin(sinceToll * 0.16) * 4 * Math.max(0, 1 - sinceToll / 110);
}

// Only a shadow with eyes: who it is stays a secret until the lighthouse.
function drawThief(ticks: number) {
  const sunk = progress(ticks, STOLEN_AT, 24) * 30;
  if (sunk < 30) drawSprite('bell', 110 + bellSway(ticks), 51 + sunk);
  const y = SILL_Y + 2 - 10 * progress(ticks, PEEK_AT, 24) + sunk;
  const reach = 8 * progress(ticks, GRAB_AT - 12, 12);
  if (ticks < PEEK_AT || sunk === 30) return;
  fillRect(111, y + 2, 14, 12, INK);
  fillRect(113, y, 10, 2, INK);
  for (const x of [108, 124]) {
    fillRect(x, y + 4 - reach, 4, 12 + reach, INK);
    fillRect(x - 1, y + 1 - reach, 2, 4, INK);
    fillRect(x + 3, y + 1 - reach, 2, 4, INK);
  }
  const blinks = ticks > PEEK_AT + 32 && ticks < PEEK_AT + 38;
  if (!blinks) for (const x of [114, 120]) fillRect(x, y + 3, 2, 3, '#fff');
}

function drawBelfry() {
  for (let i = 0; i < 16; i++) fillRect(118 - i - 2, 30 + i, i * 2 + 4, 1, INK);
  fillRect(101, 46, 34, 4, STONE);
  fillRect(101, 46, 34, 1, STONE_LIT);
  fillRect(103, 50, 5, SILL_Y - 50, STONE);
  fillRect(128, 50, 5, SILL_Y - 50, STONE);
  fillRect(103, SILL_Y, 30, 38, STONE);
  fillRect(101, SILL_Y, 34, 2, STONE_LIT);
  for (let i = 0; i < 9; i++) fillRect(106 + ((i * 11) % 22), 78 + i * 3, 4, 1, STONE_LIT);
}

function drawHeadland() {
  for (let x = 84; x < SCREEN_W - SCENE_X; x++) {
    const top = Math.floor(104 + Math.sin(x * 0.2) * 1.5 + Math.max(0, 100 - x) ** 2 / 8);
    fillRect(x, top, 1, SCREEN_H - top, INK);
    fillRect(x, top, 1, 2, '#2f5a68');
  }
}
