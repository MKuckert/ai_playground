import { Sound } from './audio.js';
import { updateDialog } from './dialog.js';
import { updateParticles } from './effects.js';
import { updateEnding } from './ending.js';
import { updateEntities } from './entities.js';
import { updateFade } from './fade.js';
import { updateGameOver } from './game-over.js';
import { updateWave } from './items.js';
import { openMenu, updateMenu } from './menu.js';
import { updatePlayer } from './player.js';
import { updateSlide } from './rooms.js';
import { openSettings, updateSettings } from './settings.js';
import { closeSettings, game, input } from './state.js';
import { updateTitle } from './title.js';

const MODES = {
  title: updateTitle,
  play: updatePlay,
  menu: updateMenu,
  over: updateGameOver,
  end: updateEnding,
};

export function update() {
  if (input.hit.settings && !game.fade) {
    if (game.settings) closeSettings();
    else openSettings('main');
    Sound.fx('ok');
    return;
  }
  if (game.settings) return updateSettings();
  game.tick++;
  if (game.shake > 0) game.shake--;
  if (game.roomNameTicks > 0) game.roomNameTicks--;
  updateParticles();
  if (game.fade) updateFade();
  else MODES[game.mode]();
}

function updatePlay() {
  game.quest.time++;
  if (game.dialog) return updateDialog();
  if (game.wave) return updateWave();
  if (game.slide) return updateSlide();
  if (input.hit.start) return openMenu();
  if (game.hitStop > 0) {
    game.hitStop--;
    return;
  }
  updatePlayer();
  const interrupted = game.dialog || game.wave || game.slide || game.fade || game.mode !== 'play';
  if (!interrupted) updateEntities();
}
