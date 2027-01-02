import { Sound } from './audio.ts';
import { landButton } from './buttons.ts';
import { newCreature } from './creatures.ts';
import { startFade } from './fade.ts';
import { TILE } from './grid.ts';
import { newHermit } from './hermit.ts';
import type { Quest } from './quest.ts';
import { saveQuest } from './save.ts';
import { sluiceEntities } from './sluice.ts';
import { calmPlayer, game, newWorks, placePlayer, player } from './state.ts';
import { isAway } from './story.ts';
import {
  anyTile,
  clearUntilLeaving,
  currentMap,
  currentRows,
  inRoom,
  isCleared,
  isIndoors,
  isPlateDown,
  isSolid,
  playerBlocked,
  playerOnWater,
  roomAt,
  roomKey,
  roomTile,
} from './tiles.ts';
import type { Block, Chest, Direction, Entity, Foe, Slide } from './types.ts';
import { type Find, type MapId, SPAWN } from './world.ts';

export const ROOM_NAME_TICKS = 110;

interface At {
  x: number;
  y: number;
}

const RING = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];

export function enterRoom(rx: number, ry: number) {
  const { quest } = game;
  Object.assign(quest, { rx, ry });
  Object.assign(game, { shots: [], roomChanges: {}, shuttersMayClose: false, works: newWorks() });
  if (quest.map === 'south') see(rx, ry);
  game.entities = quest.map === 'sluice' ? sluiceEntities() : [...spawned(), ...pushBlocks()];
  Sound.play(currentMap().song);
}

function see(rx: number, ry: number) {
  const [, , w, h] = roomAt(rx, ry);
  for (let y = ry; y < ry + h; y++) for (let x = rx; x < rx + w; x++) game.quest.seen[`${x},${y}`] = 1;
}

export function clearBushesAt(x: number, y: number) {
  const clear = (tx: number, ty: number) => {
    if (!inRoom(tx, ty) || roomTile(tx, ty) !== 'b') return;
    clearUntilLeaving(tx, ty);
    clear(tx + 1, ty);
    clear(tx - 1, ty);
    clear(tx, ty + 1);
    clear(tx, ty - 1);
  };
  anyTile(x, y + 5, 16, 11, (_, tx, ty) => clear(tx, ty));
}

function spawned(): Entity[] {
  const entities: Entity[] = [];
  for (const spawn of SPAWN[roomKey()] ?? []) {
    const [, tx, ty] = spawn;
    const timer = Math.floor(30 + Math.random() * 50);
    const at = { x: tx * TILE, y: ty * TILE };
    if (spawn[0] === 'chest') entities.push(chest(at, `ch:${roomKey()}:${tx},${ty}`, spawn[3], spawn[4]));
    else if (spawn[0] === 'npc') {
      if (!isAway(spawn[3])) entities.push({ type: 'npc', ...at, kind: spawn[3] });
    } else if (spawn[0] === 'good') {
      if (!(spawn[3] === 'vessel' && game.quest.flags.shopVessel))
        entities.push({ type: 'good', ...at, kind: spawn[3] });
    } else if (spawn[0] === 'hermit') entities.push(newHermit(tx, ty));
    else if (spawn[0] === 'purse') {
      if (creatureAppears('crab', tx, ty))
        entities.push(
          Object.assign(newCreature('crab', { ...at, timer }), { purse: !game.quest.flags.purse }),
        );
    } else if (creatureAppears(spawn[0], tx, ty)) entities.push(newCreature(spawn[0], { ...at, timer }));
  }
  return entities;
}

function chest(at: At, id: string, item: Find, condition?: 'clear'): Chest {
  const open = !!game.quest.flags[id];
  return { type: 'chest', ...at, id, item, open, hidden: condition === 'clear' && !isCleared() && !open };
}

// While Ma has her say before the sluice door, nothing creeps up on her.
const maWaits = () => SPAWN[roomKey()]?.some(s => s[0] === 'npc' && s[3] === 'ma') && !isAway('ma');

function creatureAppears(type: Foe['type'], tx: number, ty: number) {
  if ((isCleared() && isIndoors()) || maWaits()) return false;
  // Without a sword the causeway belongs to the sea alone.
  if (game.quest.map === 'causeway' && !game.quest.sword) return false;
  return type === 'bat' || !isSolid(roomTile(tx, ty), true);
}

function pushBlocks(): Block[] {
  if (isPlateDown()) return [];
  return currentRows().flatMap((row, y) =>
    [...row].flatMap((tile, x) =>
      tile === 'm' ? [{ type: 'block', x: x * TILE, y: y * TILE, moving: 0, dx: 0, dy: 0 }] : [],
    ),
  );
}

export function warp(
  map: MapId,
  rx: number,
  ry: number,
  x: number,
  y: number,
  dir: Direction,
  arrive?: () => void,
) {
  if (game.fade) return;
  Sound.fx('door');
  startFade(() => {
    game.quest.map = map;
    placePlayer(x, y, dir);
    Object.assign(player, { swing: 0, spin: 0, charge: 0, z: 0, pushX: 0, pushY: 0 });
    enterRoom(rx, ry);
    clearBushesAt(x, y);
    if (playerOnWater() && playerBlocked(x, y)) turnTide();
    if (playerBlocked(x, y)) console.warn('blocked arrival', map, rx, ry);
    announce(currentMap().name);
    arrive?.();
    checkpoint();
  });
}

export const turnTide = () => {
  game.quest.tide = 1 - game.quest.tide;
};

export function announce(text: string) {
  game.roomName = text;
  game.roomNameTicks = ROOM_NAME_TICKS;
}

export function checkpoint() {
  const { quest } = game;
  const { map, rx, ry, tide } = quest;
  [quest.x, quest.y] = player.entry;
  quest.cp = { map, rx, ry, x: quest.x, y: quest.y, tide };
  saveQuest();
}

export function resume(quest: Quest) {
  game.quest = quest;
  const { map, rx, ry, x, y, tide } = quest.cp || quest;
  Object.assign(quest, { map, tide });
  placePlayer(x, y, 'D');
  calmPlayer();
  Object.assign(game, {
    dialog: null,
    heldUp: null,
    wave: null,
    theft: null,
    bite: null,
    spit: null,
    slide: null,
    particles: [],
    pendingButton: null,
  });
  landButton();
  if (quest.hp <= 0) quest.hp = Math.max(6, quest.max >> 1);
  quest.hp = Math.min(quest.hp, quest.max);
  enterRoom(rx, ry);
  clearBushesAt(x, y);
  game.mode = 'play';
  announce(currentMap().name);
}

function unstick() {
  for (let distance = 1; distance < 16; distance++)
    for (const [dx, dy] of RING) {
      const x = player.x + dx * distance;
      const y = player.y + dy * distance;
      if (!playerBlocked(x, y)) return placePlayer(x, y, player.dir);
    }
}

export function updateSlide(slide: Slide) {
  slide.ticks++;
  const done = slide.ticks / slide.length;
  player.x = slide.from[0] + (slide.to[0] - slide.from[0]) * done;
  player.y = slide.from[1] + (slide.to[1] - slide.from[1]) * done;
  player.walk++;
  if (slide.ticks < slide.length) return;
  game.slide = null;
  [player.x, player.y] = player.entry;
  if (playerBlocked(player.x, player.y)) unstick();
  checkpoint();
}
