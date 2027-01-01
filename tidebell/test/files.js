// Save files (start, switch, copy, delete, full, old saves) and the colours of the housing.
// Run: node tidebell/test/files.js [folder for screenshots]
const { chromium } = require('playwright'), path = require('path');
const out = process.argv[2]; let bad = 0; const check = (ok, what) => { if (!ok) { bad++; console.log('FAIL', what); } };
(async () => {
  const b = await chromium.launch(), url = 'file://' + path.resolve(__dirname, '../index.html');
  const open = async (w = 390, h = 780) => { const c = await b.newContext({ locale: 'en-US', viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true }), p = await c.newPage(); p.on('pageerror', e => check(false, 'page error ' + e.message)); await p.goto(url); await p.waitForTimeout(300); return p; };
  const shot = (p, n) => out && p.screenshot({ path: `${out}/${n}.png` });
  const colours = async (w, h, n) => {
    const p = await open(w, h);
    for (const c of await p.evaluate(() => [...Object.keys(CASES), 'yellow', 'clear'])) { await p.evaluate(c => tidebell.setPref('case', c), c); check(await p.evaluate(() => (document.getElementById('guts').getClientRects().length > 0) === !!CASES[tidebell.prefs.case].clear), 'insides show wrongly: ' + c); await p.waitForTimeout(40); await shot(p, `case-${n}-${c}`); }
    await p.reload(); await p.waitForTimeout(300); check(await p.evaluate(() => document.documentElement.dataset.case) === 'clear', 'colour forgotten');
  };
  const slots = async () => {
    const p = await open(), key = async k => { await p.keyboard.press(k, { delay: 40 }); await p.waitForTimeout(60); }, fade = () => p.waitForTimeout(650);
    const row = async l => { const y = await p.evaluate(l => tidebell.rowAt(l), l), c = await p.locator('#screen').boundingBox(); await p.touchscreen.tap(c.x + 50 / 160 * c.width, c.y + y / 144 * c.height); await p.waitForTimeout(80); };
    const has = () => p.evaluate(() => tidebell.files.map(f => (f ? f.shells : '-')).join()), disk = () => p.evaluate(() => [1, 2, 3, 4, 5, 6].map(n => { const s = JSON.parse(localStorage.getItem('tidebell-save-' + n)); return s ? s.shells : '-'; }).join());
    // a save from before there were files is file 1
    await p.evaluate(() => { const s = tidebell.fresh(); s.shells = 11; s.sword = 1; s.items = ['bell']; s.time = 3600 * 30; localStorage.clear(); localStorage.setItem('tidebell-save-1', JSON.stringify(s)); }); await p.reload(); await p.waitForTimeout(300); await shot(p, 'title-files');
    await key('KeyX'); await fade(); check(await p.evaluate(() => tidebell.G.shells === 11 && tidebell.state === 'play'), 'old save not continued');
    // copy the running game, play on, go back to the copy
    await key('Escape'); await shot(p, 'settings-main'); await row('Save files'); await row(1); check(!(await p.evaluate(() => tidebell.rows)).includes('Delete'), 'running file can be deleted'); await row('Copy'); check(await has() === '11,11,-,-,-,-', 'copy: ' + await has());
    await key('Escape'); await p.evaluate(() => { tidebell.G.shells = 50; }); await key('Escape'); await row('Save files'); await row(2); await shot(p, 'file'); await row('Play'); await fade();
    check(await p.evaluate(() => tidebell.G.shells === 11 && tidebell.prefs.slot === 2), 'copy not loaded'); check(await disk() === '50,11,-,-,-,-', 'running game not saved before the switch: ' + await disk());
    await p.evaluate(() => { tidebell.G.shells = 22; tidebell.warp('over', 1, 2, 72, 96, 'D'); }); await fade(); check(await disk() === '50,22,-,-,-,-', 'saved into the wrong file: ' + await disk());
    // an empty file starts a new game there
    await key('Escape'); await row('Save files'); await row(4); await fade(); check(await p.evaluate(() => tidebell.prefs.slot === 4 && tidebell.G.sword === 0 && !!tidebell.dlg), 'no new game in file 4');
    await p.reload(); await p.waitForTimeout(300); await key('ArrowDown'); await key('KeyX'); await fade(); check(await p.evaluate(() => tidebell.prefs.slot) === 3, 'New game did not take the free file');
    await p.evaluate(() => { for (const n of [5, 6]) { const s = tidebell.fresh(); Object.assign(s, { sword: 2, items: ['bell', 'bombs', 'feather'], max: 16, won: 1, time: 3600 * 127 }); tidebell.putFile(n, s); } });
    await p.reload(); await p.waitForTimeout(300); await key('ArrowDown'); await key('KeyX'); check(await p.evaluate(() => tidebell.state === 'title' && tidebell.rows && tidebell.rows.length === 7), 'all full: files not shown'); await shot(p, 'files');
    const before = await disk(); await row(5); await row('Copy (no free file)'); check(await disk() === before, 'copy overwrote a file'); await row('Delete'); await shot(p, 'delete'); await row('No, keep it'); check(await disk() === before, 'deleted without a yes');
    await row('Delete'); await row('Yes, delete it'); check(await disk() === before.replace(/,0,0$/, ',-,0'), 'wrong file deleted ' + await disk());
    for (const n of [1, 2, 3, 4, 6]) { await row(n); await row('Delete'); await row('Yes, delete it'); } check(await p.evaluate(() => !tidebell.cfg && !tidebell.files.some(Boolean)), 'last file: not back on the title'); await key('KeyX'); await fade(); check(await p.evaluate(() => tidebell.state === 'play' && !!tidebell.dlg), 'no new game after deleting all');
  };
  await Promise.all([slots(), colours(390, 780, 'phone'), colours(320, 568, 'small'), colours(844, 390, 'land'), colours(1280, 720, 'desk')]);
  await b.close(); console.log(bad ? 'FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
})();
