import { Sound } from './audio.js';
import { landButton } from './buttons.js';
import { newCreature } from './creatures.js';
import { startFade } from './fade.js';
import { TILE } from './grid.js';
import { saveQuest } from './save.js';
import { calmPlayer, game, placePlayer, player } from './state.js';
import {
  anyTile,
  clearUntilLeaving,
  currentMap,
  inRoom,
  isCleared,
  isIndoors,
  isPlateDown,
  isSolid,
  playerBlocked,
  playerOnWater,
  roomKey,
  roomRows,
  roomTile,
} from './tiles.js';
import { SPAWN } from './world.js';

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

export function enterRoom(rx, ry) {
  const { quest } = game;
  Object.assign(quest, { rx, ry });
  Object.assign(game, { shots: [], roomChanges: {}, shuttersArmed: false });
  if (quest.map === 'over') quest.seen[`${rx},${ry}`] = 1;
  game.entities = [...spawned(), ...pushBlocks()];
  const bossFight = game.entities.some(e => e.type === 'boss' || e.type === 'mother');
  Sound.play(bossFight ? 'boss' : currentMap().song);
}

// Bushes grow back when a room is left. Clears the clump the player arrives in, so nobody gets stuck.
export function clearArrival(x, y) {
  const clear = (tx, ty) => {
    if (!inRoom(tx, ty) || roomTile(tx, ty) !== 'b') return;
    clearUntilLeaving(tx, ty);
    clear(tx + 1, ty);
    clear(tx - 1, ty);
    clear(tx, ty + 1);
    clear(tx, ty - 1);
  };
  anyTile(x, y + 5, 16, 11, (_, tx, ty) => clear(tx, ty));
}

function spawned() {
  const entities = [];
  for (const [type, tx, ty, what, condition] of SPAWN[roomKey()] || []) {
    const timer = Math.floor(30 + Math.random() * 50);
    const at = { type, x: tx * TILE, y: ty * TILE };
    if (type === 'chest') entities.push(chest(at, `ch:${roomKey()}:${tx},${ty}`, what, condition));
    else if (type === 'npc') entities.push({ ...at, kind: what });
    else if (type === 'good') {
      if (!(what === 'vessel' && game.quest.flags.lightHeart)) entities.push({ ...at, kind: what });
    } else if (creatureAppears(type, tx, ty)) entities.push(newCreature(type, { x: at.x, y: at.y, timer }));
  }
  return entities;
}

function chest(at, id, item, condition) {
  const open = !!game.quest.flags[id];
  return { ...at, id, item, open, hidden: condition === 'clear' && !isCleared() && !open };
}

function creatureAppears(type, tx, ty) {
  if (isCleared() && isIndoors()) return false;
  if (!game.quest.sword || (game.quest.won && type === 'boss')) return false;
  return type === 'bat' || !isSolid(roomTile(tx, ty), true);
}

function pushBlocks() {
  if (isPlateDown()) return [];
  return roomRows(game.quest.rx, game.quest.ry).flatMap((row, y) =>
    [...row].flatMap((tile, x) =>
      tile === 'm' ? [{ type: 'block', x: x * TILE, y: y * TILE, moving: 0, dx: 0, dy: 0 }] : [],
    ),
  );
}

export function warp(map, rx, ry, x, y, dir) {
  if (game.fade) return;
  Sound.fx('door');
  startFade(() => {
    game.quest.map = map;
    placePlayer(x, y, dir);
    Object.assign(player, { swing: 0, spin: 0, charge: 0, z: 0, pushX: 0, pushY: 0 });
    enterRoom(rx, ry);
    clearArrival(x, y);
    if (playerOnWater() && playerBlocked(x, y)) turnTide();
    if (playerBlocked(x, y)) console.warn('blocked arrival', map, rx, ry);
    announceRoom();
    checkpoint();
  });
}

export const turnTide = () => {
  game.quest.tide = 1 - game.quest.tide;
};

function announceRoom() {
  game.roomName = currentMap().name;
  game.roomNameTicks = 110;
}

export function checkpoint() {
  const { quest } = game;
  const { map, rx, ry, tide } = quest;
  [quest.x, quest.y] = player.entry;
  quest.cp = { map, rx, ry, x: quest.x, y: quest.y, tide };
  saveQuest();
}

// Saves from before the Belfry's first lock moved: whoever opened a later door is past the new one.
function openMovedLock(quest) {
  if (!['14,16', '10,19', '10,20'].some(k => quest.mod[`belfry:${k}`])) return;
  quest.mod['belfry:14,24'] = quest.mod['belfry:15,24'] = '.';
}

export function resume(quest) {
  game.quest = quest;
  openMovedLock(quest);
  const { map, rx, ry, x, y, tide } = quest.cp || { map: 'home', rx: 0, ry: 0, x: 72, y: 64, tide: 1 };
  Object.assign(quest, { map, tide });
  placePlayer(x, y, 'D');
  calmPlayer();
  Object.assign(game, {
    dialog: null,
    heldUp: null,
    wave: null,
    slide: null,
    particles: [],
    pendingButton: null,
  });
  if (game.shownButton) landButton();
  if (quest.hp <= 0) quest.hp = Math.max(6, quest.max >> 1);
  quest.hp = Math.min(quest.hp, quest.max);
  enterRoom(rx, ry);
  clearArrival(x, y);
  game.mode = 'play';
  announceRoom();
}

function unstick() {
  for (let distance = 1; distance < 16; distance++)
    for (const [dx, dy] of RING) {
      const x = player.x + dx * distance;
      const y = player.y + dy * distance;
      if (!playerBlocked(x, y)) return placePlayer(x, y, player.dir);
    }
}

export function updateSlide() {
  const { slide } = game;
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
