import { ARMS, quarters } from './arms.ts';
import { newCreature } from './creatures.ts';
import { GNAWER_LAIR, newGnawer } from './gnawer.ts';
import { TILE } from './grid.ts';
import { newHermit } from './hermit.ts';
import { cellsOf, inField, ROOM_ORDER } from './puzzles.ts';
import { game } from './state.ts';
import type { Entity, Point } from './types.ts';

const WITH_PIE = [4, 6, 9];

export const startOf = (n: number): Point => cellsOf(n, quarters(n), 'S')[0];

// Where Wren stands on the start of a room.
export function startSpot(n: number): Point {
  const [tx, ty] = startOf(n);
  return [tx * TILE, ty * TILE - 3];
}

// Drawn once, and kept with the save.
export function drawMissing() {
  game.quest.missing ??= Math.floor(Math.random() * ARMS.length);
}

export function sluiceEntities(): Entity[] {
  const { rx, flags } = game.quest;
  if (!ROOM_ORDER[rx]) return [];
  const things = (letter: string) =>
    cellsOf(rx, quarters(), letter).map(([tx, ty]) => ({ tx, ty, x: tx * TILE, y: ty * TILE }));
  const entities: Entity[] = [
    ...things('H').map(({ tx, ty }) => newHermit(tx, ty)),
    ...things('L').map(({ x, y }) => newCreature('listener', { x, y, timer: 0 })),
    ...things('V').map(({ tx, ty, x, y }): Entity => {
      const id = `ch:sluice:${rx},0:${tx},${ty}`;
      return { type: 'chest', x, y, id, item: 'vessel', open: !!flags[id], hidden: false };
    }),
  ];
  if (ROOM_ORDER[rx] === 'gnaw' && !flags.gnawer) {
    // Where the deaths in the arenas are counted from, for the hint.
    flags['gnaw:deaths'] ??= game.quest.deaths;
    entities.push(newGnawer(inField(GNAWER_LAIR, quarters())));
  }
  if (WITH_PIE.includes(rx) && !flags[`pie:${rx}`])
    for (const [x, y] of [startSpot(rx)])
      entities.push({ type: 'drop', kind: 'heart', x, y: y + 3, z: 0, vz: 0, life: Infinity, pie: true });
  return entities;
}
