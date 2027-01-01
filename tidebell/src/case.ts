import { paintBoard } from './board.ts';

const YELLOW_BUTTONS = {
  button: '#ffd02e',
  buttonEdge: '#c98508',
  buttonLight: '#fff0b0',
  buttonText: '#1b1233',
};

interface CaseColors {
  name: string;
  face: string;
  recess: string;
  edge: string;
  textOnDark?: string;
  textOnFace?: string;
  button?: string;
  buttonEdge?: string;
  buttonLight?: string;
  buttonText?: string;
  clear?: true;
}

export type CaseId = 'yellow' | 'berry' | 'teal' | 'grape' | 'kiwi' | 'clear';

export const CASES: Record<CaseId, CaseColors> = {
  yellow: { name: 'Yellow', face: '#ffd02e', recess: '#f2b40f', edge: '#c98508' },
  berry: {
    name: 'Berry',
    face: '#e8486f',
    recess: '#c92c56',
    edge: '#8f1b40',
    textOnDark: '#ffa3b8',
    textOnFace: '#fff',
    ...YELLOW_BUTTONS,
  },
  teal: { name: 'Teal', face: '#35b8b0', recess: '#23a09b', edge: '#0f6d72', textOnDark: '#7ce0d8' },
  grape: {
    name: 'Grape',
    face: '#8a63d2',
    recess: '#6c45b4',
    edge: '#472a82',
    textOnDark: '#c9b2ff',
    textOnFace: '#fff',
    ...YELLOW_BUTTONS,
  },
  kiwi: { name: 'Kiwi', face: '#a4d83c', recess: '#8bc42a', edge: '#5a8a10' },
  clear: { name: 'Clear', face: '#cbd6e6', recess: '#e2e9f4', edge: '#8796b4', clear: true },
};

const CSS_VARIABLES = {
  face: '--face',
  recess: '--recess',
  edge: '--edge',
  textOnDark: '--text-on-dark',
  textOnFace: '--text-on-face',
  button: '--button',
  buttonEdge: '--button-edge',
  buttonLight: '--button-light',
  buttonText: '--button-text',
};

export function paintCase(id: CaseId) {
  const colors = CASES[id];
  const root = document.documentElement;
  for (const [key, variable] of Object.entries(CSS_VARIABLES)) {
    const color = colors[key as keyof typeof CSS_VARIABLES];
    if (color) root.style.setProperty(variable, color);
    else root.style.removeProperty(variable);
  }
  root.dataset.case = id;
  const board = document.getElementById('guts') as HTMLCanvasElement;
  board.hidden = !colors.clear;
  if (colors.clear) paintBoard(board);
}
