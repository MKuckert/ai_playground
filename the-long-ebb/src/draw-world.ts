import { camera } from './camera.ts';
import { ctx, drawBox, drawSprite, drawText, fillRect, GOLD, ROOM_H, SCREEN_W } from './canvas.ts';
import { drawTheft } from './causeway.ts';
import { drawEntity } from './draw-entity.ts';
import { drawBite, drawSpit } from './draw-gnawer.ts';
import { drawPlayer } from './draw-player.ts';
import { textWidth } from './font.ts';
import { ROOM_COLS, ROOM_ROWS, TILE } from './grid.ts';
import { tr } from './lang.ts';
import { drawTile, type Roof } from './paint-tiles.ts';
import { ROOM_NAME_TICKS } from './rooms.ts';
import { INK, type SpriteName } from './sprites.ts';
import { game, player } from './state.ts';
import {
  currentMap,
  currentRoom,
  currentRows,
  isPlateDown,
  roomHas,
  roomSize,
  shuttersOpen,
  tileAt,
} from './tiles.ts';
import type { Entity, Particle, Room, Shot, Slide, Wave } from './types.ts';
import { drawWreck } from './wreck.ts';

const BAT_LIFT = 40;

export function drawWorld() {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SCREEN_W, ROOM_H);
  ctx.clip();
  const [x, y] = camera();
  let roofs: Roof[];
  if (game.slide) roofs = drawSlidingRooms(game.slide, x, y);
  else {
    if (game.shake) ctx.translate(game.shake % 4 < 2 ? 1 : -1, game.shake % 3 ? 0 : 1);
    roofs = drawRoom(currentRoom(), -x, -y);
  }
  ctx.translate(-x, -y);
  drawBodies();
  if (game.bite) drawBite(game.bite);
  if (game.spit) drawSpit(game.spit);
  // Over whoever crawls through below.
  ctx.translate(x, y);
  for (const roof of roofs) roof();
  ctx.translate(-x, -y);
  for (const s of game.shots) drawShot(s);
  for (const p of game.particles) drawParticle(p);
  if (game.wave) drawWave(game.wave);
  if (game.theft) drawTheft(game.theft, x, y);
  ctx.restore();
  if (game.roomNameTicks > 0 && !game.dialog) drawRoomName();
}

// A shot on its way back glows.
function drawShot({ x, y, vx, vy, back }: Shot) {
  if (back) {
    fillRect(Math.round(x + 4 - vx * 2) - 2, Math.round(y + 4 - vy * 2) - 2, 4, 4, '#fff6a8');
    strokeCircle(x + 4, y + 4, 6, 1, '#fff6a8');
  }
  drawSprite('bubble', x - 4, y - 4, { flip: (game.tick >> 3) % 2 === 1, white: back && game.tick % 6 < 3 });
}

// Both rooms lie at their true places while the camera moves from one to the other.
function drawSlidingRooms({ oldRoom }: Slide, x: number, y: number) {
  fillRect(0, 0, SCREEN_W, ROOM_H, INK);
  const { rx, ry } = game.quest;
  return [
    ...drawRoom(oldRoom, (oldRoom.rx - rx) * SCREEN_W - x, (oldRoom.ry - ry) * ROOM_H - y),
    ...drawRoom(currentRoom(), -x, -y),
  ];
}

const onScreen = (left: number, top: number) =>
  left > -TILE && top > -TILE && left < SCREEN_W + TILE && top < ROOM_H + TILE;

// Draws the floor of a room and gives back what has to be painted over the bodies in it.
function drawRoom(room: Room, left: number, top: number) {
  const roofs: Roof[] = [];
  const map = currentMap();
  const frame = Math.floor(game.tick / 22) % 3;
  const open = roomHas('C', room) && shuttersOpen(room);
  const plateDown = isPlateDown(room) || game.works.pressed;
  const at = (x: number, y: number) => tileAt(x, y, room.changes);
  const { cols, rows } = roomSize(room);
  for (let ty = 0; ty < rows; ty++)
    for (let tx = 0; tx < cols; tx++) {
      if (!onScreen(left + tx * TILE, top + ty * TILE)) continue;
      const x = room.rx * ROOM_COLS + tx;
      const y = room.ry * ROOM_ROWS + ty;
      const tile = at(x, y) || '#';
      const roof = drawTile({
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
      if (roof) roofs.push(roof);
    }
  if (roomHas('k', room)) roofs.push(drawWreck(currentRows(room), left, top));
  return roofs;
}

function tideAt(tx: number, ty: number) {
  const { wave } = game;
  if (!wave) return game.quest.tide;
  const reached = Math.hypot(tx * TILE + 8 - wave.x, ty * TILE + 8 - wave.y) < wave.radius;
  return reached ? 1 - wave.oldTide : wave.oldTide;
}

const liesFlat = (e: Entity) =>
  e.type === 'good' || (e.type === 'drop' && e.pie) || (e.type === 'npc' && e.kind === 'note');

function drawBodies() {
  for (const e of game.entities.filter(liesFlat)) drawEntity(e);
  const standing = game.entities
    .filter(e => !liesFlat(e))
    .map(e => ({
      bottom: e.y + (e.foe ? e.h : TILE) + (e.type === 'bat' ? BAT_LIFT : 0),
      draw: () => drawEntity(e),
    }));
  standing.push({ bottom: player.y + 16.5, draw: drawPlayer });
  for (const body of standing.sort((a, b) => a.bottom - b.bottom)) body.draw();
}

function strokeCircle(x: number, y: number, radius: number, width: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 7);
  ctx.stroke();
}

// Something the sea carries off, bobbing on its own ripple.
function drawAfloat(sprite: SpriteName, x: number, y: number) {
  const bob = Math.round(Math.sin(game.tick * 0.15) * 1.5);
  fillRect(Math.round(x) - 1, Math.round(y) + 14, 18, 2, '#7cc0fa');
  fillRect(Math.round(x) + 2, Math.round(y) + 16, 12, 1, '#e2f8ff');
  drawSprite(sprite, x, y + bob);
}

function drawParticle(p: Particle) {
  if (p.ring) strokeCircle(p.x, p.y, (15 - p.life) * 2.2, 3, p.life % 2 ? '#fff' : '#ffe45c');
  else if (p.sprite) {
    if (p.life > 30 || p.life % 6 < 3) drawAfloat(p.sprite, p.x, p.y);
  } else fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size, p.color);
}

function drawWave({ x, y, radius }: Wave) {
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
  drawText(name, x + 6, y + 4, GOLD);
}
