import { arenaBot } from './support/arena.js';
import { bot } from './support/bot.js';
import { check, run, screenshot } from './support/harness.js';
import { talkToMa } from './support/story.js';

const ARM = ['left', 'up', 'right', 'down'];
const DIRECTIONS = [0, 1, 2, 3];
const HINT = 'Stand on a belt before a post';

async function prepared(openPage, size) {
  const p = await openPage(size);
  await bot(p);
  await arenaBot(p);
  return p;
}

const pad = p =>
  p.evaluate(() => {
    ebb.draw();
    const element = document.getElementById('pad');
    return {
      gone: [...element.querySelectorAll('b.gone')].map(b => b.dataset.b).join(),
      tape: element.querySelectorAll('rect[fill="#f3ead2"]').length / 2,
    };
  });

const checkPad = async (p, gone, tape, when) => {
  const shown = await pad(p);
  check(
    shown.gone === gone && shown.tape === tape,
    `${when}: pad lacks "${shown.gone}" with ${shown.tape} taped`,
  );
};

const state = p =>
  p.evaluate(() => {
    const { map, rx, ry, arms, sword, flags } = ebb.game.quest;
    return { map, rx, ry, arms, sword, flags: { ...flags }, boss: arena.boss()?.hp };
  });

const roomIsDone = (p, room) =>
  p.evaluate(room => {
    const done =
      room === 10
        ? () => ebb.game.quest.rx === 11 && !ebb.game.fade && !ebb.game.armReturn
        : () => !!ebb.game.quest.flags.gnawer && !ebb.game.armReturn && !ebb.game.fade;
    return arena.fight(done);
  }, room);

async function catchPhase(p, phase, name, ticks = 0) {
  const seen = await p.evaluate(
    ([phase, ticks]) => {
      const won = arena.fight(() => arena.boss()?.phase === phase).won;
      for (let i = 0; i < ticks; i++) arena.tick();
      arena.hold(null);
      return won;
    },
    [phase, ticks],
  );
  check(seen, `never seen: ${phase}`);
  await screenshot(p, `4-${name}`);
}

async function catchSpit(p, tick, name) {
  await p.evaluate(tick => {
    arena.fight(() => ebb.game.armReturn?.ticks >= tick);
    while (ebb.game.fade) bot.tick();
  }, tick);
  await p.waitForTimeout(900);
  await screenshot(p, `4-${name}`);
}

async function beat(openPage, missing) {
  const p = await prepared(openPage);
  const label = `without ${ARM[missing]}`;
  await p.evaluate(missing => arena.load(10, missing), missing);
  await checkPad(p, ARM[missing], 0, `${label}, room 10`);
  if (missing === 0) {
    await catchPhase(p, 'grind', 'grinding', 8);
    await catchPhase(p, 'charge', 'charging', 8);
    await catchPhase(p, 'bite', 'hanging', 20);
    await catchPhase(p, 'drag', 'dragged', 20);
    await catchSpit(p, 55, 'spitting');
    await catchSpit(p, 115, 'armback');
    await checkPad(p, '', 1, `${label}, arm given back`);
    await catchSpit(p, 165, 'bitten-again');
    await catchSpit(p, 225, 'floor-breaks');
  }
  const first = await roomIsDone(p, 10);
  check(first.won, `${label}: room 10 not won: ${JSON.stringify(first)}`);
  check(first.lowest === 6, `${label}: the bot was hurt in room 10: ${first.lowest}`);
  await checkPad(p, ARM[(missing + 1) % 4], 1, `${label}, room 11`);
  if (missing === 0) {
    await p.evaluate(() => {
      for (let i = 0; i < 60; i++) arena.tick();
      arena.hold(null);
    });
    await screenshot(p, '4-room11');
    await catchSpit(p, 190, 'slinking');
  }
  const second = await roomIsDone(p, 11);
  check(second.won, `${label}: room 11 not won: ${JSON.stringify(second)}`);
  check(second.lowest === 6, `${label}: the bot was hurt in room 11: ${second.lowest}`);
  await checkPad(p, '', 2, `${label}, after both`);
  const after = await state(p);
  check(after.arms === 'taped' && after.flags.gnawer === 1, `${label}: ${JSON.stringify(after)}`);

  await p.evaluate(() => {
    while (ebb.game.dialog) bot.tap('A', 2);
  });
  await screenshot(p, '4-stair');
  for (const arm of ARM) {
    const held = await p.evaluate(async arm => {
      const { walkInput } = await import('/js/arms.js');
      ebb.press(arm, true, 'test');
      const { x, y } = walkInput();
      ebb.press(arm, false, 'test');
      return x || y;
    }, arm);
    check(held, `${label}: ${arm} is dead after the repair`);
    const key = `Arrow${arm[0].toUpperCase()}${arm.slice(1)}`;
    await p.keyboard.down(key);
    check(await p.evaluate(arm => !!ebb.input.held[arm], arm), `${label}: no ${arm} on the keys`);
    await p.keyboard.up(key);
    const box = await p.locator('#pad').boundingBox();
    const [dx, dy] = { left: [-1, 0], up: [0, -1], right: [1, 0], down: [0, 1] }[arm];
    await p.mouse.move(box.x + box.width * (0.5 + dx * 0.36), box.y + box.height * (0.5 + dy * 0.36));
    await p.mouse.down();
    check(await p.evaluate(arm => !!ebb.input.held[arm], arm), `${label}: no ${arm} on the pad`);
    await p.mouse.up();
  }

  const out = await p.evaluate(async () => {
    const { turned } = await import('/js/puzzles.js');
    const { quarters } = await import('/js/arms.js');
    const [tx, ty] = turned([7, 4], quarters(11));
    bot.walk(tx + 2, ty + 1, () => ebb.game.fade);
    for (let i = 0; i < 100 && (ebb.game.fade || ebb.game.quest.map === 'sluice'); i++) bot.tick();
    const { map, rx, ry } = ebb.game.quest;
    return `${map} ${rx},${ry}`;
  });
  check(out === 'south 0,1', `${label}: the stair leads to ${out}`);
  if (missing === 0) {
    await p.evaluate(() => bot.tick(140));
    await screenshot(p, '4-ma');
  }
}

async function diagonals(openPage) {
  const p = await prepared(openPage);
  for (const missing of DIRECTIONS) {
    await p.evaluate(missing => arena.load(10, missing), missing);
    const box = await p.locator('#pad').boundingBox();
    const lost = ARM[missing];
    const other = ARM[(missing + 1) % 4];
    const [lx, ly] = { left: [-1, 0], up: [0, -1], right: [1, 0], down: [0, 1] }[lost];
    const [ox, oy] = { left: [-1, 0], up: [0, -1], right: [1, 0], down: [0, 1] }[other];
    await p.mouse.move(
      box.x + box.width * (0.5 + (lx + ox) * 0.3),
      box.y + box.height * (0.5 + (ly + oy) * 0.3),
    );
    await p.mouse.down();
    const held = await p.evaluate(() =>
      Object.keys(ebb.input.held)
        .filter(b => ebb.input.held[b])
        .join(),
    );
    await p.mouse.up();
    check(held === other, `a diagonal without ${lost} holds "${held}"`);
  }
}

async function dying(openPage) {
  const p = await prepared(openPage);
  const saved = () =>
    p.evaluate(() => {
      const file = ebb.files[ebb.prefs.slot - 1];
      ebb.resume(structuredClone(file));
      bot.tick();
    });
  const die = () =>
    p.evaluate(() => {
      ebb.game.quest.hp = 1;
      for (let i = 0; i < 3000 && ebb.game.mode !== 'over'; i++) bot.tick();
      const died = ebb.game.mode === 'over';
      bot.tick(100);
      bot.tap('A', 60);
      return died;
    });
  const hitOnce = () =>
    p.evaluate(() => arena.fight(() => arena.boss()?.hp === 1 && arena.boss().phase === 'pace').won);

  for (const [room, gone, tape] of [
    [10, 'left', 0],
    [11, 'up', 1],
  ]) {
    await p.evaluate(room => arena.load(room, 0), room);
    check(await hitOnce(), `room ${room}: no first hit`);
    const fell = await p.evaluate(() => {
      ebb.player.fall = 2;
      bot.tick(3);
      return [arena.boss()?.hp, ebb.game.quest.rx];
    });
    check(`${fell}` === `1,${room}`, `room ${room}: a pit leaves ${fell}`);
    await saved();
    let now = await state(p);
    check(now.rx === room && now.boss === 2, `room ${room}: reload gives ${JSON.stringify(now)}`);
    await checkPad(p, gone, tape, `reload in room ${room}`);
    check(await hitOnce(), `room ${room}: no hit after the reload`);
    for (const death of [1, 2]) {
      check(await die(), `room ${room}: Wren does not die`);
      now = await state(p);
      check(now.rx === room && now.boss === 2, `room ${room}: death ${death} gives ${JSON.stringify(now)}`);
      await checkPad(p, gone, tape, `death in room ${room}`);
    }
    const hint = await p.evaluate(() => {
      bot.tick(90);
      return [ebb.game.dialog?.text].flat().join();
    });
    check(hint.includes(HINT), `room ${room}: no hint after two deaths: ${hint}`);
  }

  await p.evaluate(() => arena.load(10, 2));
  const waited = await p.evaluate(() => {
    let ticks = 0;
    for (; ticks < 3000 && !ebb.game.dialog; ticks++) {
      ebb.game.quest.hp = 6;
      bot.tick();
    }
    return [ticks, [ebb.game.dialog?.text].flat().join()];
  });
  check(waited[0] > 20 * 60 && waited[1].includes(HINT), `hint after ${waited[0]} ticks: ${waited[1]}`);

  for (const [tick, room, gone, tape] of [
    [120, 10, 'left', 0],
    [160, 11, 'up', 1],
  ]) {
    await p.evaluate(tick => {
      arena.load(10, 0);
      arena.fight(() => ebb.game.armReturn?.ticks >= tick);
      ebb.resume({ ...ebb.game.quest });
      bot.tick();
    }, tick);
    const now = await state(p);
    check(now.rx === room && now.boss === 2, `closed at tick ${tick}: ${JSON.stringify(now)}`);
    await checkPad(p, gone, tape, `closed at tick ${tick}`);
  }
  await roomIsDone(p, 11);
  await saved();
  const done = await state(p);
  check(done.rx === 11 && done.boss === undefined && done.arms === 'taped', `after: ${JSON.stringify(done)}`);
  await checkPad(p, '', 2, 'reload after the fight');
}

async function walker(openPage, missing) {
  const p = await prepared(openPage);
  for (const room of [10, 11]) {
    const result = await p.evaluate(
      ([room, missing]) => {
        arena.load(room, missing);
        let seed = 31 + room * 7 + missing;
        const random = () => {
          seed = (seed * 48271) % 2147483647;
          return seed / 2147483647;
        };
        const buttons = ['left', 'up', 'right', 'down', 'A', 'bell'];
        for (let i = 0; i < 60 * 60; i++) {
          if (i % 14 === 0) for (const button of buttons) ebb.press(button, random() < 0.34, 'random');
          ebb.game.quest.hp = ebb.game.quest.max;
          bot.tick();
        }
        for (const button of buttons) ebb.press(button, false, 'random');
        while (ebb.game.dialog) bot.tap('A', 2);
        const before = ebb.game.quest.rx;
        if (before !== room) return { won: true, room: before };
        const done =
          room === 10
            ? () => ebb.game.quest.rx === 11 && !ebb.game.fade && !ebb.game.armReturn
            : () => !!ebb.game.quest.flags.gnawer && !ebb.game.armReturn;
        ebb.game.quest.hp = ebb.game.quest.max;
        return arena.fight(done);
      },
      [room, missing],
    );
    check(
      result.won,
      `without ${ARM[missing]}, room ${room}: stuck after the walk: ${JSON.stringify(result)}`,
    );
  }
}

const outside = (p, flags = {}) =>
  p.evaluate(flags => {
    ebb.game.fade = null;
    ebb.resume({
      ...ebb.newQuest(),
      items: ['bell'],
      sword: 0,
      shells: 0,
      missing: 0,
      arms: 'taped',
      flags: { taken: 5, warden: 1, gnawer: 1, ...flags },
      cp: { map: 'south', rx: 0, ry: 1, x: 32, y: 29, tide: 0 },
    });
    bot.tick(2);
  }, flags);

async function talk(openPage) {
  const p = await prepared(openPage);
  for (const [blamed, opening] of [
    [0, 'That bell you hung back'],
    [1, 'They are right, and they are wrong'],
  ]) {
    await outside(p, { blamed });
    const pages = await p.evaluate(() => {
      bot.face('down');
      bot.tap('A', 2);
      const count = [ebb.game.dialog.text.length, ebb.game.dialog.pages.length];
      bot.read();
      while (ebb.game.fade) bot.tick();
      return count;
    });
    check(`${pages}` === '8,8', `the talk before the sword has lines,pages ${pages}`);
    await outside(p, { blamed });
    const said = await talkToMa(p);
    const order = [
      'You look chewed',
      opening,
      'washed something up',
      'sea sword',
      'sends shots back',
      'a ship lies',
    ];
    const at = order.map(part => said.indexOf(part));
    check(
      at.every((where, i) => where > (at[i - 1] ?? -1)),
      `blamed ${blamed}: Ma says it in the order ${at}`,
    );
    const now = await state(p);
    check(now.sword === 1 && now.flags.ma === 1, `after the talk: ${JSON.stringify(now)}`);
    const gone = await p.evaluate(() => !ebb.game.entities.some(e => e.kind === 'ma'));
    check(gone, 'Ma still stands before the door');
  }
  await p.evaluate(() => bot.tick(2));
  check(!(await p.locator('.ab [data-b=A]').isHidden()), 'no hand button');
  check(await p.evaluate(() => ebb.game.shownButton === null), 'the button did not land');

  await outside(p);
  const again = await p.evaluate(() => {
    ebb.resume({ ...ebb.game.quest, sword: 1 });
    bot.tick(2);
    return true;
  });
  const second = again && (await talkToMa(p));
  check(!second.includes('sea sword') && second.includes('tide is breath'), `said twice: ${second}`);

  const doors = await p.evaluate(() => {
    const go = (rx, ry, x, y) => {
      ebb.resume({ ...ebb.game.quest, cp: { map: 'south', rx, ry, x, y, tide: 0 } });
      ebb.game.entities = ebb.game.entities.filter(e => e.type !== 'listener');
      bot.hold('up', true);
      for (let i = 0; i < 60 && !ebb.game.dialog && !ebb.game.fade; i++) bot.tick();
      bot.hold('up', false);
      const sign = bot.read();
      for (let i = 0; i < 60 && ebb.game.fade; i++) bot.tick();
      return { sign, map: ebb.game.quest.map };
    };
    const sluice = go(0, 1, 32, 29);
    const smithy = go(3, 1, 144, 45);
    return { sluice, smithy };
  });
  check(
    doors.sluice.map === 'south' && doors.sluice.sign.includes('Mostly'),
    `sluice door: ${JSON.stringify(doors.sluice)}`,
  );
  check(doors.smithy.map === 'smithy', `smithy door: ${JSON.stringify(doors.smithy)}`);
  const advice = await p.evaluate(() => {
    bot.walk(5, 4);
    bot.face('up');
    bot.tap('A', 2);
    return bot.read();
  });
  check(advice.includes('spin') && advice.includes('If it is wet, ring'), `Ma at her smithy: ${advice}`);
  const raker = await p.evaluate(async () => {
    const { talk } = await import('/js/story.js');
    talk({ kind: 'raker' });
    return bot.read();
  });
  check(raker.includes('falls dry at low water. If it is wet, ring'), `the raker: ${raker}`);
  await screenshot(p, '4-smithy');
  check(await p.evaluate(() => bot.objective().startsWith('East of the town')), 'no way shown east');
  const hush = await p.evaluate(async () => {
    const { talk } = await import('/js/story.js');
    return ['pim', 'dumpling', 'keeper', 'caster', 'warden'].map(kind => {
      if (kind === 'warden') ebb.game.quest.map = 'warden';
      talk({ kind });
      return bot.read();
    });
  });
  for (const line of hush) check(/ma|she/i.test(line) && !line.includes('rang'), `Hush says: ${line}`);

  await outside(p, { gnawer: 0 });
  const shut = await p.evaluate(() => {
    ebb.resume({ ...ebb.game.quest, cp: { map: 'south', rx: 3, ry: 1, x: 144, y: 45, tide: 0 } });
    ebb.game.entities = [];
    bot.hold('up', true);
    for (let i = 0; i < 60 && !ebb.game.dialog && !ebb.game.fade; i++) bot.tick();
    bot.hold('up', false);
    return [ebb.game.quest.map, bot.read()];
  });
  check(shut[0] === 'south' && shut[1].includes('No hammering'), `smithy before: ${shut}`);
}

async function interrupted(openPage) {
  const p = await prepared(openPage);
  const reloadAfter = taps =>
    p.evaluate(taps => {
      const saved = () => ebb.files[ebb.prefs.slot - 1];
      ebb.writeFile(ebb.prefs.slot, ebb.game.quest);
      bot.face('down');
      bot.tap('A', 2);
      let done = 0;
      for (; done < taps && ebb.game.dialog; done++) bot.tap('A', 2);
      const talking = !!ebb.game.dialog;
      ebb.resume(structuredClone(saved()));
      bot.tick(2);
      const { sword, flags } = ebb.game.quest;
      return { talking, sword, ma: !!flags.ma, there: ebb.game.entities.some(e => e.kind === 'ma') };
    }, taps);
  let sworded = 0;
  for (let taps = 0, talking = true; talking; taps++) {
    await outside(p);
    const now = await reloadAfter(taps);
    talking = now.talking;
    sworded += now.sword;
    const startsOver = !now.sword && !now.ma && now.there;
    const gone = now.sword === 1 && now.ma && !now.there;
    check(startsOver || gone, `reload after ${taps} taps: ${JSON.stringify(now)}`);
  }
  check(sworded > 1, 'no reload after the sword');
}

async function vessel(openPage) {
  const p = await prepared(openPage);
  for (const missing of DIRECTIONS) {
    const chest = await p.evaluate(missing => {
      arena.load(7, missing);
      return ebb.game.entities.find(e => e.type === 'chest').id;
    }, missing);
    for (const opened of [false, true]) {
      const got = await p.evaluate(
        ([missing, flags]) => {
          const cp = { map: 'smithy', rx: 0, ry: 0, x: 80, y: 61, tide: 0 };
          const quest = { ...ebb.newQuest(), sword: 1, missing, arms: 'taped', flags, cp };
          const visit = () => {
            bot.face('up');
            bot.tap('A', 2);
            return bot.read();
          };
          ebb.resume(quest);
          ebb.writeFile(ebb.prefs.slot, ebb.game.quest);
          const first = visit();
          const max = ebb.game.quest.max;
          ebb.resume(structuredClone(ebb.files[ebb.prefs.slot - 1]));
          const second = visit();
          return { first, second, max, after: ebb.game.quest.max };
        },
        [missing, { taken: 5, gnawer: 1, ma: 1, ...(opened && { [chest]: 1 }) }],
      );
      const label = `without ${ARM[missing]}, chest ${opened ? 'opened' : 'missed'}`;
      const wanted = opened ? 6 : 8;
      check(
        got.max === wanted && got.after === wanted,
        `${label}: ${got.max}, then ${got.after} half hearts`,
      );
      check(got.first.includes('I know your tidying') !== opened, `${label}: Ma says ${got.first}`);
      check(!got.second.includes('I know your tidying') && got.second.includes('spin'), `${label}: twice`);
    }
  }
  await screenshot(p, '6-smithy-after');
  await p.evaluate(() => {
    const cp = { map: 'smithy', rx: 0, ry: 0, x: 80, y: 61, tide: 0 };
    const flags = { taken: 5, gnawer: 1, ma: 1 };
    ebb.resume({ ...ebb.newQuest(), sword: 1, missing: 0, arms: 'taped', flags, cp });
    bot.face('up');
    bot.tap('A', 2);
    for (let i = 0; i < 20 && !ebb.game.heldUp; i++) bot.tap('A', 2);
    bot.tick(90);
  });
  check(await p.evaluate(() => ebb.game.heldUp === 'vessel'), 'Ma does not hand the vessel over');
  await screenshot(p, '6-smithy-gift');
}

async function sword(openPage) {
  const p = await prepared(openPage);
  await outside(p, { ma: 1 });
  const result = await p.evaluate(async () => {
    const { newCreature } = await import('/js/creatures.js');
    const setUp = () => {
      ebb.resume({
        ...ebb.game.quest,
        sword: 1,
        hp: 6,
        cp: { map: 'south', rx: 2, ry: 1, x: 48, y: 61, tide: 0 },
      });
      ebb.game.entities = [newCreature('guard', { x: 144, y: 64, timer: 1000 })];
      ebb.game.entities[0].phase = 'dazed';
      ebb.player.dir = 'R';
    };
    const shoot = () => ebb.game.shots.push({ x: 90, y: 66, vx: -1.25, vy: 0, life: 160 });
    setUp();
    bot.hold('A', true);
    bot.tick(60);
    shoot();
    bot.tick(8);
    bot.hold('A', false);
    let shot;
    for (let i = 0; i < 20 && !shot?.back; i++) {
      bot.tick();
      shot = ebb.game.shots[0];
    }
    const back = shot && { vx: shot.vx, vy: Math.abs(shot.vy), back: shot.back };
    bot.tick(6);
    return { back };
  });
  await screenshot(p, '4-sword-spin');
  check(result.back?.back && result.back.vx === 2.5, `the spin gives ${JSON.stringify(result)}`);
  const hit = await p.evaluate(() => {
    const guard = ebb.game.entities[0];
    bot.tick(40);
    return { hp: guard.hp, wren: ebb.game.quest.hp, shots: ebb.game.shots.length };
  });
  check(hit.hp === 2 && hit.wren === 6 && !hit.shots, `the shot sent back: ${JSON.stringify(hit)}`);
  const plain = await p.evaluate(() => {
    bot.tick(30);
    ebb.game.entities = [];
    ebb.game.shots.push({ x: ebb.player.x + 30, y: ebb.player.y + 5, vx: -1.25, vy: 0, life: 160 });
    bot.tick(8);
    bot.tap('A', 14);
    return { shots: ebb.game.shots.length, hp: ebb.game.quest.hp };
  });
  check(!plain.shots && plain.hp === 6, `a plain swing: ${JSON.stringify(plain)}`);

  await p.evaluate(() => arena.load(10, 0, { sword: 1 }));
  const hp = await p.evaluate(async () => {
    const { hitFoe } = await import('/js/combat.js');
    hitFoe(arena.boss(), 5, 0, 0, 'sword');
    return arena.boss().hp;
  });
  check(hp === 2, `the sword takes the Gnawer down to ${hp}`);
}

async function pads(openPage) {
  for (const [name, size] of [
    ['portrait', undefined],
    ['landscape', { width: 780, height: 390 }],
  ]) {
    const p = await prepared(openPage, size);
    for (const look of ['yellow', 'clear'])
      for (const [arms, tape] of [
        ['second', 1],
        ['taped', 2],
      ]) {
        await p.evaluate(
          ([arms, look]) => {
            arena.load(11, 0, { arms });
            ebb.setPref('case', look);
          },
          [arms, look],
        );
        await checkPad(p, arms === 'second' ? 'up' : '', tape, `${name} ${look}`);
        await p.waitForTimeout(900);
        await screenshot(p, `4-pad-${tape}-${look}-${name}`);
      }
  }
}

run(async openPage => {
  await Promise.all([
    ...DIRECTIONS.map(q => beat(openPage, q)),
    ...DIRECTIONS.map(q => walker(openPage, q)),
    diagonals(openPage),
    dying(openPage),
    talk(openPage),
    interrupted(openPage),
    vessel(openPage),
    sword(openPage),
    pads(openPage),
  ]);
});
