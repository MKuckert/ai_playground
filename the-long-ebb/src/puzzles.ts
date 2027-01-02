import { ROOM_COLS, ROOM_ROWS } from './grid.ts';
import type { Point } from './types.ts';

// The rooms of the Sluiceworks. Every one is drawn once, for a missing LEFT, and turned for the others.
// # wall   . floor   O pit   < > belts   % switch: turns all belts round   S start   G stair
// T statue that spits in the missing direction   n post   H Hermit   L Listener
// _ plate   C shutter that the plate opens   V chest
// In the arena the switch is a lever in the wall, and G is wall until the Gnawer is beaten.
export const PUZZLES = {
  belt: ['<<<<<<<<', '.######.', '.#......', '.#......', '.#..S...', '.#......', '.#......', 'G#######'],
  end: ['G<<<<#..', '####.#..', 'OO<<<<<<', '#######.', '#.......', '#.......', '#.S.....', '########'],
  plate: ['#####G##', '#####C##', '#......#', '#.H.._.#', '#S.....#', '#O<<<<<#', '########', '########'],
  listener: ['......G#', '.......#', '###L####', 'OO<<<<<<', 'OO<<<<<<', '####.###', 'S....###', '.....###'],
  switch: ['G>>>>>>>', '#######.', '###.....', '###..S..', '###.....', '<<<<<<<<', '%######.', '........'],
  spitter: ['########', 'G<<<####', '###.####', '###...T#', '#####.##', '#.....##', '#..S..##', '########'],
  shellbelt: ['########', '#_<<<<<#', '##C##.H#', '##.##..#', '##G##SO#', '########', '########', '########'],
  vessel: ['G<<<<<<<', '######%.', 'V>>>>>>.', '#######.', '#.......', '#.......', '#.S....O', '########'],
  longway: ['_>>>>>>O', '#C##.###', '#G##H###', '##S....%', '##.####.', '##.>>>>>', '########', '########'],
  mix: ['G>>>>>>>', '#######.', '#%...T#.', '#.##.##.', '#.......', 'OO<<<<<<', '###....#', '###S####'],
  gnaw: ['.......#', '.......#', 'O>>>>>>n', 'S......%', '.......G', 'O>>>>>>n', '.......#', '.......#'],
};

// The Gnawer's arena is built twice: one floor above the other.
export const ROOM_ORDER = [...Object.keys(PUZZLES), 'gnaw'] as (keyof typeof PUZZLES)[];

export const SIZE = 8;
// Where the 8 x 8 puzzle sits in its field.
export const PUZZLE_LEFT = 2;
export const PUZZLE_TOP = 1;

// A missing direction is counted in quarter turns: left, up, right, down.
const BELTS = '<^>v';

// A quarter turn clockwise each.
export function turned([x, y]: Point, quarters: number): Point {
  let cell: Point = [x, y];
  for (let i = 0; i < quarters % 4; i++) cell = [SIZE - 1 - cell[1], cell[0]];
  return cell;
}

export function turnedRows(rows: string[], quarters: number) {
  const out = rows.map(row => [...row]);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const [tx, ty] = turned([x, y], quarters);
      const belt = BELTS.indexOf(rows[y][x]);
      out[ty][tx] = belt < 0 ? rows[y][x] : BELTS[(belt + quarters) % 4];
    }
  return out.map(row => row.join(''));
}

// What the map knows of the letters in the tables: creatures and things stand on plain floor.
const AS_TILE: Record<string, string> = { S: '.', H: '.', L: '.', V: '.', T: 'N' };

const cache: Record<string, string[]> = {};

// The field of room n, turned, as a map has it.
export function sluiceRows(n: number, quarters: number, stair = true): string[] | undefined {
  const name = ROOM_ORDER[n];
  if (!name) return;
  const key = `${n}:${quarters}:${stair}`;
  if (!cache[key]) {
    const as = name === 'gnaw' ? { ...AS_TILE, '%': 'l', G: stair ? 'G' : '#' } : AS_TILE;
    const inner = turnedRows(PUZZLES[name], quarters).map(
      row => `##${[...row].map(c => as[c] ?? c).join('')}##`,
    );
    const wall = '#'.repeat(ROOM_COLS);
    cache[key] = Array.from({ length: ROOM_ROWS }, (_, y) => inner[y - PUZZLE_TOP] ?? wall);
  }
  return cache[key];
}

// A tile of a turned table, in its field.
export function inField(cell: Point, quarters: number): Point {
  const [x, y] = turned(cell, quarters);
  return [x + PUZZLE_LEFT, y + PUZZLE_TOP];
}

// The tiles of the field with this letter, in the order of the table as drawn.
export const cellsOf = (n: number, quarters: number, letter: string): Point[] =>
  PUZZLES[ROOM_ORDER[n]].flatMap((row, y) =>
    [...row].flatMap((c, x): Point[] => {
      return c === letter ? [inField([x, y], quarters)] : [];
    }),
  );
