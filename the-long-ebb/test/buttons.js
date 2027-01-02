import { check, run, screenshot } from './support/harness.js';

run(async openPage => {
  const go = async (w, h, tag, locale) => {
    const p = await openPage({ width: w, height: h, locale });
    const wait = ms => p.waitForTimeout(ms),
      shot = n => screenshot(p, `button-${tag}-${n}`);
    // No map has chests yet, so each find gets one on the sea gate's floor, with Wren below it.
    await p.evaluate(async () => {
      const { SPAWN } = await import('/js/world.js');
      SPAWN['south:2,0'] = [];
      const make = (n, items, o = {}) =>
        ebb.writeFile(n, {
          ...ebb.newQuest(),
          items,
          cp: { map: 'south', rx: 2, ry: 0, x: 80, y: 78, tide: 0 },
          ...o,
        });
      make(1, [], { sword: 0, bombs: 0 });
      make(2, [], { bombs: 0 });
      make(3, ['bell'], { bombs: 0 });
      make(4, ['bell', 'bombs'], { bombs: 7 });
      make(5, ['bell', 'bombs', 'feather'], { bombs: 10 });
    });
    const dial = () => p.evaluate(() => document.querySelectorAll('.ab path.lit').length);
    for (const [n, find, name] of [
      [1, 'sword', 'A'],
      [2, 'bell', 'bell'],
      [3, 'bombs', 'bombs'],
      [4, 'feather', 'feather'],
      [5],
    ]) {
      await p.evaluate(
        async ([n, find]) => {
          const { SPAWN } = await import('/js/world.js');
          SPAWN['south:2,0'] = find ? [['chest', 5, 4, find]] : [];
          ebb.setPref('slot', n);
          ebb.resume(JSON.parse(JSON.stringify(ebb.files[n - 1])));
        },
        [n, find],
      );
      await wait(100);
      const vis = () =>
        p.evaluate(() =>
          [...document.querySelectorAll('.ab button')]
            .filter(b => !b.hidden)
            .map(b => b.dataset.b)
            .sort()
            .join(),
        );
      if (n === 5) {
        check((await vis()) === 'A,bell,bombs,feather', `all: ${await vis()}`);
        const r = await p.evaluate(() =>
          [...document.querySelectorAll('button')].map(b => b.getBoundingClientRect().toJSON()),
        );
        check(
          r.every(q => q.left >= 0 && q.right <= w && q.bottom <= h),
          `${tag}: off the page`,
        );
        check(
          r.every((a, i) =>
            r.every(
              (b, j) =>
                j <= i ||
                a.right <= b.left + 1 ||
                b.right <= a.left + 1 ||
                a.bottom <= b.top + 1 ||
                b.bottom <= a.top + 1,
            ),
          ),
          `${tag}: overlap ${JSON.stringify(r.map(q => [q.left | 0, q.top | 0, q.right | 0, q.bottom | 0]))}`,
        );
        await shot('all');
        await p.locator('[data-b=feather]').tap();
        check(await p.evaluate(() => new Promise(r => setTimeout(() => r(ebb.player.z > 0), 80))), 'no hop');
        await wait(700);
        await p.locator('[data-b=bombs]').tap();
        await wait(80);
        check(
          (await p.evaluate(() => ebb.game.quest.bombs)) === 9 && (await dial()) === 9,
          'no puffer, or the dial is off',
        );
        await p.evaluate(() => {
          ebb.game.quest.bombs = 0;
        });
        await wait(80);
        check((await dial()) === 0, 'dial not empty');
        await shot('empty');
        await p.evaluate(() => ebb.press('bombs', 1, 't'));
        await wait(60);
        await shot('pressed');
        await p.evaluate(() => ebb.press('bombs', 0, 't'));
        continue;
      }
      if (n === 4) check((await dial()) === 7, `dial shows ${await dial()} of 7`);
      await p.evaluate(() => {
        ebb.player.dir = 'U';
      });
      await wait(60);
      const before = await vis();
      await p.locator('[data-b=A]').tap();
      await wait(150);
      check(await p.evaluate(() => !!ebb.game.dialog), `${n}: chest not opened`);
      check((await vis()) === before, `${n}: button too early`);
      for (let i = 0; i < 12 && !(await p.evaluate(() => ebb.game.dialog?.showsButton)); i++) {
        await p.evaluate(() => ebb.press('A', 1, 't'));
        await wait(40);
        await p.evaluate(() => ebb.press('A', 0, 't'));
        await wait(40);
      }
      await wait(2200);
      await shot(`${name}-1`);
      const s = await p.locator('#screen').boundingBox(),
        d = await p.locator(`[data-b=${name}]`).boundingBox();
      check(
        d.y >= s.y && d.y + d.height < s.y + s.height * 0.55 && d.x > s.x && d.x + d.width < s.x + s.width,
        `${n}: not on the display`,
      );
      await p.locator(`[data-b=${name}]`).tap();
      await wait(430);
      await shot(`${name}-2`);
      await wait(800);
      await shot(`${name}-3`);
      check(!(await p.evaluate(() => ebb.game.dialog)), `${n}: still talking`);
      if (name === 'bell') {
        const t = await p.evaluate(() => ebb.game.quest.tide);
        await p.locator('[data-b=bell]').tap();
        await wait(1500);
        check((await p.evaluate(() => ebb.game.quest.tide)) !== t, 'bell does not ring');
      }
    }
  };
  await Promise.all([
    go(390, 780, 'phone', 'de-DE'),
    go(320, 568, 'small', 'en-US'),
    go(844, 390, 'land', 'en-US'),
    go(1280, 720, 'desk', 'en-US'),
  ]);
});
