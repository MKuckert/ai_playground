// Reads the save files of Tidebell, which shares this web origin. Never writes: they are not ours.
import { clamp } from './grid.ts';
import type { Item } from './items.ts';
import type { Quest } from './quest.ts';

const KEY = 'tidebell-save-';
const FILE_COUNT = 6;
// Tidebell's names for the items that go on here.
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
        // Hearts come in halves of a heart: an even number.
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

// A new game that goes on from where a Tidebell file left off.
export function questFrom(quest: Quest, { kit, won }: TidebellFile): Quest {
  const flags: Quest['flags'] = won ? { blamed: 1 } : {};
  return { ...quest, ...kit, hp: kit.max, flags };
}
