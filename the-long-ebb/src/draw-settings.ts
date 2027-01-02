import {
  centered,
  dimScreen,
  drawBox,
  drawIcon,
  drawSprite,
  drawText,
  fillRect,
  GOLD,
  SCREEN_H,
  SCREEN_W,
} from './canvas.ts';
import { CASES } from './case.ts';
import { textWidth } from './font.ts';
import { isFullscreen } from './fullscreen.ts';
import { clamp } from './grid.ts';
import { ITEM_SPRITES, ITEMS } from './items.ts';
import { LANGS, tr } from './lang.ts';
import { placeName, playTime } from './places.ts';
import { files, isLocked, prefs } from './save.ts';
import {
  activateRow,
  currentSettings,
  goBack,
  isPlaying,
  type SettingsRow,
  settingsRows,
} from './settings.ts';
import { tidebellFiles } from './tidebell-saves.ts';
import type { Settings, SettingsPage } from './types.ts';
import { VERSION } from './version.ts';

const SKY = '#8cc4ff';
const ROW_HEIGHT = 15;
const LEFT = 12;
const RIGHT = SCREEN_W - LEFT;
const ARROW_LEFT = RIGHT - 64;

const VALUES: Partial<Record<SettingsRow, () => string>> = {
  Language: () => LANGS[prefs.lang],
  Sound: () => tr(prefs.sound ? 'On' : 'Off'),
  Fullscreen: () => tr(isFullscreen() ? 'On' : 'Off'),
  Case: () => tr(CASES[prefs.case].name),
};

const HEADINGS: Record<SettingsPage, (file: number) => string> = {
  main: () => tr('Settings'),
  files: () => tr('Save files'),
  delete: (file: number) => tr('Delete file {n}?', { n: file }),
  carry: () => tr('Continue a Tidebell file?'),
  file(file: number) {
    const quest = files[file - 1];
    return quest ? `${file}: ${placeName({ ...quest, ...quest.cp })}` : String(file);
  },
};

const isMain = () => currentSettings().page === 'main';

function layout() {
  const height = settingsRows().length * ROW_HEIGHT + (isMain() ? 38 : 24);
  const top = Math.floor((SCREEN_H - height) / 2);
  return { top, height, rowY: (i: number) => top + 19 + i * ROW_HEIGHT };
}

export const rowMiddle = (row: SettingsRow) => layout().rowY(settingsRows().indexOf(row)) + 7;

export function tapSettings(x: number, y: number) {
  const { top, height, rowY } = layout();
  const rows = settingsRows();
  const row = Math.floor((y - rowY(0)) / ROW_HEIGHT);
  const inside = x === clamp(x, LEFT, RIGHT) && y === clamp(y, top, top + height);
  if (!inside) return goBack();
  if (row < 0 || row >= rows.length) return;
  currentSettings().row = row;
  const onLeftArrow = x > ARROW_LEFT - 5 && x < ARROW_LEFT + 11;
  activateRow(rows[row], onLeftArrow ? -1 : 1);
}

export function drawSettings({ page, file, row: selected }: Settings) {
  const { top, height, rowY } = layout();
  dimScreen();
  drawBox(LEFT, top, RIGHT - LEFT, height);
  const heading = HEADINGS[page](file);
  drawText(heading, centered(heading), top + 7, GOLD);
  settingsRows().forEach((row, i) => {
    if (i === selected) fillRect(LEFT + 4, rowY(i), RIGHT - LEFT - 8, 14, '#28509c');
    if (typeof row === 'number')
      (page === 'carry' ? drawTidebellFile : drawFile)(row, rowY(i) + 4, i === selected);
    else drawOption(row, rowY(i) + 4, i === selected);
  });
  const version = `Version ${VERSION}`;
  if (isMain()) drawText(version, centered(version), top + height - 14, SKY);
}

function drawOption(row: Exclude<SettingsRow, number>, y: number, selected: boolean) {
  const color = selected ? GOLD : '#fff';
  drawText(tr(row), 22, y, color);
  const value = VALUES[row]?.();
  if (!value) return;
  drawText('<', ARROW_LEFT, y, color);
  drawText('>', RIGHT - 12, y, color);
  drawText(value, RIGHT - 36 - textWidth(value) / 2, y, color);
}

function drawFile(slot: number, y: number, selected: boolean) {
  const quest = files[slot - 1];
  const color = selected ? GOLD : '#fff';
  drawText(String(slot), 20, y, color);
  if (isPlaying(slot)) fillRect(27, y + 2, 3, 3, '#ef3b4a');
  if (isLocked(slot)) return drawText(tr('Unreadable'), 34, y, color);
  if (!quest) return drawText(tr('New game'), 34, y, selected ? GOLD : SKY);
  drawIcon('heart', 32, y - 2, [3, 4, 10, 11]);
  drawText(String(quest.max / 2), 43, y, color);
  if (quest.sword) drawSprite('sword', 55, y - 5);
  ITEMS.forEach((item, i) => {
    if (quest.items.includes(item)) drawSprite(ITEM_SPRITES[item], 70 + i * 15, y - 5);
  });
  const time = playTime(quest);
  drawText(time, RIGHT - 6 - textWidth(time), y, color);
}

// Play time, hearts, and a star for a game that was finished.
function drawTidebellFile(slot: number, y: number, selected: boolean) {
  const old = tidebellFiles().find(file => file.slot === slot);
  if (!old) return;
  const color = selected ? GOLD : '#fff';
  drawText(String(slot), 20, y, color);
  drawIcon('heart', 32, y - 2, [3, 4, 10, 11]);
  drawText(String(old.kit.max / 2), 43, y, color);
  if (old.won) drawText(tr('* finished'), 62, y, GOLD);
  const time = playTime(old);
  drawText(time, RIGHT - 6 - textWidth(time), y, color);
}
