import { Sound } from './audio.ts';
import { canvas, SCREEN_W, SHOWN_BUTTON_Y } from './canvas.ts';
import { vibrate } from './effects.ts';
import { canInteract } from './interact.ts';
import { ITEM_SPRITES, ITEMS, type Item, MAX_PUFFERS } from './items.ts';
import { tr } from './lang.ts';
import { context2d, SPRITES, type SpriteName } from './sprites.ts';
import { game } from './state.ts';

const LANDING_MS = 900;
const TOUCHDOWN_MS = 740;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export type ButtonOnCase = 'A' | Item;

const itemButton = (name: ButtonOnCase) =>
  document.querySelector(`.ab [data-b=${name}]`) as HTMLButtonElement;

const swordButton = itemButton('A');
const pufferButton = itemButton('bombs');

const icons: Partial<Record<ButtonOnCase, SpriteName>> = {};

function setIcon(name: ButtonOnCase, sprite: SpriteName) {
  if (icons[name] === sprite) return;
  icons[name] = sprite;
  const icon = context2d(itemButton(name).querySelector('canvas') as HTMLCanvasElement);
  icon.clearRect(0, 0, 16, 16);
  icon.drawImage(SPRITES[sprite].normal, 0, 0);
}

const pointOnDial = (radius: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return `${(Math.sin(angle) * radius).toFixed(2)} ${(-Math.cos(angle) * radius).toFixed(2)}`;
};

function dialSegment(_: unknown, i: number) {
  const from = -135 + i * 27.4;
  const to = from + 23.4;
  const inner = 55;
  const outer = inner + 2.5 + i * 0.65;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute(
    'd',
    `M${pointOnDial(inner, from)}A${inner} ${inner} 0 0 1 ${pointOnDial(inner, to)}` +
      `L${pointOnDial(outer, to)}A${outer} ${outer} 0 0 0 ${pointOnDial(outer, from)}Z`,
  );
  return path;
}

const dial = Array.from({ length: MAX_PUFFERS }, dialSegment);
pufferButton.querySelector('svg')?.append(...dial);

let puffersShown: number | null = null;

export const nameDial = () =>
  pufferButton.setAttribute('aria-label', tr('Set down a puffer, {n} left', { n: puffersShown ?? 0 }));

function setDial(puffers: number) {
  if (puffers === puffersShown) return;
  puffersShown = puffers;
  dial.forEach((segment, i) => {
    segment.classList.toggle('lit', i < puffers);
  });
  pufferButton.classList.toggle('empty', !puffers);
  nameDial();
}

function swordButtonSprite(): SpriteName {
  const { quest, mode, settings, dialog, shownButton } = game;
  if (mode === 'title' || !quest.sword) return 'hand';
  const free = mode === 'play' && !settings && !dialog && !canInteract();
  if (shownButton !== swordButton && !free) return 'hand';
  return 'sword';
}

export function syncButtons() {
  const quest = game.mode === 'title' ? null : game.quest;
  setIcon('A', swordButtonSprite());
  for (const item of ITEMS) {
    setIcon(item, ITEM_SPRITES[item]);
    itemButton(item).hidden = !quest?.items.includes(item) || game.pendingButton === item;
  }
  setDial(quest?.bombs ?? 0);
}

export function placeShownButton() {
  const button = game.shownButton;
  if (!button) return;
  button.style.transform = 'none';
  const home = button.getBoundingClientRect();
  const screen = canvas.getBoundingClientRect();
  const pixel = screen.width / SCREEN_W;
  const heightWithoutDial = button === pufferButton ? 28 : 33;
  const x = screen.left + (SCREEN_W / 2) * pixel - home.left - home.width / 2;
  const y = screen.top + SHOWN_BUTTON_Y * pixel - home.top - home.height / 2;
  button.style.transform = `translate(${x}px,${y}px) scale(${(heightWithoutDial * pixel) / home.height})`;
}

export function showButton(name: ButtonOnCase) {
  const button = itemButton(name);
  game.pendingButton = null;
  game.shownButton = button;
  syncButtons();
  button.style.zIndex = '3';
  placeShownButton();
  const { transform } = button.style;
  button.animate(
    [
      { transform: `${transform} scale(0)` },
      { transform: `${transform} scale(1.15)`, offset: 0.7 },
      { transform },
    ],
    { duration: reducedMotion.matches ? 1 : 320, easing: 'ease-out' },
  );
}

// The reverse of landing: a button the sea takes pops off the housing and falls out of the page.
export function dropButton(name: ButtonOnCase) {
  const button = itemButton(name);
  if (button.hidden || reducedMotion.matches) return;
  const loose = button.cloneNode(true) as HTMLButtonElement;
  loose.removeAttribute('data-b');
  loose.setAttribute('aria-hidden', 'true');
  loose.tabIndex = -1;
  const icon = loose.querySelector('canvas') as HTMLCanvasElement;
  context2d(icon).drawImage(button.querySelector('canvas') as HTMLCanvasElement, 0, 0);
  const { offsetLeft: left, offsetTop: top, offsetWidth: width } = button;
  Object.assign(loose.style, {
    left: `${left}px`,
    top: `${top}px`,
    right: 'auto',
    width: `${width}px`,
    zIndex: '3',
    pointerEvents: 'none',
  });
  loose.className = `loose ${name}`;
  button.after(loose);
  loose.animate(
    [
      { transform: 'none', easing: 'ease-out' },
      { transform: 'translate(0,-22%) scale(1.15) rotate(-10deg)', offset: 0.3, easing: 'ease-in' },
      { transform: 'translate(20%,100vh) rotate(160deg)' },
    ],
    { duration: LANDING_MS },
  ).onfinish = () => loose.remove();
  Sound.fx('push');
}

export function landButton() {
  const button = game.shownButton;
  if (!button) return;
  const { transform } = button.style;
  const calm = reducedMotion.matches;
  game.shownButton = null;
  button.style.transform = '';
  const flight = button.animate(
    [
      { transform, easing: 'ease-out' },
      {
        transform: `${transform} translateY(-18%) scale(1.12) rotate(-8deg)`,
        offset: 0.25,
        easing: 'ease-in',
      },
      { transform: 'translate(0,5px) scale(1.06,.84)', offset: 0.82, easing: 'ease-out' },
      { transform: 'none' },
    ],
    { duration: calm ? 1 : LANDING_MS },
  );
  flight.onfinish = () => {
    if (game.shownButton !== button) button.style.zIndex = '';
  };
  setTimeout(touchDown, calm ? 0 : TOUCHDOWN_MS);
}

function touchDown() {
  Sound.fx('push');
  Sound.fx('ok');
  vibrate(25);
}
