import { Sound } from './audio.js';
import { canvas, SCREEN_H, SCREEN_W } from './canvas.js';
import { asksNow } from './dialog.js';
import { tapSettings } from './draw-settings.js';
import { ITEMS } from './items.js';
import { game, input } from './state.js';
import { tapTitle } from './title.js';

const KEYS = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyX: 'A',
  KeyK: 'A',
  Space: 'A',
  KeyZ: 'bell',
  KeyC: 'bombs',
  KeyV: 'feather',
  Enter: 'start',
  Escape: 'settings',
};

const PAD_EIGHTHS = { right: [7, 0, 1], down: [1, 2, 3], left: [3, 4, 5], up: [5, 6, 7] };
const PAD_DEAD_ZONE = 0.16;
const RELEASE_EVENTS = ['pointerup', 'pointercancel', 'lostpointercapture'];

// Keyboard, pad and buttons can hold the same button at once: it is up when the last of them lets go.
const holders = {};

export function press(button, down, holder) {
  holders[button] ??= new Set();
  const held = holders[button];
  if (down) {
    if (!held.size) {
      input.hit[button] = 1;
      if (ITEMS.includes(button)) input.hit.B = 1;
    }
    held.add(holder);
    Sound.unlock();
  } else held.delete(holder);
  input.held[button] = held.size > 0;
  input.held.B = ITEMS.some(item => input.held[item]);
  input.x = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0);
  input.y = (input.held.down ? 1 : 0) - (input.held.up ? 1 : 0);
  document.querySelector(`[data-b="${button}"]`)?.classList.toggle('on', input.held[button]);
}

function releaseAll() {
  for (const button in holders) {
    holders[button].clear();
    press(button, false, '');
  }
}

const positionIn = (element, e) => {
  const box = element.getBoundingClientRect();
  return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
};

function steer(pad, e) {
  const [x, y] = positionIn(pad, e).map(part => part * 2 - 1);
  const eighth = Math.round(Math.atan2(y, x) / (Math.PI / 4)) & 7;
  const active = Math.hypot(x, y) > PAD_DEAD_ZONE;
  for (const button in PAD_EIGHTHS) {
    const down = active && PAD_EIGHTHS[button].includes(eighth);
    if (down !== !!holders[button]?.has('pad')) press(button, down, 'pad');
  }
}

function tapScreen(x, y) {
  if (game.settings) tapSettings(x, y);
  else if (game.mode === 'title') tapTitle(y);
  else if (game.mode === 'menu') input.hit.start = 1;
  else {
    if (game.dialog && asksNow(game.dialog) && x > 90) game.dialog.yes = x <= 121;
    if (game.dialog || game.mode !== 'play') input.hit.A = 1;
  }
}

function listenToKeyboard() {
  addEventListener('keydown', e => {
    const button = KEYS[e.code];
    if (!button || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (!e.repeat) press(button, true, e.code);
  });
  addEventListener('keyup', e => {
    if (KEYS[e.code]) press(KEYS[e.code], false, e.code);
  });
}

function listenToPad(pad) {
  pad.addEventListener('pointerdown', e => {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    steer(pad, e);
  });
  pad.addEventListener('pointermove', e => {
    if (pad.hasPointerCapture(e.pointerId)) steer(pad, e);
  });
  for (const type of RELEASE_EVENTS)
    pad.addEventListener(type, () => {
      for (const button in PAD_EIGHTHS) press(button, false, 'pad');
    });
}

function listenToButton(element) {
  const name = element.dataset.b;
  element.addEventListener('pointerdown', e => {
    e.preventDefault();
    element.setPointerCapture(e.pointerId);
    press(name, true, 'touch');
  });
  for (const type of RELEASE_EVENTS) element.addEventListener(type, () => press(name, false, 'touch'));
}

function keepBrowserGesturesOut() {
  const prevent = e => e.preventDefault();
  document.addEventListener('contextmenu', prevent);
  document.addEventListener('dblclick', prevent);
  document.addEventListener('touchmove', prevent, { passive: false });
}

export function listen() {
  listenToKeyboard();
  listenToPad(document.getElementById('pad'));
  for (const button of document.querySelectorAll('button[data-b]')) listenToButton(button);
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    Sound.unlock();
    const [x, y] = positionIn(canvas, e);
    tapScreen(x * SCREEN_W, y * SCREEN_H);
  });
  addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => {
    releaseAll();
    Sound.pause(document.hidden);
  });
  keepBrowserGesturesOut();
}
