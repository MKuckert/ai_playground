import { Sound } from './audio.ts';
import { camera } from './camera.ts';
import { drawBox, drawText, fillRect, GOLD, ROOM_H, SCREEN_W, TEXT_WIDTH } from './canvas.ts';
import { wrapText } from './font.ts';
import { tr } from './lang.ts';
import { game, ignoreHeldButton, input, player } from './state.ts';
import type { Dialog, Text, Vars } from './types.ts';

const LINES_PER_PAGE = 3;
const FAINT = '#8c98cc';
export const ANSWERS_LEFT = SCREEN_W - 70;

function toPages(text: Text, vars?: Vars) {
  const pages: string[][] = [];
  for (const part of [text].flat()) {
    const lines = wrapText(tr(part, vars), TEXT_WIDTH);
    for (let i = 0; i < lines.length; i += LINES_PER_PAGE) pages.push(lines.slice(i, i + LINES_PER_PAGE));
  }
  return pages;
}

export const say = (text: Text, { onClose, vars }: Pick<Dialog, 'onClose' | 'vars'> = {}) =>
  openDialog({ text, vars, onClose });

export const ask = (text: Text, onYes: () => void) => openDialog({ text, onYes });

function openDialog({ text, vars, onClose, onYes }: Pick<Dialog, 'text' | 'vars' | 'onClose' | 'onYes'>) {
  game.dialog = {
    text,
    vars,
    pages: toPages(text, vars),
    page: 0,
    letters: 0,
    onClose,
    onYes,
    yes: true,
    atTop: game.mode === 'play' && player.y - camera()[1] > ROOM_H / 2 + 2,
    showsButton: false,
  };
  player.charge = 0;
}

export function translateDialog() {
  const d = game.dialog;
  if (!d) return;
  d.pages = toPages(d.text, d.vars);
  d.page = Math.min(d.page, d.pages.length - 1);
  d.letters = pageLength(d);
}

const pageLength = (d: Dialog) => d.pages[d.page].join('').length;

const isComplete = (d: Dialog) => d.letters >= pageLength(d);

const isLastPage = (d: Dialog) => d.page === d.pages.length - 1;

export const asksNow = (d: Dialog) => !!d.onYes && isLastPage(d);

export function updateDialog(d: Dialog) {
  const { hit, held } = input;
  if (!isComplete(d)) {
    d.letters += held.B ? 3 : 0.8;
    if (game.tick % 4 === 0) Sound.fx('text');
  }
  if (asksNow(d) && isComplete(d) && (hit.left || hit.right || hit.up || hit.down)) {
    d.yes = !d.yes;
    Sound.fx('ok');
  }
  if (!hit.A && !(hit.B && !d.onYes)) return;
  if (!isComplete(d)) d.letters = pageLength(d);
  else if (!isLastPage(d)) {
    d.page++;
    d.letters = 0;
  } else {
    game.dialog = null;
    ignoreHeldButton();
    if (d.yes) d.onYes?.();
    d.onClose?.();
  }
}

export function drawDialog(d: Dialog) {
  const y = d.atTop ? 4 : ROOM_H - 44;
  drawBox(4, y, SCREEN_W - 8, 40);
  let left = Math.floor(d.letters);
  d.pages[d.page].forEach((line, i) => {
    drawText(line.slice(0, Math.max(0, left)), 10, y + 6 + i * 10);
    left -= line.length;
  });
  if (!isComplete(d)) return;
  if (asksNow(d)) drawAnswers(d, y + (d.atTop ? 38 : -18));
  else if (game.tick % 40 < 26) {
    fillRect(SCREEN_W - 14, y + 33, 5, 1, '#fff');
    fillRect(SCREEN_W - 13, y + 34, 3, 1, '#fff');
    fillRect(SCREEN_W - 12, y + 35, 1, 1, '#fff');
  }
}

function drawAnswers(d: Dialog, y: number) {
  drawBox(ANSWERS_LEFT, y, 66, 20);
  drawText(tr('Yes'), ANSWERS_LEFT + 13, y + 6, d.yes ? GOLD : FAINT);
  drawText(tr('No'), ANSWERS_LEFT + 41, y + 6, d.yes ? FAINT : GOLD);
  drawText('>', ANSWERS_LEFT + (d.yes ? 6 : 34), y + 6);
}
