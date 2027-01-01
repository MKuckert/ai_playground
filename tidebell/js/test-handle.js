import { draw } from './draw.js';
import { rowMiddle } from './draw-settings.js';
import { press } from './input.js';
import { playTime } from './places.js';
import { resume, warp } from './rooms.js';
import { files, newQuest, prefs, writeFile } from './save.js';
import { setPref, settingsRows } from './settings.js';
import { game, input, player } from './state.js';
import { isSolid, tileAt } from './tiles.js';
import { update } from './update.js';

// For the tests, and for trying things out in the browser console.
window.tidebell = {
  game,
  player,
  input,
  files,
  prefs,
  newQuest,
  writeFile,
  resume,
  warp,
  setPref,
  settingsRows,
  rowMiddle,
  playTime,
  tileAt,
  isSolid,
  press,
  update,
  draw,
  isBusy: () => !!(game.dialog || game.fade || game.slide || game.wave),
};
