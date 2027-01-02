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

const { files, freeSlot, isUnreadable, writeFile } = await import('../src/save.ts');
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
  check(!isUnreadable(slot), `file ${slot} is locked in spite of its backup`);
}
check(isUnreadable(6), 'a save without a backup can be written over');
for (const slot of [2, 3, 4]) writeFile(slot, newQuest());
check(freeSlot() === null, `a locked file counts as free: ${freeSlot()}`);
check(!('the-long-ebb-backup-1' in stored), 'backup of a save that loads');

const { questFrom, tidebellFiles } = await import('../src/tidebell-saves.ts');
const old = fields => JSON.stringify({ v: 2, ...fields });
Object.assign(stored, {
  'tidebell-save-1': old({
    max: 999,
    shells: -5,
    bombs: 1e9,
    sword: 7,
    items: ['feather', 'rocket', 'feather'],
    won: 3,
    time: 'long',
  }),
  'tidebell-save-2': old({ max: 11, shells: '40', sword: null, items: 'bell' }),
  'tidebell-save-3': '{"v":',
  'tidebell-save-4': 'null',
  'tidebell-save-5': '[1,2]',
  'tidebell-save-6': old({ max: -1, shells: 12.9, bombs: 3, sword: 2, items: ['bombs'] }),
});
const before = JSON.stringify(stored);
const [wild, odd, low, ...more] = tidebellFiles();
check(!more.length, 'an unreadable Tidebell save was listed');
check([wild?.slot, odd?.slot, low?.slot].join() === '1,2,6', 'wrong Tidebell slots');
const kit = file => JSON.stringify(file?.kit);
const wanted = (max, shells, bombs, sword, items) => JSON.stringify({ max, shells, bombs, sword, items });
check(kit(wild) === wanted(16, 0, 10, 2, ['bell', 'feather']), `wild values: ${kit(wild)}`);
check(kit(odd) === wanted(10, 0, 0, 1, ['bell']), `odd values: ${kit(odd)}`);
check(kit(low) === wanted(6, 12, 3, 2, ['bell', 'bombs']), `low values: ${kit(low)}`);
check(wild?.time === 0 && wild.won && !odd?.won, 'time or finished mark wrong');
const carried = questFrom(newQuest(), wild);
check(carried.hp === 16 && carried.max === 16 && carried.flags.blamed === 1, 'hearts or blame not carried');
for (const file of [wild, odd, low]) {
  const got = questFrom(newQuest(), file);
  const fresh = newQuest();
  for (const key of ['max', 'shells', 'bombs', 'sword'])
    check(got[key] === Math.max(fresh[key], file.kit[key]), `file ${file.slot}: ${key} is ${got[key]}`);
  check(got.hp === got.max, `file ${file.slot}: ${got.hp} of ${got.max} half hearts`);
  check(got.items.join() === fresh.items.join(), `file ${file.slot}: items ${got.items}`);
}
check(!('blamed' in questFrom(newQuest(), odd).flags), 'blamed without a finished game');
check(JSON.stringify(stored) === before, 'reading Tidebell saves changed the storage');
for (let slot = 1; slot <= 6; slot++) delete stored[`tidebell-save-${slot}`];
check(tidebellFiles().length === 0, 'Tidebell files out of nowhere');
finish();
