import { bot } from './support/bot.js';
import { check, run, screenshot } from './support/harness.js';
import { helpers, toTheWreck } from './support/outdoors.js';

// Wren after Ma's talk, as the story leaves them.
async function arrive(openPage, [map, rx, ry, x, y], more = {}) {
  const p = await openPage();
  await bot(p);
  await helpers(p);
  await p.evaluate(
    ([cp, more]) => {
      const flags = { taken: 5, warden: 1, gnawer: 1, ma: 1 };
      ebb.resume({ ...ebb.newQuest(), items: ['bell'], shells: 0, flags, ...more, cp });
    },
    [{ map, rx, ry, x, y, tide: 0 }, more],
  );
  return p;
}

// Over every tile of the island at both tides, with sword and bell: nothing is out of reach, and no way is one-way.
async function search(openPage) {
  const p = await openPage();
  const res = await p.evaluate(async () => {
    const { MAPS, SPAWN } = await import('/js/world.js');
    const { isSolid } = await import('/js/tiles.js');
    window.requestAnimationFrame = () => 0;
    const map = MAPS.south;
    const [width, height] = [map.w * 12, map.h * 10];
    const tile = (x, y) => map.rooms[`${Math.floor(x / 12)},${Math.floor(y / 10)}`]?.[y % 10][x % 12];
    const joined = (x, y) => map.joined.find(([l, t, w, h]) => x >= l && y >= t && x < l + w && y < t + h);
    const roomOf = (x, y) => {
      const [fx, fy] = [Math.floor(x / 12), Math.floor(y / 10)];
      return String(joined(fx, fy) ?? [fx, fy]);
    };
    const things = new Map();
    const foes = [];
    for (const [key, spawns] of Object.entries(SPAWN)) {
      if (!key.startsWith('south:')) continue;
      const [rx, ry] = key.slice(6).split(',').map(Number);
      for (const [type, tx, ty] of spawns) {
        const at = [rx * 12 + tx, ry * 10 + ty];
        if (type === 'npc' || type === 'chest') things.set(`${at}`, type);
        else if (!['0,1', '1,1', '3,1', '2,2'].includes(`${rx},${ry}`)) foes.push([type, ...at]);
      }
    }
    // Bushes fall to the sword.
    const passable = (x, y, tide) => {
      ebb.game.quest.tide = tide;
      const t = tile(x, y);
      // A house door leads elsewhere: not a way over the island.
      return !!t && !things.has(`${x},${y}`) && (t === 'b' || (!'Od'.includes(t) && !isSolid(t)));
    };
    const SIDES = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const moves = ([x, y, tide]) => {
      const next = SIDES.map(([dx, dy]) => [x + dx, y + dy, tide]).filter(s => passable(...s));
      // The bell is refused on the flats.
      if (tile(x, y) !== '~' && passable(x, y, 1 - tide)) next.push([x, y, 1 - tide]);
      return next;
    };
    const flood = (start, step) => {
      const seen = new Map([[`${start}`, start]]);
      for (const state of seen.values()) for (const next of step(state)) seen.set(`${next}`, next);
      return seen;
    };
    const start = [2 * 12 + 5, 10 + 5, 0];
    const forth = flood(start, moves);
    const all = [];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        for (const tide of [0, 1]) if (passable(x, y, tide)) all.push([x, y, tide]);
    const into = new Map();
    for (const state of all)
      for (const next of moves(state)) into.set(`${next}`, [...(into.get(`${next}`) ?? []), state]);
    const back = flood(start, state => into.get(`${state}`) ?? []);

    const bad = [];
    const trapped = [...forth.keys()].filter(k => !back.has(k));
    if (trapped.length) bad.push(`no way back from ${trapped.slice(0, 5).join(' | ')}`);
    const reached = (x, y) => forth.has(`${x},${y},0`) || forth.has(`${x},${y},1`);
    const beside = (x, y) => SIDES.some(([dx, dy]) => reached(x + dx, y + dy));
    for (let fy = 0; fy < map.h; fy++)
      for (let fx = 0; fx < map.w; fx++)
        if (![...forth.values()].some(([x, y]) => Math.floor(x / 12) === fx && Math.floor(y / 10) === fy))
          bad.push(`field ${fx},${fy} is out of reach`);
    for (const [key, type] of things) {
      const [x, y] = key.split(',').map(Number);
      // The gull sits in a window.
      if (!beside(x, y)) bad.push(`${type} at ${key} is out of reach`);
    }
    if (!reached(47, 36)) bad.push('the wreck door is out of reach');

    // Across a border of rooms, Wren must not step from dry ground into water or wall.
    const entrances = [];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        if (tile(x, y) === 'D') entrances.push([x, y]);
        for (const [dx, dy] of SIDES) {
          const [nx, ny] = [x + dx, y + dy];
          if (!tile(nx, ny) || roomOf(x, y) === roomOf(nx, ny)) continue;
          for (const tide of [0, 1]) {
            if (!passable(x, y, tide)) continue;
            entrances.push([x, y]);
            if (!passable(nx, ny, tide)) bad.push(`tide ${tide}: ${x},${y} leads into ${nx},${ny}`);
          }
        }
      }
    for (const [type, x, y] of foes)
      if (entrances.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) <= 3))
        bad.push(`${type} at ${x},${y} lurks at an entrance`);
    return { bad, reached: forth.size, foes: foes.length };
  });
  for (const line of res.bad) check(false, line);
  check(res.reached > 2000 && res.foes > 30, `search saw ${res.reached} states and ${res.foes} foes`);
}

async function wreck(openPage) {
  const p = await arrive(openPage, ['smithy', 0, 0, 88, 96]);
  await p.evaluate(() => {
    ebb.game.quest.ret = ['south', 3, 1, 9 * 16, 3 * 16 - 1];
    bot.walk(5, 9);
    outdoors.push('down');
  });
  const { said, jump, lost } = await p.evaluate(toTheWreck);
  check(said.includes('nailed shut') && said.includes('the wreck comes next'), `at the wreck: ${said}`);
  check(jump <= 4 && !lost, `camera jumps ${jump}, lost Wren ${lost} times`);
  await p.evaluate(() => ebb.draw());
  await screenshot(p, '5-at-the-door');

  const crossed = await p.evaluate(() => {
    const chest = id => !!ebb.game.quest.flags[`ch:south:3,2:${id}`];
    // From the island at the door the flats are cut off at high tide; back down they come.
    outdoors.ring();
    const cut = !bot.path(19, 9);
    outdoors.ring();
    outdoors.walk(19, 9);
    outdoors.open('up');
    outdoors.walk(18, 26);
    outdoors.open('up');
    // Ring on the sand by the chest, and again.
    outdoors.ring();
    const high = ebb.game.quest.tide;
    outdoors.ring();
    outdoors.walk(0, 25);
    outdoors.push('left');
    return { cut, high, chests: chest('19,8') && chest('18,25'), where: outdoors.where(), ...outdoors.seen };
  });
  check(crossed.cut && crossed.high === 1 && crossed.chests, `on the sea floor: ${JSON.stringify(crossed)}`);
  check(crossed.where === 'south 2,4', `west of the sea floor lies ${crossed.where}`);
  check(crossed.jump <= 4 && !crossed.lost, `camera jumps ${crossed.jump}, lost Wren ${crossed.lost} times`);
}

async function shop(openPage) {
  const p = await arrive(openPage, ['south', 3, 1, 2 * 16, 3 * 16 - 3], { shells: 200, hp: 2 });
  const res = await p.evaluate(async () => {
    const T = ebb;
    const { quest } = T.game;
    outdoors.push('up');
    const inside = outdoors.where();
    const buy = (x, answer = 'A') => {
      bot.walk(x, 4);
      bot.face('up');
      bot.tap('A', 2);
      while (T.game.dialog && !T.game.dialog.onYes) bot.tap('A', 2);
      for (let i = 0; i < 200 && T.game.dialog?.letters < 500 && answer === 'A'; i++) bot.tick();
      bot.tap(answer, 2);
      return bot.read();
    };
    buy(3);
    const pie = [quest.hp, quest.shells].join();
    buy(8);
    const again = buy(8);
    const cushion = [quest.cushion, quest.shells].join();
    buy(6);
    const heart = [quest.max, quest.shells, T.game.entities.filter(e => e.type === 'good').length].join();
    return { inside, pie, cushion, again, heart };
  });
  check(res.inside === 'stall 0,0', `the shop door leads to ${res.inside}`);
  check(res.pie === '6,190', `after the pie: ${res.pie}`);
  check(res.cushion === '1,165' && res.again.includes('Two is a bed'), `cushion: ${JSON.stringify(res)}`);
  check(res.heart === '8,85,2', `after the heart: ${res.heart}`);

  const caught = await p.evaluate(async () => {
    const { hurtPlayer } = await import('/js/combat.js');
    const { quest } = ebb.game;
    const fall = () => {
      ebb.player.safe = 0;
      hurtPlayer(20, 0, 0);
      return [ebb.game.mode, quest.hp, quest.cushion].join();
    };
    return [fall(), fall()];
  });
  check(caught.join(' ') === 'play,6,0 over,0,0', `the cushion: ${caught}`);
}

// The heart out on the moor, and the crab with the purse.
async function finds(openPage) {
  const p = await arrive(openPage, ['south', 0, 4, 10 * 16, 4 * 16]);
  const res = await p.evaluate(async () => {
    const { kill } = await import('/js/combat.js');
    const { quest } = ebb.game;
    const chest = () => ebb.game.entities.find(e => e.type === 'chest');
    const hidden = chest().hidden;
    for (const e of ebb.game.entities) if (e.foe) kill(e);
    bot.tick(2);
    const shown = !chest().hidden;
    outdoors.walk(5, 4);
    outdoors.open('up');
    const max = quest.max;

    const purse = () => {
      ebb.resume({ ...ebb.game.quest, cp: { map: 'south', rx: 4, ry: 1, x: 88, y: -3, tide: 0 } });
      const crab = ebb.game.entities.find(e => e.purse);
      if (crab) kill(crab);
      return ebb.game.quest.shells;
    };
    return { hidden, shown, max, shells: [purse(), purse()].join() };
  });
  check(res.hidden && res.shown && res.max === 8, `the hidden heart: ${JSON.stringify(res)}`);
  check(res.shells === '30,30', `the purse: ${res.shells}`);
}

run(async openPage => {
  await Promise.all([search(openPage), wreck(openPage), shop(openPage), finds(openPage)]);
});
