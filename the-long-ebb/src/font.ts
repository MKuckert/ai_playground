const FONT =
  '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0000070000 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0050300000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 007F414141 0204081020 004141417F 0402010204 4040404040 0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44 0008364100 0000770000 0041360800 0201020402'
    .split(' ')
    .map(parseGlyph);

function parseGlyph(hex: string) {
  const columns = (hex.match(/../g) ?? []).map(column => parseInt(column, 16));
  const from = columns.findIndex(Boolean);
  const to = columns.findLastIndex(Boolean) + 1;
  return columns.slice(from, to);
}

const EXTRA: Record<string, number[]> = {
  ' ': [0, 0, 0],
  ä: [32, 85, 84, 85, 120],
  ö: [56, 69, 68, 69, 56],
  ü: [60, 65, 64, 33, 124],
  Ä: [121, 20, 18, 20, 121],
  Ö: [61, 66, 66, 66, 61],
  Ü: [61, 64, 64, 64, 61],
  ß: [126, 1, 73, 54],
};

const findGlyph = (ch: string): number[] | undefined => EXTRA[ch] || FONT[ch.charCodeAt(0) - 32];

const glyph = (ch: string) => findGlyph(ch) ?? FONT['?'.charCodeAt(0) - 32];

export const hasGlyph = (ch: string) => !!findGlyph(ch);

export const textWidth = (s: string) => [...s].reduce((n, c) => n + glyph(c).length + 1, -1);

export function paintText(
  g: CanvasRenderingContext2D,
  text: string,
  left: number,
  top: number,
  color: string,
  scale = 1,
) {
  let x = left;
  g.fillStyle = color;
  for (const ch of text) {
    for (const column of glyph(ch)) {
      for (let row = 0; row < 8; row++)
        if ((column >> row) & 1) g.fillRect(x, top + row * scale, scale, scale);
      x += scale;
    }
    x += scale;
  }
}

export function wrapText(text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (textWidth(longer) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  return [...lines, line];
}
