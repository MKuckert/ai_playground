import { Sound } from './audio.js';
import { drawBox, drawText, fillRect, TEXT_WIDTH } from './canvas.js';
import { wrapText } from './font.js';
import { tr } from './lang.js';
import { game, ignoreHeldButton, input, player } from './state.js';

const LINES_PER_PAGE = 3;
const GOLD = '#ffd02e';
const FAINT = '#8c98cc';

function toPages(text, vars) {
  const pages = [];
  for (const part of [text].flat()) {
    const lines = wrapText(tr(part, vars), TEXT_WIDTH);
    for (let i = 0; i < lines.length; i += LINES_PER_PAGE) pages.push(lines.slice(i, i + LINES_PER_PAGE));
  }
  return pages;
}

export const say = (text, { onClose, vars } = {}) => openDialog({ text, vars, onClose });

export const ask = (text, onYes) => openDialog({ text, onYes });

function openDialog({ text, vars, onClose, onYes }) {
  game.dialog = {
    text,
    vars,
    pages: toPages(text, vars),
    page: 0,
    letters: 0,
    onClose,
    onYes,
    yes: true,
    atTop: player.y > 66 && game.mode === 'play',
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

const pageLength = d => d.pages[d.page].join('').length;

const isComplete = d => d.letters >= pageLength(d);

const isLastPage = d => d.page === d.pages.length - 1;

export const asksNow = d => !!d.onYes && isLastPage(d);

export function updateDialog() {
  const d = game.dialog;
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

export function drawDialog() {
  const d = game.dialog;
  const y = d.atTop ? 4 : 84;
  drawBox(4, y, 152, 40);
  let left = Math.floor(d.letters);
  d.pages[d.page].forEach((line, i) => {
    drawText(line.slice(0, Math.max(0, left)), 10, y + 6 + i * 10);
    left -= line.length;
  });
  if (!isComplete(d)) return;
  if (asksNow(d)) drawAnswers(d, y + (d.atTop ? 38 : -18));
  else if (game.tick % 40 < 26) {
    fillRect(146, y + 33, 5, 1, '#fff');
    fillRect(147, y + 34, 3, 1, '#fff');
    fillRect(148, y + 35, 1, 1, '#fff');
  }
}

function drawAnswers(d, y) {
  drawBox(90, y, 66, 20);
  drawText(tr('Yes'), 103, y + 6, d.yes ? GOLD : FAINT);
  drawText(tr('No'), 131, y + 6, d.yes ? FAINT : GOLD);
  drawText('>', d.yes ? 96 : 124, y + 6);
}
