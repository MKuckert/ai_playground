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

// The sea goes out a bit further at each toll.
const TOLLS = [50, 170, 290];
const MORNING_AT = 400;
const SCARF_AT = 480;
const OVER_AT = 720;

const STONE = '#2c2a5c';
const STONE_LIT = '#4a4a8c';
const SILL_Y = 72;
// The headland and the belfry are drawn for a screen of 160 x 144 and moved to the middle of this one.
const SCENE_X = (SCREEN_W - 160) / 2;
const SCENE_Y = HORIZON - 76;

// The causeway, from the beach towards the horizon, and rocks beside it: x, y, size and the ebb that bares them.
const STONES = Array.from({ length: 11 }, (_, i) => {
  const far = i / 10;
  const x = Math.round(46 + 42 * far + Math.sin(far * 5) * 9 * (1 - far));
  const y = Math.round(SCREEN_H - 14 - (SCREEN_H - HORIZON - 20) * far ** 0.7);
  return { x, y, w: Math.round(20 - 15 * far), ebb: 0.3 + i * 0.24 };
});
const ROCKS = [
  { x: 14, y: 130, w: 13, ebb: 0.8 },
  { x: 86, y: 137, w: 10, ebb: 1.5 },
  { x: 8, y: 113, w: 8, ebb: 2 },
  { x: 60, y: 107, w: 6, ebb: 2.6 },
];

export function startIntro() {
  game.mode = 'intro';
  game.introTicks = 0;
  Sound.play('');
}

export function updateIntro() {
  const ticks = ++game.introTicks;
  if (TOLLS.includes(ticks)) Sound.fx('bell');
  if (ticks >= OVER_AT || pressedAny()) startFade(wakeUp);
}

function wakeUp() {
  resume(game.quest);
  say([
    'Morning on Murrow Isle. Ma is still not back.',
    'Move with the pad. The hand talks, opens things and turns the page.',
  ]);
}

const progress = (ticks: number, from: number, length: number) => {
  const done = clamp((ticks - from) / length, 0, 1);
  return done * done * (3 - 2 * done);
};

// Runs from 0 to the number of tolls.
const ebbAt = (ticks: number) => TOLLS.reduce((ebb, toll) => ebb + progress(ticks, toll + 10, 80), 0);

// Draws again on top, as far faded in as given.
function faded(alpha: number, draw: () => void) {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  draw();
  ctx.globalAlpha = 1;
}

export function drawIntro() {
  const ticks = game.introTicks;
  const morning = progress(ticks, MORNING_AT, 90);
  const ebb = ebbAt(ticks);
  drawSea(game.tick, 'night');
  faded(morning, () => drawSea(game.tick, 'dawn'));
  ctx.save();
  ctx.translate(SCENE_X, SCENE_Y);
  drawHeadland();
  drawBelfry();
  drawSprite('bell', 110 + bellSway(ticks), 51);
  ctx.restore();
  const beach = 10 + 5 * ebb;
  drawShore(beach, 3, '#8f83a8');
  faded(morning, () => drawShore(beach, 3, '#fbe6a8'));
  for (const rock of [...ROCKS, ...STONES].sort((a, b) => a.y - b.y)) drawRock(rock, ebb);
  drawPosts(ebb);
  if (ticks >= SCARF_AT) faded(progress(ticks, SCARF_AT, 30), drawScarf);
  const line = subtitle(ticks);
  if (line) drawOutlined(line, centered(line), 12);
}

function subtitle(ticks: number) {
  if (ticks > 30 && ticks < 210) return tr('The sea breathes to a bell again.');
  if (ticks > 230 && ticks < 390) return tr('But each ebb goes out further.');
  if (ticks > 470) return tr('One morning, there was a road.');
}

function bellSway(ticks: number) {
  const sinceToll = ticks - (TOLLS.findLast(toll => toll <= ticks) ?? Infinity);
  return sinceToll < 0 ? 0 : Math.sin(sinceToll * 0.16) * 4 * Math.max(0, 1 - sinceToll / 110);
}

// A flat stone that comes up out of the water, in a ring of foam.
function drawRock({ x, y, w, ebb: bared }: (typeof STONES)[number], ebb: number) {
  const up = clamp((ebb - bared) * 3, 0, 1);
  if (!up) return;
  const h = Math.max(2, Math.round((w / 2.2) * up));
  const left = x - (w >> 1);
  fillRect(left - 2, y - 1, w + 4, 2, '#e2f8ff');
  fillRect(left, y - h, w, h, INK);
  fillRect(left + 1, y - h - 1, w - 2, 1, INK);
  fillRect(left + 1, y - h, w - 2, Math.max(1, h - 2), '#8a7f9c');
  fillRect(left + 2, y - h, Math.max(1, w - 5), 1, '#c8bcd0');
}

// The posts along the road, the first one tall and near.
const FIRST_POST = { x: 30, y: SCREEN_H - 12, h: 34 };

function drawPosts(ebb: number) {
  for (const [i, { x, y, w, ebb: bared }] of STONES.entries()) {
    if (i % 2 || ebb < bared + 0.2) continue;
    const post = i ? { x: x - w / 2 - 3, y: y - 1, h: Math.round(22 - 1.9 * i) } : FIRST_POST;
    const width = i < 3 ? 4 : i < 7 ? 3 : 2;
    fillRect(post.x - 1, post.y - post.h - 1, width + 2, post.h + 2, INK);
    fillRect(post.x, post.y - post.h, width, post.h, '#8a5638');
    fillRect(post.x, post.y - post.h, 1, post.h, '#c98a50');
  }
}

function drawScarf() {
  const { x, y, h } = FIRST_POST;
  const top = y - h + 2;
  fillRect(x - 2, top, 8, 6, INK);
  fillRect(x - 1, top + 1, 6, 4, '#a8283a');
  for (let i = 0; i < 22; i++) {
    const lift = Math.round(Math.sin(game.tick * 0.14 - i * 0.35) * (i / 7) + i / 6);
    fillRect(x + 5 + i, top + lift - 1, 1, 7, INK);
    fillRect(x + 5 + i, top + lift, 1, 5, i % 7 > 4 ? '#a8283a' : '#ea4b35');
  }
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
