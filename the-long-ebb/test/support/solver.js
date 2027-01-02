// Every state Wren can reach in a puzzle room, and the way from each to a goal. The tables are drawn for a
// missing LEFT. Hermits stand still here and ride a belt in no time.
const SIZE = 8;
const STEPS = { up: [0, -1], right: [1, 0], down: [0, 1] };
const BELTS = { '<': [-1, 0], '>': [1, 0] };

const key = s => JSON.stringify([s.x, s.y, s.flip, s.open, s.shells]);

export function solve(rows, goal = 'G', from = undefined) {
  const at = (x, y) => rows[y]?.[x] ?? '#';
  const all = t => rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === t ? [[x, y]] : [])));
  const [start] = all('S');
  const homes = all('H');
  const first = { x: start[0], y: start[1], flip: 0, open: 0, shells: homes };
  // A chest is solid; Wren only "stands" on it to open it.
  const wall = (x, y, s) =>
    '#Tn'.includes(at(x, y)) || (at(x, y) === 'V' && goal !== 'V') || (at(x, y) === 'C' && !s.open);
  const shellAt = (x, y, s) => s.shells.findIndex(h => h[0] === x && h[1] === y);
  const belt = (x, y, s) => BELTS[at(x, y)]?.map(d => (s.flip ? -d : d));
  const free = (x, y, s) => shellAt(x, y, s) < 0 && !(s.x === x && s.y === y);
  const settle = s => {
    for (let n = 0; n < 99; n++) {
      let moved = false;
      s.shells = s.shells.map((h, i) => {
        if (at(...h) === '_') s.open = 1;
        if (at(...h) === 'O') {
          if (!free(...homes[i], s)) return h;
          moved = true;
          return homes[i];
        }
        const b = belt(...h, s);
        if (!b) return h;
        const to = [h[0] + b[0], h[1] + b[1]];
        if (wall(...to, s) || at(...to) === 'V' || !free(...to, s)) return h;
        moved = true;
        return to;
      });
      if (!moved) return s;
    }
    return s; // a shell going round in circles
  };
  const arrive = (s, x, y) => {
    if (at(x, y) === 'O') return structuredClone(first);
    const n = { ...s, x, y, shells: s.shells.map(h => [...h]) };
    if (at(x, y) === '%') n.flip = 1 - s.flip;
    return settle(n);
  };
  const spat = (x, y, s) => {
    for (let i = x + 1; i < SIZE; i++) {
      if (at(i, y) === 'T') return true;
      if (wall(i, y, s) || shellAt(i, y, s) >= 0) return false;
    }
    return false;
  };
  const moves = s => {
    const out = [];
    for (const [name, [dx, dy]] of Object.entries(STEPS)) {
      const [x, y] = [s.x + dx, s.y + dy];
      if (wall(x, y, s)) continue;
      const i = shellAt(x, y, s);
      if (i < 0) {
        out.push([name, arrive(s, x, y)]);
        continue;
      }
      const to = [x + dx, y + dy];
      if (wall(...to, s) || 'CG%SV'.includes(at(...to)) || shellAt(...to, s) >= 0) continue;
      const n = { ...s, shells: s.shells.map((h, j) => (j === i ? to : h)) };
      out.push([name, settle(n)]); // Wren stays, the shell moves on
    }
    const b = belt(s.x, s.y, s) ?? (spat(s.x, s.y, s) ? [-1, 0] : null);
    if (b && !wall(s.x + b[0], s.y + b[1], s) && shellAt(s.x + b[0], s.y + b[1], s) < 0)
      out.push(['wait', arrive(s, s.x + b[0], s.y + b[1])]);
    return out;
  };
  const states = new Map();
  const back = new Map();
  const queue = [settle(structuredClone(from ?? first))];
  const startKey = key(queue[0]);
  for (const s of queue) {
    const k = key(s);
    if (states.has(k)) continue;
    const next = at(s.x, s.y) === goal ? [] : moves(s);
    states.set(k, s);
    for (const [name, n] of next) {
      const nk = key(n);
      if (!back.has(nk)) back.set(nk, []);
      back.get(nk).push([k, name]);
      queue.push(n);
    }
  }
  const plan = new Map();
  let ends = [...states].filter(([, s]) => at(s.x, s.y) === goal).map(([k]) => k);
  const solved = new Set(ends);
  while (ends.length) {
    const before = [];
    for (const k of ends)
      for (const [source, name] of back.get(k) ?? [])
        if (!solved.has(source)) {
          solved.add(source);
          plan.set(source, [name, k]);
          before.push(source);
        }
    ends = before;
  }
  const path = [];
  for (let k = startKey; plan.has(k); k = plan.get(k)[1]) path.push(plan.get(k)[0]);
  return {
    states,
    plan,
    startKey,
    path,
    solvable: solved.has(startKey),
    traps: [...states.keys()].filter(k => !solved.has(k)),
  };
}
