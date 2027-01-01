import { check, run as runTest, screenshot } from './support/harness.js';

runTest(async openPage => {
  const p = await openPage();
  p.on('console', m => {
    if (/warn|error/.test(m.type())) console.log(m.type(), m.text());
  });
  await screenshot(p, '01-title');
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const T = tidebell,
      pl = T.player;
    const B = { god: true, frames: 0 };
    window.B = B;
    const tick = (n = 1) => {
      for (let i = 0; i < n; i++) {
        if (B.god && T.game.quest && T.game.mode === 'play') {
          T.game.quest.hp = T.game.quest.max;
        }
        T.update();
        T.input.hit = {};
        B.frames++;
      }
      T.draw();
    };
    const rel = () => {
      for (const k of ['up', 'down', 'left', 'right', 'A', 'bell', 'bombs', 'feather'])
        T.press(k, false, 'bot');
    };
    const tap = k => {
      if (k === 'B') k = B.cur || 'bell';
      T.press(k, true, 'bot');
      tick(2);
      T.press(k, false, 'bot');
      tick(1);
    };
    const where = () =>
      `${T.game.quest.map}:${T.game.quest.rx},${T.game.quest.ry} @${(pl.x / 16).toFixed(1)},${(pl.y / 16).toFixed(1)} tide${T.game.quest.tide}`;
    const loc = (x, y) => T.tileAt(T.game.quest.rx * 10 + x, T.game.quest.ry * 8 + y);
    B.settle = () => {
      let n = 0;
      while (T.isBusy()) {
        if (T.game.dialog) tap('A');
        else tick();
        if (++n > 3000) throw Error(`stuck busy ${where()}`);
      }
    };
    const blockEnt = (x, y) =>
      T.game.entities.some(
        e =>
          ((e.type === 'chest' && !e.hidden) ||
            e.type === 'block' ||
            (e.type === 'npc' && e.kind !== 'note')) &&
          Math.round(e.x / 16) === x &&
          Math.round(e.y / 16) === y,
      );
    const free = (x, y) => {
      const c = loc(x, y);
      return (
        x >= 0 &&
        y >= 0 &&
        x < 10 &&
        y < 8 &&
        !'OdD'.includes(c) &&
        (!T.isSolid(c) || c === 'b') &&
        !blockEnt(x, y)
      );
    };
    const keys = { '1,0': 'right', '-1,0': 'left', '0,1': 'down', '0,-1': 'up' };
    B.face = (dx, dy) => {
      rel();
      T.press(keys[`${dx},${dy}`], true, 'bot');
      tick(3);
      rel();
    };
    const cur = () => [Math.round(pl.x / 16), Math.round(pl.y / 16)];
    B.go = (gx, gy) => {
      for (let n = 0; n < 2500; n++) {
        if (T.isBusy()) {
          rel();
          B.settle();
        }
        const [cx, cy] = cur(),
          tx = gx * 16,
          ty = gy * 16;
        let hop = null;
        if (cx === gx && cy === gy) {
          if (Math.abs(pl.x - tx) < 1.3 && Math.abs(pl.y - ty) < 1.3) {
            rel();
            tick();
            return;
          }
          hop = [gx, gy];
        } else {
          const q = [[gx, gy]],
            from = { [`${gx},${gy}`]: 0 };
          while (q.length) {
            const [x, y] = q.shift();
            if (x === cx && y === cy) break;
            for (const [a, b] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]) {
              const k = `${x + a},${y + b}`;
              if (!(k in from) && (free(x + a, y + b) || (x + a === cx && y + b === cy))) {
                from[k] = [x, y];
                q.push([x + a, y + b]);
              }
            }
          }
          hop = from[`${cx},${cy}`];
          if (!hop) throw Error(`no path to ${gx},${gy} from ${where()}`);
        }
        const dx = hop[0] * 16 - pl.x,
          dy = hop[1] * 16 - pl.y;
        rel();
        const ox = hop[0] !== cx,
          oy = hop[1] !== cy;
        if (loc(hop[0], hop[1]) === 'b' && T.game.quest.sword) {
          B.face(hop[0] - cx, hop[1] - cy);
          tap('A');
          tick(18);
          continue;
        }
        if (oy && Math.abs(dx) > 1.3) T.press(dx > 0 ? 'right' : 'left', true, 'bot');
        else if (ox && Math.abs(dy) > 1.3) T.press(dy > 0 ? 'down' : 'up', true, 'bot');
        else {
          if (Math.abs(dx) > 1.2) T.press(dx > 0 ? 'right' : 'left', true, 'bot');
          else if (Math.abs(dy) > 1.2) T.press(dy > 0 ? 'down' : 'up', true, 'bot');
        }
        tick();
      }
      throw Error(`timeout to ${gx},${gy} at ${where()}`);
    };
    B.push = (dx, dy, n) => {
      rel();
      T.press(keys[`${dx},${dy}`], true, 'bot');
      tick(n);
      rel();
    };
    B.leave = (x, y, dx, dy) => {
      B.go(x, y);
      const r = T.game.quest.map + T.game.quest.rx + T.game.quest.ry;
      for (let i = 0; i < 120; i++) {
        T.press(keys[`${dx},${dy}`], true, 'bot');
        tick();
        if (T.isBusy() || T.game.quest.map + T.game.quest.rx + T.game.quest.ry !== r) {
          rel();
          B.settle();
          if (T.game.quest.map + T.game.quest.rx + T.game.quest.ry !== r) return where();
        }
      }
      throw Error(`could not leave ${where()}`);
    };
    B.act = (x, y, dx, dy) => {
      B.go(x, y);
      B.face(dx, dy);
      tick(2);
      tap('A');
      if (!T.isBusy()) throw Error(`nothing happened at ${where()}`);
      B.settle();
    };
    B.item = id => {
      if (!T.game.quest.items.includes(id)) throw Error(`no item ${id}`);
      B.cur = id;
    };
    B.tide = v => {
      if (T.game.quest.tide !== v) {
        B.item('bell');
        tick(30);
        tap('B');
        B.settle();
        if (T.game.quest.tide !== v) throw Error(`tide refused ${where()}`);
      }
    };
    B.jump = (dx, dy, n = 29) => {
      B.item('feather');
      tick(2);
      T.press(keys[`${dx},${dy}`], true, 'bot');
      tick(1);
      tap('B');
      tick(n - 3);
      rel();
      tick(4);
      if (pl.fall) throw Error(`fell at ${where()}`);
    };
    B.fight = (lim = 14000) => {
      let n = 0;
      while (T.game.entities.some(e => e.foe)) {
        if (T.isBusy()) B.settle();
        const e = T.game.entities
          .filter(e => e.foe)
          .sort((a, b) => Math.hypot(a.x - pl.x, a.y - pl.y) - Math.hypot(b.x - pl.x, b.y - pl.y))[0];
        if (e.type === 'boss' && e.phase !== 'stun' && e.phase !== 'die' && n % 90 === 0) {
          B.item('bell');
          tap('B');
          B.settle();
        }
        const dx = e.x + e.w / 2 - pl.x - 8,
          dy = e.y + e.h / 2 - pl.y - 8;
        rel();
        const h = Math.abs(dx) > Math.abs(dy);
        T.press(h ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up', true, 'bot');
        tick(2);
        const [cx, cy] = cur(),
          v = h ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
        if (loc(cx + v[0], cy + v[1]) === 'O') {
          rel();
          T.press(h ? (dy > 0 ? 'down' : 'up') : dx > 0 ? 'right' : 'left', true, 'bot');
          tick(6);
        }
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 26 + e.w / 2) {
          rel();
          tap('A');
          tick(14);
        }
        if (++n > lim) throw Error(`fight never ends ${where()}${JSON.stringify(e)}`);
        if (T.game.mode === 'end') break;
      }
      rel();
      tick(2);
    };
    B.bomb = () => {
      B.item('bombs');
      tap('B');
    };
    B.tick = tick;
    B.tap = tap;
    B.where = where;
    B.T = T;
  });
  const run = async (name, fn, pic) => {
    try {
      await p.evaluate(fn);
      console.log('ok  ', name, await p.evaluate(() => B.where()));
      if (pic) await screenshot(p, pic);
    } catch (e) {
      const at = await p.evaluate(() => (B.T.game.quest ? B.where() : B.T.game.mode));
      check(false, `${name} at ${at}: ${e.message.split('\n').slice(0, 3).join(' | ')}`);
      await screenshot(p, 'fail');
      throw new Error('the quest stopped', { cause: e });
    }
  };
  await run('new game', () => {
    B.tap('A');
    B.tick(40);
    if (B.T.game.mode !== 'intro') throw Error(`no intro: ${B.T.game.mode}`);
  });
  for (const ticks of [60, 250, 340, 365, 480, 700]) {
    await p.evaluate(ticks => {
      while (B.T.game.introTicks < ticks) B.tick();
    }, ticks);
    await screenshot(p, `01-intro-${ticks}`);
  }
  await run('intro ends by itself', () => {
    B.tick(100);
    if (B.T.game.mode !== 'play' || !B.T.game.dialog) throw Error(`state ${B.T.game.mode}`);
    B.settle();
  });
  await run('leave home', () => {
    B.leave(4, 6, 0, 1);
  });
  await run(
    'talk to elder',
    () => {
      B.leave(2, 3, 0, -1);
      B.act(4, 3, 0, -1);
      if (!B.T.game.quest.flags.elder) throw Error('no talk');
      B.leave(4, 6, 0, 1);
    },
    '02-village',
  );
  await run(
    'sword',
    () => {
      B.leave(4, 7, 0, 1);
      B.act(6, 4, 0, 1);
      if (!B.T.game.quest.sword) throw Error('no sword');
    },
    '03-beach',
  );
  await run('west to Deepwood', () => {
    B.leave(4, 0, 0, -1);
    B.leave(0, 3, -1, 0);
  });
  await run('hidden shells', () => {
    B.go(8, 4);
    B.act(2, 6, -1, 0);
  });
  await run(
    'to Mossy Hollow',
    () => {
      B.leave(4, 0, 0, -1);
      B.leave(5, 2, 0, -1);
    },
    '04-hollow',
  );
  await run(
    'block puzzle',
    () => {
      B.leave(4, 0, 0, -1);
      B.leave(9, 3, 1, 0);
      B.go(3, 1);
      B.push(0, 1, 105);
      B.go(2, 5);
      B.push(1, 0, 105);
      if (!B.T.game.quest.flags['plate:hollow:2,1'])
        throw Error(`plate not down ${JSON.stringify(B.T.game.entities)}`);
      B.act(6, 2, 1, 0);
    },
    '05-puzzle',
  );
  await run('unlock north first, before the west door', () => {
    B.leave(0, 3, -1, 0);
    for (let i = 0; i < 9 && B.T.tileAt(14, 8) === 'K'; i++) {
      B.go(4, 1);
      B.push(0, -1, 14);
    }
    B.settle();
    if (B.T.game.quest.map + B.T.game.quest.ry !== 'hollow1') throw Error('went too far');
    if (B.T.game.quest.keys.hollow !== 0 || B.T.tileAt(14, 8) !== '.') throw Error('north still locked');
  });
  await run('second key from the bats, west room', () => {
    B.go(4, 3);
    B.fight();
    B.act(4, 3, -1, 0);
    if (B.T.game.quest.keys.hollow !== 1) throw Error('no second key');
    B.leave(1, 4, -1, 0);
    B.fight();
    B.act(5, 3, -1, 0);
  });
  await run('mini-boss', () => {
    B.leave(9, 3, 1, 0);
    B.leave(4, 1, 0, -1);
  });
  await p.evaluate(() => B.tick(20));
  await screenshot(p, '06-mother');
  await run('beat mother slime', () => B.fight());
  await run('Tidebell', () => {
    B.leave(9, 3, 1, 0);
    B.act(2, 3, 1, 0);
    if (!B.T.game.quest.items.includes('bell')) throw Error('no bell');
  });
  await run(
    'ring mid-wave',
    () => {
      B.go(4, 4);
      B.item('bell');
      B.tap('B');
      B.tick(16);
    },
    '07-ring',
  );
  await run('heart across the water', () => {
    B.settle();
    B.act(7, 3, 1, 0);
    B.leave(0, 3, -1, 0);
  });
  await run('out to the beach', () => {
    B.leave(4, 7, 0, 1);
    B.leave(4, 7, 0, 1);
    B.leave(4, 6, 0, 1);
    B.leave(4, 7, 0, 1);
    B.leave(9, 3, 1, 0);
    B.leave(4, 7, 0, 1);
  });
  await run('Heron cove shells', () => {
    B.tide(0);
    B.leave(0, 3, -1, 0);
    B.act(2, 6, 0, 1);
    B.leave(9, 3, 1, 0);
  });
  await run(
    'flats',
    () => {
      B.leave(9, 4, 1, 0);
    },
    '08-flats',
  );
  await run('grotto', () => {
    B.leave(5, 6, 0, -1);
    B.fight();
    B.leave(4, 0, 0, -1);
    B.act(4, 4, 0, -1);
    if (!B.T.game.quest.items.includes('bombs')) throw Error('no bombs');
  });
  await run('raise tide in grotto, still get out', () => {
    B.go(2, 3);
    B.tide(1);
    B.leave(4, 7, 0, 1);
    B.leave(4, 6, 0, 1);
    B.go(5, 6);
  });
  await run(
    'lighthouse',
    () => {
      B.leave(9, 4, 1, 0);
    },
    '09-lighthouse',
  );
  await run('buy heart', () => {
    B.leave(4, 5, 0, -1);
    B.T.game.quest.shells = 99;
    B.act(6, 3, 1, 0);
    if (!B.T.game.quest.flags.lightHeart) throw Error('not bought');
    B.leave(4, 6, 0, 1);
  });
  await run('to village, ridge', () => {
    B.leave(0, 4, -1, 0);
    B.leave(0, 3, -1, 0);
    B.leave(4, 0, 0, -1);
    B.leave(4, 0, 0, -1);
    B.leave(4, 0, 0, -1);
  });
  await run(
    'blow open Gull Roost',
    () => {
      B.go(3, 3);
      B.go(3, 2);
      B.face(0, -1);
      B.bomb();
      B.go(5, 5);
      B.tick(60);
      B.tick(40);
      if (B.T.tileAt(13, 1) !== 'D') throw Error('still shut');
    },
    '10-ridge',
  );
  await run(
    'boulder to the spring',
    () => {
      B.go(1, 4);
      B.face(-1, 0);
      B.bomb();
      B.go(5, 4);
      B.tick(100);
      B.leave(0, 4, -1, 0);
      B.act(8, 4, -1, 0);
      if (!B.T.game.quest.flags.moth) throw Error('no moth');
      B.leave(9, 4, 1, 0);
    },
    null,
  );
  await run('feather and pit', () => {
    B.leave(3, 2, 0, -1);
    B.act(4, 5, 0, -1);
    B.go(3, 4);
    B.jump(0, -1);
    B.act(4, 2, 0, -1);
    B.go(3, 2);
    B.jump(0, 1);
    B.leave(4, 6, 0, 1);
  });
  await run(
    'ford',
    () => {
      B.leave(4, 7, 0, 1);
      B.leave(9, 3, 1, 0);
      B.tide(0);
    },
    '11-ford',
  );
  await run('basin shells', () => {
    B.leave(4, 0, 0, -1);
    B.act(1, 3, 0, -1);
    B.leave(4, 7, 0, 1);
  });
  await run(
    'log bridge',
    () => {
      B.leave(9, 3, 1, 0);
      B.tide(1);
      B.leave(4, 0, 0, -1);
    },
    '12-belfry',
  );
  await run('hop into Belfry', () => {
    B.fight();
    B.go(4, 5);
    B.jump(0, -1);
    B.leave(5, 3, 0, -1);
  });
  await run(
    'key 1: two tides',
    () => {
      B.leave(0, 3, -1, 0);
      B.fight();
      B.tide(0);
      B.go(5, 3);
      B.tide(1);
      B.act(2, 3, -1, 0);
      B.go(4, 3);
      B.tide(0);
      B.leave(9, 3, 1, 0);
    },
    '13-inbelfry',
  );
  await run('guards', () => {
    B.leave(9, 3, 1, 0);
    B.fight();
    B.leave(4, 0, 0, -1);
  });
  await run(
    'key 2: block across drained channel',
    () => {
      B.fight();
      B.tide(0);
      B.go(2, 1);
      B.push(0, 1, 105);
      B.go(1, 5);
      B.push(1, 0, 140);
      B.act(6, 2, 1, 0);
      if (B.T.game.quest.keys.belfry !== 2) throw Error(`keys ${B.T.game.quest.keys.belfry}`);
    },
    '14-block',
  );
  await run('hub', () => {
    B.leave(4, 7, 0, 1);
    B.leave(0, 3, -1, 0);
    B.leave(4, 1, 0, -1);
    B.fight();
  });
  await run(
    'key 3: pits',
    () => {
      B.leave(0, 3, -1, 0);
      B.fight();
      B.go(8, 3);
      B.jump(-1, 0);
      B.go(6, 3);
      B.jump(-1, 0);
      B.go(4, 3);
      B.jump(-1, 0);
      B.act(2, 3, -1, 0);
      B.go(2, 3);
      B.jump(1, 0);
      B.go(4, 3);
      B.jump(1, 0);
      B.go(6, 3);
      B.jump(1, 0);
      B.leave(9, 3, 1, 0);
    },
    '15-hub',
  );
  await run('upper hall', () => {
    B.leave(4, 1, 0, -1);
    B.fight();
  });
  await run('secret Coral Edge', () => {
    B.go(8, 3);
    B.face(1, 0);
    B.bomb();
    B.go(3, 3);
    B.tick(100);
    B.leave(9, 3, 1, 0);
    B.act(4, 3, 1, 0);
    if (B.T.game.quest.sword !== 2) throw Error('no edge');
    B.leave(0, 3, -1, 0);
  });
  await run('boss key', () => {
    B.fight();
    B.leave(1, 3, -1, 0);
    B.fight();
    B.tide(1);
    B.go(4, 3);
    B.tide(0);
    B.act(2, 3, -1, 0);
    if (!B.T.game.quest.boss) throw Error('no key');
    B.go(4, 3);
    B.tide(1);
    B.leave(9, 3, 1, 0);
  });
  await run('boss door', () => {
    B.fight();
    B.leave(4, 1, 0, -1);
    B.tick(50);
  });
  await p.evaluate(() => B.tick(20));
  await screenshot(p, '16-boss');
  await run(
    'boss stunned',
    () => {
      B.item('bell');
      B.tap('B');
      B.settle();
      B.tick(12);
    },
    '17-stun',
  );
  await run(
    'beat boss',
    () => {
      B.fight();
      B.settle();
      B.tick(80);
      if (B.T.game.mode !== 'end') throw Error(`state ${B.T.game.mode}`);
      B.tick(650);
    },
    '18-end',
  );
  await run(
    'title, continue, after the end',
    () => {
      B.tick(300);
      B.tap('A');
      B.tick(40);
      B.tap('A');
      B.tick(40);
      B.settle();
      if (B.T.game.mode !== 'play' || !B.T.game.quest.won) throw Error('no continue');
      B.act(6, 4, 0, -1);
      B.tap('start');
      B.tick(5);
    },
    '19-menu',
  );
  const hearts = await p.evaluate(() => B.T.game.quest.max / 2);
  check(hearts === 6, `${hearts} hearts at the end, not 6`);
  console.log('bot minutes', await p.evaluate(() => (B.frames / 3600).toFixed(1)));
  await run('losing: washed out and retry', () => {
    B.tap('start');
    B.god = false;
    B.T.game.quest.hp = 0;
    B.leave(4, 7, 0, 1);
    B.T.game.quest.hp = 1;
    let n = 0;
    while (B.T.game.mode !== 'over' && n++ < 20000) {
      const e = B.T.game.entities.find(e => e.foe);
      if (e) {
        B.T.player.x = e.x;
        B.T.player.y = e.y;
      }
      B.tick();
    }
    B.tick(100);
    B.tap('A');
    B.tick(40);
    if (B.T.game.mode !== 'play' || B.T.game.quest.hp < 6)
      throw Error(`retry ${B.T.game.mode}${B.T.game.quest.hp}`);
  });
});
