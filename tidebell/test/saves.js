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
  'tidebell-save-4': '{"v":1,"mod":null}',
  'tidebell-save-5': '{"v":1,"shells":7}',
  'tidebell-save-6': JSON.stringify({ ...NEWER_SAVE, shells: 6 }),
};
const BACKUP_THAT_DOES_NOT_FIT = 'tidebell-backup-6';
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: key => stored[key] ?? null,
    setItem: (key, value) => {
      if (key === BACKUP_THAT_DOES_NOT_FIT) throw new Error('storage is full');
      stored[key] = value;
    },
    removeItem: key => delete stored[key],
  },
});

const { files, freeSlot, isLocked, writeFile } = await import('../src/save.ts');
const [quest, newer, cutOff, damaged, sparse, unsaved] = files;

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
check(![newer, cutOff, damaged, unsaved].some(Boolean), 'a broken or newer save was loaded');
check(sparse?.shells === 7 && sparse.max === newQuest().max, 'a save without some fields lost its progress');
for (const slot of [2, 3, 4]) {
  check(stored[`tidebell-backup-${slot}`] === stored[`tidebell-save-${slot}`], `no backup of file ${slot}`);
  check(!isLocked(slot), `file ${slot} is locked in spite of its backup`);
}
check(isLocked(6), 'a save without a backup can be written over');
for (const slot of [2, 3, 4]) writeFile(slot, newQuest());
check(freeSlot() === null, `a locked file counts as free: ${freeSlot()}`);
check(!('tidebell-backup-1' in stored), 'backup of a save that loads');
finish();
