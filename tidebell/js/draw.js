import { syncButtons } from './buttons.js';
import { ctx } from './canvas.js';
import { drawDialog } from './dialog.js';
import { drawSettings } from './draw-settings.js';
import { drawWorld } from './draw-world.js';
import { drawEnding } from './ending.js';
import { drawFade } from './fade.js';
import { drawGameOver } from './game-over.js';
import { drawButtonPlate, drawHud } from './hud.js';
import { drawMenu } from './menu.js';
import { game } from './state.js';
import { drawTitle } from './title.js';

export function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (game.mode === 'title') drawTitle();
  else if (game.mode === 'end') drawEnding();
  else drawQuest();
  if (game.fade) drawFade();
  if (game.settings) drawSettings();
  syncButtons();
}

function drawQuest() {
  if (game.mode === 'menu') drawMenu();
  else drawWorld();
  drawHud();
  if (game.dialog?.showsButton) drawButtonPlate();
  if (game.dialog) drawDialog();
  if (game.mode === 'over') drawGameOver();
}
