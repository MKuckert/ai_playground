import { Sound } from './audio.ts';
import { say } from './dialog.ts';
import { give } from './finds.ts';
import { DIR, overlap, TILE } from './grid.ts';
import { saveQuest } from './save.ts';
import { buy } from './shop.ts';
import { game, player } from './state.ts';
import { talk } from './story.ts';
import { changeForever, roomTile, type Tile, tileAt, toIsland } from './tiles.ts';
import type { Chest, Entity } from './types.ts';
import { isDungeon, SIGNS } from './world.ts';

const reaches = (x: number, y: number, size: number, e: Entity) =>
  overlap(x - size / 2, y - size / 2, size, size, e.x, e.y, 16, 16);

export function openChest(chest: Chest) {
  chest.open = true;
  Sound.fx('door');
  give(chest.item, chest);
}

function entityAction(e: Entity, x: number, y: number) {
  const [dx, dy] = DIR[player.dir];
  if (e.type === 'chest' && !e.hidden && !e.open && reaches(x, y, 6, e)) return () => openChest(e);
  if (e.type === 'npc' && (reaches(x, y, 8, e) || reaches(x + dx * 14, y + dy * 14, 8, e)))
    return () => talk(e);
  if (e.type === 'good' && reaches(x, y, 12, e)) return () => buy(e);
}

function tileAction(tx: number, ty: number) {
  const tile = roomTile(tx, ty);
  if (tile === 'S')
    return () => say(SIGNS[`${game.quest.map}:${toIsland(tx, ty)}`] || 'The paint has washed off.');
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

function hasKeyFor(door: Tile) {
  const { map, keys, boss } = game.quest;
  return door === 'K' ? isDungeon(map) && keys[map] > 0 : !!boss;
}

export function unlockDoor(tx: number, ty: number) {
  const door = roomTile(tx, ty);
  if (!hasKeyFor(door)) return;
  const { map, keys } = game.quest;
  if (door === 'K' && isDungeon(map)) keys[map]--;
  Sound.fx('door');
  Sound.fx('secret');
  const [x, y] = toIsland(tx, ty);
  for (const [dx, dy] of [[0, 0], ...Object.values(DIR)])
    if (tileAt(x + dx, y + dy) === door) changeForever(x + dx, y + dy, '.');
  saveQuest();
}
