import { newQuest, upgradeSave } from '../src/quest.ts';
import { check, finish } from './support/harness.js';

const SAVE = { ...newQuest(), shells: 42, max: 8, flags: { elder: 1 } };
const NEWER_SAVE = { ...SAVE, v: 999 };

const stored = {
  'the-long-ebb-save-1': JSON.stringify(SAVE),
  'the-long-ebb-save-2': JSON.stringify(NEWER_SAVE),
  'the-long-ebb-save-3': '{"v":',
  'the-long-ebb-save-4': '{"v":0}',
  'the-long-ebb-save-5': '{"v":1,"shells":7}',
  'the-long-ebb-save-6': JSON.stringify({ ...NEWER_SAVE, shells: 6 }),
};
const BACKUP_THAT_DOES_NOT_FIT = 'the-long-ebb-backup-6';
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

check(quest?.shells === 42 && quest.max === 8 && quest.flags.elder === 1, 'a save lost progress');
check(
  JSON.stringify(upgradeSave(quest)) === JSON.stringify(quest),
  'a save of this version changes when it is loaded',
);
check(![newer, cutOff, damaged, unsaved].some(Boolean), 'a broken or newer save was loaded');
check(sparse?.shells === 7 && sparse.max === newQuest().max, 'a save without some fields lost its progress');
for (const slot of [2, 3, 4]) {
  check(
    stored[`the-long-ebb-backup-${slot}`] === stored[`the-long-ebb-save-${slot}`],
    `no backup of file ${slot}`,
  );
  check(!isLocked(slot), `file ${slot} is locked in spite of its backup`);
}
check(isLocked(6), 'a save without a backup can be written over');
for (const slot of [2, 3, 4]) writeFile(slot, newQuest());
check(freeSlot() === null, `a locked file counts as free: ${freeSlot()}`);
check(!('the-long-ebb-backup-1' in stored), 'backup of a save that loads');
finish();
