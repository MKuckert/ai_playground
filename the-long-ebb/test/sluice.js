import { PUZZLES } from '../src/puzzles.ts';
import { bot } from './support/bot.js';
import { check, run, screenshot } from './support/harness.js';
import { solve } from './support/solver.js';

const WALK_TICKS = 90 * 60;
const DIRECTIONS = [0, 1, 2, 3];
const ARM = ['left', 'up', 'right', 'down'];

// Every table: its goals can be reached, and from nowhere is there no way to one.
for (const [name, rows] of Object.entries(PUZZLES))
  for (const goal of ['G', 'V']) {
    if (!rows.join('').includes(goal)) continue;
    const { solvable, traps } = solve(rows, goal);
    check(solvable, `${name}: ${goal} cannot be reached`);
    check(!traps.length, `${name}: ${traps.length} traps on the way to ${goal}`);
  }

// A bot that reads where things are and follows the solver's plan with button presses.
const solverBot = p =>
  p.evaluate(async () => {
    const { solve } = await import('/test/support/solver.js');
    const { PUZZLES, ROOM_ORDER, cellsOf, turned, PUZZLE_LEFT, PUZZLE_TOP } = await import('/js/puzzles.js');
    const T = ebb;
    const ARM = ['left', 'up', 'right', 'down'];
    const STEP = { left: [-1, 0], up: [0, -1], right: [1, 0], down: [0, 1] };
    const count = { replans: 0, stuck: 0 };
    const quest = () => T.game.quest;
    const q = () => quest().missing;
    const hermits = () => T.game.entities.filter(e => e.type === 'hermit');
    const tick = () => {
      quest().hp = quest().max;
      bot.tick();
    };
    const feet = () => [T.player.x + 8, T.player.y + 11.5];
    const here = () => feet().map(v => Math.floor(v / 16));
    const toTable = ([x, y]) => turned([x - PUZZLE_LEFT, y - PUZZLE_TOP], (4 - q()) % 4);
    const tile = e => [Math.round((e.x + e.dx * e.moving) / 16), Math.round((e.y + e.dy * e.moving) / 16)];
    const busy = () => T.game.fade || T.player.fall || T.game.wave || hermits().some(e => e.moving || e.gone);
    const settle = () => {
      bot.tap('A', 0);
      // A kettle on a belt rests for a tick on every tile, so calm has to last a moment.
      for (let i = 0, calm = 0; i < 900 && calm < 3; i++) {
        calm = busy() || T.game.dialog ? 0 : calm + 1;
        if (T.game.dialog) bot.tap('A', 1);
        else tick();
      }
    };
    const state = () => {
      const [x, y] = toTable(here());
      // A Hermit that is out for a stroll will be hidden by the time it matters.
      const shells = hermits().map(e =>
        toTable(e.hidden || e.pushed ? tile(e) : [e.home[0] / 16, e.home[1] / 16]),
      );
      const { flipped, pressed } = T.game.works;
      return { x, y, flip: flipped ? 1 : 0, open: pressed ? 1 : 0, shells };
    };
    const start = n => cellsOf(n, q(), 'S')[0];
    const load = (n, quarter) => {
      T.resume({
        ...T.newQuest(),
        items: ['bell'],
        sword: 0,
        shells: 0,
        missing: quarter,
        arms: 'bitten',
        flags: { taken: 5 },
        cp: { map: 'sluice', rx: n, ry: 0, x: 0, y: 0, tide: 0 },
      });
      const [tx, ty] = start(n);
      T.resume({ ...quest(), cp: { ...quest().cp, x: tx * 16, y: ty * 16 - 3 } });
      tick();
    };

    // One step of the plan: the arm of the drawn table, turned with the room.
    const press = name => {
      const arm = ARM[(ARM.indexOf(name) + q()) % 4];
      const [dx, dy] = STEP[arm];
      const [fx, fy] = here();
      const [gx, gy] = [fx + dx, fy + dy];
      const pushes = hermits().some(e => {
        const [x, y] = tile(e);
        return x === gx && y === gy;
      });
      const axis = dx ? 0 : 1;
      const center = [gx, gy][axis] * 16 + 8;
      bot.hold(arm, true);
      for (let i = 0; i < 100; i++) {
        tick();
        if (T.game.fade || T.player.fall || T.game.dialog) break;
        if (pushes) {
          if (hermits().some(e => e.moving)) break;
          continue;
        }
        const arrived = here()[axis] === [gx, gy][axis];
        const past = (feet()[axis] - center) * (dx + dy) >= -0.5;
        // As far as the middle of the tile: a belt against Wren would take a bare step straight back.
        if (arrived && (past || T.tileAt(quest().rx * 12 + gx, gy) === 'G')) break;
        if ((feet()[axis] - center) * (dx + dy) > 8) break;
      }
      bot.hold(arm, false);
    };
    const wait = () => {
      const from = `${here()}`;
      for (let i = 0; i < 80 && `${here()}` === from && !T.game.fade && !T.player.fall; i++) tick();
    };

    // Follows the plan until the room is left or the chest is open.
    const follow = goal => {
      const n = quest().rx;
      const rows = PUZZLES[ROOM_ORDER[n]];
      const chest = () => T.game.entities.find(e => e.type === 'chest');
      let solved = solve(rows, goal);
      let ended = false;
      for (let moves = 0; moves < 300; moves++) {
        if (T.game.dialog && [T.game.dialog.text].flat().join().includes('still chewing')) ended = true;
        settle();
        if (goal === 'G' ? quest().rx > n || ended : chest().open) return true;
        // A Listener is lured from the start, where every fall brings Wren back to.
        if (listeners().length && `${here()}` === `${start(n)}`) lure();
        const key = JSON.stringify(Object.values(state()));
        if (!solved.plan.has(key)) {
          count.replans++;
          solved = solve(rows, goal, state());
        }
        const next = solved.plan.get(key)?.[0];
        if (!next) {
          count.stuck++;
          for (let i = 0; i < 30; i++) tick();
        } else if (next === 'wait') wait();
        else press(next);
        if (T.game.dialog && [T.game.dialog.text].flat().join().includes('still chewing')) ended = true;
      }
      return `${ROOM_ORDER[n]} ${goal}: at ${JSON.stringify(state())}, plan ${solved.path}`;
    };

    const listeners = () => T.game.entities.filter(e => e.type === 'listener' && !e.dead);
    // Rings from the start: the belts must take the Listener into the pit.
    const lure = () => {
      for (let i = 0; i < 20; i++) tick();
      bot.tap('bell');
      let fell = false;
      for (let i = 0; i < 600 && listeners().length; i++) {
        tick();
        fell ||= listeners()[0]?.phase === 'fall';
      }
      return fell && !listeners().length;
    };

    // Lets the Hermits stroll with Wren out of sight, and gives back where they got to.
    const stroll = () => {
      const seen = new Set();
      const { x, y } = T.player;
      for (let i = 0; i < 1500; i++) {
        Object.assign(T.player, { x: -500, y: -500 });
        for (const e of hermits()) {
          e.bell = 0;
          if (!e.hidden)
            seen.add(`${hermits().indexOf(e)}:${toTable([Math.round(e.x / 16), Math.round(e.y / 16)])}`);
        }
        tick();
      }
      Object.assign(T.player, { x, y });
      return [...seen].map(s => s.split(/[:,]/).map(Number));
    };

    // Random buttons, never the lost arm.
    const haunt = ticks => {
      let seed = 97 + quest().rx * 13 + q();
      Math.random = () => {
        seed = (seed * 48271) % 2147483647;
        return seed / 2147483647;
      };
      const buttons = [...ARM.filter((_, i) => i !== q()), 'A', 'bell'];
      const cp = { ...quest().cp };
      for (let i = 0; i < ticks; i++) {
        if (i % 14 === 0)
          for (const button of buttons)
            T.press(button, Math.random() < (button === 'bell' ? 0.04 : 0.34), 'random');
        quest().hp = quest().max;
        T.update();
        T.input.hit = {};
        // The stair would take the walker away: back to the start of this room instead.
        if (T.game.fade) {
          T.game.fade = null;
          T.resume({ ...quest(), cp });
        }
      }
      for (const button of buttons) T.press(button, false, 'random');
    };

    window.works = { load, follow, lure, stroll, haunt, count, state, tick, listeners, hermits };
  });

async function prepared(openPage) {
  const p = await openPage();
  await bot(p);
  await solverBot(p);
  return p;
}

// All the way from the first room to the end of what is built, stair by stair.
async function climbDown(openPage, quarter) {
  const p = await prepared(openPage);
  await p.evaluate(quarter => works.load(0, quarter), quarter);
  for (const [n, name] of Object.keys(PUZZLES).slice(0, 10).entries()) {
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
      const rows = PUZZLES[name];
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

// A long while of nonsense in every room, and afterwards it can still be finished.
async function disturb(openPage, quarter) {
  const p = await prepared(openPage);
  for (const [n, name] of Object.keys(PUZZLES).slice(0, 10).entries()) {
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

// The keyboard loses the arm too, menus still work without it, and the pad goes with the save file.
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
    // Somewhere with room on every side.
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

    // Settings: the list wraps, and A cycles what left and right would.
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

    // A question is answered with any direction.
    await p.evaluate(async () => {
      const { ask } = await import('/js/dialog.js');
      ask('Really?', () => {});
      bot.tick(60);
    });
    await touchPad(ARM[(quarter + 1) % 4]);
    check(await p.evaluate(() => ebb.game.dialog.yes === false), `no toggle without ${lost}`);
    await p.evaluate(() => bot.tap('A', 2));
  }

  // Save files switch the pad; the title shows a whole one.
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

// In through the sluice door: two steps, the Gnawer, and the arm is gone for good.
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
