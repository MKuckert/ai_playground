import { CASES } from './case.js';
import { LANGS } from './lang.js';
import { upgradeSave } from './quest.js';
import { game } from './state.js';

const SAVE_KEY = 'tidebell-save-';
const PREFS_KEY = 'tidebell-settings';
const BACKUP_KEY = 'tidebell-backup-';
const FILE_COUNT = 6;

// Browsers may block storage, for example in private mode.
function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {}
}

function readFile(slot) {
  const stored = readStorage(SAVE_KEY + slot);
  const quest = upgradeSave(stored);
  // The slot will look empty and may be written over, for example when a newer game made this save.
  if (stored && !quest) writeStorage(BACKUP_KEY + slot, stored);
  return quest;
}

export const files = Array.from({ length: FILE_COUNT }, (_, i) => readFile(i + 1));

export function writeFile(slot, quest) {
  files[slot - 1] = structuredClone(quest);
  writeStorage(SAVE_KEY + slot, quest);
}

export const saveQuest = () => writeFile(prefs.slot, game.quest);

export const anyFile = () => files.some(Boolean);

function findSlot(test) {
  const index = files.findIndex(test);
  return index < 0 ? null : index + 1;
}

export const lastSlot = () => (files[prefs.slot - 1] ? prefs.slot : findSlot(Boolean));

export const freeSlot = () => findSlot(file => !file);

const browserLanguage = () =>
  navigator.languages.map(l => l.slice(0, 2)).find(l => Object.hasOwn(LANGS, l)) || 'en';

function readPrefs() {
  const stored = { lang: browserLanguage(), sound: true, case: 'yellow', slot: 1, ...readStorage(PREFS_KEY) };
  if (!Object.hasOwn(LANGS, stored.lang)) stored.lang = 'en';
  if (!Object.hasOwn(CASES, stored.case)) stored.case = 'yellow';
  if (!(stored.slot >= 1 && stored.slot <= FILE_COUNT)) stored.slot = 1;
  return stored;
}

export const prefs = readPrefs();

export const savePref = (key, value) => {
  prefs[key] = value;
  writeStorage(PREFS_KEY, prefs);
};
