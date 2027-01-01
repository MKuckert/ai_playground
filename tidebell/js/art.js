// Pixel art. Every sprite is text: one character per pixel, coloured by a small palette.
// Rows of 8 characters are mirrored to 16.
const INK = '#1b1233';
const PAL = {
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
  item: { k: INK, r: '#ef3b4a', w: '#fff', y: '#ffd02e', o: '#d0781c', b: '#5aa8f0', g: '#5fd08a', p: '#f7a8c0', s: '#d8e4f4' }
};
const ART = {
  heroD: ['hero', '.....kkk ...kkyyy ..kyyyyy ..kyyooo .kyyohhh .kyohsss .kyoskss .kyoskss ..kyssss ...koyyy ..kyyyyk .kskyyyy .kkkyyyy ...kyyyyyyyyk... ....krrkkrrk.... .....kk..kk.....'],
  heroD2: ['hero', '.....kkk ...kkyyy ..kyyyyy ..kyyooo .kyyohhh .kyohsss .kyoskss .kyoskss ..kyssss ...koyyy ..kyyyyk .kskyyyy .kkkyyyy ...kyyyyyyyyk... ....krrkkkk..... ....krrk........'],
  heroU: ['hero', '.....kkk ...kkyyy ..kyyyyy ..kyyyyy .kyyyyyy .kyyyyyy .kyyyyyo .kyyyyoo ..kyyyyo ...koooo ..kyyyyy .kskyyyy .kkkyyyy ...kyyyyyyyyk... ....krrkkrrk.... .....kk..kk.....'],
  heroU2: ['hero', '.....kkk ...kkyyy ..kyyyyy ..kyyyyy .kyyyyyy .kyyyyyy .kyyyyyo .kyyyyoo ..kyyyyo ...koooo ..kyyyyy .kskyyyy .kkkyyyy ...kyyyyyyyyk... ....krrkkkk..... ....krrk........'],
  heroR: ['hero', '....kkkkkk...... ...kyyyyyykk.... ..kyyyyyyyyyk... ..kyyyyyyooook.. .kyyyyyyohhhk... .kyyyyyohhsssk.. .kyyyyyohssksk.. .kyyyyyohssksk.. ..kyyyyyossssk.. ...kkyyyooook... ....kyyyyyyk.... ....kyykssyk.... ....kyykkkyk.... ....kyyyyyyk.... ....krrrkrrk.... .....kkk.kk.....'],
  heroR2: ['hero', '....kkkkkk...... ...kyyyyyykk.... ..kyyyyyyyyyk... ..kyyyyyyooook.. .kyyyyyyohhhk... .kyyyyyohhsssk.. .kyyyyyohssksk.. .kyyyyyohssksk.. ..kyyyyyossssk.. ...kkyyyooook... ....kyyyyyyk.... ....kyyyksskk... ....kyyykkkk.... ....kyyyyyyk.... ...krrkkkrrk.... ...kkk...kkk....'],
  heroG: ['hero', '.....kkk kkkkkyyy kskyyyyy kskyyooo kykyohhh kykohsss kykoskss kyyoskss .kkyssss ..kkoyyy ...kyyyy ...kyyyy ...kyyyy ...kyyyyyyyyk... ....krrkkrrk.... .....kk..kk.....'],
  slime: ['slime', '........ ........ ........ ........ ......kk ....kkaa ...kaaaa ..kabbaa ..kabaaa .kaaawka .kaaakka .kaaakka .kaaaaaa .kaaaakk ..kaaaaa ...kkkkk'],
  crab: ['crab', '........ .kk..... krrk.... krwrk... krrk.kk. .krkkwwk .kkrkwkk ..kkrkkk ...krooo ..kroror ..krrrrr ..krrrkk .kkkrrrr kr.kkkkk k.kr..kr ..k...k.'],
  crab2: ['crab', '.kk..... krrk.... krwrk... krrk.... .krk.kk. .kkrkwwk ..krkwkk ..kkrkkk ...krooo ..kroror ..krrrrr ..krrrkk ..kkrrrr .krkkkkk .k.kr.kr ....k..k'],
  bat: ['bat', '........ ........ kk...... kpk..... kppk.k.. kpppkpk. kppppkpp .kpppkyk .kkppppp ..kkkpwp ....kkpp ......kk ........ ........ ........ ........'],
  bat2: ['bat', '........ ........ ........ ........ .....k.. ....kpk. ..kkkppp .kpppkyk kppppppp kpppkpwp kpkpkkpp kk.kk.kk k....... ........ ........ ........'],
  guard: ['guard', '....kkkk ...kggll ..kgggll ..kggggg ..kgkkkk ..kgkekk ..kgkkkk .kkkgggg klgkkkkk kggkglgg kggkgggg .kkkkkkk ...kgggg ...kggkk ..kgggk. ..kkkkk.'],
  npc: ['kid', '.....kkk ...kkhhh ..khhhhh ..khhhhh ..khhsss ..khssss ..khskss ..kkskss ...kssss ...kkbbb ..kccbbb .kccccbb .kskcccc ..kkcccc ...kcccc ...kkkkk'],
  moth: ['item', '........ ........ ..kk..k. .kwwk..k kwwpwkk. kwpppwkw kwwpwwkw .kwwwwkw ..kkkwkb ..kwwwkb ..kwpwkb ...kkk.k ........ ........ ........ ........'],
  tree: ['tree', '.....ddd ...ddmll ..dmmlll .dmmmlml .dmmmmmm dmmlmmmm dmllmmml dmmmmmll dmmmmmmm dddmmdmm .dmdddmd .ddmmmdd ..dddddk .....ktt ....kttt ....kkkk'],
  palm: ['palm', '........ ...ddd.. ..dmmldd .dmddmml dmd.ddml dd.dmmmm d.dmmddm ..dmd.kd ..dd..kt ......kt ......kt ......ko ......kt .....kkt .....kto .....kkk'],
  bush: ['tree', '........ ....ddd. ..ddmlld .dmllmmd .dmmmddm dmlmdmll dmmmdmmm ddmdmmdd dmddmmdm dmllddml dmmmmdmm .dmmmddm .dddmmmd ...ddddd ........ ........'],
  // items
  hand: ['hero', '................ ......kk.kk..... ...kkksskssk.... ..ksskssksskkk.. ..ksskssksskssk. ..ksskssksskssk. ..ksskssksskssk. ..ksssssssssssk. kkksssssssssssk. ksssssssssssssk. .kssssssssssssk. ..ksssssssssssk. ...ksssssssssk.. ....kssssssssk.. ....kyyyyyyyyk.. ....kkkkkkkkkk..'],
  heart: ['item', '........ ........ ........ ........ ...kk.k. ..krrkrk ..krwrrr ..krrrrr ..krrrrr ...krrrr ....krrr .....krr ......kr .......k ........ ........'],
  vessel: ['item', '........ ..kkk... .krrrkk. krwwrrrk krwrrrrr krrrrrrr krrrrrrr krrrrrrr .krrrrrr .krrrrrr ..krrrrr ...krrrr ....krrr .....krr ......kr .......k'],
  shell: ['item', '........ ........ ........ ........ .....kkk ....kpwp ...kpwpp ..kpwppw ..kwppwp ..kppwpp ...kwppw ....kwpp .....kkk .....kpp .....kkk ........'],
  key: ['item', '........ .....kkkkk...... ....kyyyyyk..... ....kykkkyk..... ....kyk.kyk..... ....kykkkyk..... ....kyyyyyk..... .....kkykk...... ......kyk....... ......kyk....... ......kyykk..... ......kyyyk..... ......kykk...... ......kyyk...... ......kkkk...... ................'],
  bosskey: ['item', '..kk...kk...kk.. ..kyk.kyyk.kyk.. ..kyykyyyykyyk.. ..kyyyyrryyyyk.. ..kyyyrwwryyyk.. ...kyyyrryyyk... ....kkyyyykk.... ......kyyk...... ......kyyk...... ......kyyk...... ......kyyykk.... ......kyyyyk.... ......kyykk..... ......kyyyyk.... ......kkkkkk.... ................'],
  bell: ['item', '......kk .....kyo .....kkk .....kyy ....kywy ...kywyy ...kwyyy ...kwyyo ...kyyyo ..kywyyo ..kwyyyo .kyyyyoo .kkkkkkk .....kko ......kk ........'],
  bomb: ['item', '........ ........ ...k..k. ...yk.yk ..k.kkkk .yk.oyyy ..kkyyyy ..kyykyy .k.yykyy yk.yyyyy .kkwwyyk ..kwwwww .yk.kwww ..k.kkkk ....yk.y ....k..k'],
  feather: ['item', '...........kkk.. .........kkwwk.. ........kwwswk.. .......kwwswwk.. ......kwwwswk... .....kwwwswwk... .....kwwswwk.... ....kwwwswwk.... ....kwwswwk..... ....kwswwwk..... ....kwswwk...... ....kswwk....... ...kskkk........ ..ksk........... ..kk............ ................'],
  sword: ['item', '.............kk. ............kwwk ...........kwswk ..........kwswk. .........kwswk.. ........kwswk... .......kwswk.... ......kwswk..... ..kk.kwswk...... ..kykwswk....... ..kyyksk........ ...kyyk......... ..kbkyyk........ .kbk.kkk........ kbk............. kk..............'],
  sword2: ['item', '.............kk. ............kwwk ...........kwpwk ..........kwprk. .........kwprk.. ........kwprk... .......kwprk.... ......kwprk..... ..kk.kwprk...... ..kykwprk....... ..kyykrk........ ...kyyk......... ..kbkyyk........ .kbk.kkk........ kbk............. kk..............'],
  chest: ['tree2', '........ ........ ..kkkkkk .ktttttt kttttttt ktloottt kttttttt kooooooo kkkkkkkk koookkyy kttokkyy kttttkkk kttttttt kttttttt koooooook kkkkkkkk'],
  chestO: ['tree2', '........ ..kkkkkk .kdddddd kddddddd kddddddd kddddddd kooooooo kkkkkkkk kdddddddd kddddddd koookkkk kttttttt kttttttt kttttttt koooooook kkkkkkkk'],
  block: ['stone', 'kkkkkkkk klllllll klmmmmmm klmdddddd klmdmmmm klmdmlll klmdmlmm klmdmlmd klmdmlmd klmdmlmm klmdmlll klmdmmmm klmdddddd klmmmmmm kddddddd kkkkkkkk'],
  bubble: ['item', '........ ........ ........ ........ .....kkk ....kbbb ...kbwbb ...kbbbb ...kbbbb ...kbbbb ....kbbb .....kkk ........ ........ ........ ........']
};
PAL.tree2 = { k: INK, t: '#c9783c', o: '#ffd02e', l: '#f4b070', d: '#4a2433', y: '#ffd02e' };
PAL.stone = { k: '#2a2346', l: '#e6ecff', m: '#9aa6d0', d: '#6670a4' };

const SPR = {};
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function compile(name, pal, rows) {
  const make = (white) => {
    const c = cv(16, 16), g = c.getContext('2d');
    rows.forEach((r, y) => {
      if (r.length < 16) { r = r.slice(0, 8); r += [...r].reverse().join(''); }
      for (let x = 0; x < 16; x++) if (r[x] !== '.') { g.fillStyle = white ? '#fff' : pal[r[x]] || '#f0f'; g.fillRect(x, y, 1, 1); }
    });
    return c;
  };
  const flip = (s) => { const c = cv(16, 16), g = c.getContext('2d'); g.translate(16, 0); g.scale(-1, 1); g.drawImage(s, 0, 0); return c; };
  const n = make(false), w = make(true);
  SPR[name] = [n, flip(n), w, flip(w)];
}
for (const k in ART) compile(k, PAL[ART[k][0]], ART[k][1].split(' '));
compile('slimeR', PAL.slimeR, ART.slime[1].split(' '));
for (const k of ['elder', 'kid', 'fisher', 'shop', 'keeper']) compile(k, PAL[k], ART.npc[1].split(' '));

// Boss: a hermit crab wearing the stolen bell. Drawn from shapes, 40x36.
function paintBoss(open, step, white) {
  const c = cv(40, 36), g = c.getContext('2d');
  const R = (x, y, w, h, col) => { g.fillStyle = white ? '#fff' : col; g.fillRect(x, y, w, h); };
  const E = (cx, cy, rx, ry, col) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry + .6))); R(cx - w, cy + y, w * 2, 1, col); } };
  for (const s of [-1, 1]) { // legs
    for (let i = 0; i < 3; i++) { const lx = 20 + s * (7 + i * 4), up = (i + step) % 2; R(lx - 1, 28, 3, 6 - up, INK); R(lx, 28, 1, 5 - up, '#ea4b35'); }
    const cy = open ? 29 : 22 + step; // claws
    E(20 + s * 15, cy, 5, 5, INK); E(20 + s * 15, cy, 4, 4, '#ea4b35'); R(20 + s * 15 - 1, cy - 5, 2, 5, INK); R(20 + s * 15 - 3, cy - 2, 2, 1, '#ffb08c');
  }
  const top = open ? 3 : 0; // bell
  R(17, top, 6, 4, INK); R(18, top + 1, 4, 3, '#d0781c');
  for (let y = 0; y < 21; y++) {
    const w = Math.round(y < 9 ? 5 + Math.sqrt(y) * 2.4 : 12 + Math.max(0, y - 14) * .5), yy = top + 3 + y;
    R(20 - w - 1, yy, w * 2 + 2, 1, INK); R(20 - w, yy, w * 2, 1, '#eea82a'); R(20 - w + 2, yy, 3, 1, '#fff0a0'); R(20 + w - 5, yy, 5, 1, '#b8661c');
  }
  R(5, top + 24, 30, 1, INK); R(8, top + 16, 24, 1, '#b8661c'); R(8, top + 18, 24, 1, '#b8661c');
  [[22, 6], [21, 7], [21, 8], [22, 9], [23, 10], [22, 11], [21, 12], [22, 13]].forEach(p => R(p[0], top + p[1], 1, 1, INK));
  E(20, 28, 9, 5, INK); E(20, 28, 8, 4, '#ea4b35'); // face
  for (const s of [-1, 1]) { const ex = 20 + s * 4; R(ex - 2, 23, 4, 6, INK); R(ex - 1, 24, 2, 4, '#fff'); if (open) { R(ex - 1, 25, 2, 1, INK); } else R(ex - (s > 0 ? 1 : 0), 25, 1, 2, INK); }
  R(17, 31, 6, 1, INK);
  return c;
}
SPR.boss = [paintBoss(0, 0), paintBoss(0, 1), paintBoss(1, 0), paintBoss(1, 0, 1)];

// 5x7 bitmap font, column bytes, ASCII 32-126, drawn proportionally
const FONT = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0000070000 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0050300000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 007F414141 0204081020 004141417F 0402010204 4040404040 0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44 0008364100 0000770000 0041360800 0201020402'
  .split(' ').map(h => { const b = h.match(/../g).map(v => parseInt(v, 16)); let a = 0, z = 5; while (a < 4 && !b[a]) a++; while (z > a + 1 && !b[z - 1]) z--; return b.slice(a, z); });
FONT[0] = [0, 0, 0];
const EXTRA = { ä: [32, 85, 84, 85, 120], ö: [56, 69, 68, 69, 56], ü: [60, 65, 64, 33, 124], Ä: [121, 20, 18, 20, 121], Ö: [61, 66, 66, 66, 61], Ü: [61, 64, 64, 64, 61], ß: [126, 1, 73, 54] };
const glyph = ch => EXTRA[ch] || FONT[ch.charCodeAt(0) - 32] || FONT[31];
const textW = s => [...s].reduce((n, c) => n + glyph(c).length + 1, -1);
function text(g, s, x, y, col = '#fff', k = 1) {
  g.fillStyle = col;
  for (const ch of s) { const b = glyph(ch); b.forEach((v, i) => { for (let j = 0; j < 8; j++) if (v >> j & 1) g.fillRect(x + i * k, y + j * k, k, k); }); x += (b.length + 1) * k; }
}

// ---- Tiles ----
const THEME = {
  over: {},
  house: { floor: '#e0a868', floor2: '#c48a50', top: '#5a3448', wall: '#f0dca8', wall2: '#b8885c', edge: '#7a4a48' },
  cave: { floor: '#c49a78', floor2: '#a87e64', top: '#3a2540', wall: '#8a5f58', wall2: '#5f3f4c', edge: '#e0bc94' },
  hollow: { floor: '#a8c88a', floor2: '#86ac74', top: '#143a3a', wall: '#3f8a68', wall2: '#266050', edge: '#b8e898' },
  belfry: { floor: '#a4b4e0', floor2: '#8494cc', top: '#221c50', wall: '#5a58ac', wall2: '#3c3a80', edge: '#b8c8ff' }
};
const TILE = {};
function tile(key, fn) {
  if (TILE[key]) return TILE[key];
  const c = cv(16, 16), g = c.getContext('2d');
  let seed = 7; for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  const rnd = n => (seed = (seed * 137 + 71) % 9973) % n;
  fn((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, rnd, g);
  return TILE[key] = c;
}
const C = { g1: '#a9dd68', g2: '#7fc452', g3: '#4b9c48', s1: '#fbe6a8', s2: '#e8c47c', w1: '#3f86ea', w2: '#7cc0fa', w3: '#e2f8ff', d1: '#2a5cc4', d2: '#4c86e0', m1: '#dcb884', m2: '#c09a6c', p1: '#e8c888', p2: '#cda468', r1: '#d9a877', r2: '#a06a55', r3: '#5a3546', r4: '#f6d8a4' };
const P = {
  grass: R => { R(0, 0, 16, 16, C.g1); for (const [x, y] of [[2, 3], [10, 6], [5, 12], [13, 13]]) { R(x, y, 1, 2, C.g2); R(x + 2, y, 1, 2, C.g2); R(x + 1, y + 1, 1, 1, C.g2); } },
  tuft: R => { P.grass(R); for (const [x, y] of [[3, 5], [9, 9]]) { R(x, y, 1, 4, C.g3); R(x + 2, y - 1, 1, 5, C.g3); R(x + 4, y, 1, 4, C.g3); R(x + 1, y + 2, 3, 2, C.g2); } },
  flower: R => { P.grass(R); for (const [x, y, c] of [[2, 2, '#ff6a7a'], [9, 8, '#fff']]) { R(x + 1, y, 2, 4, c); R(x, y + 1, 4, 2, c); R(x + 1, y + 1, 2, 2, '#ffd02e'); R(x + 1, y + 4, 1, 2, C.g3); } },
  path: (R, n) => { R(0, 0, 16, 16, C.p1); for (let i = 0; i < 7; i++) R(n(15), n(15), 2, 1, C.p2); },
  sand: (R, n) => { R(0, 0, 16, 16, C.s1); for (let i = 0; i < 6; i++) R(n(15), n(15), 1 + n(2), 1, C.s2); },
  flat: (R, n) => { R(0, 0, 16, 16, C.m1); for (let y = 2; y < 16; y += 5) { R(n(5), y, 6, 1, C.m2); R(8 + n(4), y + 2, 4, 1, C.m2); } R(4, 10, 2, 1, C.s1); R(11, 4, 2, 1, C.s1); },
  water: (R, f) => { R(0, 0, 16, 16, C.w1); const o = f * 3; for (const [x, y] of [[1, 3], [9, 7], [3, 12]]) { R((x + o) % 13, y, 3, 1, C.w2); R((x + o + 1) % 13, y - 1, 1, 1, C.w2); } },
  deep: (R, f) => { R(0, 0, 16, 16, C.d1); const o = f * 3; for (const [x, y] of [[2, 4], [10, 11]]) { R((x + o) % 12, y, 4, 1, C.d2); } }
};
function shape(g, name, x, y) { g.drawImage(SPR[name][0], x, y); }
const isGrassy = c => '.,*bTfX'.includes(c), isSandy = c => 'sPS'.includes(c);
// at(x,y) gives the tile character at global coordinates, wet(c) says if it shows water now
function drawTile(g, c, px, py, x, y, map, at, tide, fr, open) {
  const th = THEME[map.theme], over = map.theme === 'over', D = k => g.drawImage(k, px, py);
  const R = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(px + a, py + b, w, h); };
  const wet = q => q === 'W' || q === '=' || (q === '~' && tide);
  const N = at(x, y - 1), S = at(x, y + 1), W = at(x - 1, y), E = at(x + 1, y);
  const floor = () => D(tile(map.theme + 'fl' + ((x + y) % 2), (R) => {
    R(0, 0, 16, 16, th.floor);
    if (map.theme === 'house') { R(0, 7, 16, 1, th.floor2); R(0, 15, 16, 1, th.floor2); R((x + y) % 2 ? 4 : 11, 0, 1, 7, th.floor2); R((x + y) % 2 ? 12 : 3, 8, 1, 7, th.floor2); }
    else if (map.theme === 'cave') { R(3, 4, 3, 1, th.floor2); R(10, 11, 2, 1, th.floor2); R(12, 3, 1, 1, th.floor2); }
    else { R(0, 15, 16, 1, th.floor2); R(15, 0, 1, 16, th.floor2); R(1, 1, 2, 1, '#ffffff55'); R(1, 1, 1, 2, '#ffffff55'); if ((x + y) % 2) { R(6, 6, 3, 3, th.floor2); } }
  }));
  const ground = () => { if (!over) floor(); else if (W === 's' || E === 's' || c === 'P') D(tile('sand', P.sand)); else D(tile('grass', P.grass)); };
  // water family
  if (wet(c)) {
    const deep = c === 'W';
    D(tile((deep ? 'deep' : 'water') + fr, R => P[deep ? 'deep' : 'water'](R, fr)));
    const shore = '#fff', dk = C.w2;
    if (!wet(N)) { R(0, 0, 16, 2, over && 'R'.includes(N) ? C.r3 : '#2a4aa0'); R(0, 2, 16, 1, shore); R(fr * 2, 3, 5, 1, dk); R(9 + fr, 3, 4, 1, dk); }
    if (!wet(S)) { R(0, 14, 16, 1, dk); R(0, 15, 16, 1, shore); }
    if (!wet(W)) { R(0, 0, 1, 16, shore); R(1, fr * 2, 1, 7, dk); }
    if (!wet(E)) { R(15, 0, 1, 16, shore); R(14, 6 - fr, 1, 8, dk); }
    if (c === '=') {
      if (tide) { const b = fr % 2; R(1, 1 + b, 14, 14, INK); for (let i = 0; i < 3; i++) { R(2, 2 + b + i * 4, 12, 3, '#c98a50'); R(2, 2 + b + i * 4, 12, 1, '#f0bc80'); R(5 + i * 2, 3 + b + i * 4, 3, 1, '#8a5638'); } R(3, 2 + b, 1, 12, '#fff3d0'); R(12, 2 + b, 1, 12, '#fff3d0'); }
      else { R(3, 4, 10, 2, '#24489a'); R(3, 8, 10, 2, '#24489a'); R(3, 12, 10, 1, '#24489a'); }
    }
    return;
  }
  if (c === '~') { D(tile('flat' + (x * 3 + y) % 3, P.flat)); if ((x * 7 + y * 5) % 6 === 0) { R(10, 8, 1, 4, '#2f8a6a'); R(12, 7, 1, 5, '#2f8a6a'); R(11, 10, 1, 2, '#5fc08a'); } if ((x * 5 + y * 3) % 7 === 0) { R(4, 5, 3, 2, '#fff'); R(5, 4, 1, 1, '#f7a8c0'); } return; }
  if (over) switch (c) {
    case '.': D(tile('grass', P.grass)); return;
    case ',': D(tile('tuft', P.tuft)); return;
    case '*': D(tile('flower', P.flower)); return;
    case ':': case 's': {
      D(tile((c === ':' ? 'path' : 'sand') + (x * 3 + y) % 3, c === ':' ? P.path : P.sand));
      const e = C.g2, f = C.g1, q = k => isGrassy(k) || (c === ':' && 'S'.includes(k));
      if (q(N)) { R(0, 0, 16, 2, f); for (let i = 0; i < 16; i += 4) R(i, 2, 2, 1, e); }
      if (q(S)) { R(0, 14, 16, 2, f); for (let i = 1; i < 16; i += 4) R(i, 13, 2, 1, e); }
      if (q(W)) { R(0, 0, 2, 16, f); for (let i = 0; i < 16; i += 4) R(2, i, 1, 2, e); }
      if (q(E)) { R(14, 0, 2, 16, f); for (let i = 1; i < 16; i += 4) R(13, i, 1, 2, e); }
      return;
    }
    case 'T': ground(); D(SPR.tree[0]); return;
    case 'P': ground(); D(SPR.palm[0]); return;
    case 'b': ground(); D(SPR.bush[0]); return;
    case 'R': case 'B': case 'D': case 'Q': {
      const face = !'RBDQ'.includes(S), Q = c === 'Q' || (c === 'D' && (W === 'Q' || E === 'Q'));
      if (Q) { R(0, 0, 16, 16, '#8c98cc'); R(0, 0, 16, 1, '#dce6ff'); R(0, 7, 16, 1, '#4c4a88'); R(0, 15, 16, 1, '#4c4a88'); R(7, 1, 1, 6, '#4c4a88'); R(3, 8, 1, 7, '#4c4a88'); R(12, 8, 1, 7, '#4c4a88'); if (N === 'R') { R(0, 0, 16, 3, '#eea82a'); R(0, 3, 16, 1, INK); } }
      else if (face || c !== 'R') D(tile('face' + x % 2, R => { R(0, 0, 16, 16, C.r2); R(0, 0, 16, 3, C.r4); R(0, 3, 16, 1, C.r1); for (let i = 0; i < 4; i++) { R(i * 4 + (x % 2), 4, 2, 9 - (i % 2) * 3, C.r1); R(i * 4 + 3, 5, 1, 9, C.r3); } R(0, 14, 16, 2, C.r3); }));
      else { D(tile('top' + (x + y * 3) % 4, (R, n) => { R(0, 0, 16, 16, C.r1); for (let i = 0; i < 5; i++) { const a = n(13), b = n(13); R(a, b, 3, 1, C.r2); R(a, b - 1, 2, 1, C.r4); } })); const s = k => !'RBDQ'.includes(k); if (s(W)) { R(0, 0, 2, 16, C.r4); } if (s(E)) { R(14, 0, 1, 16, C.r2); R(15, 0, 1, 16, C.r3); } if (s(N)) R(0, 0, 16, 2, C.r4); }
      if (c === 'B') { for (const [a, b, w, h] of [[7, 3, 1, 4], [6, 6, 1, 3], [8, 7, 3, 1], [10, 8, 1, 3], [5, 9, 1, 3], [7, 9, 1, 3]]) R(a, b, w, h, INK); }
      if (c === 'D') { R(2, 3, 12, 13, INK); R(3, 2, 10, 1, INK); R(4, 4, 8, 12, '#0c0820'); R(3, 14, 10, 2, C.r2); }
      return;
    }
    case 'X': ground(); D(tile('boulder', R => { R(2, 2, 12, 13, INK); R(1, 5, 14, 8, INK); R(3, 3, 10, 11, C.r2); R(2, 6, 12, 6, C.r2); R(3, 4, 7, 5, C.r1); R(4, 4, 4, 2, C.r4); R(8, 5, 1, 4, INK); R(9, 8, 2, 1, INK); R(6, 8, 1, 4, INK); })); return;
    case 'S': ground(); D(tile('sign', R => { R(6, 9, 4, 6, INK); R(7, 9, 2, 5, '#8a5638'); R(1, 2, 14, 9, INK); R(2, 3, 12, 7, '#d8985c'); R(2, 3, 12, 1, '#ffd49c'); R(4, 5, 8, 1, '#6a3c34'); R(4, 7, 6, 1, '#6a3c34'); })); return;
    case 'f': ground(); D(tile('lamp', R => { R(5, 3, 6, 12, INK); R(6, 4, 4, 5, '#ffe45c'); R(7, 5, 2, 2, '#fff'); R(6, 10, 4, 4, '#8c98cc'); R(4, 14, 8, 2, INK); })); return;
    case 'r': { const l = W !== 'r', r = E !== 'r', col = x % 20 < 5 ? 1 : 0; const [a, b, d] = [['#ea5a48', '#ff947c', '#a8304a'], ['#3f86d8', '#8cc4ff', '#28509c']][(x > 15) ^ (y > 19) ? 1 : 0]; R(0, 0, 16, 16, a); for (let j = 0; j < 4; j++) { R(0, j * 4 + 3, 16, 1, d); for (let i = 0; i < 4; i++) { R((i * 4 + (j % 2) * 2) % 16, j * 4, 1, 3, d); R((i * 4 + (j % 2) * 2 + 1) % 16, j * 4, 2, 1, b); } } R(0, 0, 16, 1, INK); if (l) R(0, 0, 1, 16, INK); if (r) R(15, 0, 1, 16, INK); R(0, 15, 16, 1, INK); return; }
    case 'h': case 'w': case 'd': {
      R(0, 0, 16, 16, '#fbeecb'); R(0, 0, 16, 2, '#b89a88'); R(0, 13, 16, 3, '#b89a88'); R(0, 15, 16, 1, INK); R(4, 6, 3, 1, '#e0c8a4'); R(10, 10, 3, 1, '#e0c8a4');
      const e = k => !'hwd'.includes(k); if (e(W)) R(0, 0, 1, 16, INK); if (e(E)) R(15, 0, 1, 16, INK);
      if (c === 'w') { R(4, 4, 8, 7, INK); R(5, 5, 6, 5, '#7cd0fa'); R(8, 5, 1, 5, INK); R(5, 5, 2, 1, '#fff'); }
      if (c === 'd') { R(3, 2, 10, 14, INK); R(4, 3, 8, 13, '#5a2c34'); R(5, 4, 6, 12, '#1c1028'); }
      return;
    }
    case 'L': D(tile('sand', P.sand)); return;
  }
  if (c === 'O') {
    if (over) R(0, 0, 16, 16, C.r3); else floor();
    const n = N === 'O', s = S === 'O', w = W === 'O', e = E === 'O';
    R(w ? 0 : 1, n ? 0 : 1, 16 - (w ? 0 : 1) - (e ? 0 : 1), 16 - (n ? 0 : 1) - (s ? 0 : 1), '#0c0820');
    if (!n) { R(1, 1, 14, 3, over ? C.r2 : th.wall2); R(2, 4, 12, 1, INK); } return;
  }
  // indoor tiles
  switch (c) {
    case '#': case 'X': {
      const face = S !== '#' && S !== 'X' && S !== undefined && S !== ' ' && at(x, y + 1, 1) !== null && (y % 8) !== 7;
      R(0, 0, 16, 16, th.top);
      if (face) {
        R(0, 0, 16, 16, th.wall);
        if (map.theme === 'house') { R(0, 0, 16, 2, th.edge); R(0, 12, 16, 4, th.wall2); R(0, 15, 16, 1, INK); R(4, 5, 1, 4, th.wall2); R(12, 5, 1, 4, th.wall2); }
        else { R(0, 0, 16, 2, th.edge); R(0, 8, 16, 1, th.wall2); R(0, 14, 16, 2, INK); R(5, 2, 1, 6, th.wall2); R(13, 2, 1, 6, th.wall2); R(1, 9, 1, 5, th.wall2); R(9, 9, 1, 5, th.wall2); R(6, 3, 5, 1, th.edge); if (map.theme === 'hollow' && x % 3 === 0) { R(3, 2, 2, 7, '#7fd060'); R(5, 2, 2, 4, '#7fd060'); R(4, 9, 1, 2, '#7fd060'); } }
      } else {
        const op = k => k !== '#' && k !== 'X' && k !== undefined;
        if (y % 8 === 7 && N !== '#') { R(0, 0, 16, 3, th.wall2); R(0, 3, 16, 1, th.edge); }
        if (x % 10 === 9 && op(W)) { R(0, 0, 3, 16, th.wall2); R(3, 0, 1, 16, th.edge); }
        if (x % 10 === 0 && op(E)) { R(13, 0, 3, 16, th.wall2); R(12, 0, 1, 16, th.edge); }
        R(5, 5, 2, 2, th.wall2); R(11, 11, 2, 2, th.wall2);
      }
      if (c === 'X') { R(4, 2, 1, 5, INK); R(5, 6, 4, 1, INK); R(8, 7, 1, 5, INK); R(9, 11, 4, 1, INK); R(11, 4, 1, 4, INK); R(5, 11, 2, 1, INK); R(5, 2, 1, 4, th.edge); }
      return;
    }
    case 'n': floor(); D(tile('statue' + map.theme, R => { R(2, 1, 12, 15, INK); R(3, 2, 10, 9, th.wall); R(4, 2, 8, 2, th.edge); R(4, 5, 3, 3, INK); R(9, 5, 3, 3, INK); R(5, 6, 1, 1, '#ffe45c'); R(10, 6, 1, 1, '#ffe45c'); R(6, 9, 4, 1, INK); R(3, 12, 10, 3, th.wall2); R(3, 12, 10, 1, th.edge); })); return;
    case 'K': case 'Z': case 'C': {
      if (open) { floor(); return; }
      R(0, 0, 16, 16, INK);
      if (c === 'C') { for (let i = 0; i < 4; i++) { R(i * 4 + 1, 1, 2, 14, '#c0ccf0'); R(i * 4 + 2, 1, 1, 14, '#7884b8'); } R(0, 5, 16, 1, INK); R(0, 10, 16, 1, INK); return; }
      const z = c === 'Z'; R(1, 1, 14, 14, z ? '#c83848' : '#c9783c'); R(1, 1, 14, 2, z ? '#ff7c80' : '#f4b070'); R(1, 8, 14, 1, INK); R(4, 4, 8, 8, INK); R(5, 5, 6, 6, '#ffd02e'); R(7, 6, 2, 2, INK); R(7, 8, 1, 2, INK); return;
    }
    case '_': floor(); R(2, 2, 12, 12, INK); R(3, 3, 10, 10, open ? '#c86a28' : '#ff9c3c'); if (!open) { R(3, 3, 10, 2, '#ffd49c'); R(6, 7, 4, 3, '#c83848'); } return;
    case 'E': floor(); R(0, 4, 16, 12, '#fff6c8'); R(0, 2, 16, 2, '#ffffff88'); return;
    case 'q': R(0, 0, 16, 16, INK); R(1, 1, 14, 14, '#a5683a'); R(2, 2, 12, 5, '#4a2433'); R(2, 9, 12, 5, '#4a2433'); R(3, 3, 2, 4, '#ea5a48'); R(5, 3, 2, 4, '#3fb6a8'); R(8, 4, 2, 3, '#ffd02e'); R(10, 3, 3, 4, '#5aa8f0'); R(3, 11, 4, 3, '#f0dca8'); R(9, 10, 3, 4, '#e8628a'); return;
    case 't': floor(); R(0, 2, 16, 12, INK); R(W === 't' ? 0 : 1, 3, 15, 7, '#d8985c'); R(W === 't' ? 0 : 1, 3, 15, 1, '#ffd49c'); R(1, 11, 14, 2, '#8a5638'); return;
    case 'e': floor(); { const up = S === 'e'; R(1, up ? 1 : 0, 14, up ? 15 : 15, INK); R(2, up ? 2 : 0, 12, up ? 14 : 14, '#3f86d8'); if (up) { R(2, 2, 12, 7, '#fff'); R(3, 3, 10, 4, '#dce6ff'); } else { R(2, 3, 12, 2, '#8cc4ff'); R(2, 9, 12, 2, '#8cc4ff'); } } return;
    case 'u': floor(); R(0, 0, 16, 16, '#c83848'); if (N !== 'u') R(0, 1, 16, 1, '#ffd02e'); if (S !== 'u') R(0, 14, 16, 1, '#ffd02e'); R(6, 6, 4, 4, '#ff947c'); return;
    default: floor();
  }
}
function drawLighthouse(g, x, y, fr) {
  const R = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  R(4, 62, 40, 4, '#c8a468');
  for (let j = 0; j < 46; j++) { const w = 11 + Math.floor(j / 6); const c = Math.floor(j / 9) % 2 ? '#fff6e8' : '#ea4b35', d = Math.floor(j / 9) % 2 ? '#c8bcd0' : '#a8304a'; R(24 - w - 1, 18 + j, w * 2 + 2, 1, INK); R(24 - w, 18 + j, w * 2, 1, c); R(24 + w - 6, 18 + j, 6, 1, d); }
  R(9, 14, 30, 4, INK); R(10, 15, 28, 2, '#8c98cc'); R(14, 3, 20, 11, INK); R(15, 4, 18, 10, fr % 2 ? '#fff6a8' : '#ffe45c'); R(20, 5, 8, 8, '#fff'); R(18, 4, 1, 10, INK); R(29, 4, 1, 10, INK);
  R(12, 0, 24, 4, INK); R(14, 0, 20, 3, '#ea4b35'); R(20, -4, 8, 4, INK); R(21, -3, 6, 3, '#ff947c');
  R(17, 48, 14, 16, INK); R(19, 50, 10, 14, '#1c1028'); R(21, 28, 6, 8, INK); R(22, 29, 4, 6, '#7cd0fa');
}
