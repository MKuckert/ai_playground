import { ARMS, firstArm, secondArm } from './arms.ts';
import { armIsBack } from './spit.ts';
import { game } from './state.ts';

// The pad on the case once something has had a bite of it. Drawn for the left arm in a box
// of 100 x 100, and turned for the others.
const BITE_EDGE = 'L37 41Q43 39 44 45Q50 48 45 52Q47 58 39 58Q40 63 34 62';
const BITTEN_CENTER = 'M33 33H67V67H33V62Q40 63 39 58Q47 58 45 52Q50 48 44 45Q43 39 37 41L33 38Z';
const LOOSE_ARM = `M34 34V38${BITE_EDGE}V66H13Q7 66 7 60V40Q7 34 13 34Z`;
const ARM = '<rect x="7" y="34" width="32" height="32" rx="6"/>';
const CENTER = '<rect x="33" y="33" width="34" height="34"/>';
const HOLE =
  '<path class="hole" d="M13 34H52V66H13Q7 66 7 60V40Q7 34 13 34Z"/><path class="deep" d="M13 37H52V66H13Q9 66 9 61V42Q9 37 13 37Z"/><circle cx="21" cy="51" r="6.4" fill="#2f6b4a"/><circle cx="21" cy="51" r="3.7" fill="#f6cf86"/><path d="M42 46Q33 38 27 43T13 42M41 56Q33 65 26 59T14 61" fill="none" stroke="#ea4b35" stroke-width="1.7" stroke-linecap="round"/>';
const strip = (x: number, y: number, turn: number) =>
  `<g transform="rotate(${turn} ${x} ${y})"><rect x="${x - 9}" y="${y - 4}" width="18" height="8" fill="#f3ead2"/><path d="M${x - 8.5} ${y - 4}v8M${x + 8.5} ${y - 4}v8" stroke="#bfae82" stroke-dasharray="1.5 1.5"/></g>`;
const TAPE = `<path d="M34 38${BITE_EDGE}" fill="none" stroke="#f3ead2" stroke-width="1.5"/>${strip(34, 43, -14)}${strip(35, 58, 9)}`;
// Put back, but not quite straight.
const CROOKED = 'rotate(-6 36 50)';

const turn = (arm: number, shape: string) => `<g transform="rotate(${arm * 90} 50 50)">${shape}</g>`;

function padArms() {
  const { arms } = game.quest;
  const [first, next] = [firstArm(), secondArm()];
  if (game.mode === 'title' || !['bitten', 'second', 'taped'].includes(arms)) return null;
  if (arms === 'bitten' && armIsBack()) return { lost: null, taped: [first] };
  if (arms === 'bitten') return { lost: first, taped: [] as number[] };
  if (arms === 'second') return { lost: next, taped: [first] };
  return { lost: null, taped: [first, next] };
}

type PadArms = NonNullable<ReturnType<typeof padArms>>;

// returns: the arm that has just flown back onto the case.
function picture({ lost, taped }: PadArms, falls: boolean, returns: number | null) {
  const flying = (arm: number, shape: string) => (arm === returns ? `<g class="back">${shape}</g>` : shape);
  const shape = [0, 1, 2, 3]
    .filter(arm => arm !== lost)
    .map(arm => flying(arm, turn(arm, taped.includes(arm) ? `<g transform="${CROOKED}">${ARM}</g>` : ARM)))
    .join('')
    .concat(lost === null ? CENTER : turn(lost, `<path d="${BITTEN_CENTER}"/>`));
  const hole = lost === null ? '' : turn(lost, HOLE);
  const tape = taped.map(arm => flying(arm, turn(arm, `<g transform="${CROOKED}">${TAPE}</g>`))).join('');
  const loose = falls && lost !== null ? turn(lost, `<path class="lost" d="${LOOSE_ARM}"/>`) : '';
  return `${hole}<g class="side" transform="translate(0 2.9)">${shape}</g><g class="top">${shape}</g>${tape}${loose}`;
}

let painted = '';
let shown: PadArms | null = null;

// falls: the bitten arm drops off the case.
export function paintPad(falls = false) {
  const state = padArms();
  const key = JSON.stringify(state);
  if (key === painted) return;
  painted = key;
  const returns = shown && state?.taped.includes(shown.lost ?? -1) ? shown.lost : null;
  shown = state;
  const element = document.getElementById('pad') as HTMLElement;
  element.querySelector('svg')?.remove();
  element.classList.toggle('broken', !!state);
  for (const [i, arm] of ARMS.entries())
    element.querySelector(`[data-b=${arm}]`)?.classList.toggle('gone', state?.lost === i);
  if (state)
    element.insertAdjacentHTML(
      'afterbegin',
      `<svg viewBox="0 0 100 100" aria-hidden="true">${picture(state, falls, returns)}</svg>`,
    );
}
