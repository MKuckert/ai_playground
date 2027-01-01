import { newQuest, upgradeSave } from '../src/quest.ts';
import { check, finish } from './support/harness.js';

const OLD_SAVE = {
  v: 1,
  map: 'belfry',
  rx: 1,
  ry: 2,
  x: 72,
  y: 64,
  tide: 0,
  hp: 5,
  max: 8,
  shells: 42,
  bombs: 3,
  sword: 1,
  items: ['bell', 'bombs', 'feather'],
  keys: { hollow: 1 },
  boss: 0,
  flags: { elder: 1 },
  mod: { 'belfry:14,16': '.' },
  seen: { '1,2': 1 },
  won: 0,
  ret: null,
};
const NEWER_SAVE = { ...OLD_SAVE, v: 999 };

const stored = {
  'tidebell-save-1': JSON.stringify(OLD_SAVE),
  'tidebell-save-2': JSON.stringify(NEWER_SAVE),
  'tidebell-save-3': '{"v":',
  'tidebell-save-4': '"text"',
};
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: key => stored[key] ?? null,
    setItem: (key, value) => {
      stored[key] = value;
    },
    removeItem: key => delete stored[key],
  },
});

const { files } = await import('../src/save.ts');
const [quest, ...others] = files;

check(quest?.v === newQuest().v, `old save not upgraded: ${quest?.v}`);
check(quest?.shells === 42 && quest.items.length === 3 && quest.flags.elder === 1, 'old save lost progress');
check(quest?.mod['belfry:14,24'] === '.' && quest.mod['belfry:15,24'] === '.', 'moved lock stays shut');
check(quest?.keys.hollow === 1 && quest.keys.belfry === 0, `keys: ${JSON.stringify(quest?.keys)}`);
check(quest?.time === 0 && quest.deaths === 0, 'fields added later are missing');
check(
  JSON.stringify(upgradeSave(quest)) === JSON.stringify(quest),
  'a save of this version changes when it is loaded',
);
check(
  !upgradeSave({ ...OLD_SAVE, mod: {} }).mod['belfry:14,24'],
  'lock opened for a player who never passed the old one',
);
check(!others.some(Boolean), 'a broken or newer save was loaded');
check(stored['tidebell-backup-2'] === JSON.stringify(NEWER_SAVE), 'newer save has no backup');
check(!('tidebell-backup-1' in stored), 'backup of a save that loads');
finish();
