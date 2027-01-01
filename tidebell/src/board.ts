import type { Put } from './canvas.ts';
import { paintText, textWidth } from './font.ts';
import type { Point } from './types.ts';

const PIXEL = 3;
const MARGIN = 4;
const CHIP_NAME = 'TIDE-8';

const GREEN = '#1c8a64';
const GREEN_DARK = '#0e5c48';
const GREEN_LIGHT = '#239a70';
const WIRE = '#45bd8c';
const COPPER = '#f0c860';
const PIN = '#dbe3ee';
const BLACK = '#1d1b2c';
const BLACK_LIGHT = '#4b4866';
const PRINT = '#b9b6d6';
const PURPLE = '#8a6fd0';
const WHITE_GLARE = 'rgba(255,255,255,.2)';

const mid = (a: number, b: number) => Math.floor((a + b) / 2);

type Pen = ReturnType<typeof penFor>;
type Plan = ReturnType<typeof planBoard>;

function penFor(g: CanvasRenderingContext2D) {
  const put: Put = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  const disc = (x: number, y: number, radius: number, color: string) => {
    for (let dy = -radius; dy <= radius; dy++) {
      const half = Math.round(Math.sqrt(radius * radius + radius * 0.8 - dy * dy));
      put(x - half, y + dy, half * 2 + 1, 1, color);
    }
  };

  const print = (text: string, x: number, y: number, color = PRINT) =>
    paintText(g, text, Math.floor(x), Math.floor(y), color);

  return { put, disc, print };
}

function drawWire({ put }: Pen, points: Point[]) {
  let [x, y] = points[0].map(Math.round);
  put(x, y, 1, 1, WIRE);
  for (const point of points.slice(1)) {
    const [toX, toY] = point.map(Math.round);
    while (x !== toX || y !== toY) {
      x += Math.sign(toX - x);
      y += Math.sign(toY - y);
      put(x, y, 1, 1, WIRE);
    }
  }
}

function drawWires(pen: Pen, count: number, gap: number, [fromX, fromY]: Point, [toX, toY]: Point) {
  const down = Math.sign(toY - fromY);
  for (let i = 0; i < count; i++) {
    const start = fromX + i * gap;
    const end = toX + i * gap;
    const diagonal = Math.min(Math.abs(end - start), Math.abs(toY - fromY) - 1);
    const turn = Math.trunc(fromY + (toY - fromY - diagonal * down) / 2);
    const turned = turn + diagonal * down;
    drawWire(pen, [
      [start, fromY],
      [start, turn],
      [start + Math.sign(end - start) * diagonal, turned],
      [end, turned],
      [end, toY],
    ]);
    drawSolderPoint(pen, end, toY);
  }
}

function drawSolderPoint({ put }: Pen, x: number, y: number) {
  put(x - 1, y - 1, 3, 3, COPPER);
  put(x, y, 1, 1, GREEN_DARK);
}

function drawScrew({ put, disc }: Pen, x: number, y: number) {
  disc(x, y, 4, '#7c88a4');
  disc(x, y, 3, '#d4dcea');
  put(x - 2, y, 5, 1, '#5c6784');
  put(x, y - 2, 1, 5, '#5c6784');
}

function drawChip(
  { put, print }: Pen,
  chipX: number,
  chipY: number,
  w: number,
  h: number,
  { label, sidePins }: { label?: string; sidePins?: boolean } = {},
) {
  const x = Math.round(chipX);
  const y = Math.round(chipY);
  if (sidePins) for (let i = 2; i < h - 2; i += 3) put(x - 2, y + i, w + 4, 1, PIN);
  else for (let i = 2; i < w - 2; i += 3) put(x + i, y - 2, 1, h + 4, PIN);
  put(x, y, w, h, BLACK);
  put(x, y, w, 1, BLACK_LIGHT);
  put(x, y, 1, h, BLACK_LIGHT);
  put(x + 2, y + h - 4, 2, 2, '#67638a');
  if (label) print(label, x + (w - textWidth(label)) / 2, y + (h - 7) / 2);
}

function drawResistor({ put }: Pen, x: number, y: number, color = '#d9a25c') {
  put(x, y, 6, 3, '#e6ecf5');
  put(x + 1, y, 4, 3, color);
}

function drawCapacitor({ put, disc }: Pen, x: number, y: number, radius = 4) {
  disc(x, y, radius, '#27336b');
  disc(x, y, radius - 1, '#c3cde0');
  put(x - radius + 1, y - 1, 2, 3, '#27336b');
  put(x, y - 2, 1, 5, '#8b97b3');
}

function drawQuartz({ put }: Pen, x: number, y: number) {
  put(x + 1, y, 12, 6, '#8290ac');
  put(x, y + 1, 14, 4, '#8290ac');
  put(x + 1, y + 1, 12, 4, '#dfe6f1');
  put(x + 2, y + 1, 9, 1, '#fff');
}

function drawSpeaker({ disc }: Pen, x: number, y: number, radius: number) {
  disc(x, y, radius, '#4b5470');
  disc(x, y, radius - 1, '#a7b2c8');
  disc(x, y, radius - 3, '#2b2a3d');
  disc(x, y, Math.max(2, Math.floor(radius * 0.55)), '#3f3d57');
  disc(x, y, Math.max(1, Math.floor(radius * 0.3)), '#7b7896');
}

function drawBattery({ put, print }: Pen, x: number, y: number, w: number, h: number) {
  const label = y + (h - 7) / 2;
  put(x + w, y + h / 2 - 2, 2, 4, PIN);
  put(x, y, w, h, BLACK);
  put(x, y, w, 2, BLACK_LIGHT);
  put(x + w * 0.68, y, w * 0.32, h, '#e08a2c');
  put(x + w * 0.68, y, w * 0.32, 2, '#ffc27a');
  print('-', x + 4, label);
  print('+', x + w - 9, label, BLACK);
}

function drawButtonContact({ put, disc }: Pen, x: number, y: number) {
  disc(x, y, 7, COPPER);
  for (let i = -5; i <= 5; i += 2) put(x - 6, y + i, 13, 1, GREEN_DARK);
  put(x, y - 7, 1, 15, GREEN_DARK);
}

function boxOf(selector: string) {
  const box = (document.querySelector(selector) as Element).getBoundingClientRect();
  const toBoard = (px: number) => Math.round(px / PIXEL);
  return {
    left: toBoard(box.left),
    top: toBoard(box.top),
    right: toBoard(box.right),
    bottom: toBoard(box.bottom),
    x: toBoard((box.left + box.right) / 2),
    y: toBoard((box.top + box.bottom) / 2),
  };
}

function planBoard(w: number, h: number, wide: boolean) {
  const glass = boxOf('.glass');
  const pad = boxOf('#pad');
  const buttons = boxOf('.ab');
  const bar = boxOf('.bar');
  const upper = wide
    ? { left: 0, right: glass.left, top: 4, bottom: pad.top }
    : { left: 0, right: w, top: glass.bottom + 2, bottom: Math.min(pad.top, buttons.top) };
  const lower = wide
    ? { left: glass.right, right: w, top: 4, bottom: buttons.top }
    : { left: 0, right: w, top: Math.max(pad.bottom, buttons.bottom), bottom: bar.top };
  const chipW = Math.min(44, upper.right - upper.left - 22);
  const chipH = Math.max(14, Math.min(22, upper.bottom - upper.top - 10));
  const chip = {
    w: chipW,
    h: chipH,
    x: wide ? mid(upper.left, upper.right - chipW) : Math.floor(w / 2 - chipW / 2 - 8),
    y: wide
      ? Math.max(8, Math.floor((upper.top + upper.bottom) / 2 - chipH))
      : upper.top + Math.max(3, mid(0, upper.bottom - upper.top - chipH)),
  };
  return { w, h, glass, pad, buttons, upper, lower, chip };
}

function drawBase({ put }: Pen, { w, h }: Plan) {
  put(0, 0, w, h, '#9fadc6');
  put(MARGIN, 0, w - MARGIN * 2, h - MARGIN, GREEN_DARK);
  put(MARGIN + 1, 0, w - MARGIN * 2 - 2, h - MARGIN - 1, GREEN);
  for (let x = MARGIN + 5; x < w - MARGIN - 3; x += 9)
    for (let y = 5; y < h - MARGIN - 3; y += 9) put(x, y, 1, 1, GREEN_LIGHT);
}

function drawWideWiring(pen: Pen, { w, h, pad, lower, chip }: Plan) {
  drawWires(pen, 7, 3, [chip.x + 4, chip.y + chip.h], [pad.x - 8, pad.bottom + 3]);
  drawWires(pen, 5, 3, [lower.left + 8, 6], [lower.left + 8, h - 12]);
  drawWires(pen, 3, 3, [6, 8], [6, h - 12]);
  drawWires(pen, 4, 3, [w - 18, 6], [w - 18, h - 10]);
}

function drawTallWiring(pen: Pen, { w, h, pad, buttons, chip }: Plan) {
  const chipBottom = chip.y + chip.h;
  drawWires(pen, 7, 3, [chip.x + 4, chipBottom], [pad.x - 8, pad.bottom + 3]);
  drawWires(pen, 7, 3, [chip.x + chip.w - 20, chipBottom], [buttons.x - 10, buttons.bottom + 3]);
  drawWires(pen, 3, 3, [pad.right - 2, pad.y - 12], [w / 2, h - 14]);
  drawWires(pen, 2, 3, [8, pad.top - 6], [8, h - 12]);
  drawWires(pen, 2, 3, [w - 12, buttons.top - 10], [w - 12, h - 12]);
  for (let i = 0; i < 4; i++) {
    const y = chip.y + 4 + i * 3;
    drawWire(pen, [
      [chip.x - 3, y],
      [16 - i, y],
    ]);
    drawWire(pen, [
      [chip.x + chip.w + 3, y],
      [w - 12, y],
    ]);
  }
}

function drawRibbonCable({ put }: Pen, { glass, chip }: Plan) {
  const top = glass.bottom - 4;
  const length = chip.y - glass.bottom + 3;
  put(chip.x + 6, top, chip.w - 12, length, '#d98a34');
  for (let x = chip.x + 8; x < chip.x + chip.w - 7; x += 3) put(x, top, 1, length, '#8f5518');
  put(chip.x + 4, chip.y - 4, chip.w - 8, 2, '#efe6d2');
}

function drawProcessor(pen: Pen, { chip }: Plan) {
  drawChip(pen, chip.x, chip.y, chip.w, chip.h, { label: chip.w > 36 ? CHIP_NAME : 'T-8' });
}

function drawPadContacts(pen: Pen, { pad }: Plan) {
  drawButtonContact(pen, pad.x, pad.top + 6);
  drawButtonContact(pen, pad.x, pad.bottom - 6);
  drawButtonContact(pen, pad.left + 6, pad.y);
  drawButtonContact(pen, pad.right - 6, pad.y);
}

function drawWideParts(pen: Pen, { w, h, buttons, upper, lower, chip }: Plan) {
  const belowChip = chip.y + chip.h;
  const space = lower.bottom - lower.top;
  const radius = Math.floor(Math.max(8, Math.min(20, (lower.right - lower.left) / 2 - 8, space / 3)));
  const speakerX = mid(lower.left, lower.right);
  drawQuartz(pen, upper.left + 8, belowChip + 8);
  drawResistor(pen, chip.x + chip.w - 6, belowChip + 9);
  drawResistor(pen, chip.x + chip.w - 6, belowChip + 15, PURPLE);
  drawSpeaker(pen, speakerX, lower.top + radius + 5, radius);
  if (space > radius * 2 + 30)
    drawChip(pen, speakerX - 17, lower.top + radius * 2 + 14, 34, 12, { label: 'RAM' });
  drawCapacitor(pen, w - 11, buttons.bottom + 7);
  drawCapacitor(pen, w - 21, buttons.bottom + 7, 3);
  drawResistor(pen, lower.left + 9, buttons.bottom + 5);
  drawResistor(pen, lower.left + 9, buttons.bottom + 11, PURPLE);
  drawScrew(pen, 8, 7);
  drawScrew(pen, w - 9, 7);
  drawLowerScrews(pen, w, h);
}

function drawTallParts(pen: Pen, { w, h, pad, buttons, lower, chip }: Plan) {
  const space = lower.bottom - lower.top;
  const radius = Math.floor(Math.max(7, Math.min(15, space / 2 - 2)));
  const middle = Math.floor(lower.top + space / 2);
  const batteryH = Math.min(16, space - 8);
  drawQuartz(pen, 9, chip.y + 1);
  drawResistor(pen, 10, chip.y + 12);
  drawResistor(pen, 18, chip.y + 12, PURPLE);
  drawResistor(pen, 10, chip.y + 18, '#c95f5f');
  if (w - chip.x - chip.w > 34)
    drawChip(pen, chip.x + chip.w + 10, chip.y + 2, 20, chip.h - 4, { label: 'RAM', sidePins: true });
  drawCapacitor(pen, w - 11, chip.y - 1);
  drawCapacitor(pen, w - 11, chip.y + chip.h);
  drawChip(pen, w / 2 - 6, buttons.bottom - 13, 12, 9);
  drawResistor(pen, w / 2 - 3, pad.top + 4);
  drawResistor(pen, w / 2 - 3, pad.top + 10, PURPLE);
  drawSpeaker(pen, w - radius - 9, middle, radius);
  if (space > 15) drawBattery(pen, 12, Math.floor(middle - batteryH / 2), Math.floor(w * 0.46), batteryH);
  drawScrew(pen, 8, pad.top - 1);
  drawScrew(pen, w - 9, buttons.bottom + 1);
  drawLowerScrews(pen, w, h);
}

function drawLowerScrews(pen: Pen, w: number, h: number) {
  drawScrew(pen, 8, h - 9);
  drawScrew(pen, w - 9, h - 9);
}

function drawPlasticCover({ put }: Pen, { w, h }: Plan) {
  put(0, 0, w, h, 'rgba(214,226,244,.2)');
  for (let y = 0; y < h; y++) {
    const x = w * 0.9 - y * 0.6;
    put(x, y, 9, 1, WHITE_GLARE);
    put(x + 13, y, 3, 1, WHITE_GLARE);
  }
  put(0, 0, 2, h, 'rgba(255,255,255,.6)');
  put(w - 2, 0, 2, h, 'rgba(80,96,130,.45)');
  put(0, h - 2, w, 2, 'rgba(80,96,130,.45)');
}

export function paintBoard(canvas: HTMLCanvasElement) {
  const w = Math.ceil(innerWidth / PIXEL);
  const h = Math.ceil(innerHeight / PIXEL);
  Object.assign(canvas, { width: w, height: h });
  Object.assign(canvas.style, { width: `${w * PIXEL}px`, height: `${h * PIXEL}px` });
  const pen = penFor(canvas.getContext('2d') as CanvasRenderingContext2D);
  const wide = innerWidth > innerHeight;
  const plan = planBoard(w, h, wide);
  drawBase(pen, plan);
  if (wide) drawWideWiring(pen, plan);
  else {
    drawTallWiring(pen, plan);
    drawRibbonCable(pen, plan);
  }
  drawProcessor(pen, plan);
  drawPadContacts(pen, plan);
  if (wide) drawWideParts(pen, plan);
  else drawTallParts(pen, plan);
  drawPlasticCover(pen, plan);
}
