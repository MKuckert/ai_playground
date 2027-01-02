import { ARMS, quarters } from './arms.ts';
import { newCreature } from './creatures.ts';
import { GNAWER_LAIR, newGnawer } from './gnawer.ts';
import { TILE } from './grid.ts';
import { newHermit } from './hermit.ts';
import { ARENA, cellsOf, inField, ROOMS, roomNamed, SECOND_ARENA } from './puzzles.ts';
import { game } from './state.ts';
import type { Entity, Point } from './types.ts';

const startOf = (n: number): Point => cellsOf(n, quarters(n), 'S')[0];

export function startSpot(n: number): Point {
  const [tx, ty] = startOf(n);
  return [tx * TILE, ty * TILE - 3];
}

export function drawMissing() {
  game.quest.missing ??= Math.floor(Math.random() * ARMS.length);
}

export function vesselChestId() {
  const room = roomNamed('vessel');
  const [tx, ty] = cellsOf(room, quarters(room), 'V')[0];
  return `ch:sluice:${room},0:${tx},${ty}`;
}

export function sluiceEntities(): Entity[] {
  const { rx, flags } = game.quest;
  if (!ROOMS[rx]) return [];
  const things = (letter: string) =>
    cellsOf(rx, quarters(), letter).map(([tx, ty]) => ({ tx, ty, x: tx * TILE, y: ty * TILE }));
  const entities: Entity[] = [
    ...things('H').map(({ tx, ty }) => newHermit(tx, ty)),
    ...things('L').map(({ x, y }) => newCreature('listener', { x, y, timer: 0 })),
    ...things('V').map(({ x, y }): Entity => {
      const id = vesselChestId();
      return { type: 'chest', x, y, id, item: 'vessel', open: !!flags[id], hidden: false };
    }),
  ];
  if ((rx === ARENA || rx === SECOND_ARENA) && !flags.gnawer) {
    flags['gnaw:deaths'] ??= game.quest.deaths;
    entities.push(newGnawer(inField(GNAWER_LAIR, quarters())));
  }
  if (ROOMS[rx].pie && !flags[`pie:${rx}`]) {
    const [x, y] = startSpot(rx);
    entities.push({ type: 'drop', kind: 'heart', x, y: y + 3, z: 0, vz: 0, life: Infinity, pie: true });
  }
  return entities;
}
