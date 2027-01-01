// Finishes all four goals with simulated touch, one goal per view direction, then reloads.
// Building happens through real touch events; waiting for goals is fast-forwarded.
// Run: node test/playthrough.js [folder for screenshots]
const { chromium } = require('playwright'), path = require('path');
const out = process.argv[2], W = 390, H = 844;
(async () => {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    const p = await ctx.newPage(), errs = [];
    p.on('console', m => { if (/warning|error/.test(m.type())) errs.push(m.text()); });
    p.on('pageerror', e => errs.push(String(e)));
    p.on('request', r => { if (!/^(file|data):/.test(r.url())) errs.push('network request: ' + r.url()); });
    await p.goto('file://' + path.resolve(__dirname, '../index.html'));
    await p.waitForFunction(() => window.__bb);
    await p.waitForTimeout(300);

    const cdp = await ctx.newCDPSession(p);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    const screen = (x, y) => p.evaluate(([x, y]) => __bb.screen(x, y), [x, y]);
    const state = () => p.evaluate(() => { const s = __bb.s; return { goal: s.goal, undo: s.undo, n: s.ents.length, hint: s.hint }; });
    const tool = t => p.tap(t === 'turn' ? '#turn' : `[data-t=${t}]`);
    const turn = async () => { await tool('turn'); await p.waitForFunction(() => !__bb.s.spin); await p.waitForTimeout(400); };
    const pan = async (dx, dy) => {
      const at = k => [[W / 2 - 40 + dx * k, 420 + dy * k], [W / 2 + 40 + dx * k, 420 + dy * k]];
      await touch('touchStart', at(-.5));
      for (let i = 1; i <= 6; i++) await touch('touchMove', at(-.5 + i / 6));
      await touch('touchEnd', []);
    };
    const bring = async pts => { // pan until all points are clear of the panels
      for (let n = 0; n < 12; n++) {
        const q = []; for (const c of pts) q.push(await screen(...c));
        const xs = q.map(a => a[0]), ys = q.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        if (x0 > 32 && x1 < W - 32 && y0 > 150 && y1 < H - 150) return;
        const clamp = v => Math.max(-220, Math.min(220, v)), dx = clamp(W / 2 - (x0 + x1) / 2), dy = clamp(H / 2 - (y0 + y1) / 2);
        if (Math.hypot(dx, dy) < 4) return;
        await pan(dx, dy);
      }
    };
    const drag = async pts => {
      await bring(pts);
      let [x, y] = pts[0]; await touch('touchStart', [await screen(x, y)]);
      for (const q of pts.slice(1)) {
        const n = Math.max(1, Math.ceil(Math.hypot(q[0] - x, q[1] - y) / .35));
        for (let i = 1; i <= n; i++) await touch('touchMove', [await screen(x + (q[0] - x) * i / n, y + (q[1] - y) * i / n)]);
        [x, y] = q;
      }
      await touch('touchEnd', []);
    };
    const place = async (t, x, y) => {
      await tool(t); await bring([[x + 1, y + 1]]);
      const s = await screen(x + 1, y + 1); await touch('touchStart', [s]); await touch('touchEnd', []);
      if (!await p.evaluate(([t, x, y]) => __bb.s.ents.some(e => e.t === t && e.x === x && e.y === y), [t, x, y])) throw Error(`could not place ${t} at ${x},${y}: ${(await state()).hint}`);
    };
    const belt = async (...pts) => {
      const n = (await state()).undo; await tool('b'); await drag(pts.map(([x, y]) => [x + .5, y + .5]));
      if ((await state()).undo === n) throw Error(`no belt built for ${JSON.stringify(pts)}: ${(await state()).hint}`);
    };
    const reach = async goal => {
      for (let s = 0; s < 600; s++) {
        if ((await state()).goal >= goal) { console.log(`ok   goal ${goal} (${s} s)`); if (out) await p.screenshot({ path: `${out}/goal-${goal}.png` }); return; }
        await p.evaluate(() => { for (let i = 0; i < 60; i++) __bb.step(1 / 60); });
      }
      throw Error(`goal ${goal} not reached: ${JSON.stringify(await state())}`);
    };

    // 1: iron plates
    await belt([7, 13], [8, 14], [10, 14], [10, 16], [11, 16]);
    await belt([12, 17], [13, 17], [13, 15]);
    await reach(1);
    // 2: first circuits
    await turn();
    await place('m', 12, 7); await place('s', 16, 11); await place('a', 17, 14);
    await belt([13, 8], [14, 8], [14, 10], [16, 10], [16, 11]);
    await belt([17, 12], [17, 13], [17, 14]);
    await belt([17, 14], [16, 14], [15, 14]);
    await tool('e'); await drag([[13.5, 17.5], [13.5, 16.4]]); // remove the old plate line to the hub
    await belt([12, 17], [17, 17], [17, 15]);
    await reach(2);
    // 3: second assembler, fed by a splitter
    await turn();
    await place('m', 5, 12); await belt([6, 13], [6, 14], [8, 14]);
    await place('m', 12, 5); await belt([13, 5], [14, 5], [14, 7]);
    await place('a', 19, 9); await belt([17, 11], [18, 11], [18, 10], [19, 10]);
    await belt([15, 17], [15, 18], [22, 18], [22, 11], [20, 11], [20, 10]);
    await belt([19, 9], [18, 9], [13, 9], [13, 13]); // bridges the copper line
    await reach(3);
    // 4: third assembler with its own ore
    await turn();
    await place('m', 6, 22); await place('m', 8, 22); await place('s', 12, 24); await belt([6, 23], [6, 24], [12, 24]);
    await place('m', 17, 22); await place('m', 15, 22); await place('s', 14, 24); await belt([18, 23], [18, 24], [15, 24]);
    await place('a', 12, 20); await belt([12, 24], [12, 23], [12, 21]); await belt([14, 24], [14, 23], [14, 21], [13, 21]);
    await belt([13, 20], [14, 20], [14, 15]);
    await reach(4);

    const before = await state();
    await p.reload(); await p.waitForFunction(() => window.__bb);
    const after = await state();
    if (after.goal !== 4 || after.n !== before.n) throw Error(`autosave lost progress: ${JSON.stringify({ before, after })}`);
    console.log('ok   reload keeps the factory');
    if (errs.length) throw Error('page errors:\n' + errs.join('\n'));
  } finally { await b.close(); }
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
