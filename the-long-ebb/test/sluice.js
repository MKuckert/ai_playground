import { ROOMS } from '../src/puzzles.ts';
import { bot } from './support/bot.js';
import { check, run, screenshot } from './support/harness.js';
import { solve } from './support/solver.js';
import { solverBot } from './support/works.js';

const WALK_TICKS = 90 * 60;
const DIRECTIONS = [0, 1, 2, 3];
const ARM = ['left', 'up', 'right', 'down'];

const forSolver = rows => rows.map(row => row.replaceAll('l', '%').replaceAll('g', 'G'));

for (const { name, rows } of ROOMS)
  for (const goal of ['G', 'V']) {
    if (!rows.join('').includes(goal)) continue;
    const { solvable, traps } = solve(forSolver(rows), goal);
    check(solvable, `${name}: ${goal} cannot be reached`);
    check(!traps.length, `${name}: ${traps.length} traps on the way to ${goal}`);
  }

async function prepared(openPage) {
  const p = await openPage();
  await bot(p);
  await solverBot(p);
  return p;
}

async function climbDown(openPage, quarter) {
  const p = await prepared(openPage);
  await p.evaluate(quarter => works.load(0, quarter), quarter);
  for (const [n, { name, rows }] of ROOMS.slice(0, 10).entries()) {
    const label = `${ARM[quarter]}, room ${n} (${name})`;
    if (quarter === 0 || n === 1) {
      await p.evaluate(() => {
        while (ebb.game.dialog) bot.tap('A', 2);
        bot.tick(30);
      });
      await screenshot(p, `3-room${n}-${ARM[quarter]}`);
    }
    if (name === 'listener')
      check(await p.evaluate(() => works.lure()), `${label}: the Listener does not end in the pit`);
    if (name === 'plate' || name === 'shellbelt' || name === 'longway') {
      const strolled = await p.evaluate(() => works.stroll());
      check(strolled.length > 0, `${label}: no Hermit strolls`);
      const homes = rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === 'H' ? [[x, y]] : [])));
      const s = rows.findIndex(r => r.includes('S'));
      const first = { x: rows[s].indexOf('S'), y: s, flip: 0, open: 0 };
      for (const [i, x, y] of strolled) {
        const shells = homes.map((h, j) => (i === j ? [x, y] : h));
        const { solvable, traps } = solve(rows, 'G', { ...first, shells });
        check(solvable && !traps.length, `${label}: a stroll to ${x},${y} leaves ${traps.length} traps`);
      }
      await p.evaluate(([n, q]) => works.load(n, q), [n, quarter]);
    }
    if (name === 'vessel') {
      const got = await p.evaluate(() => works.follow('V'));
      check(got === true, `${label}: no way to the chest: ${got}`);
      const max = await p.evaluate(() => {
        while (ebb.game.dialog) bot.tap('A', 2);
        return ebb.game.quest.max;
      });
      check(max === 8, `${label}: ${max} half hearts after the vessel`);
    }
    const done = await p.evaluate(() => works.follow('G'));
    check(done === true, `${label}: not finished: ${done}`);
    if (done !== true && n < 9) await p.evaluate(([n, q]) => works.load(n + 1, q), [n, quarter]);
  }
  return p.evaluate(() => works.count);
}

async function disturb(openPage, quarter) {
  const p = await prepared(openPage);
  for (const [n, { name }] of ROOMS.slice(0, 10).entries()) {
    const done = await p.evaluate(
      ([n, quarter, ticks]) => {
        works.load(n, quarter);
        works.haunt(ticks);
        return works.follow('G');
      },
      [n, quarter, WALK_TICKS],
    );
    check(done === true, `${ARM[quarter]}, room ${n} (${name}): stuck after the random walk: ${done}`);
  }
  return p.evaluate(() => works.count);
}

async function keys(openPage) {
  const p = await prepared(openPage);
  const key = async k => {
    await p.keyboard.down(k);
    await p.evaluate(() => bot.tick(12));
    await p.keyboard.up(k);
    await p.evaluate(() => bot.tick(2));
  };
  const KEYS = { left: 'ArrowLeft', up: 'ArrowUp', right: 'ArrowRight', down: 'ArrowDown' };
  const pad = () =>
    p.evaluate(() => ({
      broken: document.getElementById('pad').classList.contains('broken'),
      gone: [...document.querySelectorAll('#pad b.gone')].map(b => b.dataset.b).join(),
    }));
  const padPoint = async arm => {
    const box = await p.locator('#pad').boundingBox();
    const [dx, dy] = { left: [-1, 0], up: [0, -1], right: [1, 0], down: [0, 1] }[arm];
    return [box.x + box.width * (0.5 + dx * 0.36), box.y + box.height * (0.5 + dy * 0.36)];
  };
  const touchPad = async arm => {
    await p.mouse.move(...(await padPoint(arm)));
    await p.mouse.down();
    const held = await p.evaluate(arm => !!ebb.input.held[arm], arm);
    await p.mouse.up();
    await p.evaluate(() => bot.tick(2));
    return held;
  };
  for (const quarter of DIRECTIONS) {
    const lost = ARM[quarter];
    await p.evaluate(quarter => works.load(0, quarter), quarter);
    await p.evaluate(() => {
      ebb.game.entities = [];
      ebb.draw();
    });
    check((await pad()).gone === lost, `pad without ${lost}: ${JSON.stringify(await pad())}`);
    const spot = () => p.evaluate(() => [ebb.player.x, ebb.player.y]);
    const before = await spot();
    await key(KEYS[lost]);
    check(`${await spot()}` === `${before}`, `the keyboard still walks ${lost}`);
    check(!(await touchPad(lost)), `the pad still has ${lost}`);
    check(await touchPad(ARM[(quarter + 2) % 4]), `the pad lost more than ${lost}`);

    await key('Escape');
    const rows = () => p.evaluate(() => ({ row: ebb.game.settings.row, n: ebb.settingsRows().length }));
    const { n } = await rows();
    for (const arm of ['up', 'down']) {
      if (arm === lost) continue;
      const from = (await rows()).row;
      for (let i = 0; i < n; i++) await touchPad(arm);
      check((await rows()).row === from, `settings do not wrap with ${arm}`);
    }
    await key(KEYS[lost]);
    check(
      lost === 'left' || lost === 'right' || (await rows()).row !== 0,
      `the keyboard has no ${lost} in menus`,
    );
    await p.evaluate(() => {
      ebb.game.settings.row = 0;
    });
    const lang = () => p.evaluate(() => ebb.prefs.lang);
    const spoken = await lang();
    await key('KeyX');
    check((await lang()) !== spoken, 'A does not cycle the language');
    await key('KeyX');
    await key('Escape');

    await p.evaluate(async () => {
      const { ask } = await import('/js/dialog.js');
      ask('Really?', () => {});
      bot.tick(60);
    });
    await touchPad(ARM[(quarter + 1) % 4]);
    check(await p.evaluate(() => ebb.game.dialog.yes === false), `no toggle without ${lost}`);
    await p.evaluate(() => bot.tap('A', 2));
  }

  const file = async (arms, missing) => {
    await p.evaluate(
      ([arms, missing]) => {
        ebb.resume({ ...ebb.newQuest(), arms, missing });
        bot.tick();
      },
      [arms, missing],
    );
    return pad();
  };
  for (const [arms, missing, gone] of [
    ['bitten', 2, 'right'],
    ['whole', null, ''],
    ['second', 3, 'left'],
    ['taped', 1, ''],
  ]) {
    const shown = await file(arms, missing);
    check(shown.gone === gone && shown.broken === (arms !== 'whole'), `pad for ${arms}: ${shown.gone}`);
    await screenshot(p, `3-pad-${arms}`);
  }
  await file('bitten', 0);
  await p.evaluate(() => {
    ebb.game.mode = 'title';
    bot.tick();
  });
  check(!(await pad()).broken, 'the title shows a bitten pad');
}

async function door(openPage) {
  const p = await prepared(openPage);
  await p.evaluate(() => {
    ebb.resume({
      ...ebb.newQuest(),
      items: ['bell'],
      sword: 0,
      flags: { taken: 5, warden: 1 },
      cp: { map: 'south', rx: 0, ry: 1, x: 32, y: 29, tide: 0 },
    });
    bot.tick(2);
    bot.hold('up', true);
    for (let i = 0; i < 60 && ebb.game.quest.map !== 'sluice'; i++) bot.tick();
    bot.hold('up', false);
    bot.tick(30);
  });
  const arrived = await p.evaluate(() => {
    const { map, rx, missing, arms } = ebb.game.quest;
    return { map, rx, missing, arms };
  });
  check(arrived.map === 'sluice' && arrived.rx === 0, `the door leads to ${arrived.map} ${arrived.rx}`);
  check(arrived.arms === 'whole' && [0, 1, 2, 3].includes(arrived.missing), 'no arm drawn at the door');
  await p.evaluate(missing => {
    const arm = ['left', 'up', 'right', 'down'][(missing + 2) % 4];
    bot.hold(arm, true);
    for (let i = 0; i < 90 && !ebb.game.bite; i++) bot.tick();
    bot.hold(arm, false);
  }, arrived.missing);
  check(await p.evaluate(() => !!ebb.game.bite), 'no Gnawer after two steps');
  const shots = await p.evaluate(() => {
    for (let i = 0; i < 200 && ebb.game.bite && ebb.game.quest.arms === 'whole'; i++) bot.tick();
    bot.tick(4);
    return ebb.game.quest.arms;
  });
  check(shots === 'bitten', 'nothing got bitten');
  await screenshot(p, '3-bite');
  await p.waitForTimeout(1500);
  const after = await p.evaluate(() => {
    for (let i = 0; i < 300 && ebb.game.bite; i++) bot.tick();
    bot.tick(90);
    const said = [ebb.game.dialog?.text].flat().join();
    const saved = ebb.files[ebb.prefs.slot - 1];
    return { said, arms: saved?.arms, missing: saved?.missing };
  });
  await screenshot(p, '3-bitten-hint');
  const name = ARM[arrived.missing].toUpperCase();
  check(after.said.includes(`Your ${name} has been removed`), `hint: ${after.said}`);
  check(after.arms === 'bitten' && after.missing === arrived.missing, 'the bite is not saved');

  const reload = () =>
    p.evaluate(() => {
      ebb.resume(structuredClone(ebb.files[ebb.prefs.slot - 1]));
      bot.tick(2);
      const said = [ebb.game.dialog?.text].flat().join();
      return { said, done: ebb.files[ebb.prefs.slot - 1].flags['hint:0'] };
    });
  const unread = await reload();
  check(unread.said.includes('has been removed') && !unread.done, `reload before reading: ${unread.said}`);
  await p.evaluate(() => bot.read());
  const read = await reload();
  check(!read.said && read.done === 1, `reload after reading: ${JSON.stringify(read)}`);

  const secondArena = await p.evaluate(() => {
    const cp = { map: 'sluice', rx: 11, ry: 0, x: 88, y: 61, tide: 0 };
    ebb.resume({ ...ebb.game.quest, arms: 'second', cp });
    ebb.game.entities = [];
    bot.tick(2);
    return !!ebb.game.dialog;
  });
  check(!secondArena, 'a notice in the second arena');
}

run(async openPage => {
  const results = await Promise.all([
    ...DIRECTIONS.map(q => climbDown(openPage, q)),
    ...DIRECTIONS.map(q => disturb(openPage, q)),
    keys(openPage),
    door(openPage),
  ]);
  const total = what => results.slice(0, 8).reduce((sum, r) => sum + (r?.[what] ?? 0), 0);
  console.log(`bot: ${total('replans')} replans, ${total('stuck')} waits without a plan`);
});
