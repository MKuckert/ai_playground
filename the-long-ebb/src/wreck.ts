import { ctx, fillRect } from './canvas.ts';
import { TILE } from './grid.ts';
import { context2d, INK, newCanvas } from './sprites.ts';

const HULL = /[kD]/;
const ROUNDED = 12;
// How far the ship leans: pixels up for each pixel to the right.
const LEAN = 0.09;
const DECK = 30;

const PLANKS = ['#9c6238', '#8a5230'];
const SEAM = '#5a3024';

let picture: HTMLCanvasElement | undefined;

// The wreck is one picture over all its tiles, painted once. Gives back the mast, which is tall.
export function drawWreck(rows: string[], left: number, top: number) {
  const tiles = rows.flatMap((row, y) => [...row].flatMap((c, x) => (HULL.test(c) ? [[x, y, c]] : [])));
  const xs = tiles.map(([x]) => x as number);
  const ys = tiles.map(([, y]) => y as number);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  picture ??= paintHull(rows, x0, y0, Math.max(...xs) - x0 + 1, Math.max(...ys) - y0 + 1);
  const [x, y] = [left + x0 * TILE, top + y0 * TILE];
  ctx.drawImage(picture, x, y);
  return () => drawMast(x + 44, y + 22);
}

function paintHull(rows: string[], x0: number, y0: number, w: number, h: number) {
  const image = newCanvas(w * TILE, h * TILE);
  const g = context2d(image);
  const tileOf = (px: number, py: number) => rows[y0 + Math.floor(py / TILE)]?.[x0 + Math.floor(px / TILE)];
  const solid = (px: number, py: number) =>
    px >= 0 && py >= 0 && px < image.width && py < image.height && HULL.test(tileOf(px, py) ?? '');
  // Inside the tiles of the hull, with the outer corners cut off.
  const inside = (px: number, py: number) =>
    solid(px, py) &&
    [-1, 1].every(dx =>
      [-1, 1].every(dy => {
        const edgeX = dx < 0 ? px % TILE : TILE - 1 - (px % TILE);
        const edgeY = dy < 0 ? py % TILE : TILE - 1 - (py % TILE);
        const corner = !solid(px + dx * TILE, py) && !solid(px, py + dy * TILE);
        return !corner || edgeX + edgeY >= ROUNDED;
      }),
    );
  const put = (x: number, y: number, pw: number, ph: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(x, y, pw, ph);
  };
  const doorX = (rows.find(row => row.includes('D'))?.indexOf('D') ?? 0) - x0;

  for (let px = 0; px < image.width; px++)
    for (let py = 0; py < image.height; py++) {
      if (!inside(px, py)) continue;
      const rim = [
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2],
      ].some(([dx, dy]) => !inside(px + dx, py + dy));
      put(px, py, 1, 1, rim ? INK : colorAt(px, py + Math.round(px * LEAN), image.height));
    }
  paintPortholes(put, image.width);
  paintBreach(put, 128, 44);
  paintDoor(put, doorX * TILE, image.height - TILE);
  return image;
}

// v is the height along the leaning ship.
function colorAt(px: number, v: number, height: number) {
  if (v < DECK) {
    if ((v + 1) % 7 === 0 || (px + Math.floor(v / 7) * 11) % 29 === 0) return '#8a5a38';
    return '#d8a868';
  }
  // The rail between deck and side.
  if (v < DECK + 7) return v < DECK + 2 ? '#f0cc90' : v < DECK + 5 ? '#b87840' : INK;
  // Below the old water line: weed and barnacles.
  if (v > height - 6) {
    if ((px * 7 + v * 13) % 23 === 0) return '#e8e0d0';
    return v % 3 ? '#2f6a5a' : '#24483f';
  }
  if (v % 8 === 0 || (px + Math.floor(v / 8) * 17) % 41 === 0) return SEAM;
  return PLANKS[Math.floor(v / 8) % 2];
}

type Brush = (x: number, y: number, w: number, h: number, color: string) => void;

function paintPortholes(put: Brush, width: number) {
  for (const px of [28, 52, 140]) {
    const py = 58 - Math.round(px * LEAN);
    if (px + 10 > width) continue;
    put(px + 1, py, 8, 10, INK);
    put(px, py + 1, 10, 8, INK);
    put(px + 2, py + 2, 6, 6, '#3a5a78');
    put(px + 3, py + 3, 2, 2, '#9cd0e8');
  }
}

// Where the ribs show.
function paintBreach(put: Brush, x: number, y: number) {
  for (const [dx, dy, w, h] of [
    [3, 0, 20, 18],
    [0, 4, 28, 10],
    [9, -3, 6, 4],
  ])
    put(x + dx, y + dy, w, h, '#1c1028');
  for (const dx of [6, 13, 20]) put(x + dx, y + 2, 2, 15, '#c9904c');
}

// Planked over and nailed shut.
function paintDoor(put: Brush, x: number, y: number) {
  put(x, y - 4, 16, 20, INK);
  put(x + 2, y - 2, 12, 18, '#4a2a2c');
  for (const board of [1, 8]) {
    put(x - 1, y + board, 18, 5, INK);
    put(x, y + board + 1, 16, 3, '#e0b070');
    for (const nail of [2, 13]) put(x + nail, y + board + 2, 1, 1, INK);
  }
}

// Broken, and leaning with the ship, with what is left of the sail.
function drawMast(x: number, y: number) {
  for (let i = 0; i < 44; i++) {
    const left = x + Math.floor(i / 4);
    fillRect(left, y - i, 8, 1, INK);
    fillRect(left + 1, y - i, 6, 1, '#8a5638');
    fillRect(left + 1, y - i, 2, 1, '#d8985c');
  }
  fillRect(x + 12, y - 47, 3, 4, INK);
  fillRect(x + 17, y - 46, 2, 3, INK);
  for (let i = 0; i < 40; i++) fillRect(x - 8 + i, y - 33 - Math.round(i * LEAN), 1, 3, INK);
  for (let i = 0; i < 22; i++) {
    const height = 13 - (i % 7) - Math.floor(i / 5);
    fillRect(x + 10 + i, y - 31 - Math.round(i * LEAN), 1, Math.max(2, height), '#e8e0cc');
  }
}
