// Crosses every open screen edge, in both directions and at both tides, then checks that the
// player arrives on free ground, can walk back, and is still free after reloading the save there.
// Run: node tidebell/test/edges.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 780 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  const res = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // the test drives time
    const T = tidebell, bad = []; let n = 0;
    const KEY = { '1,0': 'right', '-1,0': 'left', '0,1': 'down', '0,-1': 'up' };
    const tick = k => { for (let i = 0; i < k; i++) { T.G.hp = T.G.max; for (const e of T.ents) if (e.foe) e.dead = 1; T.update(); T.inp.hit = {}; } };
    const walk = (dx, dy, k) => { T.press(KEY[dx + ',' + dy], true, 't'); tick(k); T.press(KEY[dx + ',' + dy], false, 't'); tick(40); };
    const here = () => `${T.G.rx},${T.G.ry}`;
    const load = (map, rx, ry, x, y, tide) => { const s = T.fresh(); Object.assign(s, { sword: 1, items: ['bell'], keys: { hollow: 9, belfry: 9 }, boss: 1, ret: [1, 2, 48, 95], cp: { map, rx, ry, x, y, tide } }); for (const r in MAPS[map].rooms) s.flags[`clr:${map}:${r}`] = s.flags[`plate:${map}:${r}`] = 1; T.resume(s); tick(2); };
    for (const map in MAPS) for (const r in MAPS[map].rooms) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [rx, ry] = r.split(',').map(Number), to = `${rx + dx},${ry + dy}`, A = MAPS[map].rooms[r], B = MAPS[map].rooms[to]; if (!B) continue;
      for (const tide of [0, 1]) for (let i = 0; i < (dx ? 8 : 10); i++) {
        const ax = dx > 0 ? 9 : dx < 0 ? 0 : i, ay = dy > 0 ? 7 : dy < 0 ? 0 : i, bx = dx ? 9 - ax : i, by = dy ? 7 - ay : i;
        const ok = c => '.,*:sC'.includes(c) || (c === '~' && !tide), ca = A[ay][ax], cb = B[by][bx];
        if (!ok(ca) || !(ok(cb) || cb === 'b')) continue;
        n++; const tag = `${map} ${r} -> ${to} at ${ax},${ay} tide ${tide} (${ca}${cb})`;
        load(map, rx, ry, ax * 16, ay * 16, tide); walk(dx, dy, 40);
        if (here() !== to) { bad.push(tag + ': cannot cross'); continue; }
        const q = [T.pl.x, T.pl.y]; const free = [[dx, dy], [dy, dx], [-dy, -dx]].some(d => { const o = [T.pl.x, T.pl.y]; walk(...d, 8); return Math.hypot(T.pl.x - o[0], T.pl.y - o[1]) > 4; }); if (!free) bad.push(tag + ': stuck on arrival');
        load(map, rx + dx, ry + dy, q[0], q[1], tide); walk(-dx, -dy, 40);
        if (here() !== r) bad.push(tag + ': cannot go back after reload, at ' + here());
      }
    }
    return { n, bad };
  });
  await b.close();
  console.log(`${res.n} crossings`); for (const l of [...res.bad, ...errors]) console.log('FAIL', l);
  const fail = res.bad.length || errors.length || res.n < 50; console.log(fail ? 'FAILED' : 'ALL PASSED'); process.exit(fail ? 1 : 0);
})();
