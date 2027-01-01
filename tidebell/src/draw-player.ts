import type { Put } from './canvas.ts';
import { ctx, drawShadow, drawSprite, fillRect, GOLD } from './canvas.ts';
import { DIR, DIR8 } from './grid.ts';
import { INK, SPRITES, type SpriteName } from './sprites.ts';
import { game, player } from './state.ts';
import { FULL_CHARGE, spinDirection, swordDirection } from './sword.ts';
import type { Direction8 } from './types.ts';

const BLADE = 15;

interface Pose {
  name: SpriteName;
  flip: boolean;
}

export function drawPlayer() {
  if (player.fall) return drawFalling();
  const blinks = player.safe > 0 && (player.safe >> 2) % 2 && !game.dialog;
  if (blinks) return;
  const y = player.y - player.z;
  if (player.z) drawShadow(player.x + 8, player.y + 14, 10);
  if (game.heldUp) return drawHoldingUp(game.heldUp, y);
  const sword = swordDirection();
  const swordBehind = sword?.includes('U');
  if (sword && swordBehind) drawSword(sword, player.x + 7, y + 9);
  drawHero(y);
  if (sword && !swordBehind) drawSword(sword, player.x + 7, y + 9);
}

function drawFalling() {
  const left = player.fall / 40;
  if (left < 0.3) return;
  const size = Math.max(1, Math.floor(16 * (left - 0.2)));
  const x = Math.round(player.x + 8 - size / 2);
  const y = Math.round(player.y + 10 - size / 2);
  ctx.drawImage(SPRITES.heroD.normal, x, y, size, size);
}

function drawHoldingUp(sprite: SpriteName, y: number) {
  const sway = sprite === 'bell' && game.wave ? Math.sin(game.tick * 0.6) * 2 : 0;
  drawSprite('heroG', player.x, y);
  drawSprite(sprite, player.x + sway, y - 14);
}

function drawHero(y: number) {
  const leans = player.swing && player.swing < 11;
  const [leanX, leanY] = leans ? DIR[player.dir] : [0, 0];
  const white = player.charge >= FULL_CHARGE && game.tick % 6 < 2;
  const { name, flip } = player.spin ? spinPose(spinDirection()) : walkPose();
  drawSprite(name, player.x + leanX * 2, y + leanY * 2, { flip, white });
}

function spinPose(direction: Direction8): Pose {
  const flip = direction.includes('L');
  if (direction.includes('U')) return { name: 'heroU', flip };
  return { name: direction === 'D' ? 'heroD' : 'heroR', flip };
}

function walkPose(): Pose {
  const otherFoot = (player.walk >> 3) % 2;
  const moves = player.walk || player.swing || player.z;
  if (player.dir === 'D' || player.dir === 'U')
    return { name: `hero${player.dir}${moves ? '2' : ''}`, flip: !!otherFoot };
  const strides = moves && (otherFoot || player.swing);
  return { name: strides ? 'heroR2' : 'heroR', flip: player.dir === 'L' };
}

function drawSword(direction: Direction8, x: number, y: number) {
  const [dx, dy] = DIR8[direction].map(Math.sign);
  const edge = game.quest.sword > 1 ? '#ff947c' : '#8cc4ff';
  const put = (px: number, py: number, w: number, h: number, color: string) =>
    fillRect(Math.round(x + px), Math.round(y + py), w, h, color);
  if (dx && dy) drawDiagonalSword(put, dx, dy, edge);
  else if (dy) {
    const top = dy < 0 ? -BLADE - 6 : 7;
    put(-2, top, 5, BLADE, INK);
    put(-1, top + 1, 1, BLADE - 2, '#fff');
    put(0, top + 1, 2, BLADE - 2, edge);
    put(-4, dy * 9, 9, 3, INK);
    put(-3, dy < 0 ? -8 : 10, 7, 1, GOLD);
  } else {
    const left = dx < 0 ? -BLADE - 6 : 7;
    put(left, -1, BLADE, 5, INK);
    put(left + 1, 0, BLADE - 2, 1, '#fff');
    put(left + 1, 1, BLADE - 2, 2, edge);
    put(dx * 9, -3, 3, 9, INK);
    put(dx < 0 ? -8 : 10, -2, 1, 7, GOLD);
  }
}

function drawDiagonalSword(put: Put, dx: number, dy: number, edge: string) {
  const along = Array.from({ length: 12 }, (_, i) => 6 + i);
  for (const d of along) put(dx * d - 2, dy * d - 2, 5, 5, INK);
  for (const d of along) put(dx * d - 1, dy * d - 1, 3, 3, edge);
  for (const d of along) put(dx * d, dy * d - 1, 1, 1, '#fff');
  put(dx * 7 - 3, dy * 7 - 1, 7, 3, INK);
  put(dx * 7 - 2, dy * 7, 5, 1, GOLD);
}
