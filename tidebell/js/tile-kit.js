import { ctx, fillRect } from './canvas.js';
import { TILE } from './grid.js';
import { newCanvas } from './sprites.js';

export const COLORS = {
  grass: '#a9dd68',
  grassShade: '#7fc452',
  grassDark: '#4b9c48',
  sand: '#fbe6a8',
  sandShade: '#e8c47c',
  water: '#3f86ea',
  ripple: '#7cc0fa',
  foam: '#fff',
  deep: '#2a5cc4',
  deepRipple: '#4c86e0',
  mud: '#dcb884',
  mudShade: '#c09a6c',
  path: '#e8c888',
  pathShade: '#cda468',
  rock: '#d9a877',
  rockShade: '#a06a55',
  rockDark: '#5a3546',
  rockLight: '#f6d8a4',
  pit: '#0c0820',
};

export const fill = (put, color) => put(0, 0, TILE, TILE, color);

export const brushAt = (left, top) => (x, y, w, h, color) => fillRect(left + x, top + y, w, h, color);

const cache = {};

// The speckles of a tile are random, but the same each time.
function randomFor(key) {
  let seed = 7;
  for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  return below => {
    seed = (seed * 137 + 71) % 9973;
    return seed % below;
  };
}

function paintOnce(key, paint) {
  const image = newCanvas(TILE, TILE);
  const g = image.getContext('2d');
  const put = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  paint(put, randomFor(key));
  return image;
}

export function stamp(t, key, paint) {
  cache[key] ??= paintOnce(key, paint);
  ctx.drawImage(cache[key], t.left, t.top);
}
