import { draw } from './draw.ts';
import { rowMiddle } from './draw-settings.ts';
import { press } from './input.ts';
import { playTime } from './places.ts';
import { newQuest } from './quest.ts';
import { resume, warp } from './rooms.ts';
import { files, prefs, writeFile } from './save.ts';
import { setPref, settingsRows } from './settings.ts';
import { game, input, player } from './state.ts';
import { isSolid, tileAt } from './tiles.ts';
import { update } from './update.ts';

const handle = {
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

Object.assign(window, { tidebell: handle });
