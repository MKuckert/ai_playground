import { ctx, drawShadow, drawSprite, drawText, fillRect, GOLD } from './canvas.ts';
import { drawBoss } from './draw-gnawer.ts';
import { textWidth } from './font.ts';
import { HERMIT_FALL } from './hermit.ts';
import { FALL_TICKS } from './listener.ts';
import { GOODS } from './shop.ts';
import { INK, SPRITES, type SpriteName } from './sprites.ts';
import { game } from './state.ts';
import type { Bomb, Entity, Foe, Handler, Handlers, Hermit, Listener, Npc } from './types.ts';

const GONE_AFTER_FALL = 120;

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
    else if (e.kind === 'pim') drawHopscotch(e);
    else if (e.kind === 'dumpling') drawBaker(e);
    else if (e.kind === 'gull') drawGullInWindow(e);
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
  crab(e) {
    drawSprite(e.phase === 'walk' && step() ? 'crab2' : 'crab', e.x, e.y, { white: isHit(e) });
    if (e.purse) drawPurse(e.x, e.y);
  },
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
  listener: drawListener,
  hermit: drawHermit,
  gnawer: drawBoss,
};

// A crab in a kettle: legs and eyes out while it walks, lid down while it hides.
function drawHermit(e: Hermit) {
  const falls = e.gone - (e.gone > 0 ? GONE_AFTER_FALL : 0);
  if (e.gone && falls <= 0) return;
  ctx.save();
  if (e.gone) {
    const size = falls / HERMIT_FALL;
    ctx.translate(e.x + 8, e.y + 10);
    ctx.scale(size, size);
    ctx.translate(-e.x - 8, -e.y - 10);
  }
  const x = Math.round(e.x);
  const y = Math.round(e.y) - (e.hidden ? 0 : 2);
  drawShadow(x + 8, e.y + 14, 14);
  if (!e.hidden) {
    const foot = step();
    for (const [dx, odd] of [
      [1, 0],
      [4, 1],
      [10, 0],
      [13, 1],
    ])
      fillRect(x + dx, y + 13 + (odd === foot ? 1 : 0), 2, 3, '#ea4b35');
  }
  kettle(x, y);
  if (!e.hidden)
    for (const dx of [4, 9]) {
      fillRect(x + dx, y + 10, 4, 4, INK);
      fillRect(x + dx + 1, y + 11, 2, 2, '#fff');
    }
  ctx.restore();
}

function kettle(x: number, y: number) {
  const put = (dx: number, dy: number, w: number, h: number, color: string) =>
    fillRect(x + dx, y + dy, w, h, color);
  // Handle, spout, belly, lid.
  put(4, 0, 8, 4, INK);
  put(5, 1, 6, 2, '#c8624a');
  put(0, 5, 3, 4, INK);
  put(1, 6, 2, 2, '#e8905c');
  put(2, 4, 13, 11, INK);
  put(1, 10, 15, 4, INK);
  put(3, 5, 11, 9, '#e8905c');
  put(2, 11, 13, 2, '#e8905c');
  put(4, 6, 2, 5, '#ffd0a0');
  put(11, 7, 2, 6, '#a84c38');
  put(3, 12, 11, 1, '#a84c38');
  put(5, 3, 7, 3, INK);
  put(6, 4, 5, 1, '#ffd0a0');
}

function drawListener(e: Listener) {
  if (e.phase === 'fall') {
    const size = Math.max(1, Math.floor((16 * e.timer) / FALL_TICKS));
    const [x, y] = [Math.round(e.x + 8 - size / 2), Math.round(e.y + 10 - size / 2)];
    ctx.drawImage(SPRITES.listener.normal, x, y, size, size);
    return;
  }
  drawShadow(e.x + 8, e.y + 15, 12);
  const turns = e.phase === 'search' ? e.pause > 0 : e.phase === 'listen' && (game.tick + e.x) % 240 < 60;
  const walks = e.phase !== 'listen' && !e.twitch && !turns;
  const lift = e.twitch ? 2 : walks ? step() : 0;
  drawSprite(turns && !e.twitch ? 'listenerSide' : 'listener', e.x, e.y - lift, {
    flip: (game.tick >> 4) % 2 === 1,
    white: isHit(e),
  });
  if (!e.twitch) return;
  fillRect(e.x + 5, e.y - 12, 6, 10, INK);
  fillRect(e.x + 7, e.y - 11, 2, 5, '#ffe45c');
  fillRect(e.x + 7, e.y - 5, 2, 2, '#ffe45c');
}

// Pim hops without a sound over squares of chalk.
function drawHopscotch({ x, y }: Npc) {
  for (const [dx, dy] of [
    [2, 11],
    [8, 11],
    [5, 5],
  ])
    fillRect(x + dx, y + dy, 6, 5, '#ffffffb0');
  const beat = game.tick % 90;
  const hop = beat < 20 ? Math.round(Math.sin((beat / 20) * Math.PI) * 5) : 0;
  drawShadow(x + 8, y + 15, 8);
  drawSprite('pim', x, y - hop - 1);
}

// Dumpling kneads the dough and never knocks it.
function drawBaker({ x, y }: Npc) {
  const press = slowStep();
  drawSprite('dumpling', x, y - 3 + press);
  fillRect(x + 1, y + 10, 14, 6, INK);
  fillRect(x + 2, y + 11, 12, 2, '#d8985c');
  fillRect(x + 2, y + 13, 12, 2, '#8a5638');
  fillRect(x + 4 - press, y + 8 + press, 8 + press * 2, 3 - press, '#fff3d0');
}

function drawNote({ x, y }: Npc) {
  fillRect(x + 4, y + 3, 9, 7, INK);
  fillRect(x + 5, y + 4, 7, 5, '#fff');
  fillRect(x + 6, y + 5, 5, 1, '#8c98cc');
  fillRect(x + 6, y + 7, 4, 1, '#8c98cc');
}

// Worn like a hat, with a shell on the front.
function drawPurse(x: number, y: number) {
  const [left, top] = [Math.round(x) + 4, Math.round(y) + 1];
  fillRect(left + 2, top - 2, 4, 2, INK);
  fillRect(left, top, 8, 7, INK);
  fillRect(left + 1, top + 1, 6, 5, '#b8783c');
  fillRect(left + 1, top + 1, 6, 1, '#f0bc80');
  fillRect(left + 3, top + 3, 2, 2, '#fff');
}

// The Gull Feather behind the shop's window.
function drawGullInWindow({ x, y }: Npc) {
  fillRect(x + 1, y + 1, 14, 13, INK);
  fillRect(x + 2, y + 2, 12, 11, '#7cd0fa');
  drawSprite('feather', x, y);
  fillRect(x, y + 13, 16, 2, '#c8d4ee');
}

// Ma's scarf on its post, stirring in the wind.
function drawScarf({ x, y }: Npc) {
  drawShadow(x + 8, y + 15, 8);
  drawSprite(slowStep() ? 'scarf2' : 'scarf', x, y);
}

export const drawEntity = (e: Entity) => (DRAW[e.type] as Handler<Entity>)(e);
