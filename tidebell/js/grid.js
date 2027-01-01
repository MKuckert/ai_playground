export const TILE = 16;

export const ROOM_COLS = 10;
export const ROOM_ROWS = 8;

export const DIR = { D: [0, 1], U: [0, -1], L: [-1, 0], R: [1, 0] };

export const DIR8 = {
  ...DIR,
  UR: [0.75, -0.75],
  UL: [-0.75, -0.75],
  DL: [-0.75, 0.75],
  DR: [0.75, 0.75],
};

export const overlap = (ax, ay, aw, ah, bx, by, bw, bh) =>
  ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
