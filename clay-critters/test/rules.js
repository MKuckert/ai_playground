// Checks merging, undo, fire, winning, losing and swiping by loading prepared boards.
// Run: node test/rules.js
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
(async () => {
  const b = await chromium.launch();
  try {
    const errs = [];
    let p;
    // Opens a fresh page. The saved game is in place before the page's own script runs.
    const open = async S => {
      await p?.context().close();
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
      if (S) await ctx.addInitScript(S => { localStorage['clay-critters'] = JSON.stringify({ S, past: [] }); }, S);
      p = await ctx.newPage();
      p.on('console', m => { if (/warning|error/.test(m.type())) errs.push(m.text()); });
      p.on('pageerror', e => errs.push(String(e)));
      p.on('request', r => { if (!/^(file|data):/.test(r.url())) errs.push('network request: ' + r.url()); });
      await p.goto('file://' + path.resolve(__dirname, '../index.html'));
    };
    const board = async (g, more = {}) => {
      g = [...g, ...Array(16 - g.length).fill(0)];
      await open({ g, score: 0, heat: 0, top: 9, won: false, ...more });
      return g;
    };
    const state = () => p.evaluate(() => JSON.parse(localStorage['clay-critters']).S);
    const title = () => p.textContent('#end h2');

    await open();
    assert.equal((await state()).g.filter(Boolean).length, 2, 'a new game starts with two critters');

    // Each critter fuses once per move. Row 3 stays full, so the new critter cannot hide a mistake in it.
    const g = await board([1, 1, 1, 1, 2, 1, 1, 0, 3, 4, 3, 4]);
    await p.keyboard.press('ArrowLeft');
    let s = await state();
    assert.deepEqual([...s.g.slice(0, 2), ...s.g.slice(4, 6), ...s.g.slice(8, 12)], [2, 2, 2, 2, 3, 4, 3, 4]);
    assert.equal(s.score, 12); assert.equal(s.heat, 3);
    await p.waitForTimeout(400);
    assert.equal(await p.locator('.tile').count(), s.g.filter(Boolean).length, 'fused critters leave the board');
    await p.click('#undo');
    assert.deepEqual((await state()).g, g, 'undo restores the board');

    await board([1, 2, 3], { heat: 15 });
    await p.click('#fire');
    await p.locator('.tile').nth(1).click();
    s = await state();
    assert.deepEqual(s.g.slice(0, 3), [1, 0, 3]); assert.equal(s.heat, 0);

    await board([1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1]);
    assert.equal(await title(), 'The kiln is full');

    await board([9, 9]);
    await p.keyboard.press('ArrowLeft');
    assert.equal(await title(), 'Old Cinder is awake!');
    await p.click('#go');
    assert(await p.isHidden('#end'), 'play goes on after 1024');

    await board([1]);
    const r = await p.locator('#board').boundingBox();
    await p.mouse.move(r.x + 60, r.y + 60); await p.mouse.down();
    await p.mouse.move(r.x + 220, r.y + 65); await p.mouse.up();
    assert.equal((await state()).g[3], 1, 'a swipe right moves the critter right');

    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling');
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length), 3, 'all fonts load');
    assert.deepEqual(errs, []);
    console.log('merge, undo, fire, win, lose and swipe work');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
