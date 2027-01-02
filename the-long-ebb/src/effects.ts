import { game } from './state.ts';

export function burst(x: number, y: number, color: string, count = 8, speed = 1.4) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * 6.3;
    const v = Math.random() * speed + 0.3;
    game.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 0.5,
      life: 14 + Math.random() * 14,
      color,
      size: 1 + Math.floor(Math.random() * 2),
    });
  }
}

export const blastRing = (x: number, y: number) => {
  game.particles.push({ ring: true, x, y, life: 14, vx: 0, vy: 0 });
};

export function updateParticles() {
  for (const p of game.particles) {
    p.x += p.vx;
    p.y += p.vy;
    if (!('sprite' in p)) p.vy += 0.06;
    p.life--;
  }
  game.particles = game.particles.filter(p => p.life > 0);
}

export const vibrate = (ms: number) => navigator.vibrate?.(ms);
