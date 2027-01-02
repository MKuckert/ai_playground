import { bot } from './support/bot.js';
import { check, run, screenshot } from './support/harness.js';

// Three minutes of game time.
const RANDOM_TICKS = 3 * 60 * 60;
const HAUNTED = ['0,1', '1,1', '3,1', '2,2'];

// Wren as the sea left them, right behind the gate.
async function arrive(openPage, field = '2,0', at = [88, 16], flags = {}) {
  const p = await openPage();
  await bot(p);
  await p.evaluate(
    ([field, [x, y], flags]) => {
      const [rx, ry] = field.split(',').map(Number);
      const cp = { map: 'south', rx, ry, x, y, tide: 0 };
      ebb.resume({
        ...ebb.newQuest(),
        items: ['bell'],
        sword: 0,
        shells: 0,
        flags: { taken: 5, ...flags },
        cp,
      });
    },
    [field, at, flags],
  );
  return p;
}

const helpers = p =>
  p.evaluate(async () => {
    const { anyTile, isSolid } = await import('/js/tiles.js');
    const T = ebb;
    const listeners = () => T.game.entities.filter(e => e.type === 'listener' && !e.dead);
    const awake = () => listeners().filter(e => e.phase !== 'fall');
    // What must never be true of a Listener.
    const wrong = () => {
      for (const [i, e] of awake().entries()) {
        const walled = anyTile(e.x + 2, e.y + 5, 12, 9, tile => isSolid(tile, tile !== 'O'));
        if (walled) return `a Listener in a wall at ${e.x.toFixed(1)},${e.y.toFixed(1)}`;
        for (const other of awake().slice(i + 1))
          if (Math.hypot(other.x - e.x, other.y - e.y) < 12) return 'two Listeners in each other';
      }
    };
    const rest = n => {
      for (let i = 0; i < n; i++) {
        T.game.quest.hp = T.game.quest.max;
        bot.tick();
      }
    };
    const ring = () => {
      bot.tap('bell');
      for (let i = 0; i < 200 && T.game.wave; i++) bot.tick();
    };
    // Pushes on past the edge of the room until the next one is there.
    const push = button => {
      const { rx, ry, map } = T.game.quest;
      const moved = () => T.game.quest.rx !== rx || T.game.quest.ry !== ry || T.game.quest.map !== map;
      bot.hold(button, true);
      for (let i = 0; i < 60 && !moved() && !T.game.dialog; i++) bot.tick();
      bot.hold(button, false);
      for (let i = 0; i < 100 && (T.game.slide || T.game.fade); i++) bot.tick();
    };
    const where = () => `${T.game.quest.map} ${T.game.quest.rx},${T.game.quest.ry}`;
    // Walks to a tile of the room and out of it.
    const leave = (tx, ty, button) => {
      T.game.quest.hp = T.game.quest.max;
      bot.walk(tx, ty);
      push(button);
      return where();
    };
    // Faces the chest next to Wren and opens it.
    const open = (side, id) => {
      bot.face(side);
      bot.tap('A', 2);
      bot.read();
      return !!T.game.quest.flags[`ch:south:${id}`];
    };
    window.hush = { listeners, awake, wrong, rest, ring, push, where, leave, open };
  });

async function journey(openPage) {
  const p = await arrive(openPage);
  await helpers(p);
  const ev = (fn, arg) => p.evaluate(fn, arg);
  const shot = async name => {
    await ev(() => ebb.draw());
    await screenshot(p, `2-${name}`);
  };
  check((await ev(() => hush.leave(5, 9, 'down'))) === 'south 2,1', 'no way into the square');
  await shot('square');
  check((await ev(() => hush.leave(0, 4, 'left'))) === 'south 1,1', 'no way to the west lane');
  await shot('west-lane');

  // The Listener sits in the only gap: call it over the pit.
  const lure = () =>
    ev(() => {
      bot.walk(8, 7);
      hush.ring();
      let seen = false;
      for (let i = 0; i < 300 && hush.listeners().length; i++) {
        hush.rest(1);
        seen ||= hush.listeners()[0]?.phase === 'fall';
      }
      return seen && !hush.listeners().length;
    });
  await ev(() => {
    bot.walk(8, 7);
    bot.tap('bell');
    for (let i = 0; i < 200 && ebb.game.wave; i++) bot.tick();
    hush.rest(8);
  });
  await shot('hearing');
  await ev(() => hush.rest(30));
  await shot('lured');
  check(await lure(), 'the Listener does not fall into the pit');
  check((await ev(() => hush.leave(0, 4, 'left'))) === 'south 0,1', 'no way to the flats');
  await shot('flats');

  const drowned = await ev(() => {
    bot.walk(10, 5);
    // The ring that bares the flats also calls it onto them.
    if (!ebb.game.quest.tide) hush.ring();
    hush.ring();
    const wading = () => hush.listeners()[0].x > 74;
    for (let i = 0; i < 300 && !wading(); i++) hush.rest(1);
    const waded = wading() && ebb.game.quest.tide === 0;
    hush.ring();
    if (waded && ebb.game.quest.tide === 1 && !hush.listeners().length) return true;
    return JSON.stringify({
      waded,
      tide: ebb.game.quest.tide,
      at: hush.listeners().map(e => [e.x, e.y, e.phase]),
    });
  });
  check(drowned === true, `the Listener on the flats does not drown: ${drowned}`);
  await shot('flats-flooded');
  const inside = await ev(() => {
    hush.ring();
    bot.walk(2, 2);
    const outside = { x: ebb.player.x, y: ebb.player.y };
    hush.push('up');
    const where = hush.where();
    // No way back from in there (sluice.js goes on): the journey continues at the door.
    const { quest } = ebb.game;
    ebb.resume({
      ...quest,
      cp: { map: 'south', rx: 0, ry: 1, ...outside, tide: quest.tide },
    });
    bot.tick(2);
    return where;
  });
  check(inside === 'sluice 0,0', `the sluice door leads to ${inside}`);

  check((await ev(() => hush.leave(11, 4, 'right'))) === 'south 1,1', 'no way back from the flats');
  await ev(() => {
    // The Listener is back in its gap.
    bot.walk(8, 3);
    bot.walk(8, 7);
    hush.ring();
    for (let i = 0; i < 300 && hush.listeners().length; i++) hush.rest(1);
  });
  check((await ev(() => hush.leave(11, 4, 'right'))) === 'south 2,1', 'no way back to the square');
  check((await ev(() => hush.leave(11, 4, 'right'))) === 'south 3,1', 'no way to the east lane');
  await shot('east-lane');
  await ev(() => {
    bot.walk(2, 5);
    bot.hold('down', true);
    bot.tick(12);
    bot.hold('down', false);
  });
  await shot('low-hole');
  const crawled = await ev(() => {
    bot.walk(3, 8);
    return bot.here()[1] > 6 && hush.open('left', '3,1:2,8');
  });
  check(crawled, 'no chest behind the low hole');
  check((await ev(() => hush.leave(0, 4, 'left'))) === 'south 2,1', 'no way back from the east lane');
  check((await ev(() => hush.leave(5, 9, 'down'))) === 'south 2,2', 'no way to the south gate');
  await shot('south-gate');

  // Ring from outside the walls, then crawl in.
  const calls = [
    [1, 4],
    [10, 5],
    [5, 1],
    [6, 8],
  ];
  const left = await ev(calls => {
    for (const call of [...calls, ...calls]) {
      if (!hush.listeners().length) break;
      bot.walk(...call);
      hush.ring();
      hush.rest(300);
    }
    return hush.listeners().length;
  }, calls);
  check(left === 0, `${left} Listeners left at the south gate`);
  const opened = await ev(() => {
    bot.walk(5, 6);
    return hush.open('up', '2,2:5,5') && ebb.game.quest.shells >= 70;
  });
  check(opened, 'no chest at the south gate');
}

// Every open door, the people behind it, and back out again.
async function visit(openPage) {
  const p = await arrive(openPage, '2,1', [88, 61], { warden: 1, blamed: 1 });
  await helpers(p);
  const talk = (x, y, side) =>
    p.evaluate(
      ([x, y, side]) => {
        bot.walk(x, y);
        bot.face(side);
        bot.tap('A', 2);
        return bot.read();
      },
      [x, y, side],
    );
  const enter = (x, y) =>
    p.evaluate(
      ([x, y]) => {
        bot.walk(x, y + 1);
        hush.push('up');
        return hush.where();
      },
      [x, y],
    );
  const out = () =>
    p.evaluate(() => {
      bot.walk(5, 9);
      hush.push('down');
      return hush.where();
    });
  check((await talk(3, 7, 'up')).includes('You rang it'), 'pim does not blame');
  check((await talk(8, 7, 'up')).includes('never knock'), 'no baker');
  for (const [house, x, y, npcX, npcY, words] of [
    ['warden', 2, 2, 5, 3, 'Sluiceworks'],
    ['inn', 9, 2, 2, 4, 'Hushed Kettle'],
  ]) {
    check((await enter(x, y)) === `${house} 0,0`, `no way into the ${house}`);
    check((await talk(npcX, npcY, 'up')).includes(words), `nobody in the ${house}`);
    check((await out()) === 'south 2,1', `no way out of the ${house}`);
  }
  await p.evaluate(() => {
    ebb.game.quest.flags.blamed = 0;
    // Past the Listener and into the west lane's house.
    ebb.warp('south', 1, 1, 9 * 16, 3 * 16 - 3, 'U');
    hush.rest(100);
    hush.listeners()[0].dead = true;
  });
  check((await enter(9, 2)) === 'ropery 0,0', 'no way into the ropery');
  const caster = await talk(5, 3, 'up');
  check(caster.includes('does not care who falls in') && !caster.includes('Bell child'), `caster: ${caster}`);
  check((await out()) === 'south 1,1', 'no way out of the ropery');
}

// A sword hit kills a Listener, and any other noise calls it.
async function ears(openPage) {
  const p = await arrive(openPage, '3,1', [88, 61]);
  await helpers(p);
  const result = await p.evaluate(async () => {
    const { strike } = await import('/js/combat.js');
    const { cutBush } = await import('/js/loot.js');
    const listener = () => hush.listeners()[0];
    hush.rest(2);
    const quiet = listener().phase;
    cutBush(11, 4);
    const called = listener().phase;
    strike(listener().x, listener().y, 1);
    return [quiet, called, hush.listeners().length].join();
  });
  check(result === 'listen,walk,0', `ears: ${result}`);
}

// Random buttons for a long while, and afterwards every way out must still be there.
async function haunt(openPage, field) {
  const p = await arrive(openPage, field, field === '2,2' ? [88, 16] : [field === '3,1' ? 8 : 168, 61]);
  await helpers(p);
  const result = await p.evaluate(
    async ([field, ticks]) => {
      const { roomTile } = await import('/js/tiles.js');
      let seed = [...field].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0), 7);
      Math.random = () => {
        seed = (seed * 48271) % 2147483647;
        return seed / 2147483647;
      };
      const T = ebb;
      const quest = () => T.game.quest;
      const [rx, ry] = field.split(',').map(Number);
      const buttons = ['up', 'down', 'left', 'right', 'A', 'bell'];
      const outward = {
        up: () => T.player.y < 2,
        down: () => T.player.y > 142,
        left: () => T.player.x < 2,
        right: () => T.player.x > 174,
      };
      const trouble = new Set();
      const start = { ...quest().cp };
      let rings = 0;
      for (let i = 0; i < ticks; i++) {
        if (i % 12 === 0)
          for (const button of buttons)
            T.press(button, Math.random() < (button === 'bell' ? 0.05 : 0.3), 'random');
        for (const button in outward) if (outward[button]()) T.press(button, false, 'random');
        quest().hp = quest().max;
        const ringing = !!T.game.wave;
        T.update();
        T.input.hit = {};
        if (!ringing && T.game.wave) rings++;
        const wrong = hush.wrong();
        if (wrong) trouble.add(wrong);
        // A house door, or the sluice door, may let the walker in.
        const away = quest().map !== 'south' || quest().rx !== rx || quest().ry !== ry;
        if (away && !T.game.fade && !T.game.slide) T.resume({ ...quest(), cp: start });
      }
      for (const button of buttons) T.press(button, false, 'random');
      for (let i = 0; i < 200 && (T.game.fade || T.game.wave || T.game.dialog); i++) {
        bot.tap('A', 2);
      }

      const sides = [
        ['left', 0, 4, -1, 0],
        ['right', 11, 4, 1, 0],
        ['up', 5, 0, 0, -1],
        ['down', 5, 9, 0, 1],
      ];
      const exits = sides.filter(([, tx, ty]) => '.:'.includes(roomTile(tx, ty)));
      const before = structuredClone({ entities: T.game.entities, player: T.player, quest: quest() });
      const closed = [];
      for (const [button, tx, ty, dx, dy] of exits) {
        const { entities, player, quest: saved } = structuredClone(before);
        Object.assign(T.game, { quest: saved, entities, slide: null, dialog: null, shots: [] });
        Object.assign(T.player, player);
        const there = `south ${rx + dx},${ry + dy}`;
        for (let tries = 0; tries < 6 && hush.where() !== there; tries++) {
          if (!bot.path(tx, ty)) hush.ring();
          hush.leave(tx, ty, button);
          if (T.game.dialog) bot.read();
        }
        if (hush.where() !== there) closed.push(`${button} from ${bot.here()} tide ${quest().tide}`);
      }
      return { exits: exits.length, closed, trouble: [...trouble], rings };
    },
    [field, RANDOM_TICKS],
  );
  check(result.exits > 0, `${field}: no open exit`);
  check(result.rings > 20, `${field}: only ${result.rings} rings`);
  for (const what of result.trouble) check(false, `${field}: ${what}`);
  for (const what of result.closed) check(false, `${field}: cannot leave ${what}`);
}

run(async openPage => {
  await Promise.all([
    journey(openPage),
    visit(openPage),
    ears(openPage),
    ...HAUNTED.map(field => haunt(openPage, field)),
  ]);
});
