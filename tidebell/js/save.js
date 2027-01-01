import { CASES } from './case.js';
import { LANGS } from './lang.js';
import { game } from './state.js';

const SAVE_KEY = 'tidebell-save-';
const PREFS_KEY = 'tidebell-settings';
const SAVE_VERSION = 1;
const FILE_COUNT = 6;

const DOORS_BEHIND_OLD_BELFRY_LOCK = ['belfry:14,16', 'belfry:10,19', 'belfry:10,20'];
const MOVED_BELFRY_LOCK = ['belfry:14,24', 'belfry:15,24'];

export const newQuest = () => ({
  v: SAVE_VERSION,
  map: 'home',
  rx: 0,
  ry: 0,
  x: 72,
  y: 64,
  tide: 1,
  hp: 6,
  max: 6,
  shells: 0,
  bombs: 0,
  sword: 0,
  items: [],
  keys: { hollow: 0, belfry: 0 },
  boss: 0,
  flags: {},
  mod: {},
  seen: {},
  time: 0,
  deaths: 0,
  won: 0,
  ret: null,
});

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

export function migrateOldSave({ mod }) {
  const passedOldLock = DOORS_BEHIND_OLD_BELFRY_LOCK.some(tile => mod[tile]);
  if (passedOldLock) for (const tile of MOVED_BELFRY_LOCK) mod[tile] = '.';
}

export const canLoad = quest => quest?.v === SAVE_VERSION;

export const files = Array.from({ length: FILE_COUNT }, (_, i) => {
  const quest = readStorage(SAVE_KEY + (i + 1));
  return canLoad(quest) ? quest : null;
});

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
