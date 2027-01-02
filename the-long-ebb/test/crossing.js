import { check, run, screenshot } from './support/harness.js';

// A rich, finished Tidebell game, one that is merely garbage, and an unrelated key.
const RICH = JSON.stringify({
  v: 2,
  max: 16,
  shells: 300,
  bombs: 10,
  sword: 2,
  items: ['bell', 'bombs', 'feather'],
  won: 1,
  time: 3600 * 95,
});
const OTHERS = { 'tidebell-save-3': '{"v":', 'tidebell-settings': '{"slot":1}' };

// Installs a bot in the page that only presses buttons.
const bot = p =>
  p.evaluate(async () => {
    const { isSolid, roomSize, roomTile, isObstacle } = await import('/js/tiles.js');
    const { objective } = await import('/js/story.js');
    window.requestAnimationFrame = () => 0;
    const T = ebb;
    const tick = (n = 1) => {
      for (let i = 0; i < n; i++) {
        T.update();
        T.input.hit = {};
      }
      T.draw();
    };
    const hold = (button, on) => T.press(button, on, 'bot');
    const tap = (button, wait = 1) => {
      hold(button, true);
      tick(1);
      hold(button, false);
      tick(wait);
    };
    const release = () => {
      for (const b of ['up', 'down', 'left', 'right']) hold(b, false);
    };
    const steer = (x, y) => {
      hold('left', T.player.x - x > 0.7);
      hold('right', x - T.player.x > 0.7);
      hold('up', T.player.y - y > 0.7);
      hold('down', y - T.player.y > 0.7);
    };
    const free = (tx, ty) =>
      !isSolid(roomTile(tx, ty)) &&
      !T.game.entities.some(e => isObstacle(e) && e.x === tx * 16 && e.y === ty * 16);
    const here = () => [Math.floor((T.player.x + 8) / 16), Math.floor((T.player.y + 12) / 16)];
    // The shortest way over free tiles, without the tile Wren stands on.
    const path = (gx, gy) => {
      const { cols, rows } = roomSize();
      const start = here();
      const from = new Map([[`${start}`, null]]);
      const queue = [start];
      for (const [x, y] of queue) {
        if (x === gx && y === gy) {
          const way = [];
          for (let at = [x, y]; from.get(`${at}`); at = from.get(`${at}`)) way.unshift(at);
          return way;
        }
        for (const [nx, ny] of [
          [x, y + 1],
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
        ])
          if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !from.has(`${nx},${ny}`) && free(nx, ny)) {
            from.set(`${nx},${ny}`, [x, y]);
            queue.push([nx, ny]);
          }
      }
      return null;
    };
    // Walks to a tile; stops early when `stop` says so, or when the room or a dialog takes over.
    const walk = (gx, gy, stop = () => false) => {
      const map = T.game.quest.map;
      for (let i = 0; i < 4000; i++) {
        if (stop() || T.game.dialog || T.game.quest.map !== map || T.game.fade || T.game.mode !== 'play')
          break;
        if (T.game.theft) {
          release();
          tick();
          continue;
        }
        const way = path(gx, gy);
        if (!way) break;
        const [tx, ty] = way[0] ?? [gx, gy];
        const [x, y] = [tx * 16, ty * 16 - 3];
        if (!way.length && Math.abs(T.player.x - x) < 1.3 && Math.abs(T.player.y - y) < 1.3) break;
        steer(x, y);
        tick();
      }
      release();
      tick();
    };
    const face = button => {
      hold(button, true);
      tick(6);
      hold(button, false);
      tick();
    };
    // Reads the open dialog to its end and gives back what it said.
    const read = () => {
      const said = [];
      for (let i = 0; i < 60 && T.game.dialog; i++) {
        const d = T.game.dialog;
        const text = [d.text].flat().join(' ');
        if (!said.includes(text)) said.push(text);
        tap('A', 2);
      }
      return said.join(' ');
    };
    const wait = () => {
      for (let i = 0; i < 300 && (T.game.fade || T.game.theft || T.game.slide); i++) tick();
    };
    const belongings = () => {
      const { items, max, hp, shells, bombs, sword, flood, flags, tide } = T.game.quest;
      return { items: [...items], max, hp, shells, bombs, sword, flood, tide, flags: { ...flags } };
    };
    window.bot = { tick, tap, hold, walk, face, read, wait, here, free, path, belongings, objective };
  });

const REMAINS = { items: ['bell'], max: 6, shells: 0, bombs: 0, sword: 0 };
const remains = have =>
  JSON.stringify({
    items: have.items,
    max: have.max,
    shells: have.shells,
    bombs: have.bombs,
    sword: have.sword,
  }) === JSON.stringify(REMAINS);

async function crossing(openPage, { rich, tag, width, height, locale, pictures }) {
  const p = await openPage({ width, height, locale });
  const shot = async name => {
    if (!pictures.includes(name)) return;
    await p.evaluate(() => ebb.draw());
    // The buttons are animated by the page, in real time.
    if (name === 'popping') await p.waitForTimeout(420);
    await screenshot(p, `1b-${tag}-${name}`);
  };
  const say = what => `${tag}: ${what}`;
  const ev = (fn, arg) => p.evaluate(fn, arg);

  const planted = { ...OTHERS, ...(rich && { 'tidebell-save-2': RICH }) };
  await ev(planted => {
    for (const [key, value] of Object.entries(planted)) localStorage.setItem(key, value);
  }, planted);
  const untouched = async () => {
    const found = await ev(() =>
      Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith('tidebell-'))),
    );
    const sorted = o => JSON.stringify(Object.entries(o).sort());
    check(sorted(found) === sorted(planted), say(`Tidebell storage changed: ${sorted(found)}`));
  };
  await p.reload();
  await p.waitForFunction(() => window.ebb);
  await bot(p);

  // Title, then the question about a Tidebell file, if there is one.
  await ev(() => {
    bot.tap('A', 40);
  });
  if (rich) {
    const rows = await ev(() => ebb.game.settings && ebb.settingsRows().join());
    check(rows === '2,Start without one', say(`file question: ${rows}`));
    await shot('question');
    await ev(() => {
      bot.tap('A', 40);
    });
  }
  check(await ev(() => ebb.game.mode === 'intro'), say('no intro'));
  for (const [name, ticks] of [
    ['intro1', 100],
    ['intro2', 320],
    ['intro3', 600],
  ]) {
    await ev(ticks => bot.tick(ticks - ebb.game.introTicks), ticks);
    await shot(name);
  }
  await ev(() => {
    bot.tick(200);
    bot.wait();
  });
  const start = await ev(() => ({ map: ebb.game.quest.map, ...bot.belongings() }));
  check(start.map === 'home', say(`wakes on ${start.map}`));
  const kit = rich ? [16, 16, 300, 10, 2] : [6, 6, 20, 5, 1];
  check(
    [start.max, start.hp, start.shells, start.bombs, start.sword].join() === kit.join(),
    say(`starts with ${JSON.stringify(start)}`),
  );
  check(start.items.join() === 'bell,bombs,feather', say(`starts with ${start.items}`));
  check(!!start.flags.blamed === rich, say('blame is wrong'));
  check((await ev(() => bot.read())).includes('Ma is still not back'), say('no first dialog'));

  // Home: the note.
  const talkTo = (tx, ty, facing) =>
    ev(
      ([tx, ty, facing]) => {
        bot.walk(tx, ty);
        bot.face(facing);
        bot.tap('A', 2);
        return bot.read();
      },
      [tx, ty, facing],
    );
  const hint = () => ev(() => bot.objective());
  const leave = (tx, ty) =>
    ev(
      ([tx, ty]) => {
        bot.walk(tx, ty);
        bot.hold('down', true);
        bot.tick(20);
        bot.hold('down', false);
        bot.wait();
        return ebb.game.quest.map;
      },
      [tx, ty],
    );
  const enter = (tx, ty) =>
    ev(
      ([tx, ty]) => {
        bot.walk(tx, ty + 1);
        bot.hold('up', true);
        bot.tick(20);
        bot.hold('up', false);
        bot.wait();
        return ebb.game.quest.map;
      },
      [tx, ty],
    );
  check((await hint()).startsWith('Ma is not back'), say('first objective'));
  check((await talkTo(8, 3, 'up')).includes('that road'), say('no note'));
  check((await hint()).startsWith('Ask Elder'), say('objective after the note'));
  check((await leave(5, 9)) === 'north', say('cannot leave home'));

  // The village: sign, kid, fisher, Elder Odd.
  check((await talkTo(9, 5, 'right')).includes('ROAD'), say('no sign'));
  check((await talkTo(7, 7, 'right')).includes('third post'), say('no kid'));
  check((await talkTo(4, 5, 'left')).includes('sea floor'), say('no fisher'));
  check((await enter(3, 2)) === 'elder', say('no way to the elder'));
  check((await talkTo(5, 3, 'up')).includes('Hush'), say('elder says nothing of Hush'));
  check((await hint()).startsWith('Ma took'), say('objective after the elder'));
  check((await leave(5, 9)) === 'north', say('cannot leave the elder'));

  // The beach: the scarf.
  await ev(() => {
    bot.walk(5, 9);
    bot.hold('down', true);
    bot.tick(30);
    bot.hold('down', false);
    bot.wait();
  });
  check(await ev(() => ebb.game.quest.ry === 1), say('no way to the beach'));
  await ev(() => {
    bot.walk(5, 8);
    bot.hold('left', true);
    bot.tick(1);
    bot.hold('left', false);
    bot.tick(40);
  });
  await shot('scarf');
  check(
    (
      await ev(() => {
        bot.tap('A', 2);
        return bot.read();
      })
    ).includes('She went this way'),
    say('no scarf'),
  );
  check((await hint()).startsWith('Follow Ma'), say('objective after the scarf'));

  // Off the beach onto the causeway.
  await ev(() => {
    bot.walk(5, 9);
    bot.hold('down', true);
    bot.tick(30);
    bot.hold('down', false);
    bot.wait();
  });
  check(await ev(() => ebb.game.quest.map === 'causeway'), say('not on the causeway'));
  check((await hint()).startsWith('Follow the posts'), say('objective on the causeway'));

  // Walks south until the sea comes, or the row is reached.
  const southTo = row =>
    ev(row => {
      const goal = [...Array(12).keys()].map(x => [x, row]).find(([x, y]) => bot.path(x, y));
      bot.walk(...goal, () => ebb.game.theft);
      return !!ebb.game.theft;
    }, row);
  // Runs the wave to its end and reports what is left, and whether Wren stood still.
  const endure = () =>
    ev(() => {
      const at = [ebb.player.x, ebb.player.y];
      bot.hold('down', true);
      for (let i = 0; i < 100 && ebb.game.theft; i++) bot.tick();
      bot.hold('down', false);
      return {
        ...bot.belongings(),
        still: at.join() === [ebb.player.x, ebb.player.y].join(),
        entry: [...ebb.player.entry],
        at: [ebb.player.x, ebb.player.y],
        banner: ebb.game.roomName,
        saved: ebb.files[ebb.prefs.slot - 1],
      };
    });
  const buttons = () =>
    ev(() => [...document.querySelectorAll('.ab button[data-b]:not([hidden])')].map(b => b.dataset.b).join());
  // After a reload, and after dying, Wren must stand on dry ground where the sea last struck.
  const dryAndFree = spot =>
    ev(spot => {
      const { player, game } = ebb;
      const moved = ['left', 'right', 'up', 'down'].some(key => {
        const at = [player.x, player.y];
        bot.hold(key, true);
        bot.tick(6);
        bot.hold(key, false);
        const moved = Math.hypot(player.x - at[0], player.y - at[1]) > 3;
        Object.assign(player, { x: at[0], y: at[1] });
        return moved;
      });
      const [x, y] = bot.here();
      return game.quest.map === 'causeway' && player.entry.join() === spot.join() && bot.free(x, y) && moved;
    }, spot);
  const reload = async () => {
    await p.reload();
    await p.waitForFunction(() => window.ebb);
    await bot(p);
    await ev(() => {
      bot.tap('A', 40);
    });
  };
  const die = () =>
    ev(async () => {
      const { hurtPlayer } = await import('/js/combat.js');
      ebb.player.safe = 0;
      hurtPlayer(99, ebb.player.x, ebb.player.y);
      bot.tick(100);
      bot.tap('A', 40);
    });

  const thefts = [
    ['shells', have => have.shells === 0, 'The sea took your shells.', 11],
    ['puffers', have => !have.items.includes('bombs') && !have.bombs, 'The sea took the puffers.', 16],
    ['feather', have => !have.items.includes('feather'), 'The sea took the feather.', 21],
    ...(rich
      ? [['hearts', have => have.max === 6 && have.hp <= 6, 'The sea took the spare hearts.', 26]]
      : []),
    ['sword', have => have.sword === 0, 'The sea took the sword.', 31],
  ];
  let spot;
  for (const [name, gone, banner, row] of thefts) {
    // Crabs must not decide the test.
    await ev(() => {
      ebb.game.quest.hp = ebb.game.quest.max;
    });
    check(await southTo(row + 1), say(`the sea does not take the ${name}`));
    const feet = await ev(() => bot.here()[1]);
    check(feet === row, say(`${name} taken in row ${feet}, wanted ${row}`));
    if (name === 'puffers') {
      await ev(() => bot.tick(ebb.game.theft.hitAt - 4));
      await shot('wave');
      await ev(() => bot.tick(12));
      await shot('popping');
    }
    const have = await endure();
    check(gone(have), say(`${name} not gone: ${JSON.stringify(have.items)}`));
    check(have.still, say(`Wren walks through the wave that takes the ${name}`));
    check(have.banner === banner, say(`banner: ${have.banner}`));
    check(have.entry.join() === have.at.join(), say('entry did not move to the spot of the theft'));
    check(have.saved.cp.x === have.at[0] && have.saved.cp.y === have.at[1], say('checkpoint did not move'));
    spot = have.at;
    const shown = (await buttons()).split(',');
    for (const item of ['bombs', 'feather'])
      check(shown.includes(item) === have.items.includes(item), say(`button ${item} wrong: ${shown}`));
    if (name === 'shells') {
      // Shells found afterwards stay until the gate.
      await ev(() => {
        ebb.game.quest.shells = 7;
      });
    }
    if (name === 'puffers') {
      await reload();
      check(await dryAndFree(spot), say('not on dry ground after a reload'));
      check(
        await ev(() => !ebb.game.quest.items.includes('bombs') && ebb.game.quest.items.includes('feather')),
        say('the reload gave back or took away'),
      );
    }
    if (name === 'feather') {
      await die();
      check(await dryAndFree(spot), say('not on dry ground after dying'));
    }
  }
  check(await ev(() => !ebb.game.entities.some(e => e.foe)), say('foes left without a sword'));
  await p.waitForTimeout(1000);
  check(await ev(() => document.querySelectorAll('.ab .loose').length === 0), say('a lost button stays'));

  // Back north: the sea is there, and the bell does not open it again.
  const north = await ev(() => {
    const flood = ebb.game.quest.flood;
    const walkNorth = () => {
      for (let i = 0; i < 12; i++) bot.walk(bot.here()[0], Math.max(0, bot.here()[1] - 1));
      bot.hold('up', true);
      bot.tick(400);
      bot.hold('up', false);
      return bot.here()[1];
    };
    const row = walkNorth();
    bot.tap('bell', 100);
    const rung = walkNorth();
    bot.tap('bell', 100);
    return { flood, row, rung, tile: ebb.tileAt(5, flood - 1), hp: ebb.game.quest.hp, mode: ebb.game.mode };
  });
  check(
    north.row >= north.flood && north.rung >= north.flood,
    say(`walked into the sea: ${JSON.stringify(north)}`),
  );
  check(north.flood >= 20 && north.tile === 'W', say(`the sea is not behind: ${JSON.stringify(north)}`));
  check(north.mode === 'play' && north.hp > 0, say('walking north harms'));
  await reload();
  check(await ev(() => bot.free(...bot.here())), say('reload after walking back leads into the water'));

  // Out at the far end.
  await ev(() => {
    ebb.game.quest.shells = 9;
    const goal = [...Array(12).keys()].find(x => bot.path(x, 39));
    bot.walk(goal, 39);
    bot.hold('down', true);
    bot.tick(30);
    bot.hold('down', false);
    ebb.draw();
  });
  await ev(() => bot.wait());
  const arrived = await ev(() => ({
    map: ebb.game.quest.map,
    at: [ebb.player.x, ebb.player.y],
    text: [ebb.game.dialog?.text].flat().join(),
    ...bot.belongings(),
  }));
  check(
    arrived.map === 'south' && arrived.at.join() === '88,16',
    say(`arrives at ${arrived.map} ${arrived.at}`),
  );
  check(arrived.text.includes('gate slams'), say(`no gate: ${arrived.text}`));
  check(remains(arrived) && arrived.tide === 0, say(`arrives with ${JSON.stringify(arrived)}`));
  await ev(() => bot.tick(200));
  await shot('arrival');
  await ev(() => {
    bot.tap('A', 200);
  });
  await shot('warden');
  const warden = await ev(() => bot.read());
  check(warden.includes('Not a sound') && warden.includes('Listeners'), say(`warden: ${warden}`));
  check(warden.includes('hung that bell') === rich, say('blame at the gate is wrong'));
  check((await hint()).startsWith('Find Ma'), say('objective in Hush'));
  check((await talkTo(7, 5, 'right')).includes('Not a sound'), say('cannot talk to the warden'));
  const stays = await ev(() => {
    bot.walk(5, 9);
    bot.hold('down', true);
    bot.tick(60);
    bot.hold('down', false);
    return [ebb.game.quest.map, ebb.game.quest.ry, bot.belongings().sword].join();
  });
  check(stays === 'south,0,0', say(`left the first room of Hush: ${stays}`));
  check((await buttons()) === 'A,bell', say(`buttons in Hush: ${await buttons()}`));
  await untouched();
}

run(async openPage => {
  await crossing(openPage, {
    rich: false,
    tag: 'plain',
    width: 844,
    height: 390,
    locale: 'en-US',
    pictures: ['wave', 'warden'],
  });
  await crossing(openPage, {
    rich: true,
    tag: 'rich',
    width: 390,
    height: 780,
    locale: 'de-DE',
    pictures: ['question', 'intro1', 'intro2', 'intro3', 'scarf', 'wave', 'popping', 'arrival', 'warden'],
  });
});
