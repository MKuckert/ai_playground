import { Sound } from './audio.ts';
import { centered, ctx, drawOutlined, fillRect, GOLD, SCREEN_W } from './canvas.ts';
import { startFade } from './fade.ts';
import { tr } from './lang.ts';
import { checkpoint } from './rooms.ts';
import { drawSea } from './sea.ts';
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
    Object.assign(game.quest, { map: 'over', rx: 1, ry: 2, tide: 0, ret: null });
    player.entry = [72, 96];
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
  drawShore(ticks);
  ctx.drawImage(SPRITES.heroU.normal, 66, 120);
  ctx.drawImage(SPRITES.elder.normal, 84, 118);
  ctx.drawImage(SPRITES.kid.normal, 100, 121 - Math.abs(Math.sin(ticks * 0.12)) * 4);
  ctx.drawImage(SPRITES.fisher.normal, 40, 119);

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

function drawShore(ticks: number) {
  for (let x = 0; x < SCREEN_W; x++) {
    const low = 26 + Math.sin(x * 0.05) * 4 + Math.sin(ticks * 0.008) * 7;
    fillRect(x, Math.floor(144 - low), 1, low + 2, '#dcb884');
    fillRect(x, Math.floor(144 - low - 2), 1, 2, '#e2f8ff');
    fillRect(x, Math.floor(128 + Math.sin(x * 0.04) * 2), 1, 18, '#fbe6a8');
  }
}
