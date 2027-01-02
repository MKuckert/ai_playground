import { Sound } from './audio.ts';
import { centered, ctx, drawOutlined, drawShadow, GOLD, SCREEN_H, SCREEN_W } from './canvas.ts';
import { clamp } from './grid.ts';
import { tr } from './lang.ts';
import { anyFile, freeSlot, lastSlot, prefs } from './save.ts';
import { drawSea, drawShore, HORIZON } from './sea.ts';
import { openSettings, playFile } from './settings.ts';
import { SPRITES } from './sprites.ts';
import { game, input } from './state.ts';

const ROW_HEIGHT = 12;
const TAP_TOP = HORIZON + 4;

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
  const bob = Math.sin(game.tick * 0.04) * 1.5;
  drawOutlined('Tidebell 2', centered('Tidebell 2', 3), Math.floor(10 + bob), GOLD, 3);
  drawOutlined('The Long Ebb', centered('The Long Ebb', 2), Math.floor(40 + bob), '#fff', 2);
  const unfinished = tr('Unfinished');
  drawOutlined(unfinished, centered(unfinished), 68);
  drawBeach();
  const rows = titleRows();
  const top = HORIZON + (rows.length > 1 ? 6 : 17);
  rows.forEach((row, i) => {
    const selected = i === game.titleRow;
    const x = centered(tr(row));
    const y = top + i * ROW_HEIGHT;
    drawOutlined(tr(row), x, y, selected ? GOLD : '#fff');
    if (selected && game.tick % 40 < 28) drawOutlined('>', x - 10, y);
  });
}

function drawBeach() {
  drawShore(14, 3, '#fbe6a8');
  ctx.drawImage(SPRITES.palm.normal, SCREEN_W - 28, SCREEN_H - 40, 32, 32);
  drawShadow(SCREEN_W / 2, SCREEN_H - 7, 12);
  ctx.drawImage(SPRITES.heroU.normal, SCREEN_W / 2 - 8, SCREEN_H - 22);
  ctx.drawImage(SPRITES.bell.normal, SCREEN_W / 2 + 8, SCREEN_H - 21);
}
