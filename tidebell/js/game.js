'use strict';
{
const VW = 160, VH = 144, PH = 128, T = 16;
const cvs = document.getElementById('screen'), g = cvs.getContext('2d');
g.imageSmoothingEnabled = false;
const DIR = { D: [0, 1], U: [0, -1], L: [-1, 0], R: [1, 0] };
const VERSION = '0.5'; // shown in the settings. The script links in index.html carry it too, so browsers load them afresh
const SAVE = 'tidebell-save-', FILES = 6, PREFS = 'tidebell-settings';
const HP_PER = 2;
const inp = { x: 0, y: 0, held: {}, hit: {} };
let G = null, state = 'title', tick = 0, titleSel = 0, trans = null, fade = null, dlg = null, wave = null, getting = null, menuT = 0, overT = 0, endT = 0, hitStop = 0, shake = 0;
let ents = [], shots = [], parts = [], tmp = {}, latch = false, roomName = '', nameT = 0, shut = false, pendingDrop = 0;
const pl = { x: 72, y: 80, dir: 'D', walk: 0, atk: 0, inv: 0, kx: 0, ky: 0, z: 0, vz: 0, charge: 0, spin: 0, fall: 0, push: 0, entry: [72, 80] };

const fresh = () => ({ v: 1, map: 'home', rx: 0, ry: 0, x: 72, y: 64, tide: 1, hp: 6, max: 6, shells: 0, bombs: 0, sword: 0, items: [], keys: { hollow: 0, belfry: 0 }, boss: 0, flags: {}, mod: {}, seen: {}, time: 0, deaths: 0, won: 0, ret: null });
const files = Array.from({ length: FILES }, (_, i) => { try { const s = JSON.parse(localStorage.getItem(SAVE + (i + 1))); return s && s.v === 1 ? s : null; } catch (e) { return null; } });
function putFile(n, s) { const t = s && JSON.stringify(s); files[n - 1] = s && JSON.parse(t); try { if (s) localStorage.setItem(SAVE + n, t); else localStorage.removeItem(SAVE + n); } catch (e) { /* private mode: play on without saving */ } }
const save = () => putFile(prefs.slot, G);
const lastFile = () => (files[prefs.slot - 1] ? prefs.slot : files.findIndex(Boolean) + 1); // 0: there is none
const M = () => MAPS[G.map];
const prefs = { lang: (navigator.languages || []).map(l => l.slice(0, 2)).find(l => LANGS[l]) || 'en', sound: true, case: 'yellow', slot: 1 };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS))); } catch (e) { /* first visit, or private mode */ }
if (!LANGS[prefs.lang]) prefs.lang = 'en'; if (!CASES[prefs.case]) prefs.case = 'yellow'; if (!(prefs.slot >= 1 && prefs.slot <= FILES)) prefs.slot = 1;
let cfg = null; // the open settings menu
let teach = false, shown = null; // item button: about to be explained (its name), lying on the display (the element)
const rkey = () => `${G.map}:${G.rx},${G.ry}`;

// ---- tiles ----
function base(map, x, y) { const r = MAPS[map].rooms[`${Math.floor(x / 10)},${Math.floor(y / 8)}`]; return r ? r[((y % 8) + 8) % 8][((x % 10) + 10) % 10] : undefined; }
function at(x, y) { const k = `${G.map}:${x},${y}`; return tmp[k] || G.mod[k] || base(G.map, x, y); }
// Shutters and bushes only count in the room they stand in: one in the next room never blocks the way there.
const local = (tx, ty) => { const c = at(G.rx * 10 + tx, G.ry * 8 + ty); return (c === 'C' || c === 'b') && (tx < 0 || ty < 0 || tx > 9 || ty > 7) ? '.' : c; };
function cOpen() { if (M().rooms[`${G.rx},${G.ry}`].some(r => r.includes('_'))) return !!G.flags['plate:' + rkey()]; return !!G.flags['clr:' + rkey()] || !latch; }
function solid(c, who) {
  if (c === undefined) return true;
  if ('TPRWrhwSfnLQBXKZbq#t'.includes(c) || c === 'e') return true;
  if (c === '~') return !!G.tide; if (c === '=') return !G.tide;
  if (c === 'C') return !cOpen();
  if (who === 'foe') return 'ODdE='.includes(c);
  return false;
}
function tilesHit(x, y, w, h, fn) {
  for (let ty = Math.floor(y / T); ty <= Math.floor((y + h - 1) / T); ty++) for (let tx = Math.floor(x / T); tx <= Math.floor((x + w - 1) / T); tx++) if (fn(local(tx, ty), tx, ty)) return true;
  return false;
}
const overlap = (a, b, c, d, x, y, w, h) => a < x + w && a + c > x && b < y + h && b + d > y;
const isSolidEnt = e => e.t === 'npc' && e.k !== 'note' || e.t === 'chest' && !e.hidden || e.t === 'block';
function plBlocked(x, y) {
  const bx = x + 4, by = y + 8, bw = 8, bh = 7;
  if (tilesHit(bx, by, bw, bh, c => solid(c))) return true;
  for (const e of ents) if (isSolidEnt(e) && overlap(bx, by, bw, bh, e.x + 1, e.y + 2, 14, 13) && !overlap(pl.x + 4, pl.y + 8, bw, bh, e.x + 1, e.y + 2, 14, 13)) return true;
  return false;
}

// ---- rooms ----
function enterRoom(rx, ry) {
  G.rx = rx; G.ry = ry; shots = []; tmp = {}; latch = false; ents = [];
  if (G.map === 'over') G.seen[`${rx},${ry}`] = 1;
  spawn();
  const music = ents.some(e => e.t === 'boss' || e.t === 'mother') ? 'boss' : M().song;
  Sound.play(music);
  G.time |= 0;
}
// Bushes grow back when a room is left. Clears the clump the player arrives in, so nobody gets stuck.
function clearArrival(x, y) {
  const clear = (tx, ty) => {
    if (tx < 0 || ty < 0 || tx > 9 || ty > 7 || local(tx, ty) !== 'b') return;
    tmp[`${G.map}:${G.rx * 10 + tx},${G.ry * 8 + ty}`] = '.';
    clear(tx + 1, ty); clear(tx - 1, ty); clear(tx, ty + 1); clear(tx, ty - 1);
  };
  tilesHit(x, y + 5, 16, 11, (c, tx, ty) => { clear(tx, ty); });
}
function spawn() {
  const k = rkey(), done = G.flags['clr:' + k];
  for (const s of SPAWN[k] || []) {
    const [t, tx, ty, a, cond] = s, e = { t, x: tx * T, y: ty * T, ox: tx, oy: ty, f: 0, st: 0, tm: 30 + Math.random() * 50 | 0, inv: 0, kx: 0, ky: 0, z: 0, dir: 'D' };
    if (t === 'chest') { e.item = a; e.id = `ch:${k}:${tx},${ty}`; e.open = !!G.flags[e.id]; e.hidden = cond === 'clear' && !done && !e.open; }
    else if (t === 'npc' || t === 'good') { e.k = a; if (t === 'good' && a === 'vessel' && G.flags.lightHeart) continue; }
    else {
      if (done && (M().dungeon || M().theme === 'cave')) continue;
      if (!G.sword || (G.won && t === 'boss')) continue;
      if (t !== 'bat' && solid(local(tx, ty), 'foe')) continue;
      e.foe = 1; e.hp = { slime: 1, crab: 2, bat: 1, guard: 4, mother: 8, boss: 16 }[t];
      e.w = e.h = 16; if (t === 'mother') { e.w = e.h = 32; } if (t === 'boss') { e.w = 40; e.h = 34; e.x = 60; e.y = 16; }
    }
    ents.push(e);
  }
  M().rooms[`${G.rx},${G.ry}`].forEach((r, y) => [...r].forEach((c, x) => { if (c === 'm' && !G.flags['plate:' + k]) ents.push({ t: 'block', x: x * T, y: y * T, mv: 0, dx: 0, dy: 0 }); }));
}
const DROPS = (x, y, o = 1) => { const r = Math.random() / o; let k = null; if (r < .22) k = 'heart'; else if (r < .5) k = 'shell'; else if (r < .62 && G.items.includes('bombs')) k = 'bomb'; if (k) ents.push({ t: 'drop', k, x, y, z: 6, vz: 1.2, life: 480 }); };
function warp(map, rx, ry, x, y, dir, snd = 'door') {
  if (fade) return; if (snd) Sound.fx(snd);
  fade = { t: 0, mid() {
    G.map = map; pl.x = x; pl.y = y; pl.dir = dir; pl.atk = pl.spin = pl.charge = pl.z = pl.kx = pl.ky = 0; pl.entry = [x, y];
    enterRoom(rx, ry); clearArrival(x, y);
    if (tilesHit(x + 4, y + 8, 8, 7, c => c === '~' || c === '=') && plBlocked(x, y)) G.tide = 1 - G.tide;
    if (plBlocked(x, y)) console.warn('blocked arrival', map, rx, ry);
    roomName = M().name; nameT = 110; checkpoint();
  } };
}
function checkpoint() { G.x = pl.entry[0]; G.y = pl.entry[1]; G.cp = { map: G.map, rx: G.rx, ry: G.ry, x: pl.entry[0], y: pl.entry[1], tide: G.tide }; save(); }
function resume(s) {
  G = s; if (['14,16', '10,19', '10,20'].some(k => G.mod['belfry:' + k])) G.mod['belfry:14,24'] = G.mod['belfry:15,24'] = '.'; // saves from before the Belfry's first lock moved
  const c = G.cp || { map: 'home', rx: 0, ry: 0, x: 72, y: 64, tide: 1 };
  G.map = c.map; G.tide = c.tide; pl.x = c.x; pl.y = c.y; pl.entry = [c.x, c.y]; pl.dir = 'D';
  Object.assign(pl, { atk: 0, inv: 0, kx: 0, ky: 0, z: 0, vz: 0, spin: 0, charge: 0, fall: 0 }); dlg = getting = wave = trans = null; parts = []; teach = false; if (shown) landBtn();
  if (G.hp <= 0) G.hp = Math.max(6, G.max >> 1 << 0); if (G.hp > G.max) G.hp = G.max;
  enterRoom(c.rx, c.ry); clearArrival(c.x, c.y); state = 'play'; roomName = M().name; nameT = 110;
}

// ---- dialogue ----
function wrap(pages, vars) {
  const out = []; for (const p of [].concat(pages).map(q => tr(q, vars))) { let ln = [], cur = ''; for (const w of p.split(' ')) { const t = cur ? cur + ' ' + w : w; if (textW(t) > 140) { ln.push(cur); cur = w; } else cur = t; } ln.push(cur); for (let i = 0; i < ln.length; i += 3) out.push(ln.slice(i, i + 3)); }
  return out;
}
function say(pages, done, choice, vars) {
  dlg = { pages, vars, p: wrap(pages, vars), i: 0, n: 0, done, choice, sel: 0, top: pl.y > 66 && state === 'play' }; pl.charge = 0;
}
function talk(e) {
  const f = G.flags, has = i => G.items.includes(i), who = e.k;
  if (e.x > pl.x + 8) e.flip = 0;
  if (who === 'note') return say(['A note from Mother: "Wren, dear. Gone to help at the sea wall. The water still will not go down."', '"Elder Odd wants you. Red roof, north-west. Wear your raincoat. Love, Ma."']);
  if (who === 'kid') return say(G.won ? 'I heard it! BONG! All the way from the hill!' : !G.sword ? 'I saw a big chest on the beach! Go south! I bet it has a sword. Or a sandwich.' : !has('bell') ? 'You can chop bushes now? Deepwood is behind the ones to the WEST. Wicked.' : "Ring it again! Ring it again! The fish all go sideways!");
  if (who === 'fisher') return say(G.won ? 'Tide in, tide out. Never thought I would weep at mud.' : has('bell') ? 'Low water? Then the flats are open, south-east past the beach. An old grotto sits in the middle.' : 'Nine days of high water. My boat is up a tree. Do not ask which tree.');
  if (who === 'elder') {
    if (G.won) return say('You have given the sea its breath back, Wren. Sit. Eat something. Then tell me ALL of it.');
    if (!f.elder) { f.elder = 1; save(); return say(['Wren! At last. You have seen the water. The tide has stood still for nine days.', 'The great bell of the Belfry calls the sea in and out. Something has taken it.', 'It has a little sister: the TIDEBELL. My gran hid it in Mossy Hollow, north of Deepwood.', 'Fetch your mother\'s sword from the beach first. The slimes have grown bold.']); }
    return say(objective());
  }
  if (who === 'keeper') return say(G.won ? 'Forty years I have kept this light. Never seen the sea so pleased with itself.' : ['From up here I saw it: a crab the size of a cottage, climbing to the Belfry.', 'It was wearing the great bell. As a HAT. A bell can be hurt by a bell, I should think.', 'I keep a heart vessel on the table, if you have shells to spare.']);
  if (who === 'shop') return say(G.won ? 'Heroes pay full price. Sorry! Policy.' : 'Welcome! Step up to the counter and use the hand on the thing you want.');
  if (who === 'moth') {
    if (!f.moth) return say(['Oh! Hands that carry a puffer AND knock politely. How rare.', 'I am the moth of this spring. Take this. It beats quite loudly at night.'], () => { f.moth = 1; give('vessel'); });
    G.hp = G.max; Sound.fx('secret'); burst(pl.x + 8, pl.y + 8, '#fff', 16); return say('Drink, and be mended. The spring has no bottom, and neither do I.');
  }
}
const GOODS = { heart: [10, 'A hot fish pie. Fills all your hearts. 10 shells. Buy it?'], bomb: [15, 'Five fresh puffers. 15 shells. Buy them?'], vessel: [60, 'A heart vessel, for good. 60 shells. Buy it?'] };
function buy(e) {
  const [cost, msg] = GOODS[e.k];
  if (e.k === 'bomb' && !G.items.includes('bombs')) return say('Live puffers! You need a proper puffer bag to carry these. There is an old one in the Ebb Grotto, out on the flats.');
  say(msg, yes => {
    if (!yes) return; if (G.shells < cost) { Sound.fx('no'); return say('You have {n} shells. Bushes and beasts drop more.', null, 0, { n: G.shells }); }
    if (e.k === 'heart' && G.hp >= G.max) return say('You are full already! Come back when you are hungry.');
    if (e.k === 'bomb' && G.bombs >= 10) return say('Your bag is full of puffers.');
    G.shells -= cost; Sound.fx('ok');
    if (e.k === 'heart') { G.hp = G.max; Sound.fx('secret'); } else if (e.k === 'bomb') G.bombs = Math.min(10, G.bombs + 5); else { G.flags.lightHeart = 1; ents = ents.filter(q => q !== e); give('vessel'); }
    save();
  }, 1);
}
function objective() {
  const has = i => G.items.includes(i);
  if (G.won) return 'The tide turns again. Walk the island as you please.';
  if (!G.flags.elder) return 'Elder Odd is waiting. Red roof, north-west corner of the village.';
  if (!G.sword) return "Mother's sword lies in a chest on the beach, south of the village.";
  if (!has('bell')) return 'Cut the bushes WEST of the village. Go through Deepwood, then north to Mossy Hollow.';
  if (!has('bombs')) return 'Ring the bell for low water, then find the grotto on the flats, east of the beach.';
  if (!has('feather')) return 'Take the ridge road north of the village. A cracked cliff there hides the Gull Roost.';
  if (!G.flags['ch:belfry:0,1:1,3']) return 'East of the ridge, cross the ford at low tide and the log bridge at high tide. Then go north.';
  return 'The Belfry key opens the great red door. Your bell may stun what waits behind it.';
}
function give(id, e) {
  const [spr, msg] = LOOT[id];
  if (id === 'sword') G.sword = 1; else if (id === 'sword2') G.sword = 2;
  else if (id === 'key') G.keys[G.map]++; else if (id === 'bosskey') G.boss = 1;
  else if (id === 'vessel') { G.max += 2; G.hp = G.max; } else if (id.startsWith('shells')) G.shells = Math.min(999, G.shells + +id.slice(6));
  else { G.items.push(id); if (id === 'bombs') G.bombs = 10; teach = id; }
  if (id === 'sword') teach = 'A';
  if (e) G.flags[e.id] = 1;
  getting = spr; Sound.fx('get'); pl.dir = 'D'; pl.atk = 0;
  say(msg, () => { getting = null; save(); if (teach) { say(LOOT[id][2], landBtn); dlg.top = false; dlg.show = 1; showBtn(teach); } });
}

// ---- effects ----
function burst(x, y, col, n = 8, sp = 1.4) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = Math.random() * sp + .3; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - .5, t: 14 + Math.random() * 14, col, s: 1 + (Math.random() * 2 | 0) }); } }
function hurt(d, fx, fy) {
  if (pl.inv > 0 || dlg || fade || trans || pl.fall) return;
  G.hp -= d; pl.inv = 70; pl.charge = 0; pl.atk = 0; Sound.fx('hurt'); shake = 6; buzz(40);
  const a = Math.atan2(pl.y + 8 - fy, pl.x + 8 - fx); pl.kx = Math.cos(a) * 3.2; pl.ky = Math.sin(a) * 3.2;
  if (G.hp <= 0) { G.hp = 0; G.deaths++; state = 'over'; overT = 0; Sound.play(''); Sound.fx('over'); }
}
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* not available */ } };
function hitFoe(e, d, sx, sy, how) {
  if (e.inv > 0 || e.dead || e.hp <= 0) return;
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2, a = Math.atan2(cy - sy, cx - sx);
  if (e.t === 'boss' && e.st !== 'stun') { if (how === 'bomb') stun(e); else { Sound.fx('clink'); e.inv = 12; pl.kx = -Math.cos(a) * 2.6; pl.ky = -Math.sin(a) * 2.6; burst((cx + sx) / 2, (cy + sy) / 2, '#fff0a0', 4); } return; }
  if (e.t === 'guard' && how === 'sword' && e.st !== 1) { const f = DIR[e.dir]; if (f[0] * -Math.cos(a) + f[1] * -Math.sin(a) > .75 && Math.random() < .5) { Sound.fx('clink'); e.inv = 14; e.kx = Math.cos(a) * 2; e.ky = Math.sin(a) * 2; pl.kx = -Math.cos(a) * 1.6; pl.ky = -Math.sin(a) * 1.6; e.st = 1; e.tm = 40; return; } }
  e.hp -= d; e.inv = e.t === 'boss' ? 14 : 20; const k = e.w > 16 ? .6 : 3; e.kx = Math.cos(a) * k; e.ky = Math.sin(a) * k; hitStop = 3; Sound.fx('hit'); buzz(12);
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  e.dead = 1; e.hp = 0; const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  if (e.t === 'boss') { e.dead = 0; e.st = 'die'; e.tm = 150; shots = []; Sound.play(''); return; }
  Sound.fx('die'); burst(cx, cy, e.t === 'slime' ? '#3fb6a8' : e.t === 'mother' ? '#e8628a' : e.t === 'crab' ? '#ea4b35' : '#fff', 12); burst(cx, cy, '#fff', 6);
  if (e.t === 'mother') { for (let i = 0; i < 3; i++) ents.push({ t: 'slime', pink: 1, foe: 1, hp: 1, w: 16, h: 16, x: Math.min(128, Math.max(16, cx - 8 + (i - 1) * 18)), y: Math.min(96, Math.max(16, cy - 8)), f: 0, st: 0, tm: 20 + i * 14, inv: 20, kx: (i - 1) * 2, ky: 0, z: 0, dir: 'D' }); shake = 10; }
  else DROPS(e.x, e.y, 1.1);
}
function stun(e) { if (e.st === 'stun' || e.st === 'die') return; e.st = 'stun'; e.tm = 170; e.inv = 0; e.kx = e.ky = 0; Sound.fx('boom'); shake = 12; burst(e.x + 20, e.y + 8, '#ffe45c', 18, 2.4); }

// ---- items ----
function ring() {
  if (tilesHit(pl.x + 4, pl.y + 8, 8, 7, c => c === '~' || c === '=')) { Sound.fx('no'); return say(G.tide ? 'The log would sink with you on it! Step onto dry ground first.' : 'The water would close over your head! Step onto dry ground first.'); }
  Sound.fx('bell'); buzz(60); burst(pl.x + 8, pl.y, '#ffe45c', 8); wave = { r: 0, from: G.tide, x: pl.x + 8, y: pl.y + 8 }; getting = 'bell';
}
function endWave() {
  G.tide = 1 - wave.from; wave = null; getting = null;
  for (const e of ents) {
    if (e.foe && e.t === 'boss') stun(e);
    else if (e.foe && e.t !== 'bat' && e.t !== 'mother' && solid(local(Math.floor((e.x + 8) / T), Math.floor((e.y + 10) / T)), 'foe')) { kill(e); burst(e.x + 8, e.y + 8, '#7cc0fa', 12); }
  }
}
function useItem(it) {
  if (it === 'bell') { if (!pl.z) ring(); }
  else if (it === 'feather') { if (!pl.z) { pl.z = .1; pl.vz = 2.25; Sound.fx('jump'); } }
  else if (it === 'bombs') { if (G.bombs <= 0) return Sound.fx('no'); if (ents.some(e => e.t === 'bomb')) return; G.bombs--; const d = DIR[pl.dir]; ents.push({ t: 'bomb', x: pl.x + d[0] * 11, y: pl.y + d[1] * 11 + 1, tm: 95 }); Sound.fx('fuse'); }
}
function explode(e) {
  const cx = e.x + 8, cy = e.y + 8, R = 25; e.dead = 1; Sound.fx('boom'); shake = 10; buzz(80); burst(cx, cy, '#ffe45c', 18, 2.6); burst(cx, cy, '#ff7a3c', 14, 2); burst(cx, cy, '#fff', 10, 1.6); parts.push({ ring: 1, x: cx, y: cy, t: 14, vx: 0, vy: 0 });
  for (const q of [...ents]) if (q.foe && Math.hypot(q.x + q.w / 2 - cx, q.y + q.h / 2 - cy) < R + q.w / 2) hitFoe(q, 3, cx, cy, 'bomb');
  if (Math.hypot(pl.x + 8 - cx, pl.y + 9 - cy) < R - 2) hurt(2, cx, cy);
  let opened = false;
  tilesHit(cx - 21, cy - 21, 42, 42, (c, tx, ty) => {
    const x = G.rx * 10 + tx, y = G.ry * 8 + ty; if (tx < 0 || ty < 0 || tx > 9 || ty > 7) return;
    if (c === 'B') { G.mod[`${G.map}:${x},${y}`] = 'D'; opened = true; }
    if (c === 'X') { opened = true; for (const d of [-1, 0, 1]) if (at(x, y + d) === 'X') G.mod[`${G.map}:${x},${y + d}`] = '.'; }
    if (c === 'b') cut(tx, ty);
  });
  if (opened) { setTimeout(() => Sound.fx('secret'), 350); save(); }
}
function cut(tx, ty) { tmp[`${G.map}:${G.rx * 10 + tx},${G.ry * 8 + ty}`] = '.'; Sound.fx('cut'); burst(tx * T + 8, ty * T + 8, '#2f9a4e', 8); burst(tx * T + 8, ty * T + 8, '#8edb5a', 5); if (Math.random() < .6) DROPS(tx * T, ty * T); }
function strike(x, y, w, h, d) {
  for (const e of [...ents]) if (e.foe && overlap(x, y, w, h, e.x + 1, e.y + (e.t === 'boss' ? 4 : 2) - e.z, e.w - 2, e.h - 3)) hitFoe(e, d, pl.x + 8, pl.y + 8, 'sword');
  for (const s of shots) if (overlap(x, y, w, h, s.x, s.y, 8, 8)) { s.dead = 1; burst(s.x + 4, s.y + 4, '#7cc0fa', 5); }
  tilesHit(x + 3, y + 3, w - 6, h - 6, (c, tx, ty) => { if (c === 'b') cut(tx, ty); });
}
function interact(look) { // look: only tell whether there is something
  const d = DIR[pl.dir], px = pl.x + 8 + d[0] * 11, py = pl.y + 11 + d[1] * 11;
  for (const e of ents) {
    if (e.t === 'chest' && !e.hidden && !e.open && overlap(px - 3, py - 3, 6, 6, e.x, e.y, 16, 16)) { if (look) return true; e.open = true; Sound.fx('door'); give(e.item, e); return true; }
    if (e.t === 'npc') { const r = 1; for (let i = 0; i <= r; i++) if (overlap(px - 4 + d[0] * 14 * i, py - 4 + d[1] * 14 * i, 8, 8, e.x, e.y, 16, 16)) { if (look) return true; talk(e); return true; } }
    if (e.t === 'good' && overlap(px - 6, py - 6, 12, 12, e.x, e.y, 16, 16)) { if (look) return true; buy(e); return true; }
  }
  const tx = Math.floor(px / T), ty = Math.floor(py / T), c = local(tx, ty);
  if (look) return c === 'S' || (c === 'K' && !G.keys[G.map]) || (c === 'Z' && !G.boss);
  if (c === 'S') { say(SIGNS[`${G.rx * 10 + tx},${G.ry * 8 + ty}`] || 'The paint has washed off.'); return true; }
  if (c === 'K' && !G.keys[G.map]) { say('Locked. A small key from somewhere in here should fit.'); return true; }
  if (c === 'Z' && !G.boss) { say('A great red door. It wants an equally great key.'); return true; }
  return false;
}
function openDoor(tx, ty) {
  const c = local(tx, ty), gx = G.rx * 10 + tx, gy = G.ry * 8 + ty;
  if (c === 'K' ? !G.keys[G.map] : !G.boss) return;
  if (c === 'K') G.keys[G.map]--; Sound.fx('door'); Sound.fx('secret');
  for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(gx + a, gy + b) === c) G.mod[`${G.map}:${gx + a},${gy + b}`] = '.';
  save();
}

// ---- player ----
function step(dx, dy) { // moves one axis, slides round corners
  if (dx) { const n = Math.sign(dx); for (let i = Math.abs(dx); i > 0; i -= 1) { const m = n * Math.min(1, i); if (!plBlocked(pl.x + m, pl.y)) pl.x += m; else return false; } }
  if (dy) { const n = Math.sign(dy); for (let i = Math.abs(dy); i > 0; i -= 1) { const m = n * Math.min(1, i); if (!plBlocked(pl.x, pl.y + m)) pl.y += m; else return false; } }
  return true;
}
const SW = { R: ['U', 'UR', 'R'], L: ['U', 'UL', 'L'], U: ['R', 'UR', 'U'], D: ['L', 'DL', 'D'] };
const VEC = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0], UR: [.75, -.75], UL: [-.75, -.75], DL: [-.75, .75], DR: [.75, .75] };
const SPIN = ['D', 'DR', 'R', 'UR', 'U', 'UL', 'L', 'DL', 'D'];
function swordDir() { if (pl.spin) return SPIN[Math.min(8, (24 - pl.spin) / 24 * 9 | 0)]; if (pl.atk) { const p = 15 - pl.atk; return SW[pl.dir][p < 3 ? 0 : p < 6 ? 1 : 2]; } return pl.charge > 8 ? pl.dir : null; }
function updatePlayer() {
  if (pl.inv > 0) pl.inv--;
  if (pl.fall) { if (--pl.fall === 0) { [pl.x, pl.y] = pl.entry; pl.inv = 0; if (plBlocked(pl.x, pl.y)) G.tide = 1 - G.tide; hurt(1, pl.x + 8, pl.y + 8); pl.kx = pl.ky = 0; } return; }
  if (pl.z > 0) { pl.z += pl.vz; pl.vz -= .165; if (pl.z <= 0) { pl.z = 0; } }
  if (inp.hit.A) { if (!interact() && G.sword && !pl.atk && !pl.spin) { pl.atk = 15; pl.charge = 0; Sound.fx('sword'); } if (dlg) return; }
  for (const it of ITEMS) if (inp.hit[it] && G.items.includes(it) && !pl.atk && !pl.spin) { useItem(it); if (dlg || wave) return; }
  if (pl.atk) pl.atk--; if (pl.spin) pl.spin--;
  if (G.sword && inp.held.A && !pl.atk && !pl.spin && pl.charge >= 0) { pl.charge++; if (pl.charge === 45) Sound.fx('charge'); }
  else if (!inp.held.A) { if (pl.charge >= 45 && !pl.atk) { pl.spin = 24; Sound.fx('spin'); } pl.charge = 0; }
  const sd = swordDir();
  if (sd && (pl.atk || pl.spin)) { const v = VEC[sd]; strike(pl.x + 8 + v[0] * 14 - 8, pl.y + 8 + v[1] * 14 - 8 - pl.z, 16, 16, G.sword * (pl.spin ? 2 : 1)); }
  let mx = inp.x, my = inp.y;
  if ((pl.atk && !pl.z) || pl.spin) mx = my = 0;
  if (Math.abs(pl.kx) + Math.abs(pl.ky) > .3) { if (pl.x + pl.kx > -3 && pl.x + pl.kx < 147) step(pl.kx, 0); if (pl.y + pl.ky > -6 && pl.y + pl.ky < 115) step(0, pl.ky); pl.kx *= .8; pl.ky *= .8; if (pl.inv > 56) mx = my = 0; }
  if (mx || my) {
    const sp = 1.2 * (mx && my ? .76 : 1) * (pl.charge > 8 ? .75 : 1);
    if (!(pl.charge > 8)) { if (mx && !my) pl.dir = mx > 0 ? 'R' : 'L'; else if (my && !mx) pl.dir = my > 0 ? 'D' : 'U'; else if (DIR[pl.dir][0] * mx + DIR[pl.dir][1] * my <= 0) pl.dir = mx > 0 ? 'R' : 'L'; }
    pl.walk++;
    const okx = !mx || step(mx * sp, 0), oky = !my || step(0, my * sp);
    if (!okx && !my) for (const o of [1, -1]) for (let k = 1; k <= 7; k++) if (!plBlocked(pl.x + mx, pl.y + o * k)) { step(0, o * .8); k = 99; }
    if (!oky && !mx) for (const o of [1, -1]) for (let k = 1; k <= 7; k++) if (!plBlocked(pl.x + o * k, pl.y + my)) { step(o * .8, 0); k = 99; }
    // pushing blocks and unlocking doors
    if ((!okx && !my) || (!oky && !mx)) {
      const d = DIR[pl.dir], px = pl.x + 8 + d[0] * 8, py = pl.y + 11 + d[1] * 8, b = ents.find(e => e.t === 'block' && !e.mv && overlap(px - 1, py - 1, 2, 2, e.x, e.y, 16, 16));
      const tx = Math.floor(px / T), ty = Math.floor(py / T), c = local(tx, ty);
      if (c === 'K' || c === 'Z') openDoor(tx, ty);
      if (b && ++pl.push > 14) { pl.push = 0; const nx = b.x / T + d[0], ny = b.y / T + d[1], n = local(nx, ny); if (!solid(n) && !'OCE'.includes(n) && nx > 0 && nx < 9 && ny > 0 && ny < 7 && !ents.some(e => (isSolidEnt(e) || e.foe) && e !== b && overlap(nx * T + 1, ny * T + 1, 14, 14, e.x, e.y, 16, 16))) { b.mv = 16; b.dx = d[0]; b.dy = d[1]; Sound.fx('push'); } }
      else if (!b) pl.push = 0;
    } else pl.push = 0;
  } else { pl.push = 0; pl.walk = 0; }
  // what lies underfoot
  const fx = Math.floor((pl.x + 8) / T), fy = Math.floor((pl.y + 12) / T), c = local(fx, fy);
  const over = [-3, 3].every(o => local(Math.floor((pl.x + 8 + o) / T), fy) === 'O' && local(fx, Math.floor((pl.y + 12 + o) / T)) === 'O'); // forgiving edges
  if (!pl.z && over) { pl.fall = 40; pl.charge = pl.atk = 0; pl.x = fx * T; pl.y = fy * T - 2; Sound.fx('fall'); return; }
  if (!pl.z && 'Dd'.includes(c)) {
    const k = `${G.rx * 10 + fx},${G.ry * 8 + fy}`, m = DOORS[k];
    if (m) { G.ret = [G.rx, G.ry, fx * T, (fy + 1) * T - 1]; const r = MAPS[m], ry = r.h - 1; return warp(m, r.w === 3 ? 1 : 0, ry, 72, 90, 'U'); }
  }
  if (c === 'E' && pl.y > 98) { const r = G.ret || [1, 2, 48, 95]; return warp('over', r[0], r[1], r[2], r[3], 'D'); }
  if (!latch && !tilesHit(pl.x + 2, pl.y + 6, 12, 11, q => q === 'C')) { latch = true; if (M().rooms[`${G.rx},${G.ry}`].join('').includes('C') && !cOpen()) Sound.fx('door'); }
  // leaving the screen
  const nx = pl.x < -4 ? -1 : pl.x > 148 ? 1 : 0, ny = pl.y < -7 ? -1 : pl.y > 116 ? 1 : 0;
  if (nx || ny) {
    if (!M().rooms[`${G.rx + nx},${G.ry + ny}`]) { pl.x = Math.max(-3, Math.min(147, pl.x)); pl.y = Math.max(-6, Math.min(115, pl.y)); return; }
    const old = { rx: G.rx, ry: G.ry, tmp: tmp, lat: latch };
    const to = [nx > 0 ? 1 : nx < 0 ? 143 : pl.x, ny > 0 ? -5 : ny < 0 ? 112 : pl.y];
    const from = [pl.x - nx * VW, pl.y - ny * PH];
    enterRoom(G.rx + nx, G.ry + ny); clearArrival(...to); parts = [];
    pl.charge = 0; trans = { nx, ny, t: 0, len: nx ? 34 : 28, old, from, to }; pl.entry = to;
  }
}

// ---- creatures ----
function foeMove(e, dx, dy, fly) {
  const free = (x, y) => { const b = e.w > 16 ? 4 : 2; if (x < 8 || y < 8 || x + e.w > 152 || y + e.h > 122) return false; return fly || !tilesHit(x + b, y + 5, e.w - b * 2, e.h - 7, c => solid(c, 'foe')) && !ents.some(q => q.t === 'block' && overlap(x + 2, y + 4, 12, 11, q.x, q.y, 16, 16)); };
  let ok = true; if (dx) { if (free(e.x + dx, e.y)) e.x += dx; else ok = false; } if (dy) { if (free(e.x, e.y + dy)) e.y += dy; else ok = false; } return ok;
}
const shoot = (x, y, vx, vy) => { shots.push({ x: x - 4, y: y - 4, vx, vy, t: 160 }); Sound.fx('shot'); };
function updateFoe(e) {
  e.f++; if (e.inv > 0) e.inv--;
  if (Math.abs(e.kx) + Math.abs(e.ky) > .2) { foeMove(e, e.kx, e.ky, e.t === 'bat'); e.kx *= .82; e.ky *= .82; if (e.w === 16) return; }
  const dx = pl.x - e.x - (e.w - 16) / 2, dy = pl.y - e.y - (e.h - 16) / 2, dist = Math.hypot(dx, dy) || 1;
  e.tm--;
  if (e.t === 'slime' || e.t === 'mother') {
    const big = e.t === 'mother';
    if (e.st === 0 && e.tm <= 0) { e.st = 1; e.vz = big ? 2.9 : 1.9; const s = dist < 90 || big ? 1 : Math.random() < .5 ? 1 : -1, a = Math.atan2(dy, dx) + (Math.random() - .5) * (big ? .3 : .9); e.vx = Math.cos(a) * (big ? 1.15 : .85) * s; e.vy = Math.sin(a) * (big ? 1.15 : .85) * s; }
    if (e.st === 1) { e.z += e.vz; e.vz -= .16; foeMove(e, e.vx, e.vy); if (e.z <= 0) { e.z = 0; e.st = 0; e.tm = big ? 24 + e.hp * 4 : 35 + Math.random() * 40 | 0; if (big) { shake = 6; Sound.fx('push'); burst(e.x + 16, e.y + 28, '#fff', 6); if (e.hp <= 5) for (const s of [-1, 1]) shoot(e.x + 16, e.y + 24, s * 1.2, 0); } } }
  } else if (e.t === 'crab') {
    if (e.tm <= 0) { e.st = (e.st + 1) % 2; e.tm = e.st ? 50 + Math.random() * 50 | 0 : 34; if (e.st) { e.dir = 'UDLRLR'[Math.random() * 6 | 0]; } else if (dist < 100) { const s = 1.25; setTimeout(() => { if (!e.dead && ents.includes(e) && state === 'play' && !dlg && !trans) { const ddx = pl.x - e.x, ddy = pl.y - e.y, h = Math.abs(ddx) > Math.abs(ddy); shoot(e.x + 8, e.y + 8, h ? Math.sign(ddx) * s : 0, h ? 0 : Math.sign(ddy) * s); } }, 280); } }
    if (e.st) { const d = DIR[e.dir]; if (!foeMove(e, d[0] * .6, d[1] * .4)) e.dir = 'UDLR'[Math.random() * 4 | 0]; }
  } else if (e.t === 'bat') {
    if (e.st === 0) { if (dist < 62 || e.tm < -160) { e.st = 1; e.tm = 100; e.a = Math.atan2(dy, dx); } }
    else { e.a += Math.sin(e.f * .06) * .09 + Math.sin(Math.atan2(dy, dx) - e.a) * .03; if (!foeMove(e, Math.cos(e.a) * 1.05, Math.sin(e.a) * 1.05, 1)) e.a += 1.7; if (e.tm <= 0) { e.st = 0; e.tm = 40; } }
  } else if (e.t === 'guard') {
    if (e.st === 1) { if (e.tm <= 0) e.st = 0; return; }
    if (dist < 74) { if (e.f % 12 === 0) e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'); foeMove(e, dx / dist * .66, 0); foeMove(e, 0, dy / dist * .66); }
    else { if (e.tm <= 0) { e.tm = 40 + Math.random() * 50 | 0; e.dir = 'UDLR'[Math.random() * 4 | 0]; } const d = DIR[e.dir]; if (!foeMove(e, d[0] * .45, d[1] * .45)) e.tm = 0; }
  } else if (e.t === 'boss') updateBoss(e, dx, dy, dist);
  // touch
  const m = e.t === 'boss' ? 7 : e.w > 16 ? 6 : 3;
  if (e.st !== 'stun' && e.st !== 'die' && !e.dead && e.z < 9 && pl.z < 7 && overlap(pl.x + 4, pl.y + 5, 8, 9, e.x + m, e.y + m, e.w - m * 2, e.h - m * 2)) hurt(e.t === 'boss' || e.t === 'guard' ? 2 : 1, e.x + e.w / 2, e.y + e.h / 2);
}
function updateBoss(e, dx, dy, dist) {
  const mad = e.hp <= 8;
  if (e.st === 0) { e.st = 'walk'; e.tm = 90; e.s = 1; }
  if (e.st === 'walk') { if (!foeMove(e, e.s * (mad ? 1.1 : .75), 0)) e.s *= -1; foeMove(e, 0, Math.sign(dy) * .3); if (e.tm % (mad ? 40 : 60) === 0) { const a = Math.atan2(dy, dx); for (const o of mad ? [-.4, 0, .4] : [0]) shoot(e.x + 20, e.y + 26, Math.cos(a + o) * 1.35, Math.sin(a + o) * 1.35); } if (e.tm <= 0) { e.st = 'aim'; e.tm = mad ? 26 : 40; } }
  else if (e.st === 'aim') { if (e.tm <= 0) { e.st = 'charge'; e.tm = 80; const s = mad ? 2.5 : 2; e.vx = dx / dist * s; e.vy = dy / dist * s; Sound.fx('spin'); } }
  else if (e.st === 'charge') { const a = foeMove(e, e.vx, 0), b = foeMove(e, 0, e.vy); if (e.tm <= 0 || (!a && !b) || (!a && Math.abs(e.vx) > 1) || (!b && Math.abs(e.vy) > 1)) { e.st = 'walk'; e.tm = 100; shake = 8; Sound.fx('push'); } }
  else if (e.st === 'stun') { if (e.tm <= 0) { e.st = 'walk'; e.tm = 70; } }
  else if (e.st === 'die') {
    if (e.tm % 10 === 0) { const x = e.x + Math.random() * 40, y = e.y + Math.random() * 34; burst(x, y, '#ffe45c', 10, 2); burst(x, y, '#fff', 6); Sound.fx('hit'); shake = 5; }
    if (e.tm <= 0) { e.dead = 1; Sound.fx('boom'); shake = 16; G.won = 1; G.hp = G.max; getting = 'bell'; say(['The old crab drops its stolen shell, says something rude in Crab, and scuttles off sideways.', 'The great bell is free. Wren sets a shoulder to it, and pushes...'], () => { getting = null; Sound.fx('bell'); fade = { t: 0, slow: 1, mid() { state = 'end'; endT = 0; Sound.play('end'); const t = G.time; G.map = 'over'; G.rx = 1; G.ry = 2; G.tide = 0; G.ret = null; pl.entry = [72, 96]; checkpoint(); G.time = t; } }; }); }
  }
}
function updateEnts() {
  for (const e of [...ents]) {
    if (e.dead) continue;
    if (e.foe) updateFoe(e);
    else if (e.t === 'bomb') { e.tm--; if (e.tm % 24 === 0) Sound.fx('fuse'); if (e.tm <= 0) explode(e); }
    else if (e.t === 'drop') { if (e.z > 0 || e.vz > 0) { e.z += e.vz; e.vz -= .14; if (e.z < 0) { e.z = 0; e.vz = 0; } } e.life--; if (e.life <= 0) e.dead = 1; const v = swordDir(), q = v && VEC[v]; if (overlap(pl.x + 2, pl.y + 3, 12, 13, e.x + 3, e.y + 3, 10, 11) || (q && overlap(pl.x + q[0] * 14, pl.y + q[1] * 14, 16, 16, e.x + 3, e.y + 3, 10, 11) && e.life < 460)) { e.dead = 1; if (e.k === 'heart') { G.hp = Math.min(G.max, G.hp + 2); Sound.fx('heart'); } else if (e.k === 'shell') { G.shells = Math.min(999, G.shells + 1 + (Math.random() * 3 | 0)); Sound.fx('shell'); } else { G.bombs = Math.min(10, G.bombs + 2); Sound.fx('shell'); } } }
    else if (e.t === 'block' && e.mv) { e.mv--; e.x += e.dx; e.y += e.dy; if (!e.mv && local(e.x / T, e.y / T) === '_') { G.flags['plate:' + rkey()] = 1; Sound.fx('door'); Sound.fx('secret'); shake = 6; save(); } }
  }
  for (const s of shots) {
    s.x += s.vx; s.y += s.vy; if (--s.t <= 0) s.dead = 1;
    if (tilesHit(s.x + 2, s.y + 2, 4, 4, c => c === undefined || (solid(c) && !'W~='.includes(c)))) { s.dead = 1; burst(s.x + 4, s.y + 4, '#7cc0fa', 4); }
    if (s.x < -8 || s.y < -8 || s.x > VW || s.y > PH) s.dead = 1;
    if (!s.dead && pl.z < 8 && overlap(pl.x + 4, pl.y + 4, 8, 10, s.x + 1, s.y + 1, 6, 6)) { s.dead = 1; hurt(1, s.x + 4, s.y + 4); }
  }
  const had = ents.some(e => e.foe); ents = ents.filter(e => !e.dead); shots = shots.filter(s => !s.dead);
  if (had && !ents.some(e => e.foe)) {
    const k = rkey(), str = M().rooms[`${G.rx},${G.ry}`].join(''), cage = str.includes('C') && !str.includes('_'), ch = ents.filter(e => e.t === 'chest' && e.hidden);
    if ((M().dungeon || M().theme === 'cave') && (cage || ch.length) && !G.flags['clr:' + k]) { G.flags['clr:' + k] = 1; ch.forEach(e => { e.hidden = false; burst(e.x + 8, e.y + 8, '#fff', 14); }); Sound.fx('secret'); if (cage) Sound.fx('door'); Sound.play(M().song); save(); }
  }
}

// ---- main update ----
const titleRows = () => (used() ? ['Continue', 'New game', 'Save files'] : ['New game']);
function update() {
  if (inp.hit.settings && !fade) { if (cfg) { cfg = null; pl.charge = -1; } else openCfg('main'); Sound.fx('ok'); return; }
  if (cfg) return updateSettings();
  tick++; if (shake > 0) shake--; if (nameT > 0) nameT--;
  for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += .06; p.t--; } parts = parts.filter(p => p.t > 0);
  if (fade) { fade.t += fade.slow ? .5 : 1; if (fade.t === 14) { fade.mid(); } if (fade.t >= 28) fade = null; return; }
  if (state === 'title') {
    const n = lastFile(), o = titleRows(); if ((inp.hit.up || inp.hit.down) && o.length > 1) { titleSel = (titleSel + (inp.hit.up ? o.length - 1 : 1)) % o.length; Sound.fx('ok'); }
    if (inp.hit.A || inp.hit.start) { const r = o[titleSel]; if (r === 'Continue') playFile(n); else if (r === 'New game' && freeFile()) playFile(freeFile()); else { openCfg('files', prefs.slot - 1); Sound.fx('ok'); } }
    return;
  }
  if (state === 'over') { overT++; if (overT > 80 && (inp.hit.A || inp.hit.B || inp.hit.start)) { fade = { t: 0, mid() { const s = G; s.hp = Math.max(6, Math.ceil(s.max / 4) * 2); resume(s); save(); } }; } return; }
  if (state === 'end') { endT++; if (endT > 900 && (inp.hit.A || inp.hit.B || inp.hit.start)) fade = { t: 0, mid() { state = 'title'; titleSel = 0; Sound.play('title'); } }; return; }
  if (state === 'menu') { menuT++; if (inp.hit.start || inp.hit.A || inp.hit.B) { state = 'play'; Sound.fx('ok'); } return; }
  G.time++;
  if (dlg) {
    const d = dlg, len = d.p[d.i].join('').length; if (d.n < len) { d.n += inp.held.B ? 3 : .8; if (tick % 4 === 0) Sound.fx('text'); }
    const last = d.i === d.p.length - 1;
    if (last && d.choice && d.n >= len && (inp.hit.left || inp.hit.right || inp.hit.up || inp.hit.down)) { d.sel = 1 - d.sel; Sound.fx('ok'); }
    if (inp.hit.A || (inp.hit.B && !d.choice)) { if (d.n < len) d.n = len; else if (!last) { d.i++; d.n = 0; } else { dlg = null; pl.charge = -1; if (d.done) d.done(d.sel === 0); } }
    return;
  }
  if (wave) { wave.r += 4.2; if (wave.r > 215) endWave(); return; }
  if (trans) { trans.t++; const k = trans.t / trans.len; pl.x = trans.from[0] + (trans.to[0] - trans.from[0]) * k; pl.y = trans.from[1] + (trans.to[1] - trans.from[1]) * k; pl.walk++; if (trans.t >= trans.len) { trans = null; [pl.x, pl.y] = pl.entry; if (plBlocked(pl.x, pl.y)) unstick(); checkpoint(); } return; }
  if (inp.hit.start) { state = 'menu'; menuT = 0; Sound.fx('ok'); return; }
  if (hitStop > 0) { hitStop--; return; }
  updatePlayer(); if (dlg || wave || trans || fade || state !== 'play') return;
  updateEnts();
}
function unstick() { for (let r = 1; r < 16; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) if (!plBlocked(pl.x + a, pl.y + b)) { pl.x += a; pl.y += b; pl.entry = [pl.x, pl.y]; return; } }

// ---- settings ----
function setPref(k, v) {
  prefs[k] = v; try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (e) { /* private mode */ }
  applyPrefs();
}
function applyPrefs() {
  lang = prefs.lang; paintCase(prefs.case); Sound.set(prefs.sound); document.documentElement.lang = lang;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = tr(e.dataset.t);
  for (const e of document.querySelectorAll('[data-l]')) e.setAttribute('aria-label', tr(e.dataset.l));
  nameDial();
  if (dlg) { dlg.p = wrap(dlg.pages, dlg.vars); dlg.i = Math.min(dlg.i, dlg.p.length - 1); dlg.n = 999; }
}
// Full screen: browsers only allow it right after a finished tap or key press, and not at all on iPhones (there the row is left out).
const canFull = !!(document.fullscreenEnabled && document.documentElement.requestFullscreen), isFull = () => !!document.fullscreenElement;
function toggleFull() {
  const go = () => { const p = isFull() ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p) p.catch(() => Sound.fx('no')); };
  if (isFull() || !navigator.userActivation || navigator.userActivation.isActive) go(); else addEventListener('pointerup', go, { once: true, capture: true });
}
// cfg: { page, sel, f (save file number), top (page it was opened on) }
const freeFile = () => files.findIndex(f => !f) + 1, used = () => files.some(Boolean);
const PAGES = {
  main: () => ['Language', 'Sound', ...(canFull ? ['Fullscreen'] : []), 'Case', 'Save files', 'Back'],
  files: () => [...files.map((f, i) => i + 1), 'Back'],
  file: () => ['Play', freeFile() ? 'Copy' : 'Copy (no free file)', ...(playing(cfg.f) ? [] : ['Delete']), 'Back'],
  del: () => ['No, keep it', 'Yes, delete it']
};
const playing = n => state !== 'title' && prefs.slot === n;
const openCfg = (page, sel = 0) => { cfg = { f: 0, top: page, ...cfg, page, sel }; };
function goBack() {
  const p = cfg.page; if (p === cfg.top) { cfg = null; pl.charge = -1; }
  else if (p === 'files') openCfg('main', PAGES.main().indexOf('Save files')); else openCfg(p === 'del' ? 'file' : 'files', p === 'del' ? 0 : cfg.f - 1);
}
// Starts or continues a save file. The running game is saved first.
function playFile(n) {
  if (G && state !== 'title') save();
  cfg = null; Sound.fx('secret');
  fade = { t: 0, mid() {
    setPref('slot', n); const s = files[n - 1]; if (s) return resume(JSON.parse(JSON.stringify(s)));
    resume(fresh()); save(); say(['Murrow Isle. Morning. Ninth day of high water.', 'Move with the pad. The hand talks, opens things and turns the page.']);
  } };
}
function change(row, d) {
  const f = cfg.f;
  if (row === 'Language') setPref('lang', next(LANGS, prefs.lang, d));
  else if (row === 'Case') setPref('case', next(CASES, prefs.case, d));
  else if (row === 'Sound') setPref('sound', !prefs.sound);
  else if (row === 'Fullscreen') toggleFull();
  else if (row === 'Save files') openCfg('files', prefs.slot - 1);
  else if (typeof row === 'number') { if (!files[row - 1]) return playFile(row); openCfg('file'); cfg.f = row; }
  else if (row === 'Play') return playing(f) ? (cfg = null, pl.charge = -1, Sound.fx('ok')) : playFile(f);
  else if (row === 'Copy') { if (playing(f)) save(); const n = freeFile(); putFile(n, files[f - 1]); openCfg('files', n - 1); return Sound.fx('secret'); }
  else if (row === 'Delete') openCfg('del');
  else if (row === 'Yes, delete it') { putFile(f, null); titleSel = 0; if (cfg.top === 'files' && !used()) cfg = null; else openCfg('files', f - 1); return Sound.fx('die'); }
  else if (row === 'Copy (no free file)') return Sound.fx('no');
  else goBack();
  Sound.fx('ok');
}
const next = (o, k, d) => { const l = Object.keys(o); return l[(l.indexOf(k) + d + l.length) % l.length]; };
const DIAL = ['Language', 'Sound', 'Fullscreen', 'Case'];
function updateSettings() {
  const h = inp.hit, r = PAGES[cfg.page](), n = r.length, row = r[cfg.sel];
  if (h.up || h.down) { cfg.sel = (cfg.sel + (h.up ? n - 1 : 1)) % n; Sound.fx('ok'); }
  else if (h.B) { goBack(); Sound.fx('ok'); }
  else if (h.start) { cfg = null; pl.charge = -1; Sound.fx('ok'); }
  else if (h.A) change(row, 1);
  else if ((h.left || h.right) && DIAL.includes(row)) change(row, h.left ? -1 : 1);
}
const RH = 15; // row height
const cfgBox = () => { const n = PAGES[cfg.page]().length, h = n * RH + (cfg.page === 'main' ? 38 : 24), y = (VH - h) / 2 | 0; return { y, h, row: i => y + 19 + i * RH }; };
function drawSettings() {
  g.fillStyle = 'rgba(27,18,51,.6)'; g.fillRect(0, 0, VW, VH);
  const b = cfgBox(), main = cfg.page === 'main', s = files[cfg.f - 1], mid = (t, y, c) => text(g, t, (VW - textW(t)) / 2 | 0, y, c);
  box(12, b.y, 136, b.h); mid(main ? tr('Settings') : cfg.page === 'files' ? tr('Save files') : cfg.page === 'del' ? tr('Delete file {n}?', { n: cfg.f }) : `${cfg.f}: ${place({ ...s, ...s.cp })}`, b.y + 7, '#ffd02e');
  const val = { Language: LANGS[lang], Sound: tr(prefs.sound ? 'On' : 'Off'), Fullscreen: tr(isFull() ? 'On' : 'Off'), Case: tr(CASES[prefs.case].name) };
  PAGES[cfg.page]().forEach((l, i) => {
    const y = b.row(i), on = cfg.sel === i, c = on ? '#ffd02e' : '#fff', v = val[l]; if (on) rect(16, y, 128, 14, '#28509c');
    if (typeof l === 'number') return drawFile(l, y, c);
    text(g, tr(l), 22, y + 4, c); if (v) { text(g, '<', 84, y + 4, c); text(g, '>', 136, y + 4, c); text(g, v, 112 - textW(v) / 2 | 0, y + 4, c); }
  });
  if (main) mid(`Version ${VERSION}`, b.y + b.h - 14, '#8cc4ff');
}
function drawFile(n, y, c) { // number, hearts, things found, time played
  const s = files[n - 1]; text(g, '' + n, 20, y + 4, c); if (playing(n)) rect(27, y + 6, 3, 3, '#ef3b4a');
  if (!s) return text(g, tr('New game'), 34, y + 4, c === '#fff' ? '#8cc4ff' : c);
  g.drawImage(SPR.heart[0], 3, 4, 10, 11, 32, y + 2, 10, 11); text(g, '' + s.max / 2, 43, y + 4, c);
  [s.sword && (s.sword > 1 ? 'sword2' : 'sword'), ...['bell', 'bombs', 'feather'].map(i => s.items.includes(i) && ICON[i])].forEach((k, i) => { if (k) spr(k, 55 + i * 15, y - 1); });
  const t = s.won ? '*' + played(s) : played(s); text(g, t, 142 - textW(t), y + 4, c);
}

// ---- item buttons: each lies on the display when its item is found, then moves into the housing ----
const ITEMS = ['bell', 'bombs', 'feather'], btn = n => document.querySelector(`.ab [data-b=${n}]`), act = btn('A');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), faces = {};
function face(n, icon) { if (faces[n] === icon) return; faces[n] = icon; const q = btn(n).querySelector('canvas').getContext('2d'); q.clearRect(0, 0, 16, 16); q.drawImage(SPR[icon][0], 0, 0); }
// Around the puffer button: a dial of ten segments, one lit for each puffer in the bag, growing like on an old car heater.
let lit = -1;
const dial = Array.from({ length: 10 }, (_, i) => {
  const at = (r, deg) => { const a = deg * Math.PI / 180; return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`; }; // degrees clockwise from the top
  const a = -135 + i * 27.4, b = a + 23.4, r = 55, q = r + 2.5 + i * .65, p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', `M${at(r, a)}A${r} ${r} 0 0 1 ${at(r, b)}L${at(q, b)}A${q} ${q} 0 0 0 ${at(q, a)}Z`); btn('bombs').querySelector('svg').append(p); return p;
});
function nameDial() { btn('bombs').setAttribute('aria-label', tr('Set down a puffer, {n} left', { n: Math.max(0, lit) })); }
function syncButtons() {
  const on = !!G && state !== 'title';
  // the round one is a hand until there is a sword, and whenever there is something to talk to, open or answer
  face('A', on && G.sword && (shown === act || (state === 'play' && !cfg && !dlg && !interact(true))) ? (G.sword > 1 ? 'sword2' : 'sword') : 'hand');
  for (const n of ITEMS) { face(n, ICON[n]); const h = !(on && G.items.includes(n)) || teach === n; if (btn(n).hidden !== h) btn(n).hidden = h; }
  const n = on ? G.bombs : 0; if (n === lit) return; lit = n;
  dial.forEach((d, i) => d.classList.toggle('lit', i < n)); btn('bombs').classList.toggle('empty', !n); nameDial();
}
function placeBtn() { // over the plate that drawTeach paints
  const el = shown; el.style.transform = 'none'; const r = el.getBoundingClientRect(), s = cvs.getBoundingClientRect(), k = s.width / VW, z = (el === act || el.dataset.b !== 'bombs' ? 33 : 28) * k / r.height; // the puffers bring their dial
  return el.style.transform = `translate(${s.left + 80 * k - r.left - r.width / 2}px,${s.top + 42 * k - r.top - r.height / 2}px) scale(${z})`;
}
function showBtn(n) {
  teach = false; shown = btn(n); syncButtons(); shown.style.zIndex = 3; const at = placeBtn();
  shown.animate([{ transform: at + ' scale(0)' }, { transform: at + ' scale(1.15)', offset: .7 }, { transform: at }], { duration: calm.matches ? 1 : 320, easing: 'ease-out' });
}
function landBtn() {
  const el = shown, from = el.style.transform; shown = null; el.style.transform = '';
  el.animate([{ transform: from, easing: 'ease-out' }, { transform: from + ' translateY(-18%) scale(1.12) rotate(-8deg)', offset: .25, easing: 'ease-in' }, { transform: 'translate(0,5px) scale(1.06,.84)', offset: .82, easing: 'ease-out' }, { transform: 'none' }], { duration: calm.matches ? 1 : 900 })
    .onfinish = () => { if (shown !== el) el.style.zIndex = ''; };
  setTimeout(() => { Sound.fx('push'); Sound.fx('ok'); buzz(25); }, calm.matches ? 0 : 740);
}
function drawTeach() { // a piece of the yellow housing for the button to lie on
  g.fillStyle = 'rgba(27,18,51,.6)'; g.fillRect(0, 0, VW, PH);
  rect(36, 23, 88, 42, INK); rect(37, 22, 86, 44, INK); const c = CASES[prefs.case]; rect(37, 23, 86, 42, c.y); rect(37, 62, 86, 3, c.y3); rect(37, 23, 86, 1, '#ffffffa0');
}

// ---- drawing ----
const spr = (n, x, y, f = 0, w = 0) => { const s = SPR[n]; if (s) g.drawImage(s[(w ? 2 : 0) + (f ? 1 : 0)], Math.round(x), Math.round(y)); };
const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const shadow = (x, y, w) => { g.fillStyle = 'rgba(20,12,50,.38)'; g.fillRect(Math.round(x - w / 2), Math.round(y), w, 2); g.fillRect(Math.round(x - w / 2 + 1), Math.round(y - 1), w - 2, 4); };
function drawRoom(rx, ry, ox, oy, mod, lat) {
  const keepT = tmp, keepL = latch, kx = G.rx, ky = G.ry; if (mod) { tmp = mod; latch = lat; G.rx = rx; G.ry = ry; }
  const m = M(), fr = (tick / 22 | 0) % 3, co = m.rooms[`${rx},${ry}`].join('').includes('C') && cOpen(), pf = !!G.flags['plate:' + `${G.map}:${rx},${ry}`];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 10; x++) {
    let td = G.tide; if (wave) td = Math.hypot(x * T + 8 - wave.x, y * T + 8 - wave.y) < wave.r ? 1 - wave.from : wave.from;
    const gx = rx * 10 + x, gy = ry * 8 + y, c = at(gx, gy) || '#';
    drawTile(g, c, ox + x * T, oy + y * T, gx, gy, m, at, td, fr, c === '_' ? pf : co);
  }
  if (G.map === 'over' && rx === 3 && ry === 3) drawLighthouse(g, ox + 48, oy + 16, tick >> 4);
  if (mod) { tmp = keepT; latch = keepL; G.rx = kx; G.ry = ky; }
}
function drawSword(d, x, y) {
  const v = VEC[d], L = 15, col = G.sword > 1 ? ['#fff', '#ff947c'] : ['#fff', '#8cc4ff'], diag = v[0] && v[1], sx = Math.sign(v[0]), sy = Math.sign(v[1]);
  const put = (a, b, w, h, c) => rect(Math.round(x + a), Math.round(y + b), w, h, c);
  if (!diag) { if (sy) { const y0 = sy < 0 ? -L - 6 : 7; put(-2, y0, 5, L, INK); put(-1, y0 + 1, 1, L - 2, col[0]); put(0, y0 + 1, 2, L - 2, col[1]); put(-4, sy < 0 ? -9 : 9, 9, 3, INK); put(-3, sy < 0 ? -8 : 10, 7, 1, '#ffd02e'); } else { const x0 = sx < 0 ? -L - 6 : 7; put(x0, -1, L, 5, INK); put(x0 + 1, 0, L - 2, 1, col[0]); put(x0 + 1, 1, L - 2, 2, col[1]); put(sx < 0 ? -9 : 9, -3, 3, 9, INK); put(sx < 0 ? -8 : 10, -2, 1, 7, '#ffd02e'); } }
  else { for (let i = 0; i < 12; i++) put(sx * (6 + i) - 2, sy * (6 + i) - 2, 5, 5, INK); for (let i = 0; i < 12; i++) { put(sx * (6 + i) - 1, sy * (6 + i) - 1, 3, 3, col[1]); } for (let i = 0; i < 12; i++) put(sx * (6 + i), sy * (6 + i) - 1, 1, 1, col[0]); put(sx * 7 - 3, sy * 7 - 1, 7, 3, INK); put(sx * 7 - 2, sy * 7, 5, 1, '#ffd02e'); }
}
function drawPlayer() {
  if (pl.fall) { const k = pl.fall / 40; if (k < .3) return; const s = Math.max(1, 16 * (k - .2) | 0); g.drawImage(SPR.heroD[0], Math.round(pl.x + 8 - s / 2), Math.round(pl.y + 10 - s / 2), s, s); return; }
  if (pl.inv > 0 && (pl.inv >> 2) % 2 && !dlg) return;
  const y = pl.y - pl.z; if (pl.z) shadow(pl.x + 8, pl.y + 14, 10);
  if (getting) { spr('heroG', pl.x, y); spr(getting, pl.x + (getting === 'bell' && wave ? Math.sin(tick * .6) * 2 : 0) - 5 + 5, y - 14); return; }
  const sd = swordDir(), up = sd && sd.includes('U'); if (sd && up) drawSword(sd, pl.x + 7, y + 9);
  const f = (pl.walk >> 3) % 2, st = pl.walk || pl.atk || pl.z, lean = pl.atk && pl.atk < 11 ? DIR[pl.dir] : [0, 0];
  let n, fl = 0; if (pl.spin) { const q = SPIN[Math.min(8, (24 - pl.spin) / 24 * 9 | 0)]; n = q.includes('U') ? 'heroU' : q === 'D' ? 'heroD' : 'heroR'; fl = q.includes('L'); }
  else if (pl.dir === 'D') { n = st ? 'heroD2' : 'heroD'; fl = f; } else if (pl.dir === 'U') { n = st ? 'heroU2' : 'heroU'; fl = f; } else { n = st && (f || pl.atk) ? 'heroR2' : 'heroR'; fl = pl.dir === 'L'; }
  spr(n, pl.x + lean[0] * 2, y + lean[1] * 2, fl, pl.charge >= 45 && tick % 6 < 2);
  if (sd && !up) drawSword(sd, pl.x + 7, y + 9);
}
function drawEnt(e) {
  const a = (tick >> 3) % 2, w = e.inv > 0 && e.inv % 6 > 2;
  switch (e.t) {
    case 'npc': if (e.k === 'note') { rect(e.x + 4, e.y + 3, 9, 7, INK); rect(e.x + 5, e.y + 4, 7, 5, '#fff'); rect(e.x + 6, e.y + 5, 5, 1, '#8c98cc'); rect(e.x + 6, e.y + 7, 4, 1, '#8c98cc'); } else if (e.k === 'moth') { shadow(e.x + 8, e.y + 15, 8); spr('moth', e.x, e.y - 3 + Math.sin(tick * .07) * 2, (tick >> 5) % 2); } else spr(e.k, e.x, e.y - ((tick >> 5) % 2 && e.k !== 'shop' ? 1 : 0)); break;
    case 'good': { const n = { heart: 'heart', bomb: 'bomb', vessel: 'vessel' }[e.k]; spr(n, e.x, e.y - 5); const p = '' + GOODS[e.k][0], pw = textW(p); rect(e.x + 6 - pw / 2 | 0, e.y - 13, pw + 4, 9, INK); text(g, p, (e.x + 6 - pw / 2 | 0) + 2, e.y - 12, '#ffd02e'); break; }
    case 'chest': if (!e.hidden) spr(e.open ? 'chestO' : 'chest', e.x, e.y); break;
    case 'block': spr('block', e.x, e.y); break;
    case 'bomb': spr('bomb', e.x, e.y + (e.tm < 40 && e.tm % 8 < 4 ? -1 : 0), 0, e.tm < 45 && e.tm % 8 < 4); break;
    case 'drop': if (e.life < 120 && tick % 6 < 3) break; shadow(e.x + 8, e.y + 14, 6); spr(e.k, e.x, e.y - e.z); break;
    case 'slime': shadow(e.x + 8, e.y + 14, 10); { const sq = !e.z && e.tm < 12; g.drawImage(SPR[e.pink ? 'slimeR' : 'slime'][w ? 2 : 0], Math.round(e.x - (sq ? 1 : 0)), Math.round(e.y - e.z + (sq ? 2 : 0)), sq ? 18 : 16, sq ? 14 : 16); } break;
    case 'mother': shadow(e.x + 16, e.y + 29, 24); { const sq = !e.z && e.tm < 14 ? 4 : 0; g.drawImage(SPR.slimeR[w ? 2 : 0], Math.round(e.x - sq / 2), Math.round(e.y - e.z + sq), 32 + sq, 32 - sq); } break;
    case 'crab': spr(e.st && a ? 'crab2' : 'crab', e.x, e.y, 0, w); break;
    case 'bat': shadow(e.x + 8, e.y + 15, 7); spr(e.st ? (a ? 'bat' : 'bat2') : 'bat2', e.x, e.y - (e.st ? 3 : 0), 0, w); break;
    case 'guard': spr('guard', e.x, e.y - (a && e.st !== 1 ? 1 : 0), e.dir === 'L', w); break;
    case 'boss': { shadow(e.x + 20, e.y + 33, 34); const stn = e.st === 'stun' || e.st === 'die', jx = e.st === 'aim' ? (tick % 4 < 2 ? 1 : -1) : e.st === 'die' ? (tick % 4 - 1.5) : 0; g.drawImage(SPR.boss[w ? 3 : stn ? 2 : a], Math.round(e.x + jx), Math.round(e.y)); if (e.st === 'stun') for (let i = 0; i < 3; i++) { const q = tick * .12 + i * 2.1; rect(Math.round(e.x + 19 + Math.cos(q) * 13), Math.round(e.y - 3 + Math.sin(q) * 3), 3, 3, '#ffe45c'); } }
  }
}
function hearts(x, y) { for (let i = 0; i < G.max / 2; i++) { const hx = x + (i % 7) * 8, hy = y + (i / 7 | 0) * 8, v = G.hp - i * 2; const px = (a, b, w, h, c) => rect(hx + a, hy + b, w, h, c); px(1, 0, 2, 1, INK); px(4, 0, 2, 1, INK); px(0, 1, 7, 3, INK); px(1, 4, 5, 1, INK); px(2, 5, 3, 1, INK); px(3, 6, 1, 1, INK); const c = v >= 2 ? '#ef3b4a' : '#6a4a7c'; const f = (c, o) => { px(1, 1, 2, 2, c); px(1, 3, 2, 1, c); px(2, 4, 1, 1, c); if (o) { px(4, 1, 2, 2, c); px(3, 2, 1, 3, c); px(4, 3, 2, 1, c); px(4, 4, 1, 1, c); px(3, 5, 1, 1, c); } }; f(c, 1); if (v === 1) f('#ef3b4a', 0); if (v >= 1) px(1, 1, 1, 1, '#ffc0c8'); } }
const ICON = { bell: 'bell', bombs: 'bomb', feather: 'feather' };
function drawHud() {
  rect(0, PH, VW, 16, '#ffd02e'); rect(0, PH, VW, 1, INK);
  g.drawImage(SPR.shell[0], 3, 4, 10, 11, 4, PH + 3, 10, 11); text(g, '' + G.shells, 16, PH + 5, INK);
  if (M().dungeon) { g.drawImage(SPR.key[0], 4, 1, 8, 14, 42, PH + 1, 8, 14); text(g, '' + G.keys[G.map], 51, PH + 5, INK); }
  hearts(103, PH + (G.max > 14 ? 1 : 4));
}
function box(x, y, w, h) { rect(x, y, w, h, INK); rect(x + 1, y + 1, w - 2, h - 2, '#ffd02e'); rect(x + 2, y + 2, w - 4, h - 4, INK); }
function drawDlg() {
  const d = dlg, y = d.top ? 4 : 84, ls = d.p[d.i]; box(4, y, 152, 40); let n = d.n | 0;
  ls.forEach((l, i) => { text(g, l.slice(0, Math.max(0, n)), 10, y + 6 + i * 10); n -= l.length; });
  const full = d.n >= ls.join('').length;
  if (full && d.choice && d.i === d.p.length - 1) { box(90, y + (d.top ? 38 : -18), 66, 20); const by = y + (d.top ? 44 : -12); text(g, tr('Yes'), 103, by, d.sel ? '#8c98cc' : '#ffd02e'); text(g, tr('No'), 131, by, d.sel ? '#ffd02e' : '#8c98cc'); text(g, '>', d.sel ? 124 : 96, by, '#fff'); }
  else if (full && tick % 40 < 26) { rect(146, y + 33, 5, 1, '#fff'); rect(147, y + 34, 3, 1, '#fff'); rect(148, y + 35, 1, 1, '#fff'); }
}
// Screen names as on a chessboard: column letter, row number, from the top left.
const coord = (x, y) => 'ABCD'[x] + (y + 1);
const outside = (s = G) => (s.map === 'over' ? [s.rx, s.ry] : (s.ret || [1, 2]));
// "Murrow Isle B3", "Mossy Hollow B2" (its own rooms), "Shop B3" (one room: where it stands on the island)
const place = (s = G) => { const m = MAPS[s.map]; return `${tr(m.name)} ${m.w * m.h > 1 ? coord(s.rx, s.ry) : coord(...outside(s))}`; };
// Time played, as hours:minutes. Counts while playing and talking, not on the map or in the settings.
const played = (s = G) => { const m = s.time / 3600 | 0; return `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`; };
function drawMenu() {
  rect(0, 0, VW, PH, '#17306a'); for (let y = 0; y < PH; y += 8) for (let x = (y / 8 % 2) * 8; x < VW; x += 16) rect(x, y, 6, 1, '#214290');
  rect(9, 4, 5, 7, '#ffd02e'); rect(8, 5, 7, 5, '#ffd02e'); rect(11, 5, 1, 3, INK); rect(11, 7, 2, 1, INK); text(g, played(), 18, 4, '#ffd02e'); text(g, place(), 152 - textW(place()), 4, '#ffd02e');
  ['bell', 'bombs', 'feather'].forEach((id, i) => { const x = 8, y = 17 + i * 21, k = G.items.indexOf(id), s = false; rect(x, y, 66, 19, s ? '#ffd02e' : '#0e1f4c'); if (s) rect(x + 1, y + 1, 64, 17, '#28509c'); if (k >= 0) { spr(ICON[id], x + 3, y + 1); text(g, tr(['Tidebell', 'Puffers', 'Feather'][i]), x + 22, y + 6); } else text(g, '- - -', x + 22, y + 6, '#4c6ab0'); });
  const rt = outside(); for (let i = 0; i < 4; i++) { text(g, 'ABCD'[i], 90 + i * 17, 13, i === rt[0] ? '#ffd02e' : '#8cc4ff'); text(g, '' + (i + 1), 77, 25 + i * 15, i === rt[1] ? '#ffd02e' : '#8cc4ff'); }
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const px = 84 + x * 17, py = 21 + y * 15, on = G.seen[`${x},${y}`]; rect(px, py, 16, 14, '#0e1f4c'); if (!on) continue;
    const rm = MAPS.over.rooms[`${x},${y}`]; for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) { const c = rm[Math.floor(j * 8 / 7)][Math.floor(i * 10 / 8)]; rect(px + i * 2, py + j * 2, 2, 2, 'W='.includes(c) ? '#3f86ea' : c === '~' ? (G.tide ? '#7cc0fa' : '#dcb884') : 'TbP'.includes(c) ? '#2f9a4e' : 'RBQD'.includes(c) ? '#a06a55' : ':s'.includes(c) ? '#fbe6a8' : 'rhwd'.includes(c) ? '#ea5a48' : c === 'L' ? '#fff' : '#a9dd68'); }
  }
  if (tick % 30 < 18) { const px = 84 + rt[0] * 17, py = 21 + rt[1] * 15; g.strokeStyle = '#ffd02e'; g.lineWidth = 1; g.strokeRect(px + .5, py + .5, 15, 13); rect(px + 6, py + 5, 4, 4, '#ef3b4a'); }
  box(4, 82, 152, 42); let cur = '', y = 85; for (const w of tr(objective()).split(' ')) { const t = cur ? cur + ' ' + w : w; if (textW(t) > 140) { text(g, cur, 10, y); y += 9; cur = w; } else cur = t; } text(g, cur, 10, y);
}
const big = (s, x, y, k, c, sh) => { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [0, 3], [1, 3], [-1, 3], [1, 2], [-1, 2]]) text(g, s, x + a, y + b, sh, k); text(g, s, x, y, c, k); };
function seaScene(t, dawn) {
  const sky = dawn ? ['#ff947c', '#ffb47c', '#ffd08a', '#ffe8b0'] : ['#24489a', '#3f70c8', '#7c9ce8', '#f7b0a8', '#ffd8a0'];
  const bh = 76 / sky.length; sky.forEach((c, i) => { rect(0, i * bh | 0, VW, 80, c); for (let x = 0; x < VW; x += 4) rect(x + (i % 2) * 2, (i * bh | 0) - 2, 2, 1, c); });
  g.fillStyle = dawn ? '#fff6c8' : '#fff0c0'; for (let y = -13; y <= 13; y++) { const w = Math.sqrt(169 - y * y) | 0; g.fillRect(118 - w, 62 + y, w * 2, 1); }
  for (const [x, y, w] of [[(t * .05) % 200 - 40, 40, 34], [(t * .08 + 90) % 200 - 40, 52, 24]]) { rect(x | 0, y, w, 3, '#ffffffb0'); rect((x + 5) | 0, y - 3, w - 14, 3, '#ffffffb0'); }
  rect(0, 76, VW, 70, '#2a5cc4'); for (let i = 0; i < 26; i++) { const y = 78 + i * 2.6 | 0, x = (i * 53 + Math.sin(t * .02 + i) * 6) % 160 | 0; rect(x, y, 6 + i / 3 | 0, 1, i % 3 ? '#4c86e0' : '#7cc0fa'); if (Math.abs(i) < 20) rect(112 + Math.sin(t * .04 + i) * 5 - i / 4 | 0, y, 10 + i / 2 | 0, 1, '#ffe8b0'); }
  for (let x = 0; x < 62; x++) { const h = 12 + Math.sin(x * .09 + .4) * 9 + Math.sin(x * .31) * 2; const y = 80 - h * (1 - Math.max(0, x - 38) / 26) | 0; rect(x, y, 1, 82 - y, '#1e4a5a'); rect(x, y, 1, 2, '#3f8a68'); } // island
  rect(8, 82, 58, 1, '#e2f8ff');
  const lx = 22; rect(lx, 48, 8, 16, INK); for (let i = 0; i < 4; i++) rect(lx + 1, 48 + i * 4, 6, 4, i % 2 ? '#fff6e8' : '#ea4b35'); rect(lx - 1, 42, 10, 7, INK); rect(lx + 1, 43, 6, 5, (t >> 5) % 2 ? '#fff' : '#ffe45c'); rect(lx, 38, 8, 4, INK); rect(lx + 1, 39, 6, 3, '#ea4b35');
}
function drawTitle() {
  seaScene(tick); const by = 11 + Math.sin(tick * .04) * 1.5;
  const w = textW('Tidebell') * 3 + 4; big('Tidebell', (VW - w) / 2 + 2 | 0, by | 0, 3, '#ffd02e', INK);
  for (let x = 0; x < VW; x++) { const h = 14 + Math.sin(x * .05) * 3; rect(x, 144 - h | 0, 1, h + 2, '#fbe6a8'); rect(x, 144 - h - 2 | 0, 1, 2, '#e2f8ff'); }
  g.drawImage(SPR.palm[0], 0, 0, 16, 16, 132, 104, 32, 32); shadow(80, 137, 12); g.drawImage(SPR.heroU[0], 72, 122); g.drawImage(SPR.bell[0], 88, 123);
  const o = titleRows().map(l => tr(l)), y0 = o.length > 1 ? 82 : 93; o.forEach((l, i) => { const sel = i === titleSel, lw = textW(l); big(l, 80 - lw / 2 | 0, y0 + i * 12, 1, sel ? '#ffd02e' : '#fff', INK); if (sel && tick % 40 < 28) big('>', 80 - lw / 2 - 10 | 0, y0 + i * 12, 1, '#fff', INK); });
}
function drawEnd() {
  const t = endT; seaScene(tick, 1); for (let x = 0; x < VW; x++) { const low = 26 + Math.sin(x * .05) * 4 + Math.sin(t * .008) * 7; rect(x, 144 - low | 0, 1, low + 2, '#dcb884'); rect(x, 144 - low - 2 | 0, 1, 2, '#e2f8ff'); rect(x, 128 + Math.sin(x * .04) * 2 | 0, 1, 18, '#fbe6a8'); }
  g.drawImage(SPR.heroU[0], 66, 120); g.drawImage(SPR.elder[0], 84, 118); g.drawImage(SPR.kid[0], 100, 121 - Math.abs(Math.sin(t * .12)) * 4); g.drawImage(SPR.fisher[0], 40, 119);
  const m = Math.floor(G.time / 3600), hrts = G.max / 2;
  const L = [['And the sea breathed out.', 60, 300], ['Low water. High water. Low.', 320, 560], ['{m} min, {h} hearts, {d} falls', 580, 1e9]].map(([s, a, b]) => [tr(s, { m, h: hrts, d: G.deaths }), a, b]);
  for (const [s, a, b] of L) if (t > a && t < b) big(s, (VW - textW(s)) / 2 | 0, 12, 1, '#fff', INK);
  if (t > 580) big(tr('The End'), (VW - textW(tr('The End')) * 2) / 2 | 0, 28, 2, '#ffd02e', INK);
  if (t > 900 && tick % 50 < 34) big(tr('Press a button'), (VW - textW(tr('Press a button'))) / 2 | 0, 52, 1, '#fff', INK);
}
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (state === 'title') drawTitle(); else if (state === 'end') drawEnd();
  else {
    if (state === 'menu') drawMenu();
    else {
      g.save(); g.beginPath(); g.rect(0, 0, VW, PH); g.clip();
      if (shake && !trans) g.translate((shake % 4 < 2 ? 1 : -1), shake % 3 ? 0 : 1);
      let ox = 0, oy = 0;
      if (trans) { const k = trans.t / trans.len; ox = Math.round(trans.nx * VW * (1 - k)); oy = Math.round(trans.ny * PH * (1 - k)); drawRoom(trans.old.rx, trans.old.ry, ox - trans.nx * VW, oy - trans.ny * PH, trans.old.tmp, trans.old.lat); }
      drawRoom(G.rx, G.ry, ox, oy); g.translate(ox, oy);
      const flat = e => e.t === 'good' || (e.t === 'npc' && e.k === 'note');
      ents.filter(flat).forEach(drawEnt);
      const all = ents.filter(e => !flat(e)).map(e => ({ y: e.y + (e.h || 16) - (e.t === 'bat' ? -40 : 0), d: () => drawEnt(e) })); all.push({ y: pl.y + 16.5, d: drawPlayer }); all.sort((a, b) => a.y - b.y).forEach(o => o.d());
      for (const s of shots) spr('bubble', s.x - 4, s.y - 4, tick >> 3 & 1);
      for (const p of parts) if (p.ring) { const r = (15 - p.t) * 2.2; g.strokeStyle = p.t % 2 ? '#fff' : '#ffe45c'; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.stroke(); } else rect(Math.round(p.x), Math.round(p.y), p.s, p.s, p.col);
      if (wave) for (const d of [0, 14, 28]) if (wave.r > d) { g.strokeStyle = d ? '#ffffff88' : '#fff6a8'; g.lineWidth = d ? 1 : 2; g.beginPath(); g.arc(wave.x, wave.y, wave.r - d, 0, 7); g.stroke(); }
      g.restore();
      if (nameT > 0 && !dlg) { const rn = tr(roomName), w = textW(rn) + 12, y = nameT > 95 ? (110 - nameT) - 15 : nameT < 15 ? nameT - 15 : 0; box((VW - w) / 2 | 0, y + 2, w, 15); text(g, rn, (VW - w) / 2 + 6 | 0, y + 6, '#ffd02e'); }
    }
    drawHud(); if (dlg && dlg.show) drawTeach(); if (dlg) drawDlg();
    if (state === 'over') { g.fillStyle = `rgba(27,18,51,${Math.min(.92, overT / 60)})`; g.fillRect(0, 0, VW, VH); spr('heroD', pl.x, pl.y, (overT >> 3) % 2); if (overT > 50) { big(tr('Washed out'), (VW - textW(tr('Washed out')) * 2) / 2 | 0, 40, 2, '#ef3b4a', INK); if (overT > 80 && tick % 40 < 28) text(g, tr('Press a button to try again'), (VW - textW(tr('Press a button to try again'))) / 2 | 0, 68); } }
  }
  if (fade) { const k = fade.t < 14 ? fade.t / 14 : (28 - fade.t) / 14, h = Math.ceil(k * 72); rect(0, 0, VW, h, INK); rect(0, VH - h, VW, h, INK); const w = Math.ceil(k * 80); rect(0, 0, w, VH, INK); rect(VW - w, 0, w, VH, INK); }
  if (cfg) drawSettings();
  syncButtons();
}

// ---- input ----
const KEY = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyX: 'A', KeyK: 'A', Space: 'A', KeyZ: 'bell', KeyC: 'bombs', KeyV: 'feather', Enter: 'start', Escape: 'settings' };
const src = {}; // name -> set of sources holding it
function press(n, on, who) { const s = src[n] || (src[n] = new Set()); if (on) { if (!s.size) { inp.hit[n] = 1; if (ITEMS.includes(n)) inp.hit.B = 1; } s.add(who); Sound.unlock(); } else s.delete(who); inp.held[n] = s.size > 0; inp.held.B = ITEMS.some(i => inp.held[i]); inp.x = (inp.held.right ? 1 : 0) - (inp.held.left ? 1 : 0); inp.y = (inp.held.down ? 1 : 0) - (inp.held.up ? 1 : 0); const b = document.querySelector(`[data-b="${n}"]`); if (b) b.classList.toggle('on', inp.held[n]); }
addEventListener('keydown', e => { const n = KEY[e.code]; if (!n || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (!e.repeat) press(n, true, 'k' + e.code); });
addEventListener('keyup', e => { const n = KEY[e.code]; if (n) press(n, false, 'k' + e.code); });
const letGo = () => { for (const n in src) { src[n].clear(); press(n, false, ''); } };
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { letGo(); Sound.pause(document.hidden); });
const pad = document.getElementById('pad');
const padMove = e => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, d = Math.hypot(x, y), a = Math.atan2(y, x), q = Math.round(a / (Math.PI / 4)) & 7, on = d > .16; const w = { right: [7, 0, 1], down: [1, 2, 3], left: [3, 4, 5], up: [5, 6, 7] }; for (const n in w) { const v = on && w[n].includes(q); if (v !== !!(src[n] && src[n].has('pad'))) press(n, v, 'pad'); } };
pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); padMove(e); });
pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) padMove(e); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, () => { for (const n of ['up', 'down', 'left', 'right']) press(n, false, 'pad'); });
for (const b of document.querySelectorAll('button[data-b]')) {
  const n = b.dataset.b, id = 'b' + n;
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(n, true, id); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => press(n, false, id));
}
cvs.addEventListener('pointerdown', e => { // tapping the picture: choose on title and menu, advance text
  e.preventDefault(); Sound.unlock(); const r = cvs.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * VW, y = (e.clientY - r.top) / r.height * VH;
  if (cfg) { const b = cfgBox(), r = PAGES[cfg.page](), i = Math.floor((y - b.row(0)) / RH); if (x > 12 && x < 148 && i >= 0 && i < r.length) { cfg.sel = i; change(r[i], x > 79 && x < 95 ? -1 : 1); } else if (x < 12 || x > 148 || y < b.y || y > b.y + b.h) { goBack(); Sound.fx('ok'); } return; }
  if (state === 'title') { if (used()) titleSel = Math.max(0, Math.min(2, Math.floor((y - 80) / 12))); inp.hit.A = 1; } else if (state === 'menu') { inp.hit.start = 1; }
  else if (dlg) { if (dlg.choice && dlg.i === dlg.p.length - 1) { if (x > 90) dlg.sel = x > 121 ? 1 : 0; } inp.hit.A = 1; } else if (state === 'over' || state === 'end') inp.hit.A = 1; 
});
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('.scrolls')) e.preventDefault(); }, { passive: false });
document.addEventListener('dblclick', e => e.preventDefault());

// ---- fit the picture to whole device pixels ----
const bay = document.getElementById('bay');
function fit() { const d = devicePixelRatio || 1, r = bay.getBoundingClientRect(), k = Math.min(r.width / VW, r.height / VH); let n = Math.floor(k * d); if (n < k * d * .94) n = k * d; // whole pixels unless that wastes much of the screen
  cvs.style.width = VW * n / d + 'px'; cvs.style.height = VH * n / d + 'px'; if (shown) placeBtn(); if (CASES[prefs.case].clear) paintCase(prefs.case); }
const ro = new ResizeObserver(fit); ro.observe(bay); fit();

// ---- loop ----
let last = 0, acc = 0;
function frame(t) { requestAnimationFrame(frame); acc += Math.min(100, t - last); last = t; let n = 0; while (acc >= 16.6 && n < 6) { update(); inp.hit = {}; acc -= 16.667; n++; } if (n) draw(); }
applyPrefs(); Sound.play('title');
window.claude?.hot?.snapshot(() => (state !== 'title' && G ? { save: G } : {}));
const start = d => { if (d && d.save && d.save.v === 1) resume(d.save); requestAnimationFrame(frame); };
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
// handle for tests and tinkering in the console
window.tidebell = { get G() { return G; }, get state() { return state; }, get dlg() { return dlg; }, get cfg() { return cfg; }, prefs, setPref, wrap, place, played, VERSION, files, putFile, rowAt: l => cfgBox().row(PAGES[cfg.page]().indexOf(l)) + 7, get rows() { return cfg && PAGES[cfg.page](); }, get ents() { return ents; }, pl, warp, resume, fresh, update, draw, press, inp, at, solid, give, set latch(v) { latch = v; }, get busy() { return !!(dlg || fade || trans || wave); } };
}
