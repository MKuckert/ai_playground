const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTALS: Record<string, number> = { '#': 1, b: -1 };

function frequency(note: string) {
  const [, letter, accidental, octave] = /^([A-G])(#|b)?(\d)$/.exec(note) ?? [];
  if (!letter) return 0;
  const aboveA4 = SEMITONES[letter] + (ACCIDENTALS[accidental] ?? 0) + (Number(octave) - 4) * 12 - 9;
  return 440 * 2 ** (aboveA4 / 12);
}

const parseTune = (tune: string): Song['tune'] =>
  tune.split(/[\s|]+/).flatMap(entry => {
    const [note, length] = entry.split('/');
    const steps = Number(length ?? 1);
    return [{ frequency: frequency(note), steps }, ...Array<null>(steps - 1).fill(null)];
  });

type Chord = [root: number, third: number, fifth: number];

function parseChord(chord: string): Chord {
  const minor = chord.endsWith('m');
  const root = frequency(`${chord.replace('m', '')}3`);
  return [root, root * 2 ** ((minor ? 3 : 4) / 12), root * 2 ** (7 / 12)];
}

interface Note {
  frequency: number;
  steps: number;
}

export interface Song {
  stepSeconds: number;
  stepsPerBar: number;
  chords: Chord[];
  tune: (Note | null)[];
  soft: boolean;
  drumLevel: number;
}

const song = (
  stepMs: number,
  stepsPerBar: number,
  chords: string,
  tune: string,
  { soft = false, drumLevel = 0 } = {},
): Song => ({
  stepSeconds: stepMs / 1000,
  stepsPerBar,
  chords: chords.split(' ').map(parseChord),
  tune: parseTune(tune),
  soft,
  drumLevel,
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
    { drumLevel: 1 },
  ),
  home: song(
    200,
    6,
    'G Em C D G Em C G',
    'B4/2 D5/2 G5/2 | F#5/2 E5/4 | E5/2 C5/2 G4/2 | A4/6 | B4/2 D5/2 B4/2 | G4/2 E4/4 | C5/2 B4/2 A4/2 | G4/6',
    { soft: true },
  ),
  // Town where nobody makes a sound: a few notes, far apart.
  hush: song(
    420,
    8,
    'Am F C G Am F Dm Em',
    'E5/3 -/5 | -/4 C5/4 | -/2 G4/3 -/3 | -/8 | A4/3 -/5 | -/4 F4/4 | -/2 D5/2 -/4 | B4/4 -/4',
    { soft: true },
  ),
  cave: song(190, 8, 'Am F Am E', 'A4/3 E4/5 | -/2 F4/2 E4/4 | A4/3 C5/3 B4/2 | G#4/8', { soft: true }),
  // A mechanical tune: a pump that never quite keeps time.
  sluice: song(
    140,
    8,
    'Em Em C D Em G Am B',
    'E4 B4 E4 B4 G4/2 F#4/2 | E4 B4 E4 B4 D5/4 | C4 G4 C4 G4 E4/2 D4/2 | D4 A4 D4 A4 F#4/4 | E5 -/1 E5 -/1 D5/2 B4/2 | D5 -/1 D5 -/1 B4/4 | C5/2 A4/2 E4/2 A4/2 | B4/2 -/2 F#4/2 D#4/2',
    { drumLevel: 1 },
  ),
  dungeon: song(
    165,
    8,
    'Dm Bb Gm A Dm Bb Em A',
    'D4/2 F4/2 A4/4 | -/2 Bb4/2 A4/4 | G4/2 Bb4/2 D5/3 C#5 | A4/8 | D5/3 C5 A4/4 | F4/2 G4/2 Bb4/4 | B4/2 G4/2 E4/4 | C#4/8',
  ),
};

export type SongName = keyof typeof SONGS;
