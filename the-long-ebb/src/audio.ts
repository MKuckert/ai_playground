import { SONGS, type Song, type SongName } from './songs.ts';

const VOLUME = 0.8;
const LOOK_AHEAD = 0.18;

const BELL_OVERTONES = [
  [1, 0.16],
  [2.4, 0.08],
  [2.98, 0.06],
  [5.1, 0.025],
];

interface Output {
  audio: AudioContext;
  master: GainNode;
  hiss: AudioBuffer;
}

let output: Output | null = null;
let enabled = true;
let songName: SongName | '' = '';
let song: Song | null = null;
let step = 0;
let nextStepAt = 0;

const isPlaying = () => enabled && output?.audio.state === 'running';

function tone(
  frequency: number,
  start: number,
  length: number,
  wave: OscillatorType,
  volume: number,
  slideTo?: number,
) {
  if (!output) return;
  const { audio, master } = output;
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

function ring(start: number, frequency: number, volume: number, length: number) {
  if (!output) return;
  const { audio, master } = output;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0005, start + length);
  oscillator.connect(gain).connect(master);
  oscillator.start(start);
  oscillator.stop(start + 1.7);
}

function noise(start: number, length: number, volume: number, pitch: number) {
  if (!output) return;
  const { audio, master, hiss } = output;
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

function arpeggio(
  start: number,
  frequencies: number[],
  gap: number,
  length: number,
  wave: OscillatorType,
  volume: number,
) {
  for (const [i, frequency] of frequencies.entries()) tone(frequency, start + i * gap, length, wave, volume);
}

const EFFECTS = {
  sword: (t: number) => noise(t, 0.1, 0.22, 4200),
  spin(t: number) {
    noise(t, 0.25, 0.25, 3000);
    tone(500, t, 0.2, 'square', 0.04, 1400);
  },
  charge: (t: number) => tone(1200, t, 0.08, 'square', 0.04, 1800),
  hit(t: number) {
    tone(320, t, 0.1, 'square', 0.09, 90);
    noise(t, 0.06, 0.15, 1500);
  },
  clink: (t: number) => tone(1900, t, 0.06, 'square', 0.06, 1500),
  die(t: number) {
    noise(t, 0.22, 0.2, 900);
    tone(500, t, 0.22, 'square', 0.06, 60);
  },
  hurt(t: number) {
    tone(220, t, 0.18, 'sawtooth', 0.12, 80);
  },
  cut: (t: number) => noise(t, 0.12, 0.2, 2200),
  splash(t: number) {
    noise(t, 0.7, 0.35, 700);
    noise(t + 0.25, 0.5, 0.25, 1800);
  },
  heart(t: number) {
    tone(880, t, 0.06, 'square', 0.06);
    tone(1320, t + 0.06, 0.1, 'square', 0.06);
  },
  shell(t: number) {
    tone(1175, t, 0.05, 'square', 0.06);
    tone(1760, t + 0.05, 0.12, 'square', 0.06);
  },
  jump: (t: number) => tone(260, t, 0.2, 'square', 0.06, 720),
  fall: (t: number) => tone(700, t, 0.45, 'square', 0.07, 90),
  push: (t: number) => noise(t, 0.25, 0.2, 220),
  door(t: number) {
    noise(t, 0.16, 0.2, 500);
    tone(160, t, 0.16, 'square', 0.06, 110);
  },
  boom(t: number) {
    noise(t, 0.5, 0.6, 220);
    tone(120, t, 0.4, 'triangle', 0.3, 35);
  },
  fuse: (t: number) => tone(700, t, 0.04, 'square', 0.04),
  text: (t: number) => tone(560, t, 0.02, 'square', 0.018),
  no(t: number) {
    tone(150, t, 0.1, 'square', 0.07);
    tone(130, t + 0.1, 0.12, 'square', 0.07);
  },
  grind(t: number) {
    noise(t, 0.09, 0.3, 1100);
    tone(90, t, 0.1, 'sawtooth', 0.09, 60);
  },
  ok(t: number) {
    tone(660, t, 0.05, 'square', 0.05);
    tone(990, t + 0.05, 0.08, 'square', 0.05);
  },
  shot: (t: number) => tone(420, t, 0.1, 'triangle', 0.14, 900),
  secret: (t: number) => arpeggio(t, [659, 784, 988, 1175, 1568], 0.085, 0.12, 'square', 0.06),
  bell(t: number) {
    for (const [overtone, volume] of BELL_OVERTONES)
      ring(t, 392 * overtone, volume, 1.6 / Math.sqrt(overtone));
    noise(t + 0.1, 0.9, 0.1, 500);
  },
  get(t: number) {
    for (const [i, f] of [523, 659, 784, 1047].entries()) {
      const length = i === 3 ? 0.6 : 0.11;
      tone(f, t + i * 0.11, length, 'square', 0.07);
      tone(f * 0.75, t + i * 0.11, length, 'square', 0.04);
    }
  },
  over: (t: number) => arpeggio(t, [440, 415, 370, 294], 0.28, 0.3, 'triangle', 0.18),
};

function playStep(at: number, { chords, tune, stepsPerBar, stepSeconds, soft, drumLevel }: Song) {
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
  if (!song || !output || !isPlaying()) return;
  const { audio } = output;
  if (nextStepAt < audio.currentTime - 0.2) nextStepAt = audio.currentTime + 0.05;
  while (nextStepAt < audio.currentTime + LOOK_AHEAD) {
    playStep(nextStepAt, song);
    nextStepAt += song.stepSeconds;
    step++;
  }
}

setInterval(scheduleSong, 50);

function openAudio(): Output {
  const audio = new AudioContext();
  const master = audio.createGain();
  master.gain.value = enabled ? VOLUME : 0;
  master.connect(audio.destination);
  const hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const samples = hiss.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return { audio, master, hiss };
}

export const Sound = {
  // Browsers keep sound off until the first tap or key press, and may interrupt it later.
  unlock() {
    try {
      output ??= openAudio();
      if (output.audio.state !== 'running') output.audio.resume().catch(() => {});
    } catch {
      output = null;
    }
  },
  play(name: SongName | '') {
    if (name === songName) return;
    songName = name;
    song = name ? SONGS[name] : null;
    step = 0;
    if (output) nextStepAt = output.audio.currentTime + 0.08;
  },
  fx(name: keyof typeof EFFECTS) {
    if (output && isPlaying()) EFFECTS[name](output.audio.currentTime);
  },
  pause(paused: boolean) {
    const change = paused ? output?.audio.suspend() : output?.audio.resume();
    change?.catch(() => {});
  },
  set(on: boolean) {
    enabled = on;
    if (output) output.master.gain.value = on ? VOLUME : 0;
  },
};
