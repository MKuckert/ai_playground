import { loadedShot } from './boss.ts';
import { ctx, drawShadow, drawSprite, drawText, fillRect, GOLD } from './canvas.ts';
import { textWidth } from './font.ts';
import { GOODS } from './shop.ts';
import { BOSS_SPRITES, INK, SPRITES, type SpriteName } from './sprites.ts';
import { game } from './state.ts';
import type { Bomb, Boss, Entity, Foe, Handler, Handlers, Npc } from './types.ts';

const isHit = (e: Foe) => e.safe > 0 && e.safe % 6 > 2;

const step = () => (game.tick >> 3) % 2;

const slowStep = () => (game.tick >> 5) % 2;

const isFlashing = (puffer: Bomb) => puffer.timer % 8 < 4;

function drawBlob(e: Foe, sprite: SpriteName, size: number, squash: number) {
  const image = SPRITES[sprite][isHit(e) ? 'whitened' : 'normal'];
  const x = Math.round(e.x - squash / 2);
  const y = Math.round(e.y - e.z + squash);
  ctx.drawImage(image, x, y, size + squash, size - squash);
}

const DRAW: Handlers<Entity> = {
  npc(e) {
    if (e.kind === 'note') drawNote(e);
    else if (e.kind === 'moth') {
      drawShadow(e.x + 8, e.y + 15, 8);
      drawSprite('moth', e.x, e.y - 3 + Math.sin(game.tick * 0.07) * 2, { flip: !!slowStep() });
    } else drawSprite(e.kind, e.x, e.y - (e.kind === 'shop' ? 0 : slowStep()));
  },
  good(e) {
    const price = String(GOODS[e.kind].price);
    const x = Math.floor(e.x + 6 - textWidth(price) / 2);
    drawSprite(e.kind, e.x, e.y - 5);
    fillRect(x, e.y - 13, textWidth(price) + 4, 9, INK);
    drawText(price, x + 2, e.y - 12, GOLD);
  },
  chest(e) {
    if (!e.hidden) drawSprite(e.open ? 'chestO' : 'chest', e.x, e.y);
  },
  block: e => drawSprite('block', e.x, e.y),
  bomb: e =>
    drawSprite('bomb', e.x, e.y - (e.timer < 40 && isFlashing(e) ? 1 : 0), {
      white: e.timer < 45 && isFlashing(e),
    }),
  drop(e) {
    if (e.life < 120 && game.tick % 6 < 3) return;
    drawShadow(e.x + 8, e.y + 14, 6);
    drawSprite(e.kind, e.x, e.y - e.z);
  },
  slime(e) {
    drawShadow(e.x + 8, e.y + 14, 10);
    drawBlob(e, e.pink ? 'slimeR' : 'slime', 16, !e.z && e.timer < 12 ? 2 : 0);
  },
  mother(e) {
    drawShadow(e.x + 16, e.y + 29, 24);
    drawBlob(e, 'slimeR', 32, !e.z && e.timer < 14 ? 4 : 0);
  },
  crab: e => drawSprite(e.phase === 'walk' && step() ? 'crab2' : 'crab', e.x, e.y, { white: isHit(e) }),
  bat(e) {
    const flies = e.phase === 'fly';
    drawShadow(e.x + 8, e.y + 15, 7);
    drawSprite(flies && step() ? 'bat' : 'bat2', e.x, e.y - (flies ? 3 : 0), { white: isHit(e) });
  },
  guard: e =>
    drawSprite('guard', e.x, e.y - (e.phase === 'dazed' ? 0 : step()), {
      flip: e.dir === 'L',
      white: isHit(e),
    }),
  boss(e) {
    drawShadow(e.x + 20, e.y + 33, 34);
    ctx.drawImage(bossImage(e), Math.round(e.x + bossShiver(e)), Math.round(e.y));
    if (e.phase === 'stun') drawStars(e.x + 19, e.y - 3);
    if (loadedShot(e)) drawLoading(e.x + 20, e.y + 28, loadedShot(e));
  },
};

function bossImage(e: Boss) {
  const { steps, dazed, whitened } = BOSS_SPRITES;
  if (isHit(e)) return whitened;
  return e.phase === 'stun' || e.phase === 'die' ? dazed : steps[step()];
}

function bossShiver(e: Boss) {
  if (e.phase === 'aim' || loadedShot(e)) return game.tick % 4 < 2 ? 1 : -1;
  return e.phase === 'die' ? (game.tick % 4) - 1.5 : 0;
}

function drawLoading(x: number, y: number, progress: number) {
  const size = Math.round(2 + progress * 6);
  const [left, top] = [Math.round(x - size / 2), Math.round(y - size / 2)];
  fillRect(left - 1, top, size + 2, size, INK);
  fillRect(left, top - 1, size, size + 2, INK);
  fillRect(left, top, size, size, '#7cc0fa');
  fillRect(left, top, 2, 2, '#fff');
}

function drawStars(x: number, y: number) {
  for (let i = 0; i < 3; i++) {
    const angle = game.tick * 0.12 + i * 2.1;
    fillRect(Math.round(x + Math.cos(angle) * 13), Math.round(y + Math.sin(angle) * 3), 3, 3, '#ffe45c');
  }
}

function drawNote({ x, y }: Npc) {
  fillRect(x + 4, y + 3, 9, 7, INK);
  fillRect(x + 5, y + 4, 7, 5, '#fff');
  fillRect(x + 6, y + 5, 5, 1, '#8c98cc');
  fillRect(x + 6, y + 7, 4, 1, '#8c98cc');
}

export const drawEntity = (e: Entity) => (DRAW[e.type] as Handler<Entity>)(e);
