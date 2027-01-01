import { Sound } from './audio.ts';
import { ctx, drawOutlined, drawShadow, fillRect, GOLD, SCREEN_W } from './canvas.ts';
import { textWidth } from './font.ts';
import { clamp } from './grid.ts';
import { tr } from './lang.ts';
import { anyFile, freeSlot, lastSlot, prefs } from './save.ts';
import { drawSea } from './sea.ts';
import { openSettings, playFile } from './settings.ts';
import { SPRITES } from './sprites.ts';
import { game, input } from './state.ts';

const ROW_HEIGHT = 12;
const TAP_TOP = 80;

const titleRows = () => (anyFile() ? ['Continue', 'New game', 'Save files'] : ['New game']);

export function updateTitle() {
  const { hit } = input;
  const rows = titleRows();
  if ((hit.up || hit.down) && rows.length > 1) {
    game.titleRow = (game.titleRow + (hit.up ? rows.length - 1 : 1)) % rows.length;
    Sound.fx('ok');
  }
  if (!hit.A && !hit.start) return;
  const row = rows[game.titleRow];
  const slot = row === 'Continue' ? lastSlot() : row === 'New game' ? freeSlot() : null;
  if (slot) playFile(slot);
  else {
    openSettings('files', prefs.slot - 1);
    Sound.fx('ok');
  }
}

export function tapTitle(y: number) {
  const last = titleRows().length - 1;
  game.titleRow = clamp(Math.floor((y - TAP_TOP) / ROW_HEIGHT), 0, last);
  input.hit.A = true;
}

export function drawTitle() {
  drawSea(game.tick, 'dusk');
  const nameX = (SCREEN_W - textWidth('Tidebell') * 3) / 2;
  drawOutlined('Tidebell', Math.floor(nameX), Math.floor(11 + Math.sin(game.tick * 0.04) * 1.5), GOLD, 3);
  drawBeach();
  const rows = titleRows();
  const top = rows.length > 1 ? 82 : 93;
  rows.forEach((row, i) => {
    const selected = i === game.titleRow;
    const x = 80 - textWidth(tr(row)) / 2;
    const y = top + i * ROW_HEIGHT;
    drawOutlined(tr(row), Math.floor(x), y, selected ? GOLD : '#fff');
    if (selected && game.tick % 40 < 28) drawOutlined('>', Math.floor(x - 10), y);
  });
}

function drawBeach() {
  for (let x = 0; x < SCREEN_W; x++) {
    const height = 14 + Math.sin(x * 0.05) * 3;
    fillRect(x, Math.floor(144 - height), 1, height + 2, '#fbe6a8');
    fillRect(x, Math.floor(144 - height - 2), 1, 2, '#e2f8ff');
  }
  ctx.drawImage(SPRITES.palm.normal, 132, 104, 32, 32);
  drawShadow(80, 137, 12);
  ctx.drawImage(SPRITES.heroU.normal, 72, 122);
  ctx.drawImage(SPRITES.bell.normal, 88, 123);
}
