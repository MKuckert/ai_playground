// All sound is synthesised: barks, squeaks, snores and a small original tune.
let ctx, sfxBus, musicBus, noise, timer, step = 0, nextAt = 0;
export const sound = { sfx: true, music: true, playing: false };

export function wake() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    sfxBus = ctx.createGain(); sfxBus.gain.value = .5; sfxBus.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = .16; musicBus.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

function tone(bus, at, { f, to = f, len = .1, type = 'sine', vol = .4 }) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + .008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(bus);
  o.start(at); o.stop(at + len + .02);
}
function hiss(bus, at, { f, len = .1, vol = .3, q = 1 }) {
  const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  n.connect(b).connect(g).connect(bus);
  n.start(at, Math.random() * .5, len + .02);
}
function bark(at, pitch = 1, vol = .5) {
  tone(sfxBus, at, { f: 420 * pitch, to: 170 * pitch, len: .13, type: 'sawtooth', vol: vol * .5 });
  tone(sfxBus, at, { f: 640 * pitch, to: 260 * pitch, len: .1, type: 'triangle', vol });
  hiss(sfxBus, at, { f: 1300 * pitch, len: .08, vol: vol * .5 });
}

const SFX = {
  move: t => tone(sfxBus, t, { f: 300, to: 340, len: .04, vol: .14 }),
  rotate: t => tone(sfxBus, t, { f: 620, to: 1050, len: .08, vol: .2 }),
  drop: t => hiss(sfxBus, t, { f: 700, len: .1, vol: .3 }),
  lock: t => { tone(sfxBus, t, { f: 170, to: 80, len: .12, vol: .5 }); hiss(sfxBus, t, { f: 400, len: .06, vol: .2 }); },
  nap: (t, { chain = 1 }) => { for (let i = 0; i <= chain; i++) bark(t + i * .16, 1 + chain * .12 + i * .1); },
  zoomReady: t => [0, .09, .18].forEach((d, i) => tone(sfxBus, t + d, { f: 900 + i * 250, to: 1300 + i * 250, len: .08, vol: .3 })),
  zoom: t => { for (let i = 0; i < 9; i++) hiss(sfxBus, t + i * .075, { f: i % 2 ? 900 : 1500, len: .06, vol: .5, q: 3 }); bark(t, 1.4); bark(t + .5, 1.6); },
  visit: t => { tone(sfxBus, t, { f: 830, len: .35, vol: .3 }); tone(sfxBus, t + .2, { f: 660, len: .5, vol: .3 }); },
  level: t => [523, 659, 784, 1046].forEach((f, i) => tone(sfxBus, t + i * .08, { f, len: .16, type: 'triangle', vol: .3 })),
  over: t => { tone(sfxBus, t, { f: 520, to: 240, len: .7, type: 'triangle', vol: .4 }); for (let i = 0; i < 2; i++) hiss(sfxBus, t + .9 + i * .9, { f: 180, len: .6, vol: .7, q: 2 }); },
};
export function play(name, data = {}) {
  if (sound.sfx && ctx?.state === 'running') SFX[name]?.(ctx.currentTime + .005, data);
}

// Waddling groove: a tuba-ish bass, off-beat plucks and a lazy whistle.
const CHORDS = [[174.6, 220, 261.6], [146.8, 174.6, 220], [196, 233.1, 293.7], [130.8, 196, 233.1]];
const WHISTLE = [0, 0, 5, 0, 3, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 2, 3, 0, 5, 0, 0, 6, 0, 5, 0, 3, 0, 0, 0];
const SCALE = [0, 523.3, 587.3, 698.5, 784, 880, 1046.5];
function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + .05;
  while (nextAt < ctx.currentTime + .25) {
    const i = step % 8, bar = Math.floor(step / 8), chord = CHORDS[bar % 4];
    if (i === 0 || i === 4) tone(musicBus, nextAt, { f: i ? chord[2] / 4 : chord[0] / 2, len: .24, type: 'triangle', vol: .9 });
    if (i % 4 === 2) for (const f of chord) tone(musicBus, nextAt, { f, len: .09, type: 'square', vol: .1 });
    if (i % 2) hiss(musicBus, nextAt, { f: 6500, len: .03, vol: .18 });
    const n = bar % 8 < 6 ? WHISTLE[step % 32] : 0;
    if (n) tone(musicBus, nextAt, { f: SCALE[n], to: SCALE[n] * 1.01, len: .26, vol: .3 });
    step++;
    nextAt += .165 + (i % 2 ? -.025 : .025);   // a little swing
  }
}
export function syncMusic() {
  clearInterval(timer);
  if (sound.music && sound.playing) timer = setInterval(schedule, 80);
}
export function sleep() { ctx?.suspend().catch(() => {}); }
