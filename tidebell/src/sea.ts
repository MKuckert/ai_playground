import { fillRect, SCREEN_H, SCREEN_W } from './canvas.ts';
import { INK } from './sprites.ts';

const SKIES = {
  dusk: { bands: ['#24489a', '#3f70c8', '#7c9ce8', '#f7b0a8', '#ffd8a0'], sun: '#fff0c0' },
  night: { bands: ['#0f1440', '#18205a', '#243078', '#34459a'], sun: '#fff6d8' },
  dawn: { bands: ['#ff947c', '#ffb47c', '#ffd08a', '#ffe8b0'], sun: '#fff6c8' },
};

export function drawSea(ticks: number, sky: keyof typeof SKIES) {
  drawSky(SKIES[sky]);
  drawCloud(((ticks * 0.05) % 200) - 40, 40, 34);
  drawCloud(((ticks * 0.08 + 90) % 200) - 40, 52, 24);
  drawWater(ticks);
  drawIsland();
  drawLighthouse(ticks);
  if (sky === 'night') fillRect(0, 76, SCREEN_W, 70, 'rgba(15,20,64,.5)');
}

export function drawShore(height: number, waves: number, sand: string) {
  for (let x = 0; x < SCREEN_W; x++) {
    const top = SCREEN_H - height - Math.sin(x * 0.05) * waves;
    fillRect(x, Math.floor(top), 1, SCREEN_H, sand);
    fillRect(x, Math.floor(top - 2), 1, 2, '#e2f8ff');
  }
}

function drawSky({ bands, sun }: (typeof SKIES)[keyof typeof SKIES]) {
  const height = 76 / bands.length;
  bands.forEach((color, i) => {
    const top = Math.floor(i * height);
    fillRect(0, top, SCREEN_W, 80, color);
    for (let x = 0; x < SCREEN_W; x += 4) fillRect(x + (i % 2) * 2, top - 2, 2, 1, color);
  });
  for (let y = -13; y <= 13; y++) {
    const w = Math.floor(Math.sqrt(169 - y * y));
    fillRect(118 - w, 62 + y, w * 2, 1, sun);
  }
}

function drawCloud(x: number, y: number, w: number) {
  fillRect(Math.trunc(x), y, w, 3, '#ffffffb0');
  fillRect(Math.trunc(x + 5), y - 3, w - 14, 3, '#ffffffb0');
}

function drawWater(ticks: number) {
  fillRect(0, 76, SCREEN_W, 70, '#2a5cc4');
  for (let i = 0; i < 26; i++) {
    const y = Math.floor(78 + i * 2.6);
    const x = Math.trunc((i * 53 + Math.sin(ticks * 0.02 + i) * 6) % 160);
    fillRect(x, y, Math.floor(6 + i / 3), 1, i % 3 ? '#4c86e0' : '#7cc0fa');
    if (i < 20)
      fillRect(
        Math.floor(112 + Math.sin(ticks * 0.04 + i) * 5 - i / 4),
        y,
        Math.floor(10 + i / 2),
        1,
        '#ffe8b0',
      );
  }
}

function drawIsland() {
  for (let x = 0; x < 62; x++) {
    const hills = 12 + Math.sin(x * 0.09 + 0.4) * 9 + Math.sin(x * 0.31) * 2;
    const y = Math.floor(80 - hills * (1 - Math.max(0, x - 38) / 26));
    fillRect(x, y, 1, 82 - y, '#1e4a5a');
    fillRect(x, y, 1, 2, '#3f8a68');
  }
  fillRect(8, 82, 58, 1, '#e2f8ff');
}

function drawLighthouse(ticks: number) {
  fillRect(22, 48, 8, 16, INK);
  for (let i = 0; i < 4; i++) fillRect(23, 48 + i * 4, 6, 4, i % 2 ? '#fff6e8' : '#ea4b35');
  fillRect(21, 42, 10, 7, INK);
  fillRect(23, 43, 6, 5, (ticks >> 5) % 2 ? '#fff' : '#ffe45c');
  fillRect(22, 38, 8, 4, INK);
  fillRect(23, 39, 6, 3, '#ea4b35');
}
