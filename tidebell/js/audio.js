import { SONGS } from './songs.js';

const VOLUME = 0.8;
const LOOK_AHEAD = 0.18;

const BELL_OVERTONES = [
  [1, 0.16],
  [2.4, 0.08],
  [2.98, 0.06],
  [5.1, 0.025],
];

let audio = null;
let master;
let hiss;
let enabled = true;
let songName = '';
let song = null;
let step = 0;
let nextStepAt = 0;

const isPlaying = () => enabled && audio?.state === 'running';

function tone(frequency, start, length, wave, volume, slideTo) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + length);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.006);
  gain.gain.setValueAtTime(volume, start + length * 0.55);
  gain.gain.linearRampToValueAtTime(0, start + length);
  oscillator.connect(gain).connect(master);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

function ring(start, frequency, volume, length) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0005, start + length);
  oscillator.connect(gain).connect(master);
  oscillator.start(start);
  oscillator.stop(start + 1.7);
}

function noise(start, length, volume, pitch) {
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  const filter = audio.createBiquadFilter();
  source.buffer = hiss;
  filter.type = 'bandpass';
  filter.frequency.value = pitch;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.linearRampToValueAtTime(0, start + length);
  source.connect(filter).connect(gain).connect(master);
  source.start(start);
  source.stop(start + length);
}

function arpeggio(start, frequencies, gap, length, wave, volume) {
  for (const [i, frequency] of frequencies.entries()) tone(frequency, start + i * gap, length, wave, volume);
}

const EFFECTS = {
  sword: t => noise(t, 0.1, 0.22, 4200),
  spin(t) {
    noise(t, 0.25, 0.25, 3000);
    tone(500, t, 0.2, 'square', 0.04, 1400);
  },
  charge: t => tone(1200, t, 0.08, 'square', 0.04, 1800),
  hit(t) {
    tone(320, t, 0.1, 'square', 0.09, 90);
    noise(t, 0.06, 0.15, 1500);
  },
  clink: t => tone(1900, t, 0.06, 'square', 0.06, 1500),
  die(t) {
    noise(t, 0.22, 0.2, 900);
    tone(500, t, 0.22, 'square', 0.06, 60);
  },
  hurt(t) {
    tone(220, t, 0.18, 'sawtooth', 0.12, 80);
  },
  cut: t => noise(t, 0.12, 0.2, 2200),
  heart(t) {
    tone(880, t, 0.06, 'square', 0.06);
    tone(1320, t + 0.06, 0.1, 'square', 0.06);
  },
  shell(t) {
    tone(1175, t, 0.05, 'square', 0.06);
    tone(1760, t + 0.05, 0.12, 'square', 0.06);
  },
  jump: t => tone(260, t, 0.2, 'square', 0.06, 720),
  fall: t => tone(700, t, 0.45, 'square', 0.07, 90),
  push: t => noise(t, 0.25, 0.2, 220),
  door(t) {
    noise(t, 0.16, 0.2, 500);
    tone(160, t, 0.16, 'square', 0.06, 110);
  },
  boom(t) {
    noise(t, 0.5, 0.6, 220);
    tone(120, t, 0.4, 'triangle', 0.3, 35);
  },
  fuse: t => tone(700, t, 0.04, 'square', 0.04),
  text: t => tone(560, t, 0.02, 'square', 0.018),
  no(t) {
    tone(150, t, 0.1, 'square', 0.07);
    tone(130, t + 0.1, 0.12, 'square', 0.07);
  },
  ok(t) {
    tone(660, t, 0.05, 'square', 0.05);
    tone(990, t + 0.05, 0.08, 'square', 0.05);
  },
  shot: t => tone(420, t, 0.1, 'triangle', 0.14, 900),
  secret: t => arpeggio(t, [659, 784, 988, 1175, 1568], 0.085, 0.12, 'square', 0.06),
  bell(t) {
    for (const [overtone, volume] of BELL_OVERTONES)
      ring(t, 392 * overtone, volume, 1.6 / Math.sqrt(overtone));
    noise(t + 0.1, 0.9, 0.1, 500);
  },
  get(t) {
    for (const [i, f] of [523, 659, 784, 1047].entries()) {
      const length = i === 3 ? 0.6 : 0.11;
      tone(f, t + i * 0.11, length, 'square', 0.07);
      tone(f * 0.75, t + i * 0.11, length, 'square', 0.04);
    }
  },
  over: t => arpeggio(t, [440, 415, 370, 294], 0.28, 0.3, 'triangle', 0.18),
};

function playStep(at) {
  const { chords, tune, stepsPerBar, stepSeconds, soft, drumLevel } = song;
  const i = step % tune.length;
  const beat = i % stepsPerBar;
  const half = stepsPerBar / 2;
  const chord = chords[Math.floor(i / stepsPerBar) % chords.length];
  const note = tune[i];
  if (note?.frequency)
    tone(note.frequency, at, note.steps * stepSeconds * 0.92, 'square', soft ? 0.045 : 0.055);
  if (beat % half === 0)
    tone(chord[beat ? 2 : 0] / 2, at, stepSeconds * stepsPerBar * 0.42, 'triangle', 0.16);
  if (!soft) tone(chord[beat % 3] * 2, at, stepSeconds * 0.6, 'square', 0.014);
  else if (beat % 2 === 0) tone(chord[beat % 3] * 2, at, stepSeconds * 0.6, 'triangle', 0.05);
  if (drumLevel && beat % half === 0) noise(at, 0.05, beat ? 0.09 : 0.05, beat ? 2500 : 300);
  if (drumLevel === 2 && beat % 2) noise(at, 0.03, 0.04, 7000);
}

function scheduleSong() {
  if (!song || !isPlaying()) return;
  if (nextStepAt < audio.currentTime - 0.2) nextStepAt = audio.currentTime + 0.05;
  while (nextStepAt < audio.currentTime + LOOK_AHEAD) {
    playStep(nextStepAt);
    nextStepAt += song.stepSeconds;
    step++;
  }
}

setInterval(scheduleSong, 50);

function openAudio() {
  audio = new (window.AudioContext || window.webkitAudioContext)();
  master = audio.createGain();
  master.gain.value = enabled ? VOLUME : 0;
  master.connect(audio.destination);
  hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const samples = hiss.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
}

export const Sound = {
  // Browsers keep sound off until the first tap or key press, and may interrupt it later.
  unlock() {
    try {
      if (!audio) openAudio();
      if (audio.state !== 'running') audio.resume().catch(() => {});
    } catch {
      audio = null;
    }
  },
  play(name) {
    if (name === songName) return;
    songName = name;
    song = SONGS[name] ?? null;
    step = 0;
    if (audio) nextStepAt = audio.currentTime + 0.08;
  },
  fx(name) {
    if (isPlaying()) EFFECTS[name](audio.currentTime);
  },
  pause(paused) {
    const change = paused ? audio?.suspend() : audio?.resume();
    change?.catch(() => {});
  },
  set(on) {
    enabled = on;
    if (master) master.gain.value = on ? VOLUME : 0;
  },
};
