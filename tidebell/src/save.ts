import { CASES, type CaseId } from './case.ts';
import { LANGS, type Lang } from './lang.ts';
import { type Quest, upgradeSave } from './quest.ts';
import { game } from './state.ts';

const SAVE_KEY = 'tidebell-save-';
const PREFS_KEY = 'tidebell-settings';
const BACKUP_KEY = 'tidebell-backup-';
const FILE_COUNT = 6;

// Browsers may block storage, for example in private mode.
function readStorage(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {}
}

function readFile(slot: number) {
  const stored = readStorage(SAVE_KEY + slot);
  const quest = upgradeSave(stored);
  // The slot will look empty and may be written over, for example when a newer game made this save.
  if (stored && !quest) writeStorage(BACKUP_KEY + slot, stored);
  return quest;
}

export const files = Array.from({ length: FILE_COUNT }, (_, i) => readFile(i + 1));

export function writeFile(slot: number, quest: Quest | null) {
  files[slot - 1] = structuredClone(quest);
  writeStorage(SAVE_KEY + slot, quest);
}

export const saveQuest = () => writeFile(prefs.slot, game.quest);

export const anyFile = () => files.some(Boolean);

function findSlot(test: (file: Quest | null) => boolean) {
  const index = files.findIndex(test);
  return index < 0 ? null : index + 1;
}

export const lastSlot = () => (files[prefs.slot - 1] ? prefs.slot : findSlot(file => !!file));

export const freeSlot = () => findSlot(file => !file);

const isLang = (name: string): name is Lang => Object.hasOwn(LANGS, name);

const browserLanguage = () => navigator.languages.map(l => l.slice(0, 2)).find(isLang) ?? 'en';

export interface Prefs {
  lang: Lang;
  sound: boolean;
  case: CaseId;
  slot: number;
}

function readPrefs() {
  const stored: Prefs = {
    lang: browserLanguage(),
    sound: true,
    case: 'yellow',
    slot: 1,
    ...readStorage(PREFS_KEY),
  };
  if (!isLang(stored.lang)) stored.lang = 'en';
  if (!Object.hasOwn(CASES, stored.case)) stored.case = 'yellow';
  if (!(stored.slot >= 1 && stored.slot <= FILE_COUNT)) stored.slot = 1;
  return stored;
}

export const prefs = readPrefs();

export const savePref = <K extends keyof Prefs>(key: K, value: Prefs[K]) => {
  prefs[key] = value;
  writeStorage(PREFS_KEY, prefs);
};
