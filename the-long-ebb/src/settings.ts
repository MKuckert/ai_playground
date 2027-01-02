import { Sound } from './audio.ts';
import { nameDial } from './buttons.ts';
import { CASES, paintCase } from './case.ts';
import { translateDialog } from './dialog.ts';
import { startFade } from './fade.ts';
import { canFullscreen, toggleFullscreen } from './fullscreen.ts';
import { startIntro } from './intro.ts';
import { LANGS, setLang, tr } from './lang.ts';
import { newQuest } from './quest.ts';
import { resume } from './rooms.ts';
import {
  anyFile,
  files,
  freeSlot,
  isLocked,
  type Prefs,
  prefs,
  savePref,
  saveQuest,
  writeFile,
} from './save.ts';
import { closeSettings, game, input } from './state.ts';
import { questFrom, type TidebellFile, tidebellFiles } from './tidebell-saves.ts';
import type { Settings, SettingsPage } from './types.ts';

type Row = 'Language' | 'Sound' | 'Fullscreen' | 'Case' | 'Save files' | 'Delete';
type RowWithOwnSound =
  'Back' | 'No, keep it' | 'Play' | 'Copy' | 'Copy (no free file)' | 'Yes, delete it' | 'Start without one';
// A number is a save file: one of Tidebell's on the page that asks for one.
export type SettingsRow = number | Row | RowWithOwnSound;

const ADJUSTABLE: SettingsRow[] = ['Language', 'Sound', 'Fullscreen', 'Case'];

export function currentSettings() {
  if (!game.settings) throw new Error('the settings are closed');
  return game.settings;
}

const ROWS: Record<SettingsPage, () => SettingsRow[]> = {
  main: () => [
    'Language',
    'Sound',
    ...(canFullscreen ? (['Fullscreen'] as const) : []),
    'Case',
    'Save files',
    'Back',
  ],
  files: () => [...files.map((_, i) => i + 1), 'Back'],
  file: () => [
    'Play',
    freeSlot() ? 'Copy' : 'Copy (no free file)',
    ...(isPlaying(currentSettings().file) ? [] : (['Delete'] as const)),
    'Back',
  ],
  delete: () => ['No, keep it', 'Yes, delete it'],
  carry: () => [...tidebellFiles().map(file => file.slot), 'Start without one'],
};

export const settingsRows = () => ROWS[currentSettings().page]();

export const isPlaying = (slot: number) => game.mode !== 'title' && prefs.slot === slot;

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]) {
  savePref(key, value);
  applyPrefs();
}

export function applyPrefs() {
  setLang(prefs.lang);
  paintCase(prefs.case);
  Sound.set(prefs.sound);
  document.documentElement.lang = prefs.lang;
  for (const e of document.querySelectorAll<HTMLElement>('[data-t]')) e.textContent = tr(e.dataset.t ?? '');
  for (const e of document.querySelectorAll<HTMLElement>('[data-l]'))
    e.setAttribute('aria-label', tr(e.dataset.l ?? ''));
  nameDial();
  translateDialog();
}

export function openSettings(page: SettingsPage, row = 0) {
  game.settings = { file: 0, firstPage: page, page, row };
}

const showPage = (page: SettingsPage, row = 0) => Object.assign(currentSettings(), { page, row });

export function goBack() {
  const { page, firstPage, file } = currentSettings();
  if (page === firstPage) closeSettings();
  else if (page === 'files') showPage('main', ROWS.main().indexOf('Save files'));
  else if (page === 'delete') showPage('file');
  else showPage('files', file - 1);
  Sound.fx('ok');
}

export function playFile(slot: number) {
  const file = files[slot - 1];
  if (!file && tidebellFiles().length) {
    openSettings('carry');
    currentSettings().file = slot;
    Sound.fx('ok');
  } else startFile(slot);
}

// Loads the file in a slot, or starts a new game there, which may go on from a Tidebell file.
function startFile(slot: number, old?: TidebellFile) {
  if (game.quest && game.mode !== 'title') saveQuest();
  game.settings = null;
  Sound.fx('secret');
  startFade(() => {
    setPref('slot', slot);
    const file = files[slot - 1];
    if (file) return resume(structuredClone(file));
    resume(old ? questFrom(newQuest(), old) : newQuest());
    saveQuest();
    startIntro();
  });
}

const cycle = <K extends string>(options: Record<K, unknown>, current: K, direction: number) => {
  const keys = Object.keys(options) as K[];
  return keys[(keys.indexOf(current) + direction + keys.length) % keys.length];
};

const ACTIONS: Record<Row, (direction: number) => void> = {
  Language: (direction: number) => setPref('lang', cycle(LANGS, prefs.lang, direction)),
  Case: (direction: number) => setPref('case', cycle(CASES, prefs.case, direction)),
  Sound: () => setPref('sound', !prefs.sound),
  Fullscreen: toggleFullscreen,
  'Save files': () => showPage('files', prefs.slot - 1),
  Delete: () => showPage('delete'),
};

const hasOwnSound = (row: Row | RowWithOwnSound): row is RowWithOwnSound => row in ACTIONS_WITH_OWN_SOUND;

export function activateRow(row: SettingsRow, direction = 1) {
  if (typeof row === 'number') {
    const { page, file } = currentSettings();
    if (page === 'carry')
      return startFile(
        file,
        tidebellFiles().find(old => old.slot === row),
      );
    if (isLocked(row)) return Sound.fx('no');
    if (!files[row - 1]) return playFile(row);
    showPage('file');
    currentSettings().file = row;
  } else if (hasOwnSound(row)) return ACTIONS_WITH_OWN_SOUND[row](currentSettings().file);
  else ACTIONS[row](direction);
  Sound.fx('ok');
}

const ACTIONS_WITH_OWN_SOUND: Record<RowWithOwnSound, (file: number) => void> = {
  Back: goBack,
  'Start without one': file => startFile(file),
  'No, keep it': goBack,
  Play(file) {
    if (!isPlaying(file)) return playFile(file);
    closeSettings();
    Sound.fx('ok');
  },
  Copy(file) {
    if (isPlaying(file)) saveQuest();
    const copy = freeSlot();
    if (!copy) return;
    writeFile(copy, files[file - 1]);
    showPage('files', copy - 1);
    Sound.fx('secret');
  },
  'Copy (no free file)': () => Sound.fx('no'),
  'Yes, delete it'(file) {
    writeFile(file, null);
    game.titleRow = 0;
    if (currentSettings().firstPage === 'files' && !anyFile()) game.settings = null;
    else showPage('files', file - 1);
    Sound.fx('die');
  },
};

export function updateSettings(settings: Settings) {
  const { hit } = input;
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
