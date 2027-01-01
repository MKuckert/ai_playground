const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTALS = { '#': 1, b: -1 };

// 'C#5' -> 554.4. A rest ('-') has no frequency.
function frequency(note) {
  const [, letter, accidental, octave] = /^([A-G])(#|b)?(\d)$/.exec(note) ?? [];
  if (!letter) return 0;
  const aboveA4 = SEMITONES[letter] + (ACCIDENTALS[accidental] ?? 0) + (octave - 4) * 12 - 9;
  return 440 * 2 ** (aboveA4 / 12);
}

// 'D5/3 A4 | -/2' -> one entry for each step: note and length where a note starts, null while it lasts.
const parseTune = tune =>
  tune.split(/[\s|]+/).flatMap(entry => {
    const [note, length = 1] = entry.split('/');
    return [{ frequency: frequency(note), steps: Number(length) }, ...Array(length - 1).fill(null)];
  });

function parseChord(chord) {
  const minor = chord.endsWith('m');
  const root = frequency(`${chord.replace('m', '')}3`);
  return [root, root * 2 ** ((minor ? 3 : 4) / 12), root * 2 ** (7 / 12)];
}

// chords: one for each bar. soft: a gentler accompaniment. drums: 0 to 2.
const song = (stepMs, stepsPerBar, chords, tune, { soft = false, drums = 0 } = {}) => ({
  stepSeconds: stepMs / 1000,
  stepsPerBar,
  chords: chords.split(' ').map(parseChord),
  tune: parseTune(tune),
  soft,
  drums,
});

export const SONGS = {
  title: song(
    210,
    6,
    'D G D A D G Em A',
    'D5/4 A4/2 | B4/6 | F#4/2 A4/2 D5/2 | C#5/6 | D5/4 E5/2 | D5/3 B4/3 | G4/2 B4/2 A4/2 | A4/6',
    { soft: true },
  ),
  over: song(
    135,
    6,
    'D C D G D C G A D G C A D C C D',
    'D5/3 A4/2 B4 | C5/2 B4 A4/2 G4 | A4/2 D4 D4 E4 F#4 | G4/3 A4/3 | D5/3 A4/2 B4 | C5/2 D5 E5/2 C5 | D5/2 B4 G4 A4 B4 | A4/6 | F#5/2 E5 D5/2 A4 | B4/2 C5 D5/3 | E5/2 D5 C5/2 B4 | A4/3 E4/3 | F#4 G4 A4 D5/3 | C5 B4 A4 G4/3 | F#4/2 D4 E4/2 C4 | D4/6',
    { drums: 1 },
  ),
  home: song(
    200,
    6,
    'G Em C D G Em C G',
    'B4/2 D5/2 G5/2 | F#5/2 E5/4 | E5/2 C5/2 G4/2 | A4/6 | B4/2 D5/2 B4/2 | G4/2 E4/4 | C5/2 B4/2 A4/2 | G4/6',
    { soft: true },
  ),
  cave: song(190, 8, 'Am F Am E', 'A4/3 E4/5 | -/2 F4/2 E4/4 | A4/3 C5/3 B4/2 | G#4/8', { soft: true }),
  dungeon: song(
    165,
    8,
    'Dm Bb Gm A Dm Bb Em A',
    'D4/2 F4/2 A4/4 | -/2 Bb4/2 A4/4 | G4/2 Bb4/2 D5/3 C#5 | A4/8 | D5/3 C5 A4/4 | F4/2 G4/2 Bb4/4 | B4/2 G4/2 E4/4 | C#4/8',
  ),
  boss: song(
    95,
    8,
    'Em Em C B Em Em Am B',
    'E4 E5 B4 E4 G4 E4 B4 Bb4 | E4 E5 B4 E4 G5 F#5 E5/2 | C5 C5 G4 C5 E5 D5 C5/2 | B4 D#5 F#5/2 B5/2 A5/2 | E5 B4 E5 G5/2 F#5 E5/2 | B4 G4 B4 E5/2 D5 B4/2 | C5 A4 C5 E5/2 D5 C5/2 | B4 A4 G4 F#4 D#4/4',
    { drums: 2 },
  ),
  end: song(
    230,
    6,
    'D G Em A D G A D',
    'F#5/4 E5/2 | D5/3 B4/3 | G4/2 B4/2 E5/2 | C#5/6 | D5/2 F#5/2 A5/2 | G5/2 E5/2 B4/2 | C#5/3 E5/3 | D5/6',
    { soft: true },
  ),
};
