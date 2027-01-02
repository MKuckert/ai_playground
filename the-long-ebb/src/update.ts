import { updateArmReturn } from './arm-return.ts';
import { Sound } from './audio.ts';
import { updateCauseway, updateTheft } from './causeway.ts';
import { updateDialog } from './dialog.ts';
import { updateParticles } from './effects.ts';
import { updateEntities } from './entities.ts';
import { updateFade } from './fade.ts';
import { updateGameOver } from './game-over.ts';
import { updateIntro } from './intro.ts';
import { updateWave } from './items.ts';
import { openMenu, updateMenu } from './menu.ts';
import { updatePlayer } from './player.ts';
import { updateSlide } from './rooms.ts';
import { openSettings, updateSettings } from './settings.ts';
import { closeSettings, game, input } from './state.ts';
import { updateTitle } from './title.ts';
import { updateBite } from './works.ts';

const MODES = {
  title: updateTitle,
  intro: updateIntro,
  play: updatePlay,
  menu: updateMenu,
  over: updateGameOver,
};

export function update() {
  if (input.hit.settings && !game.fade) {
    if (game.settings) closeSettings();
    else openSettings('main');
    Sound.fx('ok');
    return;
  }
  if (game.settings) return updateSettings(game.settings);
  game.tick++;
  if (game.shake > 0) game.shake--;
  if (game.roomNameTicks > 0) game.roomNameTicks--;
  updateParticles();
  if (game.fade) updateFade(game.fade);
  else MODES[game.mode]();
}

function updatePlay() {
  game.quest.time++;
  if (game.dialog) return updateDialog(game.dialog);
  if (game.wave) return updateWave(game.wave);
  if (game.theft) return updateTheft(game.theft);
  if (game.bite) return updateBite(game.bite);
  if (game.armReturn) return updateArmReturn(game.armReturn);
  if (game.slide) return updateSlide(game.slide);
  if (input.hit.start) return openMenu();
  if (game.hitStop > 0) {
    game.hitStop--;
    return;
  }
  updatePlayer();
  const interrupted = game.dialog || game.wave || game.slide || game.fade || game.mode !== 'play';
  if (interrupted) return;
  updateCauseway();
  if (!game.theft) updateEntities();
}
