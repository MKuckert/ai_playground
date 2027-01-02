import { Sound } from './audio.ts';
import { dropButton } from './buttons.ts';
import { camera } from './camera.ts';
import { fillRect, ROOM_H, SCREEN_W } from './canvas.ts';
import { say } from './dialog.ts';
import { vibrate } from './effects.ts';
import { TILE } from './grid.ts';
import type { Item } from './items.ts';
import type { Quest } from './quest.ts';
import { announce, checkpoint } from './rooms.ts';
import type { SpriteName } from './sprites.ts';
import { game, ignoreHeldButton, player } from './state.ts';
import { greet } from './story.ts';
import type { Theft } from './types.ts';

// The sea starts to close once Wren has come this far, and stays this many rows behind.
const CLOSES_FROM = 8;
const ROWS_LEFT_DRY = 3;
const WAVE_TICKS = 40;
const WAVE_MARGIN = 24;
const WAVE_SPEED = (ROOM_H + 2 * WAVE_MARGIN) / WAVE_TICKS;

interface Booty {
  row: number;
  sprite: SpriteName;
  message: string;
  has: (quest: Quest) => boolean;
  take: (quest: Quest) => void;
}

const lose = (quest: Quest, item: Item) => {
  quest.items = quest.items.filter(i => i !== item);
};

const THEFTS: Booty[] = [
  {
    row: 11,
    sprite: 'shell',
    message: 'The sea took your shells.',
    has: quest => quest.shells > 0,
    take: quest => {
      quest.shells = 0;
    },
  },
  {
    row: 16,
    sprite: 'bomb',
    message: 'The sea took the puffers.',
    has: quest => quest.items.includes('bombs'),
    take: quest => {
      lose(quest, 'bombs');
      quest.bombs = 0;
    },
  },
  {
    row: 21,
    sprite: 'feather',
    message: 'The sea took the feather.',
    has: quest => quest.items.includes('feather'),
    take: quest => lose(quest, 'feather'),
  },
  {
    row: 26,
    sprite: 'vessel',
    message: 'The sea took the spare hearts.',
    has: quest => quest.max > 6,
    take: quest => {
      quest.max = 6;
      quest.hp = Math.min(quest.hp, quest.max);
    },
  },
  {
    row: 31,
    sprite: 'sword',
    message: 'The sea took the sword.',
    has: quest => quest.sword > 0,
    take: quest => {
      quest.sword = 0;
    },
  },
];

// The number of thefts the sea is done with, whether Wren had the thing or not.
const done = () => game.quest.flags.taken ?? 0;

const feetRow = () => Math.floor((player.y + 12) / TILE);

export function updateCauseway() {
  const { quest } = game;
  if (quest.map !== 'causeway') return;
  const row = feetRow();
  if (row >= CLOSES_FROM && row - ROWS_LEFT_DRY > quest.flood) drown(row - ROWS_LEFT_DRY);
  const next = THEFTS[done()];
  if (!next || row < next.row || player.z) return;
  if (next.has(quest)) startTheft();
  else quest.flags.taken = done() + 1;
}

function drown(rows: number) {
  game.quest.flood = rows;
  game.entities = game.entities.filter(
    e => !(e.foe || e.type === 'drop' || e.type === 'bomb') || Math.floor((e.y + 10) / TILE) >= rows,
  );
  // A save must never bring Wren back into the water.
  if (Math.floor((player.entry[1] + 8) / TILE) < rows) keepSpot();
}

function keepSpot() {
  player.entry = [player.x, player.y];
  checkpoint();
}

function startTheft() {
  const screenY = player.y - camera()[1] + 12;
  game.theft = { ticks: 0, hitAt: Math.ceil((screenY + WAVE_MARGIN) / WAVE_SPEED) };
  Object.assign(player, { walk: 0, push: 0, swing: 0, spin: 0, charge: 0, pushX: 0, pushY: 0 });
  game.shots = [];
  game.shake = WAVE_TICKS;
  Sound.fx('splash');
  vibrate(60);
}

export function updateTheft(theft: Theft) {
  theft.ticks++;
  if (theft.ticks === theft.hitAt) takeNext();
  if (theft.ticks < WAVE_TICKS) return;
  game.theft = null;
  ignoreHeldButton();
}

function takeNext() {
  const { quest } = game;
  const { sprite, message, take } = THEFTS[done()];
  const had = [...quest.items];
  take(quest);
  quest.flags.taken = done() + 1;
  for (const item of had) if (!quest.items.includes(item)) dropButton(item);
  if (!quest.sword) game.entities = game.entities.filter(e => !e.foe);
  const aside = player.x + 8 < SCREEN_W / 2 ? -1 : 1;
  game.particles.push({ sprite, x: player.x, y: player.y, vx: aside * 0.55, vy: 0.2, life: 150 });
  announce(message);
  keepSpot();
}

export function drawTheft({ ticks }: Theft, cameraX: number, cameraY: number) {
  const front = Math.round(ticks * WAVE_SPEED) - WAVE_MARGIN;
  // Thicker towards the front, thinning out behind it.
  for (const [behind, color] of [
    [56, '#2a5cc440'],
    [30, '#3f86ea70'],
    [12, '#7cc0faa0'],
  ] as const)
    fillRect(cameraX, cameraY + front - behind, SCREEN_W, behind, color);
  for (let x = 0; x < SCREEN_W; x += 4) {
    const y = front + Math.round(Math.sin(x * 0.11 + ticks * 0.5) * 3);
    fillRect(cameraX + x, cameraY + y - 2, 4, 4, '#e2f8ff');
    if (x % 12 === 0) fillRect(cameraX + x + 2, cameraY + y - 9, 2, 2, '#fff');
  }
}

// Wren steps out on the far side: the gate falls shut, and whatever the sea left over stays out there.
export function arriveInHush() {
  const { quest } = game;
  for (const { take } of THEFTS) take(quest);
  quest.flags.taken = THEFTS.length;
  quest.tide = 0;
  game.shake = 40;
  Sound.fx('boom');
  say('The sea gate slams shut behind you. The whole sea stands behind it.', {
    onClose: greet,
  });
}
