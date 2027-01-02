import type { Ware } from './shop.ts';
import type { SongName } from './songs.ts';
import type { SpriteName } from './sprites.ts';
import type { Direction, Foe, Person, Rect, Text } from './types.ts';

export type Theme =
  'over' | 'wall' | 'moor' | 'seabed' | 'town' | 'house' | 'hush' | 'cave' | 'hollow' | 'belfry' | 'sluice';

export interface IslandMap {
  theme: Theme;
  song: SongName;
  name: string;
  dungeon?: true;
  w: number;
  h: number;
  // Fields that make up one scrolling room.
  joined?: Rect[];
  // Fields that are painted unlike the rest of the map.
  themes?: Partial<Record<`${number},${number}`, Theme>>;
  rooms: Partial<Record<`${number},${number}`, string[]>>;
}

type Loot = [sprite: SpriteName, message: string, howToUse?: string];

const room = (s: string) => s.trim().split(/\s+/);

const ALL_MAPS = {
  north: {
    theme: 'over',
    song: 'over',
    name: 'Murrow Isle',
    w: 1,
    h: 2,
    rooms: {
      '0,0': room(
        `TTTTTTTTTTTT T.rrr..rrr.T T.hdw::wdh.T T..:.::.:..T T.*::::::*.T T...:::...ST TTb.:::..TTT T,...::..*.T T.b..::..,.T TTTTT::TTTTT`,
      ),
      '0,1': room(
        `TTTTT::TTTTT T,.b.::.b.,T P..ss::ss..P PssssssssssP PssssssssssP Ps~ssssss~sP P~~sssssss~P WW~sss:ss~WW WWWWs::~WWWW WWWWW::WWWWW`,
      ),
    },
  },
  causeway: {
    theme: 'over',
    song: 'cave',
    name: 'The Causeway',
    w: 1,
    h: 4,
    joined: [[0, 0, 1, 4]],
    rooms: {
      '0,0': room(
        `WWWWi::iWWWW WWWWW::WWWWW WWW~s::s~WWW WW~ss::ss~WW WWi~s::s~iWW WWW~~::~~WWW WWWWs::sWWWW WWWWi::WWWWW WWWW:::WWWWW WWW:::WWWWWW`,
      ),
      '0,1': room(
        `WWi::sssWWWW WW~::s~ssWWW WW~::ss~siWW WWW::sss~WWW WWWi:::WWWWW WWWWW:::WWWW WWWWWW:::WWW WWWWWWW::iWW WWWW~ss::WWW WWW~sRs::WWW`,
      ),
      '0,2': room(
        `WWW~sss::iWW WWWW~ss::WWW WWWWW:::WWWW WWWW:::iWWWW WWW:::WWWWWW WWi::WWWWWWW WWW::ss~WWWW WWW::sss~WWW WWi::sRs~WWW WWW:::s~WWWW`,
      ),
      '0,3': room(
        `WWWW:::WWWWW WWWWi:::WWWW WWWWW::sWWWW WWW~s::s~WWW WWi~s::s~iWW WWWW~::~WWWW WWWWW::WWWWW WWWWi::iWWWW QQQQQ::QQQQQ QQQQQ::QQQQQ`,
      ),
    },
  },
  south: {
    theme: 'over',
    song: 'hush',
    name: 'Hush',
    w: 5,
    h: 5,
    joined: [[3, 2, 2, 3]],
    themes: {
      '0,0': 'wall',
      '1,0': 'wall',
      '2,0': 'wall',
      '3,0': 'wall',
      '4,0': 'wall',
      '0,2': 'moor',
      '1,2': 'moor',
      '0,3': 'moor',
      '1,3': 'moor',
      '2,3': 'moor',
      '0,4': 'moor',
      '1,4': 'moor',
      '2,4': 'moor',
      '3,2': 'seabed',
      '4,2': 'seabed',
      '3,3': 'seabed',
      '4,3': 'seabed',
      '3,4': 'seabed',
      '4,4': 'seabed',
      '0,1': 'town',
      '1,1': 'town',
      '2,1': 'town',
      '3,1': 'town',
      '2,2': 'town',
    },
    rooms: {
      '0,0': room(
        `RRRRRRRRRRRR R..~~~~~..WW R.~~WW~~~.WW R.~WWWW~~.sW R.~WWWW~~sss R.~~WW~~~sss R.,~~~~~..,R R.b.,..b...R R..,....,..R RRRRRRRRRRRR`,
      ),
      '1,0': room(
        `QQQQQQQQQQQQ QQQQQQQQQQQQ R...,..,..*R R.*..T...b.R ssss.,....,R ssss::::...R R.b.T.::.T.R R...,.::.*.R R.T..b::...R QQQQQbbQQQQQ`,
      ),
      '3,0': room(
        `QQQQQQQQQQQQ QQQQQDDQQQQQ R.f..::..f.R R....::....R R.n..::..n.. R.n..::..n.. R....::....R R.*..::..*.R R....::....R QQQQQbbQQQQQ`,
      ),
      '4,0': room(
        `WWWWWWWWWWWW WWWWWWWWWWWW RssssWWWWWWW RsssssWWWWWW ..sssi~~~WWW ..ss~~~~~~WW R.ss~~~~~iWW R.sssi~~~~WW R..ss~~~~~WW RRRRR~~RRRRR`,
      ),
      '4,1': room(
        `RRRRR~~RRRRR R.ss~~~~s..R R.sss~~ss.,R R..ss~~ss..R b...s::s...R b...s::sR..R R.,..::..,.R R.b..::..b.R R....~~....R RRRRR~~RRRRR`,
      ),
      '0,2': room(
        `RRRRRRRRRRRR R,..~~~..,.R R.T.~~~.T..R R...~~.....R R.~~~~.,.... R.~~~.b..... R.T~~...T..R R..~~~~....R R.,.~~~~.,.R RRRRR~~RRRRR`,
      ),
      '1,2': room(
        `QQQQQbbQQQQQ R....::....R R.T..::.T..R R...,::....R .....:::...b .....:::...b R.*..::...,R R.T..::.T..R R....::....R RRRRR::RRRRR`,
      ),
      '3,2': room(
        `QQQQQbbQQQQQ Rss.s::sss~~ Rsss.::ss~~~ Rssss:sss~~~ b:::::ss~~~W b:::ssss~~~W Rsss~~~~~~~~ Rss~~~~~~~~~ Rss~~R~~~~~~ Rss~~~~~~i~~`,
      ),
      '4,2': room(
        `RRRRR~~RRRRR ~~~~~~~~~~WW ~~~~~~R~~~WW WWW~~~~~~~WW WWWW~~~~~~WW WWW~~i~~~~~W WW~~~~~~~~~W ~~~~~~sss~~W ~~~~~ssss~~W ~~~~~~ss~~~W`,
      ),
      '0,3': room(
        `RRRRR~~RRRRR R...~~~~...R R.n.~~~~.n.R R..~~WW~~..R R..~WWWW~... R..~WWWW~... R..~~WW~~..R R.n.~~~~.n.R R.,......,.R RRRRRRRRRRRR`,
      ),
      '1,3': room(
        `RRRRR::RRRRR R..:::::::.R R.:QQQQQQ:.R R.:QQQQQQ:.R ..:QQDDQQ:.. ..::.::.::.. R.b.f::f.b.R R.T..::..T.R R...,::..,.R RRRRR::RRRRR`,
      ),
      '2,3': room(
        `RRRRRbbRRRRR R,...::...,R R.T..::..T.R R..*.::....R ....::::.... ....::::.... R.b..::..*.R R.T..::..T.R R,...::...,R RRRRR::RRRRR`,
      ),
      '3,3': room(
        `Rsss~~~~~~~~ Rss~~~~~~~~~ Rss~~~~~kkkk Rsss~~~kkkkk ..ss~~~kkkkk ..sss~~kkkkk Rsss~~~~kkkD Rss~~~~~~~ss Rss~~i~~~~ss Rss~~~~~~~~~`,
      ),
      '4,3': room(
        `~~~~~~~~~~WW ~~~~~~~~~~WW kkkk~~~~~~WW kkkkk~~~~~~W kkkkkk~~~~~W kkkkkk~~~~~W kkkkk~~~~~WW s~~~~~~~~~WW ~~~~~~R~~~~W ~~~~~~~~~~~W`,
      ),
      '0,4': room(
        `RRRRRRRRRRRR R..........R R.OOO..OOO.R R.O......O.R R.O.b..b.... R.O.b..b.... R.O......O.R R.OOOOOOOO.R R..........R RRRRRRRRRRRR`,
      ),
      '1,4': room(
        `RRRRR::RRRRR R.T..::..T.R R..,.bb.,..R R...bb.b...R ....b....... ......b..... R..b....b..R R.T..,...T.R R,.......,.R RRRRRRRRRRRR`,
      ),
      '2,4': room(
        `RRRRR::RRRRR R.b..::..b.R R....::..,.R R.T..::....R .....::::::: .....::::::: R.,..*....,R R.T......T.R R...b......R RRRRRRRRRRRR`,
      ),
      '3,4': room(
        `Rsss~~~~~~~~ Rss~~~WW~~~~ Rss~~WWWW~~~ Rsss~~WW~~~~ ::::s~~~~~~~ ::::ss~~~~~i Rsss~~~~~~~~ Rsssss~~~~R~ RssssssPssss RRRRRRRRRRRR`,
      ),
      '4,4': room(
        `~~~~WWW~~~~W ~~~WWWWW~~~W R~~~WWW~~~WW ~~~~~~~~~~WW ~~~~~~ss~~WW ~~~~~sss~~~W ~~~~~~s~~~~W ~~~~~~~~~WWW ~~~~~WWWWWWW RRRRRRRRRRRR`,
      ),
      '2,0': room(
        `QQQQQggQQQQQ QQQQQ::QQQQQ R...,::....R R.,..::..,.R R..b.::.*..R R.*..::....R R...S::....R R,...::...,R R....::....R RRRRR::RRRRR`,
      ),
      '2,1': room(
        `QQQQQ::QQQQQ Qrrr.::.rrrQ Qhdw.::.wdhQ Q.:.f::f.:.Q :::::::::::: :::::::::::: Q...::::...Q Q.n.f::f.n.Q Q.*..::..*.Q QQQQQ::QQQQQ`,
      ),
      '1,1': room(
        `QQQQQbbQQQQQ Q...Q.:.rrrQ Q...Q.:.wdhQ Q...Q.:..:.Q ::::.::::::: ::::Q:OO:::: Q...Q.OO...Q Q...Q......Q Q.*.Q...*..Q QQQQQbbQQQQQ`,
      ),
      '0,1': room(
        `RRRRRRRRRRRR RRDRRRRRRRRR R.:.RRWWRRRR R.:QRR~~RR.R R....~~~~::: R.,Q.~~~~::: RRRRR~~~~..R RRRRRW~~W..R RRRRRWWWWRRR RRRRRRRRRRRR`,
      ),
      '3,1': room(
        `QQQQQbbQQQQQ Qrrr.::.rrrQ Qhdw.::.wdhQ Q.:..::..:.Q :::::::::::b :::::::::::b QQoQQ::QQ.QQ Q...Q::....Q Q.,.Q::.*..Q QQQQQbbQQQQQ`,
      ),
      '2,2': room(
        `QQQQQ::QQQQQ Q....::....Q Q.QQQooQQQ.Q Q.Q......Q.Q b.Q.O..O.Q.b b.o.O..O.o.b Q.Q......Q.Q Q.QQQooQQQ.Q Q,...::...,Q QQQQQbbQQQQQ`,
      ),
    },
  },
  home: {
    theme: 'house',
    song: 'home',
    name: 'Home',
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(
        `############ #e..qq...tt# #e.........# #..........# #...uuuu...# #...uuuu...# #...uuuu...# #..........# #..........# #####EE#####`,
      ),
    },
  },
  elder: {
    theme: 'house',
    song: 'home',
    name: 'Elder Odd',
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(
        `############ #qqq....qqq# #..........# #..........# #...uuuu...# #...uuuu...# #..........# #..........# #t........t# #####EE#####`,
      ),
    },
  },
  warden: {
    theme: 'hush',
    song: 'hush',
    name: "The Warden's House",
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(
        `############ #qq.......e# #.........e# #n.........# #...uuuu...# #...uuuu...# #.tt.......# #..........# #n........n# #####EE#####`,
      ),
    },
  },
  inn: {
    theme: 'hush',
    song: 'hush',
    name: 'The Hushed Kettle',
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(
        `############ #qqqq.....e# #.......n.e# #tttt......# #..........# #.....uu...# #.tt..uu.tt# #..........# #n.........# #####EE#####`,
      ),
    },
  },
  ropery: {
    theme: 'hush',
    song: 'hush',
    name: 'The Ropery',
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(
        `############ #nn.n..n.nn# #..........# #q........q# #q..uuuu..q# #q..uuuu..q# #..........# #.tt....n..# #.......nn.# #####EE#####`,
      ),
    },
  },
  smithy: {
    theme: 'house',
    song: 'home',
    name: "Ma's Smithy",
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(
        `############ #qq....FF..# #..........# #..........# #.......a..# #.tt.......# #..........# #........n.# #..........# #####EE#####`,
      ),
    },
  },
  stall: {
    theme: 'house',
    song: 'hush',
    name: "Psst's Stall",
    w: 1,
    h: 1,
    rooms: {
      '0,0': room(
        `############ #qq......qq# #..........# #.tttttttt.# #..........# #...uuuu...# #...uuuu...# #..........# #n........n# #####EE#####`,
      ),
    },
  },
  // One room to each field, built from the tables in puzzles.ts.
  sluice: {
    theme: 'sluice',
    song: 'sluice',
    name: 'The Sluiceworks',
    dungeon: true,
    w: 12,
    h: 1,
    rooms: {},
  },
} satisfies Record<string, IslandMap>;

export type MapId = keyof typeof ALL_MAPS;

export type DungeonId = {
  [M in MapId]: (typeof ALL_MAPS)[M] extends { dungeon: true } ? M : never;
}[MapId];

export const MAPS: Record<MapId, IslandMap> = ALL_MAPS;

export const isDungeon = (map: MapId): map is DungeonId => !!MAPS[map].dungeon;

export const isOutdoor = (map: MapId) => MAPS[map].theme === 'over';

export const DOORS: Record<string, MapId> = {
  'north:3,2': 'elder',
  'north:8,2': 'home',
  'south:26,12': 'warden',
  'south:33,12': 'inn',
  'south:21,12': 'ropery',
  'south:2,11': 'sluice',
  'south:45,12': 'smithy',
  'south:38,12': 'stall',
};

// Doors that the story shuts for good, or only opens later. Their sign says why.
export const SHUT: Record<string, (flags: Record<string, number>) => boolean> = {
  'south:2,11': flags => !!flags.gnawer,
  'south:45,12': flags => !flags.ma,
  'south:38,12': flags => !flags.ma,
};

type Exit = [map: MapId, rx: number, ry: number, x: number, y: number, dir: Direction];

// Ways off the edge of a map, by the field that is left.
export const EXITS: Partial<Record<`${MapId}:${number},${number}`, Partial<Record<Direction, Exit>>>> = {
  'north:0,1': { D: ['causeway', 0, 0, 88, 0, 'D'] },
  'causeway:0,3': { D: ['south', 2, 0, 88, 16, 'D'] },
};

export type Spawn =
  | [type: Foe['type'] | 'hermit', tx: number, ty: number]
  | [type: 'npc', tx: number, ty: number, person: Person]
  // A crab with something of Wren's on its back.
  | [type: 'purse', tx: number, ty: number]
  | [type: 'good', tx: number, ty: number, ware: Ware]
  | [type: 'chest', tx: number, ty: number, find: Find, condition?: 'clear'];

export const SPAWN: Partial<Record<`${MapId}:${number},${number}`, Spawn[]>> = {
  'north:0,0': [
    ['npc', 8, 7, 'kid'],
    ['npc', 3, 5, 'fisher'],
  ],
  'north:0,1': [
    ['npc', 4, 8, 'scarf'],
    ['crab', 2, 4],
    ['crab', 9, 4],
  ],
  'causeway:0,0': [
    ['crab', 6, 11],
    ['crab', 6, 20],
    ['crab', 6, 27],
  ],
  'south:2,0': [['npc', 8, 5, 'warden']],
  'south:0,0': [
    ['hermit', 2, 7],
    ['hermit', 8, 8],
    ['crab', 9, 2],
    ['chest', 1, 1, 'shells30'],
  ],
  'south:1,0': [
    ['crab', 5, 4],
    ['crab', 8, 3],
  ],
  'south:3,0': [
    ['bat', 3, 4],
    ['bat', 7, 5],
    ['bat', 8, 7],
  ],
  'south:4,0': [
    ['crab', 3, 2],
    ['crab', 4, 4],
    ['crab', 3, 7],
    ['chest', 1, 3, 'shells20'],
  ],
  'south:4,1': [
    ['purse', 7, 4],
    ['hermit', 9, 3],
    ['hermit', 10, 7],
    ['crab', 3, 2],
    ['npc', 9, 2, 'heron'],
  ],
  'south:0,2': [
    ['slime', 3, 3],
    ['slime', 7, 6],
    ['slime', 9, 8],
  ],
  'south:1,2': [
    ['slime', 3, 3],
    ['slime', 8, 6],
    ['npc', 10, 1, 'ringer'],
  ],
  'south:0,3': [
    ['bat', 2, 3],
    ['bat', 9, 1],
    ['listener', 4, 8],
    ['listener', 8, 8],
    ['chest', 1, 8, 'shells30'],
  ],
  'south:1,3': [
    ['slime', 2, 1],
    ['slime', 9, 1],
    ['slime', 3, 7],
  ],
  'south:2,3': [
    ['slime', 3, 3],
    ['slime', 8, 6],
    ['npc', 1, 1, 'raker'],
  ],
  'south:0,4': [
    ['guard', 4, 6],
    ['guard', 7, 6],
    ['chest', 5, 3, 'vessel', 'clear'],
  ],
  'south:1,4': [
    ['slime', 2, 8],
    ['slime', 5, 4],
    ['slime', 8, 7],
  ],
  'south:2,4': [
    ['guard', 3, 7],
    ['guard', 8, 7],
    ['chest', 5, 8, 'shells20'],
  ],
  // The sea floor, one room of 2 x 3 fields.
  'south:3,2': [
    ['crab', 6, 5],
    ['crab', 2, 7],
    ['crab', 18, 7],
    ['crab', 19, 9],
    ['crab', 3, 13],
    ['crab', 2, 18],
    ['crab', 20, 14],
    ['crab', 17, 19],
    ['crab', 3, 27],
    ['crab', 8, 28],
    ['crab', 19, 24],
    ['crab', 17, 25],
    ['chest', 19, 8, 'shells50'],
    ['chest', 18, 25, 'shells50'],
  ],
  'stall:0,0': [
    ['npc', 5, 2, 'psst'],
    ['good', 3, 3, 'pie'],
    ['good', 6, 3, 'vessel'],
    ['good', 8, 3, 'cushion'],
  ],
  'home:0,0': [['npc', 8, 2, 'note']],
  'elder:0,0': [['npc', 5, 2, 'elder']],
  'south:2,1': [
    ['npc', 3, 6, 'pim'],
    ['npc', 8, 6, 'dumpling'],
  ],
  'south:1,1': [['listener', 4, 4]],
  'south:0,1': [
    ['listener', 3, 4],
    ['chest', 9, 7, 'shells20'],
    ['npc', 2, 3, 'ma'],
  ],
  'south:3,1': [
    ['npc', 3, 2, 'gull'],
    ['listener', 8, 7],
    ['chest', 2, 8, 'shells20'],
  ],
  'south:2,2': [
    ['listener', 4, 3],
    ['listener', 7, 6],
    ['chest', 5, 5, 'shells50'],
  ],
  'warden:0,0': [['npc', 5, 2, 'warden']],
  'inn:0,0': [['npc', 2, 2, 'keeper']],
  'ropery:0,0': [['npc', 5, 2, 'caster']],
  'smithy:0,0': [['npc', 5, 3, 'ma']],
};

const SEALED =
  'A great door in the sea wall, sealed. Warm air comes from the gap. It goes. It comes. Like breath.';

// Texts of signs, and of doors that are shut or lead nowhere yet.
export const SIGNS: Record<string, Text> = {
  'south:41,1': SEALED,
  'south:42,1': SEALED,
  'south:17,34': 'The foundry door is cold, and shut. There is a keyhole. No key. Yet.',
  'south:18,34': 'The foundry door is cold, and shut. There is a keyhole. No key. Yet.',
  'south:47,36': [
    'The wreck has a door. It is nailed shut, for now. This is where the story stops in this version.',
    'Unfinished: the wreck comes next.',
  ],
  'south:38,12': 'The shop is shut. A card in the window says: "Later."',
  'south:45,12': 'No hammering. Somebody is expected.',
  'south:2,11': 'Mended. Mostly.',
  'north:10,5': 'Murrow village. South: the beach. Below, in fresh chalk: "AND A ROAD!"',
  'south:28,6': 'Welcome to Hush. Please keep your voice down.',
};

const ALL_LOOT = {
  sword: [
    'sword',
    "You got your mother's sea sword!",
    'The hand can swing it now. Hold the button, then let go, to spin. The spin sends shots back.',
  ],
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
  bosskey: ['bosskey', 'You got the great key! It opens the great red door.'],
  vessel: ['vessel', 'You got a heart vessel! Your life grows by one heart.'],
  shells20: ['shell', 'You found 20 shells!'],
  shells30: ['shell', 'You found 30 shells!'],
  shells50: ['shell', 'You found 50 shells!'],
} satisfies Record<string, Loot>;

export type Find = keyof typeof ALL_LOOT;

export const LOOT: Record<Find, Loot> = ALL_LOOT;
