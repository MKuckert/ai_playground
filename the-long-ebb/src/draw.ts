import { syncButtons } from './buttons.ts';
import { ctx } from './canvas.ts';
import { drawDialog } from './dialog.ts';
import { drawSettings } from './draw-settings.ts';
import { drawWorld } from './draw-world.ts';
import { drawEnding } from './ending.ts';
import { drawFade } from './fade.ts';
import { drawGameOver } from './game-over.ts';
import { drawButtonPlate, drawHud } from './hud.ts';
import { drawIntro } from './intro.ts';
import { drawMenu } from './menu.ts';
import { game } from './state.ts';
import { drawTitle } from './title.ts';

export function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (game.mode === 'title') drawTitle();
  else if (game.mode === 'intro') drawIntro();
  else if (game.mode === 'end') drawEnding();
  else drawQuest();
  if (game.fade) drawFade(game.fade);
  if (game.settings) drawSettings(game.settings);
  syncButtons();
}

function drawQuest() {
  if (game.mode === 'menu') drawMenu();
  else drawWorld();
  drawHud();
  if (game.dialog?.showsButton) drawButtonPlate();
  if (game.dialog) drawDialog(game.dialog);
  if (game.mode === 'over') drawGameOver();
}
