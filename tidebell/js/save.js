import { CASES } from './case.js';
import { LANGS } from './lang.js';
import { game } from './state.js';

const SAVE_KEY = 'tidebell-save-';
const PREFS_KEY = 'tidebell-settings';
const SAVE_VERSION = 1;
const FILE_COUNT = 6;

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

// Browsers may block storage, for example in private mode. The game then plays on without saving.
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

// Both return a file number, or 0 when there is none.
export const lastFile = () => (files[prefs.slot - 1] ? prefs.slot : files.findIndex(Boolean) + 1);
export const freeFile = () => files.findIndex(file => !file) + 1;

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
