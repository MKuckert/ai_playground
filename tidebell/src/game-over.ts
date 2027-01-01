import { centered, drawOutlined, drawSprite, drawText, fillRect, SCREEN_H, SCREEN_W } from './canvas.ts';
import { startFade } from './fade.ts';
import { tr } from './lang.ts';
import { resume } from './rooms.ts';
import { saveQuest } from './save.ts';
import { game, player, pressedAny } from './state.ts';

const TITLE_AT = 50;
const RETRY_AT = 80;

export function updateGameOver() {
  game.overTicks++;
  if (game.overTicks > RETRY_AT && pressedAny()) startFade(retry);
}

function retry() {
  const { quest } = game;
  quest.hp = Math.max(6, Math.ceil(quest.max / 4) * 2);
  resume(quest);
  saveQuest();
}

export function drawGameOver() {
  const ticks = game.overTicks;
  fillRect(0, 0, SCREEN_W, SCREEN_H, `rgba(27,18,51,${Math.min(0.92, ticks / 60)})`);
  drawSprite('heroD', player.x, player.y, { flip: (ticks >> 3) % 2 === 1 });
  const title = tr('Washed out');
  const hint = tr('Press a button to try again');
  if (ticks > TITLE_AT) drawOutlined(title, centered(title, 2), 40, '#ef3b4a', 2);
  if (ticks > RETRY_AT && game.tick % 40 < 28) drawText(hint, centered(hint), 68);
}
