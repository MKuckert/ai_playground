import type { Item } from './items.ts';
import type { Quest } from './quest.ts';
import type { Ware } from './shop.ts';
import type { SpriteName } from './sprites.ts';
import type { Find } from './world.ts';

export type Point = [x: number, y: number];
export type Rect = [x: number, y: number, w: number, h: number];

export type Direction = 'U' | 'D' | 'L' | 'R';
export type Direction8 = Direction | 'UR' | 'UL' | 'DL' | 'DR';

export type Person =
  | 'note'
  | 'scarf'
  | 'elder'
  | 'kid'
  | 'fisher'
  | 'warden'
  | 'shop'
  | 'pim'
  | 'dumpling'
  | 'keeper'
  | 'caster'
  | 'ma'
  | 'psst'
  | 'gull'
  | 'heron'
  | 'ringer'
  | 'raker';

export type Button = 'up' | 'down' | 'left' | 'right' | 'A' | 'B' | 'start' | 'settings' | Item;

interface Thing {
  x: number;
  y: number;
  dead?: boolean;
  foe?: false;
}

export interface Npc extends Thing {
  type: 'npc';
  kind: Person;
}

export interface Good extends Thing {
  type: 'good';
  kind: Ware;
}

export interface Chest extends Thing {
  type: 'chest';
  id: string;
  item: Find;
  open: boolean;
  hidden: boolean;
}

export interface Hermit extends Thing {
  type: 'hermit';
  home: Point;
  // Which way it walks its line.
  way: number;
  // Pixels still to go to the next tile, at this speed.
  moving: number;
  dx: number;
  dy: number;
  speed: number;
  hidden: boolean;
  // Out of its line for good: it stays in its shell.
  pushed: boolean;
  bell: number;
  // Ticks until it is back after falling into a pit.
  gone: number;
}

export interface Block extends Thing {
  type: 'block';
  moving: number;
  dx: number;
  dy: number;
}

export interface Bomb extends Thing {
  type: 'bomb';
  timer: number;
}

export interface Drop extends Thing {
  type: 'drop';
  kind: 'heart' | 'shell' | 'bomb';
  z: number;
  vz: number;
  life: number;
  // Lies there until Wren is hurt enough to want it.
  pie?: boolean;
}

export interface FoeState {
  foe: true;
  dead?: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  dir: Direction;
  hp: number;
  ticks: number;
  timer: number;
  safe: number;
  pushX: number;
  pushY: number;
}

export interface Slime extends FoeState {
  type: 'slime';
  phase: 'rest' | 'hop';
}

export interface Crab extends FoeState {
  type: 'crab';
  phase: 'rest' | 'walk';
  // Wears Wren's old shell purse.
  purse?: boolean;
}

export interface Bat extends FoeState {
  type: 'bat';
  phase: 'hang' | 'fly';
  angle: number;
}

export interface Guard extends FoeState {
  type: 'guard';
  phase: 'patrol' | 'dazed';
}

// Blind: walks to the last sound it heard, then feels around for a while.
export interface Listener extends FoeState {
  type: 'listener';
  phase: 'listen' | 'walk' | 'search' | 'fall';
  goal: Point;
  home: Point;
  pause: number;
  twitch: number;
  stuck: number;
}

// The boss. Its hp only goes down when a belt drags it into a pit.
export interface Gnawer extends FoeState {
  type: 'gnawer';
  phase: 'pace' | 'grind' | 'charge' | 'bite' | 'drag' | 'fall' | 'under' | 'climb';
  goal: Point;
  // Ticks since the last hit, or since Wren came in.
  patience: number;
}

export type Foe = Slime | Crab | Bat | Guard | Listener | Gnawer;
export type Entity = Npc | Good | Chest | Block | Bomb | Drop | Hermit | Foe;

export type OfType<E extends Entity, T extends E['type']> = Extract<E, { type: T }>;

// One function for each type of entity. TypeScript cannot link e.type to the function picked with it,
// so whoever calls one has to cast it to Handler.
export type Handlers<E extends Entity, Args extends unknown[] = []> = {
  [T in E['type']]: (e: OfType<E, T>, ...args: Args) => void;
};
export type Handler<E extends Entity, Args extends unknown[] = []> = (e: E, ...args: Args) => void;

export interface Target {
  dx: number;
  dy: number;
  distance: number;
}

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  dead?: boolean;
  // From a spitting statue: it throws Wren back along its way.
  spat?: boolean;
  // Struck by a spin: it flies back and hurts foes instead of Wren.
  back?: boolean;
}

// The state of the works in the current room of the Sluiceworks.
export interface Works {
  flipped: boolean;
  onSwitch: boolean;
  pressed: boolean;
  onStair: boolean;
  spit: number;
  walked: number;
  // Ticks until the lever of the arena springs back.
  spring: number;
  hinted: boolean;
}

// The Gnawer dashes across the room, through the row Wren stands in.
export interface Bite {
  ticks: number;
  y: number;
}

// The Gnawer gives an arm back. x,y: where it came up.
export interface Spit {
  ticks: number;
  x: number;
  y: number;
}

export type Particle = { x: number; y: number; vx: number; vy: number; life: number } & (
  | { ring: true }
  | { ring?: false; sprite: SpriteName }
  | { ring?: false; sprite?: undefined; color: string; size: number }
);

// The wave in which the sea takes one of Wren's things, and the tick at which it reaches Wren.
export interface Theft {
  ticks: number;
  hitAt: number;
}

export type Changes = Record<string, string>;

export interface RoomPlace {
  rx: number;
  ry: number;
}

export interface Room extends RoomPlace {
  changes: Changes;
  shuttersMayClose: boolean;
}

export interface Slide {
  ticks: number;
  length: number;
  oldRoom: Room;
  from: Point;
  to: Point;
  cameraFrom: Point;
  cameraTo: Point;
}

export interface Fade {
  ticks: number;
  speed: number;
  whenDark: () => void;
}

export type Vars = Record<string, string | number>;
export type Text = string | string[];

export interface Dialog {
  text: Text;
  vars?: Vars;
  pages: string[][];
  page: number;
  letters: number;
  onClose?: () => void;
  onYes?: () => void;
  yes: boolean;
  atTop: boolean;
  showsButton: boolean;
}

export interface Wave {
  radius: number;
  oldTide: number;
  x: number;
  y: number;
}

export type SettingsPage = 'main' | 'files' | 'file' | 'delete' | 'carry';

export interface Settings {
  page: SettingsPage;
  firstPage: SettingsPage;
  file: number;
  row: number;
}

export interface Game {
  quest: Quest;
  mode: 'title' | 'intro' | 'play' | 'menu' | 'over';
  tick: number;
  titleRow: number;
  introTicks: number;
  overTicks: number;
  theft: Theft | null;
  bite: Bite | null;
  spit: Spit | null;
  works: Works;
  slide: Slide | null;
  fade: Fade | null;
  dialog: Dialog | null;
  wave: Wave | null;
  heldUp: SpriteName | null;
  settings: Settings | null;
  pendingButton: 'A' | Item | null;
  shownButton: HTMLElement | null;
  hitStop: number;
  shake: number;
  entities: Entity[];
  shots: Shot[];
  particles: Particle[];
  roomChanges: Changes;
  shuttersMayClose: boolean;
  roomName: string;
  roomNameTicks: number;
}

export interface Input {
  x: number;
  y: number;
  held: Partial<Record<Button, boolean>>;
  hit: Partial<Record<Button, boolean>>;
}

export interface Player {
  x: number;
  y: number;
  dir: Direction;
  walk: number;
  push: number;
  entry: Point;
  swing: number;
  safe: number;
  pushX: number;
  pushY: number;
  z: number;
  vz: number;
  spin: number;
  charge: number;
  fall: number;
}
