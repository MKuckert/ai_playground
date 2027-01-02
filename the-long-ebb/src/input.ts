import { lostArm } from './arms.ts';
import { Sound } from './audio.ts';
import { canvas, SCREEN_H, SCREEN_W } from './canvas.ts';
import { ANSWERS_LEFT, asksNow } from './dialog.ts';
import { tapSettings } from './draw-settings.ts';
import { ITEMS, isItem } from './items.ts';
import { game, input } from './state.ts';
import { tapTitle } from './title.ts';
import type { Button } from './types.ts';

const KEYS: Record<string, Button> = {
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

const PAD_EIGHTHS: [Button, number[]][] = [
  ['right', [7, 0, 1]],
  ['down', [1, 2, 3]],
  ['left', [3, 4, 5]],
  ['up', [5, 6, 7]],
];
const PAD_DEAD_ZONE = 0.16;
const RELEASE_EVENTS = ['pointerup', 'pointercancel', 'lostpointercapture'] as const;

const sourcesHolding: Partial<Record<Button, Set<string>>> = {};

export function press(button: Button, down: boolean, source: string) {
  sourcesHolding[button] ??= new Set();
  const held = sourcesHolding[button];
  if (down) {
    if (!held.size) {
      input.hit[button] = true;
      if (isItem(button)) input.hit.B = true;
    }
    held.add(source);
    Sound.unlock();
  } else held.delete(source);
  input.held[button] = held.size > 0;
  input.held.B = ITEMS.some(item => input.held[item]);
  input.x = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0);
  input.y = (input.held.down ? 1 : 0) - (input.held.up ? 1 : 0);
  document.querySelector(`[data-b="${button}"]`)?.classList.toggle('on', input.held[button]);
}

function releaseAll() {
  for (const [button, held] of Object.entries(sourcesHolding)) {
    held.clear();
    press(button as Button, false, '');
  }
}

const positionIn = (element: Element, e: PointerEvent) => {
  const box = element.getBoundingClientRect();
  return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
};

function steer(pad: HTMLElement, e: PointerEvent) {
  const [x, y] = positionIn(pad, e).map(part => part * 2 - 1);
  const eighth = Math.round(Math.atan2(y, x) / (Math.PI / 4)) & 7;
  const active = Math.hypot(x, y) > PAD_DEAD_ZONE;
  // The title shows a whole pad.
  const lost = game.mode === 'title' ? null : lostArm();
  for (const [button, eighths] of PAD_EIGHTHS) {
    const down = active && button !== lost && eighths.includes(eighth);
    if (down !== !!sourcesHolding[button]?.has('pad')) press(button, down, 'pad');
  }
}

function tapScreen(x: number, y: number) {
  if (game.settings) tapSettings(x, y);
  else if (game.mode === 'title') tapTitle(y);
  else if (game.mode === 'menu') input.hit.start = true;
  else {
    if (game.dialog && asksNow(game.dialog) && x > ANSWERS_LEFT) game.dialog.yes = x <= ANSWERS_LEFT + 31;
    if (game.dialog || game.mode !== 'play') input.hit.A = true;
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

function listenToPad(pad: HTMLElement) {
  pad.addEventListener('pointerdown', (e: PointerEvent) => {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    steer(pad, e);
  });
  pad.addEventListener('pointermove', (e: PointerEvent) => {
    if (pad.hasPointerCapture(e.pointerId)) steer(pad, e);
  });
  for (const type of RELEASE_EVENTS)
    pad.addEventListener(type, () => {
      for (const [button] of PAD_EIGHTHS) press(button, false, 'pad');
    });
}

function listenToButton(element: HTMLElement) {
  const name = element.dataset.b as Button;
  element.addEventListener('pointerdown', (e: PointerEvent) => {
    e.preventDefault();
    element.setPointerCapture(e.pointerId);
    press(name, true, 'touch');
  });
  for (const type of RELEASE_EVENTS) element.addEventListener(type, () => press(name, false, 'touch'));
}

function keepBrowserGesturesOut() {
  const prevent = (e: Event) => e.preventDefault();
  document.addEventListener('contextmenu', prevent);
  document.addEventListener('dblclick', prevent);
  document.addEventListener('touchmove', prevent, { passive: false });
}

export function listen() {
  listenToKeyboard();
  listenToPad(document.getElementById('pad') as HTMLElement);
  for (const button of document.querySelectorAll<HTMLElement>('button[data-b]')) listenToButton(button);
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
