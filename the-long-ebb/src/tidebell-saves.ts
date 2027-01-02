import { clamp } from './grid.ts';
import type { Item } from './items.ts';
import type { Quest } from './quest.ts';

const KEY = 'tidebell-save-';
const FILE_COUNT = 6;
const KNOWN: Item[] = ['bell', 'bombs', 'feather'];

export interface TidebellFile {
  slot: number;
  time: number;
  won: boolean;
  kit: Pick<Quest, 'max' | 'shells' | 'bombs' | 'sword' | 'items'>;
}

const whole = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? clamp(Math.floor(value), min, max) : min;

function readFile(slot: number): TidebellFile | null {
  try {
    const save = JSON.parse(localStorage.getItem(KEY + slot) ?? 'null');
    if (!Number.isInteger(save?.v) || save.v < 1) return null;
    const owned: unknown[] = Array.isArray(save.items) ? save.items : [];
    return {
      slot,
      time: whole(save.time, 0, Number.MAX_SAFE_INTEGER),
      won: !!save.won,
      kit: {
        max: whole(save.max, 6, 16) & ~1,
        shells: whole(save.shells, 0, 999),
        bombs: whole(save.bombs, 0, 10),
        sword: whole(save.sword, 1, 2),
        items: KNOWN.filter(item => item === 'bell' || owned.includes(item)),
      },
    };
  } catch {
    return null;
  }
}

export const tidebellFiles = () =>
  Array.from({ length: FILE_COUNT }, (_, i) => readFile(i + 1)).filter(file => file !== null);

export function questFrom(quest: Quest, { kit, won }: TidebellFile): Quest {
  const flags: Quest['flags'] = won ? { blamed: 1 } : {};
  const max = Math.max(quest.max, kit.max);
  return {
    ...quest,
    max,
    hp: max,
    shells: Math.max(quest.shells, kit.shells),
    bombs: Math.max(quest.bombs, kit.bombs),
    sword: Math.max(quest.sword, kit.sword),
    items: [...new Set([...quest.items, ...kit.items])],
    flags,
  };
}
