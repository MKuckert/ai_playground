# Clay Critters

A sliding merge puzzle for phone and desktop. Plain HTML in one file, with all creatures drawn as inline SVG: no build step, no dependencies. Open `index.html`.

- **Move:** swipe, or use the arrow keys or WASD. Two matching critters fuse into the next one.
- **Goal:** reach Old Cinder at 1024. You can keep playing after that.
- **Fire:** 15 merges fill the meter. A full fire clears one critter of your choice.
- **Undo:** up to 20 moves.

Progress is saved in localStorage under `clay-critters`, the best score under `clay-critters-best`.

- `test/rules.js`: checks merging, undo, fire, winning, losing and swiping (run `npm test` in the repository root)
- `fonts/`: Chango and Nunito, each under the SIL Open Font License
