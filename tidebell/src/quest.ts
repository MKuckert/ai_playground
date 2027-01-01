import type { Item } from './items.ts';
import type { Changes } from './types.ts';
import type { DungeonId, MapId } from './world.ts';

const DOORS_BEHIND_OLD_BELFRY_LOCK = ['belfry:14,16', 'belfry:10,19', 'belfry:10,20'];
const MOVED_BELFRY_LOCK = ['belfry:14,24', 'belfry:15,24'];

function openMovedBelfryLock({ mod }: StoredQuest) {
  const passedOldLock = DOORS_BEHIND_OLD_BELFRY_LOCK.some(tile => mod[tile]);
  if (passedOldLock) for (const tile of MOVED_BELFRY_LOCK) mod[tile] = '.';
}

// The first entry turns version 1 into 2, and so on: append one to change what saves mean.
// New fields need none, they start with their value from newQuest.
const UPGRADES: ((quest: StoredQuest) => void)[] = [openMovedBelfryLock];
const SAVE_VERSION = UPGRADES.length + 1;

export interface Checkpoint {
  map: MapId;
  rx: number;
  ry: number;
  x: number;
  y: number;
  tide: number;
}

export interface Quest extends Checkpoint {
  v: number;
  hp: number;
  max: number;
  shells: number;
  bombs: number;
  sword: number;
  items: Item[];
  keys: Record<DungeonId, number>;
  boss: number;
  flags: Record<string, number>;
  mod: Changes;
  seen: Record<string, number>;
  time: number;
  deaths: number;
  won: number;
  ret: [rx: number, ry: number, x: number, y: number] | null;
  cp?: Checkpoint;
}

// A save as an earlier version wrote it: fields may be missing.
type StoredQuest = Partial<Quest> & Pick<Quest, 'v' | 'mod'>;

export const newQuest = (): Quest => ({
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

export function upgradeSave(stored: StoredQuest | null): Quest | null {
  if (!stored) return null;
  const version = stored.v;
  if (!Number.isInteger(version) || version < 1 || version > SAVE_VERSION) return null;
  const quest = structuredClone(stored);
  for (const upgrade of UPGRADES.slice(version - 1)) upgrade(quest);
  const fresh = newQuest();
  return { ...fresh, ...quest, keys: { ...fresh.keys, ...quest.keys }, v: SAVE_VERSION };
}
