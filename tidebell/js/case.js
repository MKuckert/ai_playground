import { paintBoard } from './board.js';

const YELLOW_BUTTONS = {
  button: '#ffd02e',
  buttonEdge: '#c98508',
  buttonLight: '#fff0b0',
  buttonText: '#1b1233',
};

// The colours of the housing. onDark and onFace: lettering on dark buttons and on the housing itself.
export const CASES = {
  yellow: { name: 'Yellow', face: '#ffd02e', recess: '#f2b40f', edge: '#c98508' },
  berry: {
    name: 'Berry',
    face: '#e8486f',
    recess: '#c92c56',
    edge: '#8f1b40',
    onDark: '#ffa3b8',
    onFace: '#fff',
    ...YELLOW_BUTTONS,
  },
  teal: { name: 'Teal', face: '#35b8b0', recess: '#23a09b', edge: '#0f6d72', onDark: '#7ce0d8' },
  grape: {
    name: 'Grape',
    face: '#8a63d2',
    recess: '#6c45b4',
    edge: '#472a82',
    onDark: '#c9b2ff',
    onFace: '#fff',
    ...YELLOW_BUTTONS,
  },
  kiwi: { name: 'Kiwi', face: '#a4d83c', recess: '#8bc42a', edge: '#5a8a10' },
  clear: { name: 'Clear', face: '#cbd6e6', recess: '#e2e9f4', edge: '#8796b4', clear: true },
};

const CSS_VARIABLES = {
  face: '--face',
  recess: '--recess',
  edge: '--edge',
  onDark: '--on-dark',
  onFace: '--on-face',
  button: '--button',
  buttonEdge: '--button-edge',
  buttonLight: '--button-light',
  buttonText: '--button-text',
};

// Colours a case does not name fall back to those in style.css.
export function paintCase(id) {
  const colors = CASES[id];
  const root = document.documentElement;
  for (const [key, variable] of Object.entries(CSS_VARIABLES)) {
    if (colors[key]) root.style.setProperty(variable, colors[key]);
    else root.style.removeProperty(variable);
  }
  root.dataset.case = id;
  const board = document.getElementById('guts');
  board.hidden = !colors.clear;
  if (colors.clear) paintBoard(board);
}
