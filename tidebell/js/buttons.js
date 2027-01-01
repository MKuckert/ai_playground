import { Sound } from './audio.js';
import { canvas, SCREEN_W } from './canvas.js';
import { vibrate } from './effects.js';
import { canInteract } from './interact.js';
import { ITEM_SPRITES, ITEMS, MAX_PUFFERS } from './items.js';
import { tr } from './lang.js';
import { SPRITES } from './sprites.js';
import { game } from './state.js';

const LANDING_MS = 900;
const TOUCHDOWN_MS = 740;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const itemButton = name => document.querySelector(`.ab [data-b=${name}]`);

const swordButton = itemButton('A');
const pufferButton = itemButton('bombs');

const icons = {};

function setIcon(name, sprite) {
  if (icons[name] === sprite) return;
  icons[name] = sprite;
  const icon = itemButton(name).querySelector('canvas').getContext('2d');
  icon.clearRect(0, 0, 16, 16);
  icon.drawImage(SPRITES[sprite][0], 0, 0);
}

const pointOnDial = (radius, degrees) => {
  const angle = (degrees * Math.PI) / 180;
  return `${(Math.sin(angle) * radius).toFixed(2)} ${(-Math.cos(angle) * radius).toFixed(2)}`;
};

// One segment for each puffer in the bag, growing clockwise from the lower left like on an old car heater.
function dialSegment(_, i) {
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
pufferButton.querySelector('svg').append(...dial);

let puffersShown = 0;

export const nameDial = () =>
  pufferButton.setAttribute('aria-label', tr('Set down a puffer, {n} left', { n: puffersShown }));

function setDial(puffers) {
  if (puffers === puffersShown) return;
  puffersShown = puffers;
  dial.forEach((segment, i) => {
    segment.classList.toggle('lit', i < puffers);
  });
  pufferButton.classList.toggle('empty', !puffers);
  nameDial();
}

function swordButtonSprite() {
  const { quest, mode, settings, dialog, shownButton } = game;
  if (mode === 'title' || !quest?.sword) return 'hand';
  const free = mode === 'play' && !settings && !dialog && !canInteract();
  if (shownButton !== swordButton && !free) return 'hand';
  return quest.sword > 1 ? 'sword2' : 'sword';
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
  button.style.transform = 'none';
  const home = button.getBoundingClientRect();
  const screen = canvas.getBoundingClientRect();
  const pixel = screen.width / SCREEN_W;
  const heightWithoutDial = button === pufferButton ? 28 : 33;
  const x = screen.left + 80 * pixel - home.left - home.width / 2;
  const y = screen.top + 42 * pixel - home.top - home.height / 2;
  button.style.transform = `translate(${x}px,${y}px) scale(${(heightWithoutDial * pixel) / home.height})`;
}

export function showButton(name) {
  const button = itemButton(name);
  game.pendingButton = null;
  game.shownButton = button;
  syncButtons();
  button.style.zIndex = 3;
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

export function landButton() {
  const button = game.shownButton;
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
