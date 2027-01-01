# Pug Pile

A falling-pug puzzle game for phones. It installs as an app and works offline.
Plain HTML, CSS and JavaScript modules: no build step, no dependencies.

**[Play it](https://mkuckert.github.io/ai_playground/pug-pile/)**

It needs a web server, so run `npm start` in the repository root rather than opening `index.html` directly.

To install it, open the link above on a phone:

- Android: tap **Install** on the start screen.
- iPhone/iPad: Share, then Add to Home Screen.

## Rules

- Fill a row and every pug touching it goes home, whole. Whatever is left falls as whole pugs, and a new full row makes a chain.
- When the doorbell count reaches zero, a gappy row of visitors pushes in from below.
- 18 pugs sent home charge the zoomies, which clear the bottom two rows.

| | Touch | Keyboard |
|---|---|---|
| Move | swipe sideways | Left / Right |
| Turn | tap | Up or X, Z for the other way |
| Lower | drag down | Down |
| Drop | flick down | Space |
| Zoomies | tennis ball | C |
| Pause | pause button | P or Esc |

## Files

- `js/engine.js` rules and tuning values, no DOM
- `js/art.js` pugs, bed and room, all drawn in code
- `js/audio.js` synthesised effects and music
- `js/main.js` input, animation, screens, saving
- `sw.js` offline cache, for this folder only
- `test/rules.mjs` checks the rules and that `sw.js` lists every file
- `test/play.mjs` plays in a browser from the real subpath, then reloads offline

Progress is saved in localStorage under keys starting with `pug-pile.`.

**With every change, raise `VERSION` in `sw.js`**, or returning players keep the old files.

Fonts: Lilita One and Nunito, under the SIL Open Font License (see `fonts/`).
