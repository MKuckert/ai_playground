import type { ArmState } from './arms.ts';
import type { Item } from './items.ts';
import type { MapId } from './world.ts';

const UPGRADES: ((quest: Quest) => void)[] = [];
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
  cushion: number;
  items: Item[];
  flood: number;
  missing: number | null;
  arms: ArmState;
  flags: Record<string, number>;
  seen: Record<string, number>;
  time: number;
  deaths: number;
  ret: [map: MapId, rx: number, ry: number, x: number, y: number] | null;
  cp?: Checkpoint;
}

type StoredQuest = Partial<Quest> & Pick<Quest, 'v'>;

export const newQuest = (): Quest => ({
  v: SAVE_VERSION,
  map: 'home',
  rx: 0,
  ry: 0,
  x: 88,
  y: 96,
  tide: 0,
  hp: 6,
  max: 6,
  shells: 20,
  bombs: 5,
  sword: 1,
  cushion: 0,
  items: ['bell', 'bombs', 'feather'],
  flood: 0,
  missing: null,
  arms: 'whole',
  flags: {},
  seen: {},
  time: 0,
  deaths: 0,
  ret: null,
});

export function upgradeSave(stored: StoredQuest | null): Quest | null {
  if (!stored) return null;
  const version = stored.v;
  if (!Number.isInteger(version) || version < 1 || version > SAVE_VERSION) return null;
  const fresh = newQuest();
  const quest = { ...fresh, ...structuredClone(stored) };
  for (const upgrade of UPGRADES.slice(version - 1)) upgrade(quest);
  return { ...quest, v: SAVE_VERSION };
}
