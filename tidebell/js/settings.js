import { Sound } from './audio.js';
import { nameDial } from './buttons.js';
import { CASES, paintCase } from './case.js';
import { say, translateDialog } from './dialog.js';
import { startFade } from './fade.js';
import { canFullscreen, toggleFullscreen } from './fullscreen.js';
import { LANGS, setLang, tr } from './lang.js';
import { newQuest } from './quest.js';
import { resume } from './rooms.js';
import { anyFile, files, freeSlot, prefs, savePref, saveQuest, writeFile } from './save.js';
import { closeSettings, game, input } from './state.js';

const ADJUSTABLE = ['Language', 'Sound', 'Fullscreen', 'Case'];

const ROWS = {
  main: () => ['Language', 'Sound', ...(canFullscreen ? ['Fullscreen'] : []), 'Case', 'Save files', 'Back'],
  files: () => [...files.map((_, i) => i + 1), 'Back'],
  file: () => [
    'Play',
    freeSlot() ? 'Copy' : 'Copy (no free file)',
    ...(isPlaying(game.settings.file) ? [] : ['Delete']),
    'Back',
  ],
  delete: () => ['No, keep it', 'Yes, delete it'],
};

export const settingsRows = () => ROWS[game.settings.page]();

export const isPlaying = slot => game.mode !== 'title' && prefs.slot === slot;

export function setPref(key, value) {
  savePref(key, value);
  applyPrefs();
}

export function applyPrefs() {
  setLang(prefs.lang);
  paintCase(prefs.case);
  Sound.set(prefs.sound);
  document.documentElement.lang = prefs.lang;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = tr(e.dataset.t);
  for (const e of document.querySelectorAll('[data-l]')) e.setAttribute('aria-label', tr(e.dataset.l));
  nameDial();
  translateDialog();
}

export function openSettings(page, row = 0) {
  game.settings = { file: 0, firstPage: page, page, row };
}

const showPage = (page, row = 0) => Object.assign(game.settings, { page, row });

export function goBack() {
  const { page, firstPage, file } = game.settings;
  if (page === firstPage) closeSettings();
  else if (page === 'files') showPage('main', ROWS.main().indexOf('Save files'));
  else if (page === 'delete') showPage('file');
  else showPage('files', file - 1);
  Sound.fx('ok');
}

export function playFile(slot) {
  if (game.quest && game.mode !== 'title') saveQuest();
  game.settings = null;
  Sound.fx('secret');
  startFade(() => {
    setPref('slot', slot);
    if (files[slot - 1]) return resume(structuredClone(files[slot - 1]));
    resume(newQuest());
    saveQuest();
    say([
      'Murrow Isle. Morning. Ninth day of high water.',
      'Move with the pad. The hand talks, opens things and turns the page.',
    ]);
  });
}

const cycle = (options, current, direction) => {
  const keys = Object.keys(options);
  return keys[(keys.indexOf(current) + direction + keys.length) % keys.length];
};

const ACTIONS = {
  Language: direction => setPref('lang', cycle(LANGS, prefs.lang, direction)),
  Case: direction => setPref('case', cycle(CASES, prefs.case, direction)),
  Sound: () => setPref('sound', !prefs.sound),
  Fullscreen: toggleFullscreen,
  'Save files': () => showPage('files', prefs.slot - 1),
  Delete: () => showPage('delete'),
};

export function activateRow(row, direction = 1) {
  if (row in ACTIONS_WITH_OWN_SOUND) return ACTIONS_WITH_OWN_SOUND[row](game.settings.file);
  if (typeof row === 'number') {
    if (!files[row - 1]) return playFile(row);
    showPage('file');
    game.settings.file = row;
  } else ACTIONS[row](direction);
  Sound.fx('ok');
}

const ACTIONS_WITH_OWN_SOUND = {
  Back: goBack,
  'No, keep it': goBack,
  Play(file) {
    if (!isPlaying(file)) return playFile(file);
    closeSettings();
    Sound.fx('ok');
  },
  Copy(file) {
    if (isPlaying(file)) saveQuest();
    const copy = freeSlot();
    writeFile(copy, files[file - 1]);
    showPage('files', copy - 1);
    Sound.fx('secret');
  },
  'Copy (no free file)': () => Sound.fx('no'),
  'Yes, delete it'(file) {
    writeFile(file, null);
    game.titleRow = 0;
    if (game.settings.firstPage === 'files' && !anyFile()) game.settings = null;
    else showPage('files', file - 1);
    Sound.fx('die');
  },
};

export function updateSettings() {
  const { hit } = input;
  const { settings } = game;
  const rows = settingsRows();
  const row = rows[settings.row];
  if (hit.up || hit.down) {
    settings.row = (settings.row + (hit.up ? rows.length - 1 : 1)) % rows.length;
    Sound.fx('ok');
  } else if (hit.B) goBack();
  else if (hit.start) {
    closeSettings();
    Sound.fx('ok');
  } else if (hit.A) activateRow(row);
  else if ((hit.left || hit.right) && ADJUSTABLE.includes(row)) activateRow(row, hit.left ? -1 : 1);
}
