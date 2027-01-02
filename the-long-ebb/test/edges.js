import { check, run } from './support/harness.js';

run(async openPage => {
  const p = await openPage();
  const res = await p.evaluate(async () => {
    const { EXITS, MAPS } = await import('/js/world.js');
    const { isSolid, playerBlocked, roomAt } = await import('/js/tiles.js');
    window.requestAnimationFrame = () => 0;
    const T = ebb,
      bad = [];
    let n = 0;
    const KEY = { '1,0': 'right', '-1,0': 'left', '0,1': 'down', '0,-1': 'up' };
    const tick = k => {
      for (let i = 0; i < k; i++) {
        T.game.quest.hp = T.game.quest.max;
        for (const e of T.game.entities) if (e.foe) e.dead = 1;
        T.update();
        T.input.hit = {};
      }
    };
    const walk = (dx, dy, k) => {
      T.press(KEY[`${dx},${dy}`], true, 't');
      tick(k);
      T.press(KEY[`${dx},${dy}`], false, 't');
      tick(40);
    };
    // The field Wren is in, and the position there.
    const here = () => {
      const { rx, ry } = T.game.quest;
      const fx = Math.floor((T.player.x + 8) / 192),
        fy = Math.floor((T.player.y + 8) / 160);
      return { field: `${rx + fx},${ry + fy}`, x: T.player.x - fx * 192, y: T.player.y - fy * 160 };
    };
    // x and y count from the field, which may lie inside a joined room.
    const load = (map, field, x, y, tide) => {
      const [fx, fy] = field.split(',').map(Number);
      const [rx, ry] = roomAt(fx, fy, MAPS[map]);
      const s = T.newQuest();
      const at = { map, rx, ry, x: (fx - rx) * 192 + x, y: (fy - ry) * 160 + y, tide };
      // The sea's thefts would stop Wren mid-step; crossing.js covers them.
      Object.assign(s, { cp: at, flags: { taken: 5 } });
      T.resume(s);
      tick(2);
    };
    const SIDES = [
      [1, 0, 'R'],
      [-1, 0, 'L'],
      [0, 1, 'D'],
      [0, -1, 'U'],
    ];
    // Walkable places on one side of a field, with what lies beyond in the neighbor.
    const crossings = (a, b, dx, dy, tide) =>
      Array.from({ length: dx ? 10 : 12 }, (_, i) => {
        const ax = dx > 0 ? 11 : dx < 0 ? 0 : i,
          ay = dy > 0 ? 9 : dy < 0 ? 0 : i;
        const ok = c => '.,*:sC'.includes(c) || (c === '~' && !tide);
        const cb = b?.[dy ? 9 - ay : i][dx ? 11 - ax : i];
        return ok(a[ay][ax]) && (!b || ok(cb) || cb === 'b') ? [ax, ay] : null;
      }).filter(Boolean);

    for (const map in MAPS)
      for (const field in MAPS[map].rooms)
        for (const [dx, dy, side] of SIDES) {
          const [fx, fy] = field.split(',').map(Number),
            to = `${fx + dx},${fy + dy}`,
            A = MAPS[map].rooms[field],
            B = MAPS[map].rooms[to],
            exit = EXITS[`${map}:${field}`]?.[side];
          if (!B && !exit) continue;
          for (const tide of [0, 1])
            for (const [ax, ay] of crossings(A, B, dx, dy, tide)) {
              n++;
              const tag = `${map} ${field} ${side} at ${ax},${ay} tide ${tide}`;
              load(map, field, ax * 16, ay * 16, tide);
              if (playerBlocked(T.player.x, T.player.y)) continue;
              walk(dx, dy, 40);
              if (exit) {
                const { map: m, rx, ry } = T.game.quest;
                if (`${m}:${rx},${ry}` !== `${exit[0]}:${exit[1]},${exit[2]}`) bad.push(`${tag}: no exit`);
                else if (playerBlocked(T.player.x, T.player.y)) bad.push(`${tag}: arrives in a wall`);
                continue;
              }
              if (here().field !== to) {
                bad.push(`${tag}: cannot cross, at ${here().field}`);
                continue;
              }
              const q = here();
              const free = [
                [dx, dy],
                [dy, dx],
                [-dy, -dx],
              ].some(d => {
                const o = [T.player.x, T.player.y];
                walk(...d, 8);
                return Math.hypot(T.player.x - o[0], T.player.y - o[1]) > 4;
              });
              if (!free) bad.push(`${tag}: stuck on arrival`);
              load(map, to, q.x, q.y, tide);
              walk(-dx, -dy, 40);
              if (here().field !== field) bad.push(`${tag}: cannot go back after reload, at ${here().field}`);
            }
        }

    // The causeway must be walkable from its first post to its far end, without jumping or swimming.
    const rows = Object.values(MAPS.causeway.rooms).flat();
    const seen = new Set(['5,0']);
    for (const key of seen) {
      const [x, y] = key.split(',').map(Number);
      for (const [dx, dy] of SIDES) {
        const next = rows[y + dy]?.[x + dx];
        if (next && (next === '~' || !isSolid(next))) seen.add(`${x + dx},${y + dy}`);
      }
    }
    if (!seen.has(`5,${rows.length - 1}`)) bad.push('the causeway is cut');
    return { n, bad };
  });
  console.log(`${res.n} crossings`);
  for (const l of res.bad) check(false, l);
  check(res.n >= 10, 'hardly any crossings found');
});
