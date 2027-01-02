import { drawOutlined, drawShadow, fillRect, GOLD } from './canvas.ts';
import { tr } from './lang.ts';
import { INK } from './sprites.ts';
import { game } from './state.ts';
import type { Bite } from './types.ts';
import { gnawerX } from './works.ts';

const HIDE = '#3a2c52';
const HIDE_LIGHT = '#5c4a7c';
const TIN = '#dbe3ee';
const TIN_SHADE = '#8d9ab4';

// Rows of a round body 24 wide: how far each is drawn in.
const ROUND = [8, 5, 3, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 5, 8];

// Dark, round and hungry, with tin teeth. It runs to the right.
export function drawGnawer(bite: Bite) {
  const x = Math.round(gnawerX(bite));
  if (x <= -30) return;
  const hop = (bite.ticks >> 2) % 2;
  const y = Math.round(bite.y) - 8 - hop;
  const bitten = game.quest.arms !== 'whole';
  const put = (dx: number, dy: number, w: number, h: number, color: string) =>
    fillRect(x + dx, y + dy, w, h, color);
  drawShadow(x + 12, y + 24 + hop, 22);
  for (const [dx, odd] of [
    [3, 0],
    [9, 1],
    [15, 0],
  ])
    put(dx, 20 + (odd === hop ? 2 : 0), 4, 4, INK);
  ROUND.forEach((inset, row) => {
    put(inset - 1, row, 26 - 2 * inset, 1, INK);
    if (row > 0 && row < ROUND.length - 1) put(inset, row, 24 - 2 * inset, 1, row < 6 ? HIDE_LIGHT : HIDE);
  });
  // Bristles.
  for (const dx of [4, 8, 12]) put(dx, -2, 2, 3, INK);
  for (const dx of [12, 18]) {
    put(dx, 4, 4, 4, '#ffe45c');
    put(dx + 2, 5, 2, 3, INK);
    put(dx - 1, 3, 5, 1, INK);
  }
  // The mouth, wide open until it has its bite.
  const gape = bitten ? 4 : 9;
  put(9, 10, 16, gape + 4, INK);
  for (let dx = 10; dx < 24; dx += 4) {
    put(dx, 11, 3, 2, TIN);
    put(dx + 1, 13, 1, 1, TIN_SHADE);
    put(dx, 11 + gape, 3, 2, TIN);
    put(dx + 1, 10 + gape, 1, 1, TIN_SHADE);
  }
  if (!bitten) return;
  // The arm of the pad, crosswise in its teeth.
  put(16, 12, 12, 8, GOLD);
  put(17, 13, 10, 6, INK);
  put(18, 14, 3, 3, '#7a6aa8');
  drawOutlined(tr('CRUNCH!'), Math.min(120, Math.max(8, x - 10)), y - 16, '#fff');
}
