import type { Ware } from './shop.ts';
import type { SongName } from './songs.ts';
import type { SpriteName } from './sprites.ts';
import type { Foe, Person } from './types.ts';

export type Theme = 'over' | 'house' | 'cave' | 'hollow' | 'belfry';

export interface IslandMap {
  theme: Theme;
  song: SongName;
  name: string;
  dungeon?: true;
  w: number;
  h: number;
  rooms: Partial<Record<`${number},${number}`, string[]>>;
}

type Loot = [sprite: SpriteName, message: string, howToUse?: string];

const room = (s: string) => s.trim().split(/\s+/);

const ALL_MAPS = {
  over: {
    theme: 'over',
    song: 'over',
    name: 'Murrow Isle',
    w: 4,
    h: 4,
    rooms: {
      '0,0': room(`RRRRRRRRRR RTTTTTTTRR RT.*,*.TTR RT*WWW*..R RT,WWW,... RT*WWW*.TR RTT.*.TTTR RRRRRRRRRR`),
      '1,0': room(`RRRRRRRRRR RRRBRRRRRR R..:...S.R R.,:..b..R X..:::...R RR..::..RR RRR.::.RRR RRRR::RRRR`),
      '2,0': room(`RRRRRRRRRR RRRRWWRRRR R..WWWW..R R.,~~~~*.R R..~~~~..R RR.~~~~.RR RRRR~~RRRR RRRR~~RRRR`),
      '3,0': room(`RRRRRRRRRR RRRQQQQRRR R..QQDQ..R R.f.::.f.R ROOOOOOOOR R...::...R R.,.::.S.R RRRR::RRRR`),
      '0,1': room(`TTTRRRRRTT T.RRRDRR.T T.b.::...T T..S::..bT T.T.::.T.T T.T.::.T.T T.,.::.,.T TTTT::TTTT`),
      '1,1': room(`RRRR::RRRR R..R::R..R R..b::b..R T...:::::: T.,..::::: T.b.,::.,T T....::..T TTTT::TTTT`),
      '2,1': room(`RRRR~~RRRR R...~~~..R R.b.~~~.bR ::::~~~::: ::::~~~::: T.,.~~~.,T T.S.WWW..T TTTTWWTTTT`),
      '3,1': room(`RRRR::RRRR R..,::*..R RWWW==WWWR ::::::...R :::,::..SR T.b....b.T T..,.b...T TTTTTTTTTT`),
      '0,2': room(`TTTT..TTTT T..b..b..T T.TT..TT.T T.T....,.. T.b.T..... T.TTTTb..T T,....b.,T TTTTTTTTTT`),
      '1,2': room(`TTTTbbTTTT Trrr::rrrT Thdw::wdhT b.:::::::b b*rrr::.Sb T.wdh::*.T T.:::::.,T TTTT::TTTT`),
      '2,2': room(`TTTTWWTTTT T.,.WW.b,T T.bb..**.T ......**.. .,..,..... T.b..T..bT T..*..,..T TTTT..TTTT`),
      '3,2': room(`TTTTTTTWWW T..b.ssWWW T.,..s~~WW .....s~~~W ..b..s~~sW T.,.ss~~~W T..ssS~WWW TTPPPWWWWW`),
      '0,3': room(`TTTTTTTTTT T,..T..b.T T...b.sssP P.sss~~sss Psss~~~~ss PsP~~WW~~~ ~~~~WWWWWW WsssWWWWWW`),
      '1,3': room(`TTTT::TTTT T.,.::..,T Pss.::.ssP ssssssssss sssssssSss ~~ssPsss~~ WW~ssss~WW WWWWWWWWWW`),
      '2,3': room(`TTTT..TTTT T,..sssssP Pss~~~~ssP sss~~W~~~~ sss~RRR~~~ ~~~~RDR~~~ WW~~~~~~WW WWWWWWWWWW`),
      '3,3': room(`WWWWWWWWWW WWsLLLssWW W~sLLLs.sW ~~sLLLs,,W ~~sLdLs..W ~~ssssSs~W WW~~ss~~WW WWWWWWWWWW`),
    },
  },
  home: {
    theme: 'house',
    song: 'home',
    name: 'Home',
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(`########## #e.qq..tt# #e.......# #........# #..uuuu..# #..uuuu..# #........# ####EE####`),
    },
  },
  elder: {
    theme: 'house',
    song: 'home',
    name: 'Elder Odd',
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(`########## #qqq..qqq# #........# #........# #..uuuu..# #..uuuu..# #t......t# ####EE####`),
    },
  },
  shop: {
    theme: 'house',
    song: 'home',
    name: 'Shop',
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(`########## #qq....qq# #........# #tttttttt# #........# #..uuuu..# #........# ####EE####`),
    },
  },
  light: {
    theme: 'house',
    song: 'home',
    name: 'Lighthouse',
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(`########## #q......q# #........# #...uu...# #...uu...# #...uu...# #t......t# ####EE####`),
    },
  },
  grotto: {
    theme: 'cave',
    song: 'cave',
    name: 'Ebb Grotto',
    w: 1,
    h: 2,
    rooms: {
      '0,0': room(`########## #..n..n..# #........# #........# #..~~~~..# #..~~~~..# #........# ####..####`),
      '0,1': room(`####CC#### #........# #.n....n.# #........# #........# #.n....n.# #........# ####EE####`),
    },
  },
  roost: {
    theme: 'cave',
    song: 'cave',
    name: 'Gull Roost',
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(`########## #..n..n..# #........# #OOOOOOOO# #........# #........# #.n....n.# ####EE####`),
    },
  },
  hollow: {
    theme: 'hollow',
    song: 'dungeon',
    name: 'Mossy Hollow',
    dungeon: true,
    w: 3,
    h: 3,
    rooms: {
      '1,0': room(`########## #........# #........# #........C #........C #........# #........# ####CC####`),
      '2,0': room(`########## #.n..~~..# #....~~.n# .....~~..# .....~~..# #....~~.n# #.n..~~..# ##########`),
      '0,1': room(`########## #........# #.n....n.# #......... #......... #.n....n.# #........# ##########`),
      '1,1': room(`####KK#### #........# #.nn..nn.# K......... K......... #.nn..nn.# #........# ####..####`),
      '2,1': room(`########## #....#...# #..m.C...# .....C...# ..n..##### #....._..# #..n.....# ##########`),
      '1,2': room(`####..#### #........# #.n....n.# #........# #........# #.n....n.# #........# ####EE####`),
    },
  },
  belfry: {
    theme: 'belfry',
    song: 'dungeon',
    name: 'Drowned Belfry',
    dungeon: true,
    w: 3,
    h: 4,
    rooms: {
      '1,0': room(`########## #........# #........# #........# #........# #........# #........# ####CC####`),
      '0,1': room(`########## #..~..W..# #..~..W..# #..~..=... #..~..=... #..~..W..# #..~..W..# ##########`),
      '1,1': room(`####ZZ#### #........# #.n....n.# K........X K........X #.n....n.# #........# ####..####`),
      '2,1': room(`########## #.n....n.# #........# .........# .........# #........# #.n....n.# ##########`),
      '0,2': room(`########## #..O.O.O.# #..O.O.O.# #..O.O.O.. #..O.O.O.. #..O.O.O.# #..O.O.O.# ##########`),
      '1,2': room(`####KK#### #........# #.O....O.# .........# .........# #.O....O.# #........# ####..####`),
      '2,2': room(`########## #....C...# #.m..C...# #....##### #~~~~~~~~# #....._..# #........# ####..####`),
      '0,3': room(`########## #..W..~..# #..W..~..# #..=..~... #..W..~... #..W..~..# #..W..~..# ##########`),
      '1,3': room(`####KK#### #........# #.n....n.# .......... .......... #.n....n.# #........# ####EE####`),
      '2,3': room(`####CC#### #........# #.n....n.# .........# .........# #.n....n.# #........# ##########`),
    },
  },
} satisfies Record<string, IslandMap>;

export type MapId = keyof typeof ALL_MAPS;

export type DungeonId = {
  [M in MapId]: (typeof ALL_MAPS)[M] extends { dungeon: true } ? M : never;
}[MapId];

export const MAPS: Record<MapId, IslandMap> = ALL_MAPS;

export const isDungeon = (map: MapId): map is DungeonId => !!MAPS[map].dungeon;

export const DOORS: Record<string, MapId> = {
  '13,21': 'home',
  '12,18': 'elder',
  '17,18': 'shop',
  '34,28': 'light',
  '5,9': 'hollow',
  '25,29': 'grotto',
  '13,1': 'roost',
  '35,2': 'belfry',
};

export type Spawn =
  | [type: Foe['type'], tx: number, ty: number]
  | [type: 'npc', tx: number, ty: number, person: Person]
  | [type: 'good', tx: number, ty: number, ware: Ware]
  | [type: 'chest', tx: number, ty: number, find: Find, condition?: 'clear'];

export const SPAWN: Partial<Record<`${MapId}:${number},${number}`, Spawn[]>> = {
  'over:1,2': [
    ['npc', 6, 3, 'kid'],
    ['npc', 8, 6, 'fisher'],
  ],
  'over:1,3': [
    ['chest', 6, 5, 'sword'],
    ['crab', 2, 3],
    ['crab', 7, 2],
  ],
  'over:0,3': [
    ['chest', 2, 7, 'shells30'],
    ['crab', 3, 2],
    ['crab', 2, 4],
  ],
  'over:2,3': [
    ['slime', 6, 1],
    ['crab', 8, 2],
    ['crab', 7, 4],
  ],
  'over:3,3': [['crab', 7, 3]],
  'over:2,2': [
    ['slime', 3, 4],
    ['slime', 7, 3],
    ['slime', 2, 6],
    ['crab', 6, 6],
  ],
  'over:3,2': [
    ['crab', 3, 3],
    ['slime', 3, 5],
    ['chest', 8, 4, 'shells30'],
  ],
  'over:0,2': [
    ['slime', 7, 3],
    ['bat', 5, 2],
    ['chest', 1, 6, 'shells20'],
  ],
  'over:0,1': [
    ['slime', 1, 4],
    ['bat', 7, 2],
    ['slime', 7, 6],
  ],
  'over:1,1': [
    ['crab', 2, 3],
    ['slime', 7, 6],
    ['bat', 7, 4],
  ],
  'over:1,0': [
    ['crab', 6, 4],
    ['bat', 2, 3],
  ],
  'over:2,1': [
    ['crab', 1, 4],
    ['guard', 8, 4],
  ],
  'over:3,1': [
    ['guard', 3, 5],
    ['slime', 6, 6],
    ['crab', 7, 3],
  ],
  'over:3,0': [
    ['bat', 2, 6],
    ['bat', 7, 5],
  ],
  'over:0,0': [['npc', 7, 4, 'moth']],
  'over:2,0': [
    ['chest', 1, 2, 'shells50'],
    ['bat', 7, 3],
    ['bat', 3, 4],
  ],
  'home:0,0': [['npc', 7, 2, 'note']],
  'elder:0,0': [['npc', 4, 2, 'elder']],
  'shop:0,0': [
    ['npc', 5, 2, 'shop'],
    ['good', 2, 3, 'heart'],
    ['good', 7, 3, 'bomb'],
  ],
  'light:0,0': [
    ['npc', 4, 2, 'keeper'],
    ['good', 7, 3, 'vessel'],
  ],
  'grotto:0,1': [
    ['crab', 3, 3],
    ['crab', 6, 3],
    ['crab', 4, 1],
  ],
  'grotto:0,0': [['chest', 4, 3, 'bombs']],
  'roost:0,0': [
    ['chest', 4, 4, 'feather'],
    ['chest', 4, 1, 'shells50'],
    ['bat', 7, 4],
  ],
  'hollow:1,2': [
    ['slime', 3, 3],
    ['slime', 6, 3],
  ],
  'hollow:1,1': [
    ['bat', 2, 1],
    ['bat', 7, 6],
    ['chest', 3, 3, 'key', 'clear'],
  ],
  'hollow:2,1': [['chest', 7, 2, 'key']],
  'hollow:0,1': [
    ['slime', 3, 3],
    ['slime', 3, 5],
    ['bat', 5, 2],
    ['crab', 1, 4],
    ['chest', 4, 3, 'shells50', 'clear'],
  ],
  'hollow:1,0': [['mother', 4, 2]],
  'hollow:2,0': [
    ['chest', 3, 3, 'bell'],
    ['chest', 8, 3, 'vessel'],
  ],
  'belfry:1,3': [
    ['bat', 2, 1],
    ['bat', 7, 1],
  ],
  'belfry:0,3': [
    ['chest', 1, 3, 'key'],
    ['crab', 4, 2],
  ],
  'belfry:2,3': [
    ['guard', 6, 2],
    ['guard', 6, 5],
    ['crab', 4, 1],
  ],
  'belfry:2,2': [
    ['chest', 7, 2, 'key'],
    ['bat', 7, 6],
  ],
  'belfry:1,2': [
    ['guard', 4, 2],
    ['bat', 7, 1],
  ],
  'belfry:0,2': [
    ['chest', 1, 3, 'key'],
    ['bat', 4, 2],
    ['bat', 6, 5],
  ],
  'belfry:1,1': [
    ['guard', 3, 3],
    ['guard', 6, 3],
    ['bat', 5, 1],
  ],
  'belfry:0,1': [
    ['chest', 1, 3, 'bosskey'],
    ['crab', 4, 2],
    ['crab', 5, 5],
  ],
  'belfry:2,1': [['chest', 5, 3, 'sword2']],
  'belfry:1,0': [['boss', 4, 1]],
};

export const SIGNS: Record<string, string> = {
  '18,20': 'Murrow village. South: the beach. West: Deepwood. North: Ridge road. East: the meadow.',
  '17,28': 'Bathers beware! The tide has not turned in nine days. West: Heron cove. East: the flats.',
  '3,11': 'Mossy Hollow. Mind the slimes. They bite, in their way.',
  '17,2': 'Gull Roost. The door fell in. Anyone with a good loud puffer is welcome to knock.',
  '22,14': 'Ford. Cross at LOW tide only.',
  '38,12': 'Log bridge. Floats at HIGH tide only.',
  '37,6': 'The Belfry. The ground has given way! Turn back unless you can hop like a gull.',
  '35,22': 'Something glints out on the sandbar when the water is low...',
  '36,29': 'Murrow Light. Visitors welcome. Wipe your boots.',
};

const ALL_LOOT = {
  sword: [
    'sword',
    "You got your mother's sea sword!",
    'The hand can swing it now. Hold the button, then let go, to spin.',
  ],
  sword2: ['sword2', 'You got the Coral Edge! It cuts twice as deep.'],
  bell: [
    'bell',
    'You got the TIDEBELL!',
    'This button rings it. The sea will fall, or rise again. Try it now!',
  ],
  bombs: [
    'bomb',
    'You got a bag of puffers!',
    'This button sets one down. Then step well back! They open cracked walls.',
  ],
  feather: ['feather', 'You got the Gull Feather!', 'This button makes you hop over pits and low trouble.'],
  key: ['key', 'You got a small key. It opens one locked door here.'],
  bosskey: ['bosskey', 'You got the Belfry key! It opens the great red door.'],
  vessel: ['vessel', 'You got a heart vessel! Your life grows by one heart.'],
  shells20: ['shell', 'You found 20 shells!'],
  shells30: ['shell', 'You found 30 shells!'],
  shells50: ['shell', 'You found 50 shells!'],
} satisfies Record<string, Loot>;

export type Find = keyof typeof ALL_LOOT;

export const LOOT: Record<Find, Loot> = ALL_LOOT;
