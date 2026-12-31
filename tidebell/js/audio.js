// Chip sound: two pulse voices, a triangle bass and noise, all original tunes.
const Sound = (() => {
  let ac, master, noiseBuf, on = true, song = null, next = 0, step = 0, cur = '';
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = n => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return m ? 440 * 2 ** ((N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12 - 9) / 12) : 0; };
  // tune: "D5/3 A4 -/2": note / length in steps. chords: one per bar.
  const line = s => { const o = []; for (const t of s.split(/[\s|]+/)) { if (!t) continue; const [n, l] = t.split('/'); o.push([hz(n), +l || 1]); for (let i = 1; i < (+l || 1); i++) o.push(null); } return o; };
  const chord = c => { const m = c.endsWith('m'), r = c.replace('m', ''); const f = hz(r + '3'); return [f, f * 2 ** ((m ? 3 : 4) / 12), f * 2 ** (7 / 12)]; };
  const S = (ms, bar, chords, tune, o = {}) => ({ ms, bar, ch: chords.split(' ').map(chord), t: line(tune), ...o });
  const SONGS = {
    title: S(210, 6, 'D G D A D G Em A', 'D5/4 A4/2 | B4/6 | F#4/2 A4/2 D5/2 | C#5/6 | D5/4 E5/2 | D5/3 B4/3 | G4/2 B4/2 A4/2 | A4/6', { soft: 1 }),
    over: S(135, 6, 'D C D G D C G A D G C A D C C D', 'D5/3 A4/2 B4 | C5/2 B4 A4/2 G4 | A4/2 D4 D4 E4 F#4 | G4/3 A4/3 | D5/3 A4/2 B4 | C5/2 D5 E5/2 C5 | D5/2 B4 G4 A4 B4 | A4/6 | F#5/2 E5 D5/2 A4 | B4/2 C5 D5/3 | E5/2 D5 C5/2 B4 | A4/3 E4/3 | F#4 G4 A4 D5/3 | C5 B4 A4 G4/3 | F#4/2 D4 E4/2 C4 | D4/6', { drum: 1 }),
    home: S(200, 6, 'G Em C D G Em C G', 'B4/2 D5/2 G5/2 | F#5/2 E5/4 | E5/2 C5/2 G4/2 | A4/6 | B4/2 D5/2 B4/2 | G4/2 E4/4 | C5/2 B4/2 A4/2 | G4/6', { soft: 1 }),
    cave: S(190, 8, 'Am F Am E', 'A4/3 E4/5 | -/2 F4/2 E4/4 | A4/3 C5/3 B4/2 | G#4/8', { soft: 1 }),
    dungeon: S(165, 8, 'Dm Bb Gm A Dm Bb Em A', 'D4/2 F4/2 A4/4 | -/2 Bb4/2 A4/4 | G4/2 Bb4/2 D5/3 C#5 | A4/8 | D5/3 C5 A4/4 | F4/2 G4/2 Bb4/4 | B4/2 G4/2 E4/4 | C#4/8'),
    boss: S(95, 8, 'Em Em C B Em Em Am B', 'E4 E5 B4 E4 G4 E4 B4 Bb4 | E4 E5 B4 E4 G5 F#5 E5/2 | C5 C5 G4 C5 E5 D5 C5/2 | B4 D#5 F#5/2 B5/2 A5/2 | E5 B4 E5 G5/2 F#5 E5/2 | B4 G4 B4 E5/2 D5 B4/2 | C5 A4 C5 E5/2 D5 C5/2 | B4 A4 G4 F#4 D#4/4', { drum: 2 }),
    end: S(230, 6, 'D G Em A D G A D', 'F#5/4 E5/2 | D5/3 B4/3 | G4/2 B4/2 E5/2 | C#5/6 | D5/2 F#5/2 A5/2 | G5/2 E5/2 B4/2 | C#5/3 E5/3 | D5/6', { soft: 1 })
  };
  function tone(f, t, d, type, v, to) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setValueAtTime(v, t + d * .55); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(g).connect(master); o.start(t); o.stop(t + d + .02);
  }
  function noise(t, d, v, f = 3000) { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noiseBuf; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(0, t + d); s.connect(q).connect(g).connect(master); s.start(t); s.stop(t + d); }
  function tick() {
    if (!ac || !song || !on || ac.state !== 'running') return;
    if (next < ac.currentTime - .2) next = ac.currentTime + .05;
    while (next < ac.currentTime + .18) {
      const s = song, len = s.ms / 1000, i = step % s.t.length, b = i % s.bar, c = s.ch[Math.floor(i / s.bar) % s.ch.length], n = s.t[i];
      if (n && n[0]) tone(n[0], next, n[1] * len * .92, 'square', s.soft ? .045 : .055);
      if (b === 0 || b === s.bar / 2) tone(c[b ? 2 : 0] / 2, next, len * s.bar * .42, 'triangle', .16);
      if (!s.soft || b % 2 === 0) tone(c[b % 3] * 2, next, len * .6, s.soft ? 'triangle' : 'square', s.soft ? .05 : .014);
      if (s.drum && b % (s.bar / 2) === 0) noise(next, .05, b ? .09 : .05, b ? 2500 : 300);
      if (s.drum === 2 && b % 2) noise(next, .03, .04, 7000);
      next += len; step++;
    }
  }
  const FX = {
    sword: t => noise(t, .1, .22, 4200), spin: t => { noise(t, .25, .25, 3000); tone(500, t, .2, 'square', .04, 1400); },
    charge: t => tone(1200, t, .08, 'square', .04, 1800),
    hit: t => { tone(320, t, .1, 'square', .09, 90); noise(t, .06, .15, 1500); }, clink: t => tone(1900, t, .06, 'square', .06, 1500),
    die: t => { noise(t, .22, .2, 900); tone(500, t, .22, 'square', .06, 60); }, hurt: t => { tone(220, t, .18, 'sawtooth', .12, 80); },
    cut: t => noise(t, .12, .2, 2200), heart: t => { tone(880, t, .06, 'square', .06); tone(1320, t + .06, .1, 'square', .06); },
    shell: t => { tone(1175, t, .05, 'square', .06); tone(1760, t + .05, .12, 'square', .06); },
    jump: t => tone(260, t, .2, 'square', .06, 720), fall: t => tone(700, t, .45, 'square', .07, 90), push: t => noise(t, .25, .2, 220),
    door: t => { noise(t, .16, .2, 500); tone(160, t, .16, 'square', .06, 110); }, boom: t => { noise(t, .5, .6, 220); tone(120, t, .4, 'triangle', .3, 35); },
    fuse: t => tone(700, t, .04, 'square', .04), text: t => tone(560, t, .02, 'square', .018), no: t => { tone(150, t, .1, 'square', .07); tone(130, t + .1, .12, 'square', .07); },
    ok: t => { tone(660, t, .05, 'square', .05); tone(990, t + .05, .08, 'square', .05); }, shot: t => tone(420, t, .1, 'triangle', .14, 900),
    secret: t => [659, 784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * .085, .12, 'square', .06)),
    bell: t => { for (const [r, v] of [[1, .16], [2.4, .08], [2.98, .06], [5.1, .025]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 392 * r; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + 1.6 / Math.sqrt(r)); o.connect(g).connect(master); o.start(t); o.stop(t + 1.7); } noise(t + .1, .9, .1, 500); },
    get: t => [[523, 0], [659, .11], [784, .22], [1047, .33]].forEach(([f, d], i) => { tone(f, t + d, i === 3 ? .6 : .11, 'square', .07); tone(f * .75, t + d, i === 3 ? .6 : .11, 'square', .04); }),
    over: t => [440, 415, 370, 294].forEach((f, i) => tone(f, t + i * .28, .3, 'triangle', .18))
  };
  setInterval(tick, 50);
  return {
    unlock() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = on ? .8 : 0; master.connect(ac.destination); noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) { ac = null; } },
    play(n) { if (n === cur) return; cur = n; song = SONGS[n] || null; step = 0; if (ac) next = ac.currentTime + .08; },
    fx(n) { if (ac && on && ac.state === 'running') FX[n](ac.currentTime); },
    pause(p) { if (ac) (p ? ac.suspend() : ac.resume()).catch(() => {}); },
    toggle() { on = !on; if (master) master.gain.value = on ? .8 : 0; return on; }
  };
})();
