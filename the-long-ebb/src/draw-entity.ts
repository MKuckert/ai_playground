import { ctx, drawShadow, drawSprite, drawText, fillRect, GOLD } from './canvas.ts';
import { textWidth } from './font.ts';
import { GOODS } from './shop.ts';
import { INK, SPRITES, type SpriteName } from './sprites.ts';
import { game } from './state.ts';
import type { Bomb, Entity, Foe, Handler, Handlers, Npc } from './types.ts';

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
    else if (e.kind === 'scarf') drawScarf(e);
    else drawSprite(e.kind, e.x, e.y - (e.kind === 'shop' ? 0 : slowStep()));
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
    drawBlob(e, 'slime', 16, !e.z && e.timer < 12 ? 2 : 0);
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
};

function drawNote({ x, y }: Npc) {
  fillRect(x + 4, y + 3, 9, 7, INK);
  fillRect(x + 5, y + 4, 7, 5, '#fff');
  fillRect(x + 6, y + 5, 5, 1, '#8c98cc');
  fillRect(x + 6, y + 7, 4, 1, '#8c98cc');
}

// Ma's scarf, tied round the top of a post and stirring in the wind.
function drawScarf({ x, y }: Npc) {
  drawShadow(x + 8, y + 15, 8);
  fillRect(x + 5, y + 2, 6, 13, INK);
  fillRect(x + 6, y + 3, 4, 11, '#8a5638');
  fillRect(x + 4, y + 4, 8, 4, '#a8283a');
  fillRect(x + 5, y + 5, 6, 2, '#ea4b35');
  const lift = slowStep();
  fillRect(x + 10, y + 6 - lift, 5, 3, '#ea4b35');
  fillRect(x + 13, y + 8 - lift, 2, 4, '#a8283a');
}

export const drawEntity = (e: Entity) => (DRAW[e.type] as Handler<Entity>)(e);
