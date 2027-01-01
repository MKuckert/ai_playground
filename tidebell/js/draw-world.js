import { ctx, drawBox, drawSprite, drawText, fillRect, ROOM_H, SCREEN_W } from './canvas.js';
import { drawEntity } from './draw-entity.js';
import { drawPlayer } from './draw-player.js';
import { textWidth } from './font.js';
import { TILE } from './grid.js';
import { tr } from './lang.js';
import { drawLighthouse, drawTile } from './paint-tiles.js';
import { game, player } from './state.js';
import { currentMap, currentRoom, isPlateDown, roomHas, shuttersOpen, tileAt } from './tiles.js';

const ROOM_NAME_TICKS = 110;
const BAT_LIFT = 40;

export function drawWorld() {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SCREEN_W, ROOM_H);
  ctx.clip();
  if (game.slide) drawSlidingRooms();
  else {
    if (game.shake) ctx.translate(game.shake % 4 < 2 ? 1 : -1, game.shake % 3 ? 0 : 1);
    drawRoom(currentRoom(), 0, 0);
  }
  drawBodies();
  for (const s of game.shots) drawSprite('bubble', s.x - 4, s.y - 4, { flip: (game.tick >> 3) % 2 });
  for (const p of game.particles) drawParticle(p);
  if (game.wave) drawWave(game.wave);
  ctx.restore();
  if (game.roomNameTicks > 0 && !game.dialog) drawRoomName();
}

function drawSlidingRooms() {
  const { nx, ny, ticks, length, oldRoom } = game.slide;
  const left = 1 - ticks / length;
  const x = Math.round(nx * SCREEN_W * left);
  const y = Math.round(ny * ROOM_H * left);
  drawRoom(oldRoom, x - nx * SCREEN_W, y - ny * ROOM_H);
  drawRoom(currentRoom(), x, y);
  ctx.translate(x, y);
}

function drawRoom(room, left, top) {
  const map = currentMap();
  const frame = Math.floor(game.tick / 22) % 3;
  const open = roomHas('C', room) && shuttersOpen(room);
  const plateDown = isPlateDown(room);
  const at = (x, y) => tileAt(x, y, room.changes);
  for (let ty = 0; ty < 8; ty++)
    for (let tx = 0; tx < 10; tx++) {
      const x = room.rx * 10 + tx;
      const y = room.ry * 8 + ty;
      const tile = at(x, y) || '#';
      drawTile({
        tile,
        x,
        y,
        at,
        map,
        frame,
        left: left + tx * TILE,
        top: top + ty * TILE,
        tide: tideAt(tx, ty),
        open: tile === '_' ? plateDown : open,
      });
    }
  if (game.quest.map === 'over' && room.rx === 3 && room.ry === 3)
    drawLighthouse(left + 48, top + 16, game.tick >> 4);
}

function tideAt(tx, ty) {
  const { wave } = game;
  if (!wave) return game.quest.tide;
  const reached = Math.hypot(tx * TILE + 8 - wave.x, ty * TILE + 8 - wave.y) < wave.radius;
  return reached ? 1 - wave.oldTide : wave.oldTide;
}

const liesFlat = e => e.type === 'good' || (e.type === 'npc' && e.kind === 'note');

// Whoever stands further down is drawn later, so they cover what is behind them.
function drawBodies() {
  for (const e of game.entities.filter(liesFlat)) drawEntity(e);
  const standing = game.entities
    .filter(e => !liesFlat(e))
    .map(e => ({
      bottom: e.y + (e.h || TILE) + (e.type === 'bat' ? BAT_LIFT : 0),
      draw: () => drawEntity(e),
    }));
  standing.push({ bottom: player.y + 16.5, draw: drawPlayer });
  for (const body of standing.sort((a, b) => a.bottom - b.bottom)) body.draw();
}

function strokeCircle(x, y, radius, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 7);
  ctx.stroke();
}

function drawParticle(p) {
  if (p.ring) strokeCircle(p.x, p.y, (15 - p.life) * 2.2, 3, p.life % 2 ? '#fff' : '#ffe45c');
  else fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size, p.color);
}

function drawWave({ x, y, radius }) {
  strokeCircle(x, y, radius, 2, '#fff6a8');
  for (const behind of [14, 28]) if (radius > behind) strokeCircle(x, y, radius - behind, 1, '#ffffff88');
}

function drawRoomName() {
  const name = tr(game.roomName);
  const w = textWidth(name) + 12;
  const x = (SCREEN_W - w) / 2;
  const shown = Math.min(ROOM_NAME_TICKS - game.roomNameTicks, game.roomNameTicks, 15);
  const y = shown - 13;
  drawBox(Math.floor(x), y, w, 15);
  drawText(name, x + 6, y + 4, '#ffd02e');
}
