import { Sound } from './audio.ts';
import { centered, ctx, drawOutlined, fillRect, GOLD, SCREEN_H, SCREEN_W } from './canvas.ts';
import { startFade } from './fade.ts';
import { tr } from './lang.ts';
import { checkpoint } from './rooms.ts';
import { drawSea, drawShore } from './sea.ts';
import { SPRITES } from './sprites.ts';
import { game, player, pressedAny } from './state.ts';

const SLOW = 0.5;
const SUMMARY_AT = 580;
const SKIPPABLE_AT = 900;

export function startEnding() {
  game.heldUp = null;
  Sound.fx('bell');
  startFade(() => {
    game.mode = 'end';
    game.endTicks = 0;
    Sound.play('end');
    Object.assign(game.quest, { map: 'north', rx: 0, ry: 0, tide: 0, ret: null });
    player.entry = [88, 79];
    checkpoint();
  }, SLOW);
}

export function updateEnding() {
  game.endTicks++;
  if (game.endTicks <= SKIPPABLE_AT || !pressedAny()) return;
  startFade(() => {
    game.mode = 'title';
    game.titleRow = 0;
    Sound.play('title');
  });
}

export function drawEnding() {
  const ticks = game.endTicks;
  drawSea(game.tick, 'dawn');
  drawShore(26 + Math.sin(ticks * 0.008) * 7, 4, '#dcb884');
  for (let x = 0; x < SCREEN_W; x++)
    fillRect(x, Math.floor(SCREEN_H - 16 + Math.sin(x * 0.04) * 2), 1, 18, '#fbe6a8');
  const [x, y] = [SCREEN_W / 2, SCREEN_H - 24];
  ctx.drawImage(SPRITES.heroU.normal, x - 14, y);
  ctx.drawImage(SPRITES.elder.normal, x + 4, y - 2);
  ctx.drawImage(SPRITES.kid.normal, x + 20, y + 1 - Math.abs(Math.sin(ticks * 0.12)) * 4);
  ctx.drawImage(SPRITES.fisher.normal, x - 40, y - 1);

  const line = subtitle(ticks);
  if (line) drawOutlined(line, centered(line), 12);
  const title = tr('The End');
  const hint = tr('Press a button');
  if (ticks > SUMMARY_AT) drawOutlined(title, centered(title, 2), 28, GOLD, 2);
  if (ticks > SKIPPABLE_AT && game.tick % 50 < 34) drawOutlined(hint, centered(hint), 52);
}

function subtitle(ticks: number) {
  const { time, max, deaths } = game.quest;
  if (ticks > SUMMARY_AT)
    return tr('{m} min, {h} hearts, {d} falls', { m: Math.floor(time / 3600), h: max / 2, d: deaths });
  if (ticks > 320 && ticks < 560) return tr('Low water. High water. Low.');
  if (ticks > 60 && ticks < 300) return tr('And the sea breathed out.');
}
