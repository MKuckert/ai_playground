// Languages, the settings menu, and the swap button that only appears once it is useful.
// Run: node tidebell/test/lang.js [folder for screenshots]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const out = process.argv[2], js = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
let bad = 0; const check = (ok, what) => { if (!ok) { bad++; console.log('FAIL', what); } };
// sentences in the code: string literals that end like one, outside comments
const code = (js('game.js') + js('world.js')).replace(/(^|\s)\/\/.*$/gm, '').replace(/\/\*.*?\*\//g, ''), lits = new Set();
for (const m of code.matchAll(/'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"/g)) lits.add((m[1] ?? m[2]).replace(/\\(.)/g, '$1'));
const said = [...lits].filter(s => /[a-z] [A-Za-z]/.test(s) && /[.!?"]$/.test(s)), all = code + js('case.js') + fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
(async () => {
  const b = await chromium.launch(), url = 'file://' + path.resolve(__dirname, '../index.html');
  const open = async (locale, w = 390, h = 780) => { const c = await b.newContext({ locale, viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true }), p = await c.newPage(); p.on('pageerror', e => check(false, 'page error ' + e.message)); await p.goto(url); await p.waitForTimeout(300); return p; };
  const shot = (p, n) => out && p.screenshot({ path: `${out}/${n}.png` });
  const p = await open('de-DE');
  const r = await p.evaluate(said => {
    const o = [], T = tidebell, names = Object.values(MAPS).map(m => m.name), keep = lang;
    const fits = (k, max, v) => { if (textW(tr(k, v)) > max) o.push(`${lang}: too wide (${textW(tr(k, v))} > ${max}): ${tr(k, v)}`); };
    for (lang in LANGS) {
      if (lang !== 'en') for (const s of [...said, ...names]) if (!TEXT[lang][s]) o.push(`${lang}: not translated: ${s}`);
      for (const s of [...said, ...names, ...Object.values(TEXT[lang])]) for (const ch of tr(s)) if (glyph(ch) === FONT[31] && ch !== '?') o.push(`${lang}: no glyph for ${ch} in ${s}`);
      for (const s in TEXT[lang]) { const v = x => (x.match(/\{\w+\}/g) || []).sort().join(); if (v(s) !== v(TEXT[lang][s])) o.push(`${lang}: placeholders differ: ${s}`); }
      for (const s of said) for (const l of T.wrap(s).flat()) if (textW(l) > 140) o.push(`${lang}: line too wide: ${l}`);
      ['Tidebell', 'Puffers', 'Feather'].forEach(s => fits(s, 43)); fits('Language', 58); fits('Sound', 58); fits('Fullscreen', 58); fits('Case', 58); for (const c in CASES) fits(CASES[c].name, 46); ['Copy (no free file)', 'Delete file {n}?', 'Yes, delete it', 'No, keep it', 'Save files'].forEach(s => fits(s, 120, { n: 6 })); fits('Yes', 20); fits('No', 21); fits('Washed out', 78); fits('The End', 78);
      ['Press A to try again', 'And the sea breathed out.', 'Low water. High water. Low.'].forEach(s => fits(s, 156)); fits('{m} min, {h} hearts, {d} falls', 156, { m: 120, h: 12, d: 10 });
      for (const n of names) if (textW(tr(n) + ' C4') + textW('99:59') > 130) o.push(`${lang}: map heading too wide: ${n}`);
      for (const s of said.filter(s => /^(The tide turns|Elder Odd is|Mother's|Cut the|Ring the bell|Take the ridge|East of the ridge|The Belfry key)/.test(s))) if (T.wrap(s).flat().length > 4) o.push(`${lang}: map hint over 4 lines: ${s}`);
    }
    lang = keep; return { o, keys: Object.keys(TEXT.de) };
  }, said);
  r.o.forEach(m => check(false, m)); check(said.length > 50, 'found only ' + said.length + ' sentences');
  const src = all.replace(/\\'/g, "'"); for (const k of r.keys) check(src.includes(k), 'translation of text that is gone: ' + k);

  check([...fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8').matchAll(/js\?v=([\d.]+)"/g)].filter(m => m[1] === js('game.js').match(/VERSION = '(.*?)'/)[1]).length === 6, 'script links in index.html do not carry the current version');

  // settings: German picked from the browser, reached from the title, changed by touch and by pad, remembered
  const bar = () => p.evaluate(() => [...document.querySelectorAll('.bar button')].filter(b => !b.hidden).map(b => b.textContent).join());
  const at = async (x, y) => { const c = await p.locator('#screen').boundingBox(); await p.touchscreen.tap(c.x + x / 160 * c.width, c.y + y / 144 * c.height); await p.waitForTimeout(80); };
  const key = async k => { await p.keyboard.press(k, { delay: 40 }); await p.waitForTimeout(80); };
  check(await bar() === 'Karte,Optionen', 'bar at start: ' + await bar()); await shot(p, 'title-de');
  await p.locator('#settings').tap(); await p.waitForTimeout(80); await shot(p, 'settings-de');
  const row = async l => at(109, await p.evaluate(l => tidebell.rowAt(l), l));
  await row('Language'); check(await bar() === 'Map,Settings', 'tap did not switch to English');
  await key('ArrowLeft'); check(await bar() === 'Karte,Optionen', 'pad did not switch to German');
  const full = () => p.evaluate(() => !!document.fullscreenElement); await p.waitForTimeout(5200); // long enough that no earlier tap counts
  await row('Fullscreen'); await p.waitForTimeout(400); check(await full(), 'tap did not open full screen'); await shot(p, 'settings-full');
  await key('KeyX'); await p.waitForTimeout(400); check(!await full(), 'A did not leave full screen');
  await row('Sound'); check(await p.evaluate(() => !tidebell.prefs.sound && !!tidebell.cfg), 'sound still on');
  await row('Back'); check(await p.evaluate(() => !tidebell.cfg && tidebell.state === 'title'), 'back did not close');
  await p.reload(); await p.waitForTimeout(300); check(await p.evaluate(() => lang === 'de' && !tidebell.prefs.sound), 'settings forgotten');
  await key('KeyX'); await p.waitForTimeout(700); await key('Escape'); await key('KeyX'); await key('Escape');
  check(await p.evaluate(() => tidebell.dlg.p[0].join(' ').startsWith('Murrow Isle. Morning')), 'open dialogue not translated'); await p.evaluate(() => tidebell.setPref('lang', 'de'));

  // the swap button: never with sword and bell, introduced with the second item, then usable
  const teach = async (p, n) => {
    const vis = () => p.evaluate(() => !document.querySelector('[data-b=swap]').hidden), swap = p.locator('[data-b=swap]'), wait = ms => p.waitForTimeout(ms);
    await p.evaluate(() => { const s = tidebell.fresh(); s.sword = 1; tidebell.resume(s); }); await wait(100); check(!await vis(), n + ': swap shown with sword only');
    const talk = async done => { for (let i = 0; i < 12 && !await p.evaluate(done); i++) { await p.evaluate(() => tidebell.press('A', true, 't')); await wait(50); await p.evaluate(() => tidebell.press('A', false, 't')); await wait(50); } };
    await p.evaluate(() => tidebell.give('bell')); await talk(() => !tidebell.dlg); check(!await vis() && !await p.evaluate(() => tidebell.dlg), n + ': swap shown with the bell only');
    await p.evaluate(() => tidebell.give('bombs')); await wait(100); check(!await vis(), n + ': swap shown before it is explained');
    await talk(() => tidebell.dlg && tidebell.dlg.show);
    await wait(1900); await shot(p, n + '-1-display');
    const c = await p.locator('#screen').boundingBox(), d = await swap.boundingBox(); check(d.x >= c.x && d.x + d.width <= c.x + c.width && d.y >= c.y && d.y + d.height <= c.y + c.height * .5, n + ': button not on the display ' + JSON.stringify([c, d]));
    await swap.tap(); await wait(420); await shot(p, n + '-2-flying'); await wait(900); await shot(p, n + '-3-home');
    const h = await p.evaluate(() => [...document.querySelectorAll('.bar button')].map(b => b.getBoundingClientRect().toJSON())), v = p.viewportSize();
    check(h.every(r => r.left >= 0 && r.right <= v.width && r.bottom <= v.height), n + ': bar runs off the page'); check(h.every((a, i) => h.every((b, j) => j <= i || a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)), n + ': buttons overlap');
    check(h[0].top > c.y + c.height || h[0].right < c.x, n + ': button still on the display'); check(!await p.evaluate(() => tidebell.dlg), n + ': dialogue still open');
    const sel = await p.evaluate(() => tidebell.G.sel); await swap.tap(); await wait(80); check(await p.evaluate(() => tidebell.G.sel) !== sel, n + ': swap does nothing');
  };
  const pages = await Promise.all([open('de-DE', 320, 568), open('en-US', 844, 390), open('en-US', 1280, 720)]);
  await Promise.all([teach(p, 'de'), teach(pages[0], 'small'), teach(pages[1], 'landscape'), teach(pages[2], 'desktop')]);
  await p.evaluate(() => { tidebell.G.time = 3600 * 83 + 50; }); check(await p.evaluate(() => tidebell.played()) === '1:23', 'play time is off'); await key('Enter'); await shot(p, 'map-de');
  await b.close(); console.log(bad ? 'FAILED' : `ALL PASSED (${said.length} sentences)`); process.exit(bad ? 1 : 0);
})();
