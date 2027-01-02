import { newQuest } from './quest.ts';
import type { Direction, Game, Input, Player, Works } from './types.ts';

// The spitting statues' rhythm.
export const SPIT_EVERY = 100;

export const newWorks = (): Works => ({
  flipped: false,
  onSwitch: false,
  pressed: false,
  onStair: false,
  spit: SPIT_EVERY,
  walked: 0,
  spring: 0,
  hinted: false,
});

export const game: Game = {
  quest: newQuest(),
  mode: 'title',
  tick: 0,
  titleRow: 0,
  introTicks: 0,
  overTicks: 0,
  theft: null,
  bite: null,
  spit: null,
  works: newWorks(),
  slide: null,
  fade: null,
  dialog: null,
  wave: null,
  heldUp: null,
  settings: null,
  pendingButton: null,
  shownButton: null,
  hitStop: 0,
  shake: 0,
  entities: [],
  shots: [],
  particles: [],
  roomChanges: {},
  shuttersMayClose: false,
  roomName: '',
  roomNameTicks: 0,
};

export const input: Input = { x: 0, y: 0, held: {}, hit: {} };

const CALM = { swing: 0, safe: 0, pushX: 0, pushY: 0, z: 0, vz: 0, spin: 0, charge: 0, fall: 0 };

export const player: Player = { x: 88, y: 96, dir: 'D', walk: 0, push: 0, entry: [88, 96], ...CALM };

export const placePlayer = (x: number, y: number, dir: Direction) => {
  Object.assign(player, { x, y, dir, entry: [x, y] });
};

export const calmPlayer = () => {
  Object.assign(player, CALM);
};

export const BLOCKED_UNTIL_RELEASE = -1;

export const ignoreHeldButton = () => {
  player.charge = BLOCKED_UNTIL_RELEASE;
};

export const closeSettings = () => {
  game.settings = null;
  ignoreHeldButton();
};

export const pressedAny = () => input.hit.A || input.hit.B || input.hit.start;
