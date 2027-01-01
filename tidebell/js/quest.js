const DOORS_BEHIND_OLD_BELFRY_LOCK = ['belfry:14,16', 'belfry:10,19', 'belfry:10,20'];
const MOVED_BELFRY_LOCK = ['belfry:14,24', 'belfry:15,24'];

function openMovedBelfryLock({ mod }) {
  const passedOldLock = DOORS_BEHIND_OLD_BELFRY_LOCK.some(tile => mod[tile]);
  if (passedOldLock) for (const tile of MOVED_BELFRY_LOCK) mod[tile] = '.';
}

// The first entry turns version 1 into 2, and so on: append one to change what saves mean.
// New fields need none, they start with their value from newQuest.
const UPGRADES = [openMovedBelfryLock];
const SAVE_VERSION = UPGRADES.length + 1;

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

export function upgradeSave(stored) {
  const version = stored?.v;
  if (!Number.isInteger(version) || version < 1 || version > SAVE_VERSION) return null;
  const quest = structuredClone(stored);
  for (const upgrade of UPGRADES.slice(version - 1)) upgrade(quest);
  const fresh = newQuest();
  return { ...fresh, ...quest, keys: { ...fresh.keys, ...quest.keys }, v: SAVE_VERSION };
}
