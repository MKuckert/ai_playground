import { Sound } from './audio.js';
import { say } from './dialog.js';
import { give } from './finds.js';
import { DIR, overlap, TILE } from './grid.js';
import { saveQuest } from './save.js';
import { buy } from './shop.js';
import { game, player } from './state.js';
import { talk } from './story.js';
import { changeForever, roomTile, tileAt, toIsland } from './tiles.js';
import { SIGNS } from './world.js';

const reaches = (x, y, size, e) => overlap(x - size / 2, y - size / 2, size, size, e.x, e.y, 16, 16);

function openChest(chest) {
  chest.open = true;
  Sound.fx('door');
  give(chest.item, chest);
}

function entityAction(e, x, y) {
  const [dx, dy] = DIR[player.dir];
  if (e.type === 'chest' && !e.hidden && !e.open && reaches(x, y, 6, e)) return () => openChest(e);
  if (e.type === 'npc' && (reaches(x, y, 8, e) || reaches(x + dx * 14, y + dy * 14, 8, e)))
    return () => talk(e);
  if (e.type === 'good' && reaches(x, y, 12, e)) return () => buy(e);
}

function tileAction(tx, ty) {
  const tile = roomTile(tx, ty);
  if (tile === 'S') return () => say(SIGNS[toIsland(tx, ty)] || 'The paint has washed off.');
  if (tile === 'K' && !hasKeyFor(tile))
    return () => say('Locked. A small key from somewhere in here should fit.');
  if (tile === 'Z' && !hasKeyFor(tile)) return () => say('A great red door. It wants an equally great key.');
}

function availableAction() {
  const [dx, dy] = DIR[player.dir];
  const x = player.x + 8 + dx * 11;
  const y = player.y + 11 + dy * 11;
  for (const e of game.entities) {
    const action = entityAction(e, x, y);
    if (action) return action;
  }
  return tileAction(Math.floor(x / TILE), Math.floor(y / TILE));
}

export const canInteract = () => !!availableAction();

export function interact() {
  const action = availableAction();
  action?.();
  return !!action;
}

const hasKeyFor = door => (door === 'K' ? game.quest.keys[game.quest.map] > 0 : !!game.quest.boss);

export function unlockDoor(tx, ty) {
  const door = roomTile(tx, ty);
  if (!hasKeyFor(door)) return;
  if (door === 'K') game.quest.keys[game.quest.map]--;
  Sound.fx('door');
  Sound.fx('secret');
  const [x, y] = toIsland(tx, ty);
  for (const [dx, dy] of [[0, 0], ...Object.values(DIR)])
    if (tileAt(x + dx, y + dy) === door) changeForever(x + dx, y + dy, '.');
  saveQuest();
}
