// Tries every order of spending small keys in each dungeon: no order may leave a door locked for good.
// Run: node tidebell/test/keys.js
import { MAPS, SPAWN } from '../js/world.js';
import { check, finish } from './support/harness.js';

for (const map in MAPS)
  for (const [room, rows] of Object.entries(MAPS[map].rooms))
    check(rows.length === 8 && rows.every(row => row.length === 10), `${map} ${room} is not 10x8 tiles`);

for (const map in MAPS) {
  const M = MAPS[map];
  if (!M.dungeon) continue;
  const at = (x, y) => {
    const r = M.rooms[`${Math.floor(x / 10)},${Math.floor(y / 8)}`];
    return r ? r[y % 8][x % 10] : '#';
  };
  const near = (x, y) => [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1],
  ];
  const doors = {};
  let start; // tile -> door name; both halves of a double door share one name
  for (let y = 0; y < M.h * 8; y++)
    for (let x = 0; x < M.w * 10; x++) {
      const c = at(x, y);
      if (c === 'E') start = [x, y];
      if (c === 'K') doors[`${x},${y}`] = doors[`${x - 1},${y}`] || doors[`${x},${y - 1}`] || `${x},${y}`;
    }
  const all = new Set(Object.values(doors)),
    chests = {};
  for (const k in SPAWN)
    if (k.startsWith(`${map}:`)) {
      const [rx, ry] = k
        .slice(map.length + 1)
        .split(',')
        .map(Number);
      for (const s of SPAWN[k]) if (s[0] === 'chest') chests[`${rx * 10 + s[1]},${ry * 8 + s[2]}`] = s[3];
    }
  // Tides, pits, blocks, shutters and cracked walls can always be dealt with, so only walls and locks count.
  const reach = open => {
    let boss = false,
      seen,
      loot,
      locks;
    for (let again = true; again; ) {
      again = false;
      seen = new Set([`${start}`]);
      loot = [];
      locks = new Set();
      const q = [start];
      while (q.length)
        for (const [x, y] of near(...q.pop())) {
          const k = `${x},${y}`,
            c = at(x, y);
          if (seen.has(k) || c === '#' || c === 'n' || (c === 'Z' && !boss)) continue;
          if (c === 'K' && !open.has(doors[k])) {
            locks.add(doors[k]);
            continue;
          }
          seen.add(k);
          if (chests[k]) {
            loot.push(chests[k]);
            if (chests[k] === 'bosskey' && !boss) boss = again = true;
          }
          q.push([x, y]);
        }
    }
    return { keys: loot.filter(l => l === 'key').length - open.size, locks, loot };
  };
  const dead = new Set();
  let orders = 0;
  (function go(open, trail) {
    const r = reach(new Set(open));
    if (open.length === all.size) {
      orders++;
      if (r.loot.length !== Object.keys(chests).length) dead.add(`${trail}: a chest stays out of reach`);
      return;
    }
    if (r.keys < 1) {
      const left = [...all].filter(d => !open.includes(d));
      dead.add(`open ${trail || 'nothing'}, then out of keys with ${left.join(' and ')} locked`);
      return;
    }
    for (const d of r.locks) go([...open, d], trail + (trail ? ' then ' : '') + d);
  })([], '');
  console.log(`${map}: ${all.size} doors, ${orders} complete orders`);
  for (const d of dead) check(false, d);
}
finish();
