import {
  centered,
  dimScreen,
  drawBox,
  drawIcon,
  drawSprite,
  drawText,
  fillRect,
  SCREEN_H,
} from './canvas.js';
import { CASES } from './case.js';
import { textWidth } from './font.js';
import { isFullscreen } from './fullscreen.js';
import { clamp } from './grid.js';
import { ITEM_SPRITES, ITEMS } from './items.js';
import { LANGS, tr } from './lang.js';
import { placeName, playTime } from './places.js';
import { files, prefs } from './save.js';
import { activateRow, goBack, isPlaying, settingsRows } from './settings.js';
import { game } from './state.js';
import { VERSION } from './version.js';

const GOLD = '#ffd02e';
const SKY = '#8cc4ff';
const ROW_HEIGHT = 15;
const LEFT = 12;
const RIGHT = 148;

const VALUES = {
  Language: () => LANGS[prefs.lang],
  Sound: () => tr(prefs.sound ? 'On' : 'Off'),
  Fullscreen: () => tr(isFullscreen() ? 'On' : 'Off'),
  Case: () => tr(CASES[prefs.case].name),
};

const HEADINGS = {
  main: () => tr('Settings'),
  files: () => tr('Save files'),
  delete: file => tr('Delete file {n}?', { n: file }),
  file(file) {
    const quest = files[file - 1];
    return `${file}: ${placeName({ ...quest, ...quest.cp })}`;
  },
};

const isMain = () => game.settings.page === 'main';

function layout() {
  const height = settingsRows().length * ROW_HEIGHT + (isMain() ? 38 : 24);
  const top = Math.floor((SCREEN_H - height) / 2);
  return { top, height, rowY: i => top + 19 + i * ROW_HEIGHT };
}

export const rowMiddle = row => layout().rowY(settingsRows().indexOf(row)) + 7;

export function tapSettings(x, y) {
  const { top, height, rowY } = layout();
  const rows = settingsRows();
  const row = Math.floor((y - rowY(0)) / ROW_HEIGHT);
  const inside = x === clamp(x, LEFT, RIGHT) && y === clamp(y, top, top + height);
  if (!inside) return goBack();
  if (row < 0 || row >= rows.length) return;
  game.settings.row = row;
  const onLeftArrow = x > 79 && x < 95;
  activateRow(rows[row], onLeftArrow ? -1 : 1);
}

export function drawSettings() {
  const { page, file, row: selected } = game.settings;
  const { top, height, rowY } = layout();
  dimScreen();
  drawBox(LEFT, top, RIGHT - LEFT, height);
  const heading = HEADINGS[page](file);
  drawText(heading, centered(heading), top + 7, GOLD);
  settingsRows().forEach((row, i) => {
    if (i === selected) fillRect(16, rowY(i), 128, 14, '#28509c');
    const drawRow = typeof row === 'number' ? drawFile : drawOption;
    drawRow(row, rowY(i) + 4, i === selected);
  });
  const version = `Version ${VERSION}`;
  if (isMain()) drawText(version, centered(version), top + height - 14, SKY);
}

function drawOption(row, y, selected) {
  const color = selected ? GOLD : '#fff';
  drawText(tr(row), 22, y, color);
  const value = VALUES[row]?.();
  if (!value) return;
  drawText('<', 84, y, color);
  drawText('>', 136, y, color);
  drawText(value, 112 - textWidth(value) / 2, y, color);
}

function drawFile(slot, y, selected) {
  const quest = files[slot - 1];
  const color = selected ? GOLD : '#fff';
  drawText(String(slot), 20, y, color);
  if (isPlaying(slot)) fillRect(27, y + 2, 3, 3, '#ef3b4a');
  if (!quest) return drawText(tr('New game'), 34, y, selected ? GOLD : SKY);
  drawIcon('heart', 32, y - 2, [3, 4, 10, 11]);
  drawText(String(quest.max / 2), 43, y, color);
  if (quest.sword) drawSprite(quest.sword > 1 ? 'sword2' : 'sword', 55, y - 5);
  ITEMS.forEach((item, i) => {
    if (quest.items.includes(item)) drawSprite(ITEM_SPRITES[item], 70 + i * 15, y - 5);
  });
  const time = `${quest.won ? '*' : ''}${playTime(quest)}`;
  drawText(time, 142 - textWidth(time), y, color);
}
