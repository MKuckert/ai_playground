import { CASES } from '../src/case.ts';
import { check, run, screenshot } from './support/harness.js';

run(async openPage => {
  const colours = async (w, h, n) => {
    const p = await openPage({ width: w, height: h });
    for (const c of [...Object.keys(CASES), 'yellow', 'clear']) {
      await p.evaluate(c => tidebell.setPref('case', c), c);
      check((await p.locator('#guts').isVisible()) === !!CASES[c].clear, `insides show wrongly: ${c}`);
      await p.waitForTimeout(40);
      await screenshot(p, `case-${n}-${c}`);
    }
    await p.reload();
    await p.waitForTimeout(300);
    check((await p.evaluate(() => document.documentElement.dataset.case)) === 'clear', 'colour forgotten');
  };
  const slots = async () => {
    const p = await openPage(),
      key = async k => {
        await p.keyboard.press(k, { delay: 40 });
        await p.waitForTimeout(60);
      },
      fade = () => p.waitForTimeout(650),
      skipIntro = async () => {
        check(await p.evaluate(() => tidebell.game.mode === 'intro'), 'no intro before a new game');
        await key('KeyX');
        await fade();
      };
    const row = async l => {
      const y = await p.evaluate(l => tidebell.rowMiddle(l), l),
        c = await p.locator('#screen').boundingBox();
      await p.touchscreen.tap(c.x + (50 / 160) * c.width, c.y + (y / 144) * c.height);
      await p.waitForTimeout(80);
    };
    const has = () => p.evaluate(() => tidebell.files.map(f => (f ? f.shells : '-')).join()),
      disk = () =>
        p.evaluate(() =>
          [1, 2, 3, 4, 5, 6]
            .map(n => {
              const s = JSON.parse(localStorage.getItem(`tidebell-save-${n}`));
              return s ? s.shells : '-';
            })
            .join(),
        );
    await p.evaluate(() => {
      const s = tidebell.newQuest();
      s.shells = 11;
      s.sword = 1;
      s.items = ['bell'];
      s.time = 3600 * 30;
      localStorage.clear();
      localStorage.setItem('tidebell-save-1', JSON.stringify(s));
    });
    await p.reload();
    await p.waitForTimeout(300);
    await screenshot(p, 'title-files');
    await key('KeyX');
    await fade();
    check(
      await p.evaluate(() => tidebell.game.quest.shells === 11 && tidebell.game.mode === 'play'),
      'old save not continued',
    );
    await key('Escape');
    await screenshot(p, 'settings-main');
    await row('Save files');
    await row(1);
    check(
      !(await p.evaluate(() => tidebell.settingsRows())).includes('Delete'),
      'running file can be deleted',
    );
    await row('Copy');
    check((await has()) === '11,11,-,-,-,-', `copy: ${await has()}`);
    await key('Escape');
    await p.evaluate(() => {
      tidebell.game.quest.shells = 50;
    });
    await key('Escape');
    await row('Save files');
    await row(2);
    await screenshot(p, 'file');
    await row('Play');
    await fade();
    check(
      await p.evaluate(() => tidebell.game.quest.shells === 11 && tidebell.prefs.slot === 2),
      'copy not loaded',
    );
    check((await disk()) === '50,11,-,-,-,-', `running game not saved before the switch: ${await disk()}`);
    await p.evaluate(() => {
      tidebell.game.quest.shells = 22;
      tidebell.warp('over', 1, 2, 72, 96, 'D');
    });
    await fade();
    check((await disk()) === '50,22,-,-,-,-', `saved into the wrong file: ${await disk()}`);
    await key('Escape');
    await row('Save files');
    await row(4);
    await fade();
    await skipIntro();
    check(
      await p.evaluate(
        () => tidebell.prefs.slot === 4 && tidebell.game.quest.sword === 0 && !!tidebell.game.dialog,
      ),
      'no new game in file 4',
    );
    await p.reload();
    await p.waitForTimeout(300);
    await key('ArrowDown');
    await key('KeyX');
    await fade();
    check((await p.evaluate(() => tidebell.prefs.slot)) === 3, 'New game did not take the free file');
    await p.evaluate(() => {
      for (const n of [5, 6]) {
        const s = tidebell.newQuest();
        Object.assign(s, {
          sword: 2,
          items: ['bell', 'bombs', 'feather'],
          max: 16,
          won: 1,
          time: 3600 * 127,
        });
        tidebell.writeFile(n, s);
      }
    });
    await p.reload();
    await p.waitForTimeout(300);
    await key('ArrowDown');
    await key('KeyX');
    check(
      await p.evaluate(
        () =>
          tidebell.game.mode === 'title' && tidebell.game.settings && tidebell.settingsRows().length === 7,
      ),
      'all full: files not shown',
    );
    await screenshot(p, 'files');
    const before = await disk();
    await row(5);
    await row('Copy (no free file)');
    check((await disk()) === before, 'copy overwrote a file');
    await row('Delete');
    await screenshot(p, 'delete');
    await row('No, keep it');
    check((await disk()) === before, 'deleted without a yes');
    await row('Delete');
    await row('Yes, delete it');
    check((await disk()) === before.replace(/,0,0$/, ',-,0'), `wrong file deleted ${await disk()}`);
    for (const n of [1, 2, 3, 4, 6]) {
      await row(n);
      await row('Delete');
      await row('Yes, delete it');
    }
    check(
      await p.evaluate(() => !tidebell.game.settings && !tidebell.files.some(Boolean)),
      'last file: not back on the title',
    );
    await key('KeyX');
    await fade();
    await skipIntro();
    check(
      await p.evaluate(() => tidebell.game.mode === 'play' && !!tidebell.game.dialog),
      'no new game after deleting all',
    );
  };
  const noPuffersLeft = async () => {
    const p = await openPage();
    await p.evaluate(() => {
      const quest = { ...tidebell.newQuest(), sword: 1, items: ['bell', 'bombs'], bombs: 0 };
      tidebell.writeFile(1, quest);
    });
    await p.reload();
    await p.waitForFunction(() => window.tidebell);
    await p.evaluate(() => tidebell.resume(tidebell.files[0]));
    await p.waitForTimeout(150);
    const button = p.locator('[data-b=bombs]');
    check(await button.isVisible(), 'no puffer button after loading');
    check(
      await button.evaluate(e => e.classList.contains('empty')),
      'empty puffer button looks full after loading',
    );
  };
  const lockedFile = async () => {
    const p = await openPage();
    const broken = '{"v":';
    await p.addInitScript(() => {
      const { setItem } = Storage.prototype;
      Storage.prototype.setItem = function (key, value) {
        if (key.startsWith('tidebell-backup-')) throw new Error('storage is full');
        setItem.call(this, key, value);
      };
    });
    await p.evaluate(broken => {
      localStorage.setItem('tidebell-save-2', broken);
      tidebell.writeFile(1, tidebell.newQuest());
    }, broken);
    await p.reload();
    await p.waitForFunction(() => window.tidebell);
    const tapRow = async label => {
      const y = await p.evaluate(label => tidebell.rowMiddle(label), label);
      const screen = await p.locator('#screen').boundingBox();
      await p.touchscreen.tap(screen.x + screen.width / 3, screen.y + (y / 144) * screen.height);
      await p.waitForTimeout(80);
    };
    await p.keyboard.press('Escape', { delay: 40 });
    await p.waitForTimeout(80);
    await tapRow('Save files');
    await screenshot(p, 'locked-file');
    await tapRow(2);
    await p.waitForTimeout(650);
    check(await p.evaluate(() => tidebell.game.mode === 'title'), 'a new game started in a locked file');
    const kept = await p.evaluate(() => localStorage.getItem('tidebell-save-2'));
    check(kept === broken, `locked file was written over: ${kept}`);
  };
  await Promise.all([
    slots(),
    lockedFile(),
    noPuffersLeft(),
    colours(390, 780, 'phone'),
    colours(320, 568, 'small'),
    colours(844, 390, 'land'),
    colours(1280, 720, 'desk'),
  ]);
});
