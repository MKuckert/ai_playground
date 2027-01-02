import { ROOM_COLS, ROOM_ROWS } from './grid.ts';
import type { Point } from './types.ts';

const BITE_NOTICES = [
  'NOTICE: Your LEFT has been removed. The belts still run all four ways. Use them.',
  'NOTICE: Your UP has been removed. The belts still run all four ways. Use them.',
  'NOTICE: Your RIGHT has been removed. The belts still run all four ways. Use them.',
  'NOTICE: Your DOWN has been removed. The belts still run all four ways. Use them.',
];

const firstNotice = (lostArm: number) => ['Behind you, a grille has crashed down.', BITE_NOTICES[lostArm]];

const ARENA_ROWS = [
  '.......#',
  '.......#',
  'O>>>>>>n',
  'S......l',
  '.......g',
  'O>>>>>>n',
  '.......#',
  '.......#',
];

interface SluiceRoom {
  name: string;
  rows: string[];
  hint?: string | ((lostArm: number) => string[]);
  pie?: true;
}

export const ROOMS: SluiceRoom[] = [
  {
    name: 'belt',
    rows: ['<<<<<<<<', '.######.', '.#......', '.#......', '.#..S...', '.#......', '.#......', 'G#######'],
    hint: firstNotice,
  },
  {
    name: 'end',
    rows: ['G<<<<#..', '####.#..', 'OO<<<<<<', '#######.', '#.......', '#.......', '#.S.....', '########'],
    hint: 'NOTICE: Belts carry a little past their end. Pits cost nothing but time.',
  },
  {
    name: 'plate',
    rows: ['#####G##', '#####C##', '#......#', '#.H.._.#', '#S.....#', '#O<<<<<#', '########', '########'],
    hint: 'NOTICE: The plate wants weight. Kettle crabs are weight. They hide when you come close: then push.',
  },
  {
    name: 'listener',
    rows: ['......G#', '.......#', '###L####', 'OO<<<<<<', 'OO<<<<<<', '####.###', 'S....###', '.....###'],
    hint: 'NOTICE: Something on the works hears bells. The belts carry it too.',
  },
  {
    name: 'switch',
    rows: ['G>>>>>>>', '#######.', '###.....', '###..S..', '###.....', '<<<<<<<<', '%######.', '........'],
    hint: 'NOTICE: One switch turns ALL the belts round.',
    pie: true,
  },
  {
    name: 'spitter',
    rows: ['########', 'G<<<####', '###.####', '###...T#', '#####.##', '#.....##', '#..S..##', '########'],
    hint: 'NOTICE: The spitting statue throws you back a step. No complaints are taken.',
  },
  {
    name: 'shellbelt',
    rows: ['########', '#_<<<<<#', '##C##.H#', '##.##..#', '##G##SO#', '########', '########', '########'],
    hint: 'NOTICE: Belts carry kettles. Let them do the walking.',
    pie: true,
  },
  {
    name: 'vessel',
    rows: ['G<<<<<<<', '######%.', 'V>>>>>>.', '#######.', '#.......', '#.......', '#.S....O', '########'],
    hint: 'NOTICE: Staff rations are stored behind the belt. Not for visitors.',
  },
  {
    name: 'longway',
    rows: ['_>>>>>>O', '#C##.###', '#G##H###', '##S....%', '##.####.', '##.>>>>>', '########', '########'],
    hint: 'NOTICE: The short way is out of order. So is the other short way.',
  },
  {
    name: 'mix',
    rows: ['G>>>>>>>', '#######.', '#%...T#.', '#.##.##.', '#.......', 'OO<<<<<<', '###....#', '###S####'],
    hint: 'NOTICE: Everything at once. Good luck has been removed for repairs.',
    pie: true,
  },
  {
    name: 'arena',
    rows: ARENA_ROWS,
    hint: 'NOTICE: Something is chewing the works. Do not feed it any more of yourself.',
  },
  { name: 'arenaBelow', rows: ARENA_ROWS },
];

export const roomNamed = (name: string) => ROOMS.findIndex(room => room.name === name);

export const ARENA = roomNamed('arena');
export const SECOND_ARENA = roomNamed('arenaBelow');

const SIZE = 8;
export const PUZZLE_LEFT = 2;
export const PUZZLE_TOP = 1;

const BELTS = '<^>v';

export function turned([x, y]: Point, quarters: number): Point {
  let cell: Point = [x, y];
  for (let i = 0; i < quarters % 4; i++) cell = [SIZE - 1 - cell[1], cell[0]];
  return cell;
}

function turnedRows(rows: string[], quarters: number) {
  const out = rows.map(row => [...row]);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const [tx, ty] = turned([x, y], quarters);
      const belt = BELTS.indexOf(rows[y][x]);
      out[ty][tx] = belt < 0 ? rows[y][x] : BELTS[(belt + quarters) % 4];
    }
  return out.map(row => row.join(''));
}

const AS_TILE: Record<string, string> = { S: '.', H: '.', L: '.', V: '.', T: 'N' };

const cache: Record<string, string[]> = {};

export function sluiceRows(n: number, quarters: number, stairIsBack = false): string[] | undefined {
  const room = ROOMS[n];
  if (!room) return;
  const key = `${n}:${quarters}:${stairIsBack}`;
  if (!cache[key]) {
    const as: Record<string, string> = { ...AS_TILE, g: stairIsBack ? 'G' : '#' };
    const inner = turnedRows(room.rows, quarters).map(row => `##${[...row].map(c => as[c] ?? c).join('')}##`);
    const wall = '#'.repeat(ROOM_COLS);
    cache[key] = Array.from({ length: ROOM_ROWS }, (_, y) => inner[y - PUZZLE_TOP] ?? wall);
  }
  return cache[key];
}

export function inField(cell: Point, quarters: number): Point {
  const [x, y] = turned(cell, quarters);
  return [x + PUZZLE_LEFT, y + PUZZLE_TOP];
}

export const cellsOf = (n: number, quarters: number, letter: string): Point[] =>
  ROOMS[n].rows.flatMap((row, y) =>
    [...row].flatMap((c, x): Point[] => {
      return c === letter ? [inField([x, y], quarters)] : [];
    }),
  );
