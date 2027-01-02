import { SECOND_ARENA } from './arms.ts';
import { camera } from './camera.ts';
import { ctx, drawOutlined, drawShadow, fillRect, GOLD, ROOM_H } from './canvas.ts';
import { CLIMB, FALL } from './gnawer.ts';
import { DIR, TILE } from './grid.ts';
import { tr } from './lang.ts';
import { BACK, BITE, BREAK, DROP, GAG, LUNGE, SLINK } from './spit.ts';
import { INK } from './sprites.ts';
import { game, player } from './state.ts';
import type { Bite, Direction, Gnawer, Spit } from './types.ts';
import { gnawerX } from './works.ts';

const HIDE = '#3a2c52';
const HIDE_LIGHT = '#5c4a7c';
const TIN = '#dbe3ee';
const TIN_SHADE = '#8d9ab4';
const EYE = '#ffe45c';
const RED_EYE = '#ff5a48';

// Rows of a round body 24 wide: how far each is drawn in.
const ROUND = [8, 5, 3, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 5, 8];

interface Look {
  dir: Direction;
  // How far the mouth is open.
  gape?: number;
  arm?: boolean;
  eyes?: string;
  toothless?: boolean;
  step?: number;
}

type Put = (dx: number, dy: number, w: number, h: number, color: string) => void;

function body(put: Put, step: number) {
  for (const [dx, odd] of [
    [3, 0],
    [9, 1],
    [15, 0],
  ])
    put(dx, 20 + (odd === step ? 2 : 0), 4, 4, INK);
  ROUND.forEach((inset, row) => {
    put(inset - 1, row, 26 - 2 * inset, 1, INK);
    if (row > 0 && row < ROUND.length - 1) put(inset, row, 24 - 2 * inset, 1, row < 6 ? HIDE_LIGHT : HIDE);
  });
}

// An eye with its brow. Without teeth it is not angry any more, only sorry.
function eye(put: Put, dx: number, { eyes = EYE, toothless }: Look) {
  if (toothless) {
    put(dx, 6, 4, 2, TIN);
    put(dx + 1, 7, 2, 1, INK);
    put(dx, 4, 2, 1, INK);
    put(dx + 2, 3, 2, 1, INK);
    return;
  }
  put(dx, 4, 4, 4, eyes);
  put(dx + 2, 5, 2, 3, INK);
  put(dx - 1, 3, 5, 1, INK);
}

// The arm of the pad, crosswise in its teeth.
function heldArm(put: Put, dx: number, dy: number) {
  put(dx, dy, 10, 5, GOLD);
  put(dx + 1, dy + 1, 8, 3, INK);
  put(dx + 2, dy + 2, 2, 1, '#b9a6d8');
}

// Huge, and of tin: they are most of what there is to see of it.
function teeth(put: Put, from: number, count: number, top: number, gape: number) {
  for (let i = 0; i < count; i++) {
    const dx = from + i * 4;
    put(dx, top, 3, 3, TIN);
    put(dx + 1, top + 3, 1, 2, TIN);
    put(dx, top, 1, 3, TIN_SHADE);
    put(dx, top + gape + 3, 3, 3, TIN);
    put(dx + 1, top + gape + 1, 1, 2, TIN);
    put(dx, top + gape + 3, 1, 3, TIN_SHADE);
  }
}

// The mouth from left to right, with the arm between its teeth.
function mouth(put: Put, from: number, count: number, { gape = 5, arm }: Look) {
  put(from - 1, 8, count * 4 + 1, gape + 8, INK);
  teeth(put, from, count, 9, gape);
  if (arm) heldArm(put, from + count * 2 - 3, 10 + Math.floor(gape / 2));
}

function side(put: Put, look: Look) {
  for (const dx of [4, 8, 12]) put(dx, -2, 2, 3, INK);
  for (const dx of [12, 18]) eye(put, dx, look);
  if (look.toothless) return put(14, 15, 8, 2, INK);
  mouth(put, 10, 4, look);
}

function front(put: Put, look: Look) {
  for (const dx of [6, 11, 16]) put(dx, -2, 2, 3, INK);
  for (const dx of [4, 16]) eye(put, dx, look);
  mouth(put, 4, 4, look);
}

// Seen from behind: bristles and a stump of a tail, with the teeth peeking over the top.
function back(put: Put, { arm }: Look) {
  for (const dx of [6, 11, 16]) {
    put(dx - 1, -3, 5, 4, INK);
    put(dx, -2, 3, 2, TIN);
  }
  if (arm) for (const dx of [-3, 23]) put(dx, 3, 4, 6, GOLD);
  for (const dy of [5, 9, 13]) for (const dx of [7, 15]) put(dx, dy, 2, 2, INK);
  put(11, 17, 2, 6, INK);
}

// Dark, round and hungry, with tin teeth. x,y: the top left of its 24 x 24.
function drawBeast(x: number, y: number, look: Look) {
  const put: Put = (dx, dy, w, h, color) =>
    fillRect(x + (look.dir === 'L' ? 24 - dx - w : dx), y + dy, w, h, color);
  body(put, look.step ?? 0);
  if (look.dir === 'D') front(put, look);
  else if (look.dir === 'U') back(put, look);
  else side(put, look);
}

// The first meeting: it runs to the right, through the row Wren stands in.
export function drawBite(bite: Bite) {
  const x = Math.round(gnawerX(bite));
  if (x <= -30) return;
  const hop = (bite.ticks >> 2) % 2;
  const y = Math.round(bite.y) - 8 - hop;
  const bitten = game.quest.arms !== 'whole';
  drawShadow(x + 12, y + 24 + hop, 22);
  drawBeast(x, y, { dir: 'R', gape: bitten ? 4 : 9, arm: bitten, step: hop });
  if (bitten) drawOutlined(tr('CRUNCH!'), Math.min(120, Math.max(8, x - 10)), y - 16, '#fff');
}

// Shrinks whatever is drawn around its middle.
function scaled(x: number, y: number, size: number, draw: () => void) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.translate(-x, -y);
  draw();
  ctx.restore();
}

// Where it is drawn and how it looks, for each thing it is busy with.
function pose(e: Gnawer) {
  const [dx, dy] = DIR[e.dir];
  let [x, y] = [e.x - 4, e.y - 10];
  const look: Look = { dir: e.dir, arm: true, step: (game.tick >> 3) % 2 };
  if (e.phase === 'grind') {
    const odd = (e.timer >> 1) % 2;
    x += odd * 2 - 1;
    Object.assign(look, { gape: odd ? 2 : 8, eyes: RED_EYE, step: odd });
  } else if (e.phase === 'charge')
    Object.assign(look, { gape: 9, eyes: RED_EYE, step: (game.tick >> 1) % 2 });
  else if (e.phase === 'bite') {
    // Teeth sunk into it, tugging.
    const tug = (game.tick >> 4) % 2;
    x += dx * (4 - tug);
    y += dy * (4 - tug);
    Object.assign(look, { gape: 2 });
  } else if (e.phase === 'drag') {
    y -= (game.tick >> 2) % 2;
    Object.assign(look, { gape: 10, eyes: '#fff', step: (game.tick >> 1) % 2 });
  }
  return { x: Math.round(x), y: Math.round(y), look };
}

// Marks over its head: about to charge, or seeing stars.
function moods(e: Gnawer, x: number, y: number) {
  if (e.phase === 'grind' && game.tick % 8 < 6) drawOutlined('!', x + 11, y - 13, RED_EYE);
  if (e.phase === 'charge')
    for (const line of [4, 10, 16]) {
      const [dx, dy] = DIR[e.dir];
      if (dx) fillRect(x + (dx > 0 ? -10 : 26), y + line, 8, 1, '#fff');
      else fillRect(x + line + 2, y + (dy > 0 ? -10 : 26), 1, 8, '#fff');
    }
  if (e.phase !== 'drag') return;
  for (const turn of [0, 2, 4]) {
    const angle = game.tick * 0.2 + turn;
    fillRect(Math.round(x + 11 + Math.cos(angle) * 11), Math.round(y - 4 + Math.sin(angle) * 3), 2, 2, EYE);
  }
}

export function drawBoss(e: Gnawer) {
  if (e.phase === 'under') return;
  const { x, y, look } = pose(e);
  let size = 1;
  if (e.phase === 'fall') size = Math.max(0.15, e.timer / FALL);
  if (e.phase === 'climb') size = Math.max(0.15, 1 - e.timer / CLIMB);
  if (size === 1) drawShadow(x + 12, y + 23, 22);
  scaled(x + 12, y + 16, size, () => drawBeast(x, y, look));
  moods(e, x, y);
}

// The arm it spits out, tumbling down to the case.
function drawFlyingArm(x: number, y: number, done: number) {
  const [camX, camY] = camera();
  const toX = camX + 40;
  const toY = camY + ROOM_H + 30;
  ctx.save();
  ctx.translate(x + (toX - x) * done, y + (toY - y) * done - Math.sin(done * Math.PI) * 40);
  ctx.rotate(done * 9);
  ctx.scale(1 + done, 1 + done);
  fillRect(-9, -7, 18, 14, INK);
  fillRect(-8, -6, 16, 12, GOLD);
  fillRect(-6, -4, 12, 8, INK);
  for (let i = 0; i < 4; i++) fillRect(-4 + i, -i - 1, 1, i * 2 + 1, '#b9a6d8');
  ctx.restore();
}

// Jagged cracks that spread from the middle of the floor.
function drawCracks(ticks: number) {
  const [camX, camY] = camera();
  const [x, y] = [camX + 96, camY + 80];
  const reach = Math.min(16, (ticks - BREAK) / 2);
  for (let way = 0; way < 7; way++) {
    let [px, py] = [x, y];
    for (let i = 0; i < reach; i++) {
      const angle = way * 0.9 + (((i * 7 + way * 3) % 5) - 2) * 0.4;
      px += Math.cos(angle) * 4;
      py += Math.sin(angle) * 4;
      const width = i < reach / 2 ? 5 : 3;
      fillRect(Math.round(px), Math.round(py), width, width, INK);
    }
  }
}

// It gives the first arm back and takes the next one, and down they both go.
function drawTaking(ticks: number, x: number, y: number) {
  const lunge = Math.max(0, Math.min(1, (ticks - LUNGE) / (BITE - LUNGE)));
  const recoil = ticks > BITE ? Math.min(1, (ticks - BITE) / 20) : 0;
  const reach = lunge - recoil;
  const bx = Math.round(x + (player.x - 4 - x) * reach);
  const by = Math.round(y + (player.y - 8 - y) * reach);
  if (ticks >= BREAK) drawCracks(ticks);
  const size = ticks < DROP ? 1 : Math.max(0, 1 - (ticks - DROP) / 34);
  if (!size) return;
  const dir = ticks >= LUNGE && ticks < BITE ? (player.x < x ? 'L' : 'R') : 'D';
  const holds = ticks < GAG || ticks >= BITE;
  scaled(bx + 12, by + 16, size, () =>
    drawBeast(bx, by, {
      dir,
      arm: holds,
      gape: ticks < BITE ? 9 : (ticks >> 3) % 2 ? 5 : 3,
      eyes: ticks < BACK ? '#fff' : RED_EYE,
    }),
  );
}

// Toothless, it creeps to the side of the room and is gone.
function drawSlinking(ticks: number, x: number, y: number) {
  const done = Math.max(0, Math.min(1, (ticks - SLINK) / 150));
  const left = x + 12 < 96;
  const bx = Math.round(x + ((left ? 22 : 146) - x) * done);
  // Its tin teeth stay behind.
  if (ticks >= BACK)
    for (const [dx, dy] of [
      [2, 22],
      [9, 25],
      [17, 23],
      [22, 20],
    ])
      fillRect(x + dx, y + dy, 3, 2, TIN);
  const size = 1 - Math.max(0, done - 0.6) * 2.4;
  scaled(bx + 12, y + 20, size, () => {
    if (ticks < BACK) drawBeast(bx, y, { dir: 'D', gape: 9, arm: ticks < GAG, eyes: '#fff' });
    else drawBeast(bx, y + ((ticks >> 4) % 2), { dir: left ? 'L' : 'R', toothless: true });
  });
}

export function drawSpit({ ticks, x, y }: Spit) {
  const shake = ticks < GAG ? (ticks >> 2) % 2 : 0;
  const [bx, by] = [x - 4 + shake, y - 10];
  if (game.quest.rx === SECOND_ARENA) drawSlinking(ticks, bx, by);
  else drawTaking(ticks, bx, by);
  if (ticks >= GAG && ticks < BACK) drawFlyingArm(x + TILE / 2, y + TILE / 2, (ticks - GAG) / (BACK - GAG));
}
