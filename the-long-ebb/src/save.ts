import { CASES, type CaseId } from './case.ts';
import { LANGS, type Lang } from './lang.ts';
import { type Quest, upgradeSave } from './quest.ts';
import { game } from './state.ts';

const SAVE_KEY = 'the-long-ebb-save-';
const PREFS_KEY = 'the-long-ebb-settings';
const BACKUP_KEY = 'the-long-ebb-backup-';
const FILE_COUNT = 6;

// Browsers may block storage, for example in private mode.
function readText(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeText(key: string, text: string) {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

function removeText(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

function parseOr<T>(fallback: T, parse: () => T) {
  try {
    return parse();
  } catch {
    return fallback;
  }
}

const lockedSlots = new Set<number>();

// A locked slot holds a save that the game can neither read nor back up, so it must not be written over.
export const isLocked = (slot: number) => lockedSlots.has(slot);

function readFile(slot: number) {
  const text = readText(SAVE_KEY + slot);
  if (!text) return null;
  const quest = parseOr(null, () => upgradeSave(JSON.parse(text)));
  if (!quest && !writeText(BACKUP_KEY + slot, text)) lockedSlots.add(slot);
  return quest;
}

export const files = Array.from({ length: FILE_COUNT }, (_, i) => readFile(i + 1));

export function writeFile(slot: number, quest: Quest | null) {
  if (isLocked(slot)) return;
  files[slot - 1] = structuredClone(quest);
  if (quest) writeText(SAVE_KEY + slot, JSON.stringify(quest));
  else removeText(SAVE_KEY + slot);
}

export const saveQuest = () => writeFile(prefs.slot, game.quest);

export const anyFile = () => files.some(Boolean);

function findSlot(test: (file: Quest | null, slot: number) => boolean) {
  const index = files.findIndex((file, i) => test(file, i + 1));
  return index < 0 ? null : index + 1;
}

export const lastSlot = () => (files[prefs.slot - 1] ? prefs.slot : findSlot(file => !!file));

export const freeSlot = () => findSlot((file, slot) => !file && !isLocked(slot));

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
    ...parseOr(null, () => JSON.parse(readText(PREFS_KEY) ?? 'null')),
  };
  if (!isLang(stored.lang)) stored.lang = 'en';
  if (!Object.hasOwn(CASES, stored.case)) stored.case = 'yellow';
  if (!(stored.slot >= 1 && stored.slot <= FILE_COUNT)) stored.slot = 1;
  return stored;
}

export const prefs = readPrefs();

export const savePref = <K extends keyof Prefs>(key: K, value: Prefs[K]) => {
  prefs[key] = value;
  writeText(PREFS_KEY, JSON.stringify(prefs));
};
