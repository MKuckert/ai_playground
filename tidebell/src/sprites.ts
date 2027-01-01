import type { Put } from './canvas.ts';

export const INK = '#1b1233';

const PALETTES: Record<string, Record<string, string>> = {
  hero: { k: INK, y: '#ffd02e', o: '#e08a1c', s: '#ffd9b0', h: '#8a3b2a', r: '#e0402f' },
  slime: { k: INK, a: '#3fb6a8', b: '#d6fff0', w: '#fff' },
  slimeR: { k: INK, a: '#e8628a', b: '#ffe0ea', w: '#fff' },
  crab: { k: INK, r: '#ea4b35', w: '#fff', o: '#ffa45c' },
  bat: { k: INK, p: '#7a56c8', y: '#ffe45c', w: '#fff' },
  guard: { k: INK, g: '#5f8fc4', l: '#cfe9ff', e: '#ff5a48' },
  elder: { k: INK, h: '#f3f0ff', s: '#ffd0a0', c: '#7848a8', b: '#f3f0ff' },
  kid: { k: INK, h: '#d8602c', s: '#ffd9b0', c: '#38a878', b: '#ffd9b0' },
  fisher: { k: INK, h: '#3a5ab0', s: '#c98a5c', c: '#e8e0d0', b: '#4a2e2a' },
  shop: { k: INK, h: '#4a2e5a', s: '#a86a48', c: '#f0a030', b: '#a86a48' },
  keeper: { k: INK, h: '#c0c8d8', s: '#ffd0a0', c: '#c83848', b: '#ffd0a0' },
  tree: { d: '#17513f', m: '#2f9a4e', l: '#8edb5a', k: INK, t: '#a5683a' },
  palm: { d: '#17513f', m: '#35a85a', l: '#a6e868', k: '#4a2a30', t: '#c98a50', o: '#8a5638' },
  item: {
    k: INK,
    r: '#ef3b4a',
    w: '#fff',
    y: '#ffd02e',
    o: '#d0781c',
    b: '#5aa8f0',
    g: '#5fd08a',
    p: '#f7a8c0',
    s: '#d8e4f4',
  },
};

const PIXELS = {
  heroD: [
    'hero',
    '.....kkk ...kkyyy ..kyyyyy ..kyyooo .kyyohhh .kyohsss .kyoskss .kyoskss ..kyssss ...koyyy ..kyyyyk .kskyyyy .kkkyyyy ...kyyyyyyyyk... ....krrkkrrk.... .....kk..kk.....',
  ],
  heroD2: [
    'hero',
    '.....kkk ...kkyyy ..kyyyyy ..kyyooo .kyyohhh .kyohsss .kyoskss .kyoskss ..kyssss ...koyyy ..kyyyyk .kskyyyy .kkkyyyy ...kyyyyyyyyk... ....krrkkkk..... ....krrk........',
  ],
  heroU: [
    'hero',
    '.....kkk ...kkyyy ..kyyyyy ..kyyyyy .kyyyyyy .kyyyyyy .kyyyyyo .kyyyyoo ..kyyyyo ...koooo ..kyyyyy .kskyyyy .kkkyyyy ...kyyyyyyyyk... ....krrkkrrk.... .....kk..kk.....',
  ],
  heroU2: [
    'hero',
    '.....kkk ...kkyyy ..kyyyyy ..kyyyyy .kyyyyyy .kyyyyyy .kyyyyyo .kyyyyoo ..kyyyyo ...koooo ..kyyyyy .kskyyyy .kkkyyyy ...kyyyyyyyyk... ....krrkkkk..... ....krrk........',
  ],
  heroR: [
    'hero',
    '....kkkkkk...... ...kyyyyyykk.... ..kyyyyyyyyyk... ..kyyyyyyooook.. .kyyyyyyohhhk... .kyyyyyohhsssk.. .kyyyyyohssksk.. .kyyyyyohssksk.. ..kyyyyyossssk.. ...kkyyyooook... ....kyyyyyyk.... ....kyykssyk.... ....kyykkkyk.... ....kyyyyyyk.... ....krrrkrrk.... .....kkk.kk.....',
  ],
  heroR2: [
    'hero',
    '....kkkkkk...... ...kyyyyyykk.... ..kyyyyyyyyyk... ..kyyyyyyooook.. .kyyyyyyohhhk... .kyyyyyohhsssk.. .kyyyyyohssksk.. .kyyyyyohssksk.. ..kyyyyyossssk.. ...kkyyyooook... ....kyyyyyyk.... ....kyyyksskk... ....kyyykkkk.... ....kyyyyyyk.... ...krrkkkrrk.... ...kkk...kkk....',
  ],
  heroG: [
    'hero',
    '.....kkk kkkkkyyy kskyyyyy kskyyooo kykyohhh kykohsss kykoskss kyyoskss .kkyssss ..kkoyyy ...kyyyy ...kyyyy ...kyyyy ...kyyyyyyyyk... ....krrkkrrk.... .....kk..kk.....',
  ],
  slime: [
    'slime',
    '........ ........ ........ ........ ......kk ....kkaa ...kaaaa ..kabbaa ..kabaaa .kaaawka .kaaakka .kaaakka .kaaaaaa .kaaaakk ..kaaaaa ...kkkkk',
  ],
  crab: [
    'crab',
    '........ .kk..... krrk.... krwrk... krrk.kk. .krkkwwk .kkrkwkk ..kkrkkk ...krooo ..kroror ..krrrrr ..krrrkk .kkkrrrr kr.kkkkk k.kr..kr ..k...k.',
  ],
  crab2: [
    'crab',
    '.kk..... krrk.... krwrk... krrk.... .krk.kk. .kkrkwwk ..krkwkk ..kkrkkk ...krooo ..kroror ..krrrrr ..krrrkk ..kkrrrr .krkkkkk .k.kr.kr ....k..k',
  ],
  bat: [
    'bat',
    '........ ........ kk...... kpk..... kppk.k.. kpppkpk. kppppkpp .kpppkyk .kkppppp ..kkkpwp ....kkpp ......kk ........ ........ ........ ........',
  ],
  bat2: [
    'bat',
    '........ ........ ........ ........ .....k.. ....kpk. ..kkkppp .kpppkyk kppppppp kpppkpwp kpkpkkpp kk.kk.kk k....... ........ ........ ........',
  ],
  guard: [
    'guard',
    '....kkkk ...kggll ..kgggll ..kggggg ..kgkkkk ..kgkekk ..kgkkkk .kkkgggg klgkkkkk kggkglgg kggkgggg .kkkkkkk ...kgggg ...kggkk ..kgggk. ..kkkkk.',
  ],
  npc: [
    'kid',
    '.....kkk ...kkhhh ..khhhhh ..khhhhh ..khhsss ..khssss ..khskss ..kkskss ...kssss ...kkbbb ..kccbbb .kccccbb .kskcccc ..kkcccc ...kcccc ...kkkkk',
  ],
  moth: [
    'item',
    '........ ........ ..kk..k. .kwwk..k kwwpwkk. kwpppwkw kwwpwwkw .kwwwwkw ..kkkwkb ..kwwwkb ..kwpwkb ...kkk.k ........ ........ ........ ........',
  ],
  tree: [
    'tree',
    '.....ddd ...ddmll ..dmmlll .dmmmlml .dmmmmmm dmmlmmmm dmllmmml dmmmmmll dmmmmmmm dddmmdmm .dmdddmd .ddmmmdd ..dddddk .....ktt ....kttt ....kkkk',
  ],
  palm: [
    'palm',
    '........ ...ddd.. ..dmmldd .dmddmml dmd.ddml dd.dmmmm d.dmmddm ..dmd.kd ..dd..kt ......kt ......kt ......ko ......kt .....kkt .....kto .....kkk',
  ],
  bush: [
    'tree',
    '........ ....ddd. ..ddmlld .dmllmmd .dmmmddm dmlmdmll dmmmdmmm ddmdmmdd dmddmmdm dmllddml dmmmmdmm .dmmmddm .dddmmmd ...ddddd ........ ........',
  ],
  hand: [
    'hero',
    '................ ......kk.kk..... ...kkksskssk.... ..ksskssksskkk.. ..ksskssksskssk. ..ksskssksskssk. ..ksskssksskssk. ..ksssssssssssk. kkksssssssssssk. ksssssssssssssk. .kssssssssssssk. ..ksssssssssssk. ...ksssssssssk.. ....kssssssssk.. ....kyyyyyyyyk.. ....kkkkkkkkkk..',
  ],
  heart: [
    'item',
    '........ ........ ........ ........ ...kk.k. ..krrkrk ..krwrrr ..krrrrr ..krrrrr ...krrrr ....krrr .....krr ......kr .......k ........ ........',
  ],
  vessel: [
    'item',
    '........ ..kkk... .krrrkk. krwwrrrk krwrrrrr krrrrrrr krrrrrrr krrrrrrr .krrrrrr .krrrrrr ..krrrrr ...krrrr ....krrr .....krr ......kr .......k',
  ],
  shell: [
    'item',
    '........ ........ ........ ........ .....kkk ....kpwp ...kpwpp ..kpwppw ..kwppwp ..kppwpp ...kwppw ....kwpp .....kkk .....kpp .....kkk ........',
  ],
  key: [
    'item',
    '........ .....kkkkk...... ....kyyyyyk..... ....kykkkyk..... ....kyk.kyk..... ....kykkkyk..... ....kyyyyyk..... .....kkykk...... ......kyk....... ......kyk....... ......kyykk..... ......kyyyk..... ......kykk...... ......kyyk...... ......kkkk...... ................',
  ],
  bosskey: [
    'item',
    '..kk...kk...kk.. ..kyk.kyyk.kyk.. ..kyykyyyykyyk.. ..kyyyyrryyyyk.. ..kyyyrwwryyyk.. ...kyyyrryyyk... ....kkyyyykk.... ......kyyk...... ......kyyk...... ......kyyk...... ......kyyykk.... ......kyyyyk.... ......kyykk..... ......kyyyyk.... ......kkkkkk.... ................',
  ],
  bell: [
    'item',
    '......kk .....kyo .....kkk .....kyy ....kywy ...kywyy ...kwyyy ...kwyyo ...kyyyo ..kywyyo ..kwyyyo .kyyyyoo .kkkkkkk .....kko ......kk ........',
  ],
  bomb: [
    'item',
    '........ ........ ...k..k. ...yk.yk ..k.kkkk .yk.oyyy ..kkyyyy ..kyykyy .k.yykyy yk.yyyyy .kkwwyyk ..kwwwww .yk.kwww ..k.kkkk ....yk.y ....k..k',
  ],
  feather: [
    'item',
    '...........kkk.. .........kkwwk.. ........kwwswk.. .......kwwswwk.. ......kwwwswk... .....kwwwswwk... .....kwwswwk.... ....kwwwswwk.... ....kwwswwk..... ....kwswwwk..... ....kwswwk...... ....kswwk....... ...kskkk........ ..ksk........... ..kk............ ................',
  ],
  sword: [
    'item',
    '.............kk. ............kwwk ...........kwswk ..........kwswk. .........kwswk.. ........kwswk... .......kwswk.... ......kwswk..... ..kk.kwswk...... ..kykwswk....... ..kyyksk........ ...kyyk......... ..kbkyyk........ .kbk.kkk........ kbk............. kk..............',
  ],
  sword2: [
    'item',
    '.............kk. ............kwwk ...........kwpwk ..........kwprk. .........kwprk.. ........kwprk... .......kwprk.... ......kwprk..... ..kk.kwprk...... ..kykwprk....... ..kyykrk........ ...kyyk......... ..kbkyyk........ .kbk.kkk........ kbk............. kk..............',
  ],
  chest: [
    'tree2',
    '........ ........ ..kkkkkk .ktttttt kttttttt ktloottt kttttttt kooooooo kkkkkkkk koookkyy kttokkyy kttttkkk kttttttt kttttttt kooooooo kkkkkkkk',
  ],
  chestO: [
    'tree2',
    '........ ..kkkkkk .kdddddd kddddddd kddddddd kddddddd kooooooo kkkkkkkk kddddddd kddddddd koookkkk kttttttt kttttttt kttttttt kooooooo kkkkkkkk',
  ],
  block: [
    'stone',
    'kkkkkkkk klllllll klmmmmmm klmddddd klmdmmmm klmdmlll klmdmlmm klmdmlmd klmdmlmd klmdmlmm klmdmlll klmdmmmm klmddddd klmmmmmm kddddddd kkkkkkkk',
  ],
  bubble: [
    'item',
    '........ ........ ........ ........ .....kkk ....kbbb ...kbwbb ...kbbbb ...kbbbb ...kbbbb ....kbbb .....kkk ........ ........ ........ ........',
  ],
} satisfies Record<string, [palette: string, pixels: string]>;

PALETTES.tree2 = { k: INK, t: '#c9783c', o: '#ffd02e', l: '#f4b070', d: '#4a2433', y: '#ffd02e' };

PALETTES.stone = { k: '#2a2346', l: '#e6ecff', m: '#9aa6d0', d: '#6670a4' };

export const newCanvas = (width: number, height: number) =>
  Object.assign(document.createElement('canvas'), { width, height });

interface Sprite {
  normal: HTMLCanvasElement;
  flipped: HTMLCanvasElement;
  whitened: HTMLCanvasElement;
  whitenedFlipped: HTMLCanvasElement;
}

const PEOPLE = ['elder', 'kid', 'fisher', 'shop', 'keeper'] as const;

export type SpriteName = keyof typeof PIXELS | (typeof PEOPLE)[number] | 'slimeR';

// Filled further down.
export const SPRITES = {} as Record<SpriteName, Sprite>;

export const context2d = (canvas: HTMLCanvasElement) => canvas.getContext('2d') as CanvasRenderingContext2D;

const mirrorHalfRow = (row: string) => (row.length === 8 ? row + [...row].reverse().join('') : row);

function paintPixels(rows: string[], colorOf: (pixel: string) => string) {
  const image = newCanvas(16, 16);
  const g = context2d(image);
  rows.forEach((row, y) => {
    [...mirrorHalfRow(row)].forEach((pixel, x) => {
      if (pixel === '.') return;
      g.fillStyle = colorOf(pixel);
      g.fillRect(x, y, 1, 1);
    });
  });
  return image;
}

function flip(image: HTMLCanvasElement) {
  const copy = newCanvas(16, 16);
  const g = context2d(copy);
  g.translate(16, 0);
  g.scale(-1, 1);
  g.drawImage(image, 0, 0);
  return copy;
}

function addSprite(name: SpriteName, palette: string, pixels: string) {
  const rows = pixels.split(' ');
  const normal = paintPixels(rows, (pixel: string) => PALETTES[palette][pixel]);
  const whitened = paintPixels(rows, () => '#fff');
  SPRITES[name] = {
    normal,
    flipped: flip(normal),
    whitened,
    whitenedFlipped: flip(whitened),
  };
}

for (const [name, [palette, pixels]] of Object.entries(PIXELS))
  addSprite(name as SpriteName, palette, pixels);
addSprite('slimeR', 'slimeR', PIXELS.slime[1]);
for (const person of PEOPLE) addSprite(person, person, PIXELS.npc[1]);

const BELL_CRACK = [
  [22, 6],
  [21, 7],
  [21, 8],
  [22, 9],
  [23, 10],
  [22, 11],
  [21, 12],
  [22, 13],
];

function paintBoss({ open = false, step = 0, white = false }) {
  const image = newCanvas(40, 36);
  const g = context2d(image);
  const put = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = white ? '#fff' : color;
    g.fillRect(x, y, w, h);
  };
  const oval = (x: number, y: number, radiusX: number, radiusY: number, color: string) => {
    for (let dy = -radiusY; dy <= radiusY; dy++) {
      const half = Math.round(radiusX * Math.sqrt(1 - (dy * dy) / (radiusY * radiusY + 0.6)));
      put(x - half, y + dy, half * 2, 1, color);
    }
  };
  for (const side of [-1, 1]) {
    paintLegs(put, side, step);
    paintClaw(put, oval, 20 + side * 15, open ? 29 : 22 + step);
  }
  paintBell(put, open ? 3 : 0);
  paintFace(put, oval, open);
  return image;
}

function paintLegs(put: Put, side: number, step: number) {
  for (let i = 0; i < 3; i++) {
    const x = 20 + side * (7 + i * 4);
    const lifted = (i + step) % 2;
    put(x - 1, 28, 3, 6 - lifted, INK);
    put(x, 28, 1, 5 - lifted, '#ea4b35');
  }
}

function paintClaw(put: Put, oval: Put, x: number, y: number) {
  oval(x, y, 5, 5, INK);
  oval(x, y, 4, 4, '#ea4b35');
  put(x - 1, y - 5, 2, 5, INK);
  put(x - 3, y - 2, 2, 1, '#ffb08c');
}

function paintBell(put: Put, top: number) {
  put(17, top, 6, 4, INK);
  put(18, top + 1, 4, 3, '#d0781c');
  for (let row = 0; row < 21; row++) {
    const half = Math.round(row < 9 ? 5 + Math.sqrt(row) * 2.4 : 12 + Math.max(0, row - 14) * 0.5);
    const y = top + 3 + row;
    put(20 - half - 1, y, half * 2 + 2, 1, INK);
    put(20 - half, y, half * 2, 1, '#eea82a');
    put(20 - half + 2, y, 3, 1, '#fff0a0');
    put(20 + half - 5, y, 5, 1, '#b8661c');
  }
  put(5, top + 24, 30, 1, INK);
  put(8, top + 16, 24, 1, '#b8661c');
  put(8, top + 18, 24, 1, '#b8661c');
  for (const [x, y] of BELL_CRACK) put(x, top + y, 1, 1, INK);
}

function paintFace(put: Put, oval: Put, dazed: boolean) {
  oval(20, 28, 9, 5, INK);
  oval(20, 28, 8, 4, '#ea4b35');
  for (const side of [-1, 1]) {
    const x = 20 + side * 4;
    put(x - 2, 23, 4, 6, INK);
    put(x - 1, 24, 2, 4, '#fff');
    if (dazed) put(x - 1, 25, 2, 1, INK);
    else put(x - (side > 0 ? 1 : 0), 25, 1, 2, INK);
  }
  put(17, 31, 6, 1, INK);
}

export const BOSS_SPRITES = {
  steps: [paintBoss({ step: 0 }), paintBoss({ step: 1 })],
  dazed: paintBoss({ open: true }),
  whitened: paintBoss({ open: true, white: true }),
};
