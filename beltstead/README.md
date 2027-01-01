# Beltstead

A small factory game for phones: mine ore, smelt plates, assemble circuits. Belts are drawn by finger on an isometric grid. Plain HTML and canvas in one file, with all art drawn by code: no build step, no dependencies. Open `index.html`.

- **Draw:** drag with one finger. Dragging out of the middle of a belt makes a splitter, straight across one makes a bridge.
- **Move the map:** pan and zoom with two fingers. With a mouse, right-drag and use the wheel.
- **Redirect:** the same drag moves the flow instead of sharing it.

There are four goals. The last one, 60 circuits per minute, needs at least three assemblers.

Progress is saved in localStorage under `beltstead.v1`. `window.__bb` exposes the game state for the test.

- `test/playthrough.js`: finishes all four goals with simulated touch (run `npm test` in the repository root)
