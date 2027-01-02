export const INK = '#1b1233';

const PALETTES: Record<string, Record<string, string>> = {
  hero: { k: INK, y: '#ffd02e', o: '#e08a1c', s: '#ffd9b0', h: '#8a3b2a', r: '#e0402f' },
  slime: { k: INK, a: '#3fb6a8', b: '#d6fff0', w: '#fff' },
  crab: { k: INK, r: '#ea4b35', w: '#fff', o: '#ffa45c' },
  bat: { k: INK, p: '#7a56c8', y: '#ffe45c', w: '#fff' },
  guard: { k: INK, g: '#5f8fc4', l: '#cfe9ff', e: '#ff5a48' },
  listener: { k: INK, g: '#b9a6d8', p: '#f7a8c0', l: '#efe6ff' },
  pim: { k: INK, h: '#a8487c', s: '#ffd9b0', c: '#e8a03c', b: '#ffd9b0' },
  dumpling: { k: INK, h: '#f3f0ff', s: '#e8b088', c: '#d8e0f0', b: '#e8b088' },
  keeper: { k: INK, h: '#3c2c48', s: '#c98a5c', c: '#4f8a9c', b: '#c98a5c' },
  caster: { k: INK, h: '#9aa6d0', s: '#e8c0a0', c: '#6a4c44', b: '#d8e4f4' },
  elder: { k: INK, h: '#f3f0ff', s: '#ffd0a0', c: '#7848a8', b: '#f3f0ff' },
  kid: { k: INK, h: '#d8602c', s: '#ffd9b0', c: '#38a878', b: '#ffd9b0' },
  fisher: { k: INK, h: '#3a5ab0', s: '#c98a5c', c: '#e8e0d0', b: '#4a2e2a' },
  shop: { k: INK, h: '#4a2e5a', s: '#a86a48', c: '#f0a030', b: '#a86a48' },
  warden: {
    k: INK,
    h: '#28509c',
    s: '#ffd0a0',
    g: '#d8e4f4',
    c: '#6a7a4a',
    f: '#c06a8a',
    y: '#ffe45c',
    m: '#9aa6d0',
  },
  ma: {
    k: INK,
    g: '#c4c4d8',
    l: '#f3f0ff',
    s: '#e8b088',
    y: '#ffd02e',
    a: '#8a5638',
    o: '#c98a50',
    b: '#4a2e2a',
  },
  psst: { k: INK, r: '#c8503c', y: '#e8b040', t: '#3f8a8c', s: '#c98a5c' },
  heron: { k: INK, h: '#c8c8dc', s: '#e8b088', c: '#5a6a9c', b: '#e8b088' },
  ringer: { k: INK, h: '#f3f0ff', s: '#d8a078', c: '#8a4a3a', b: '#f3f0ff' },
  raker: { k: INK, h: '#c89c48', s: '#a86a48', c: '#6a8a5a', b: '#a86a48' },
  scarf: { k: INK, t: '#8a5638', l: '#f0bc80', r: '#ea4b35', d: '#a8283a' },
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
  listener: [
    'listener',
    'kkk..... kpgk.... kppgk... kpppgk.. .kppgkkk .kkpgggg ..kkgggg ..kggggl ..kgkkgg ..kggggg ..kggggk ...kgggg ...kglll ..kgglll ..kggkkk ..kkk...',
  ],
  listenerSide: [
    'listener',
    'kkk..........kkk kpgk........kgpk kppgk......kgppk kpppgk....kgpppk .kppgkkkkkkgppk. .kkpggggggggpkk. ..kkggggggggkk.. ..kgglllgggggk.. ..kkkggggkkggk.. ..kggggggggggk.. ..kggkkggggggk.. ...kggggggggk... ...kgllllgggk... ..kggllllllggk.. ..kggkkkkkkggk.. ..kkk......kkk..',
  ],
  warden: [
    'warden',
    '................ .....kkkk....... ....khhhhk...... ...khhhhhhk..... ..kkkkkkkkkk.... ...kskssksk..... ...kssssssk..... ..kggsggsggk.... .kcggggggggck... kccggggggggcckk. kcccggggggcckmmk ksccccggcccskyyk .kcccccccccckyyk .kccccccccckkmmk ..kkkk..kkkk.... .kfffk..kfffk...',
  ],
  ma: [
    'ma',
    '................ .....kkkkk...... ....kgllggk..... ...kgllgggggk... ...kgsssssggk... ...ksksssksgk... ...kssssssskgk.. ....kssssskkgk.. ..kkykkkkkykglk. .kyyyaaaaayyggk. .kyyaaaaaaaykgk. kssyaoooaaaysk.. .kkyaoooaaayk... ..kyaaaaaaayk... ..kkkkkkkkkkk... ...kbbk..kbbk...',
  ],
  scarf: [
    'scarf',
    '................ .....kkkk....... .....kllk....... ....kkttkkkk.... ....krrrrrrrkk.. ....kddrrrrrrrk. ....kkttkkkrrrrk .....kttk..kkrrk .....kttk....kdk .....kltk.....k. .....kttk....... .....kttk....... .....kltk....... .....kttk....... ....kkttkk...... ...kkkkkkkk.....',
  ],
  scarf2: [
    'scarf',
    '................ .....kkkk....... .....kllk....kk. ....kkttkkkkkrrk ....krrrrrrrrrrk ....kddrrrrrrdk. ....kkttkkkkkk.. .....kttk....... .....kttk....... .....kltk....... .....kttk....... .....kttk....... .....kltk....... .....kttk....... ....kkttkk...... ...kkkkkkkk.....',
  ],
  npc: [
    'kid',
    '.....kkk ...kkhhh ..khhhhh ..khhhhh ..khhsss ..khssss ..khskss ..kkskss ...kssss ...kkbbb ..kccbbb .kccccbb .kskcccc ..kkcccc ...kcccc ...kkkkk',
  ],
  psst: [
    'psst',
    '........ .....kkk ...kkrrr ..krrrrr ..kyyyyy ..krskss ..krskss ..kttttt .kktyyyy .krrrttt .kyyyrrr kskrtttt kkkrrtty .kyyrrtt ..kkkkkk ...kk...',
  ],
  pie: [
    'item',
    '........ ........ ........ ........ ......k. .....k.. ....kkkk ..kkyyyy .kyyoyyo kyyyyyyy kkkkkkkk .kbbbbbb .kbwbbwb ..kbbbbb ...kkkkk ........',
  ],
  cushion: [
    'item',
    '........ ........ ........ kk...... kykkkkkk .krrrrrr .krrwrrr .krwrrrr .krrrrry .krrrrrr .krrrrrr .krrrrrr kykkkkkk kk...... ........ ........',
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

const PEOPLE = [
  'elder',
  'kid',
  'fisher',
  'shop',
  'pim',
  'dumpling',
  'keeper',
  'caster',
  'heron',
  'ringer',
  'raker',
] as const;

export type SpriteName = keyof typeof PIXELS | (typeof PEOPLE)[number];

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
for (const person of PEOPLE) addSprite(person, person, PIXELS.npc[1]);
