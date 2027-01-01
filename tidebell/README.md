# Tidebell

A top-down action adventure for phones, inspired by classic handheld adventures. Plain HTML, canvas and Web Audio: no build step, no dependencies. Open `index.html`.

- `js/art.js`: palettes, sprites (as text), bitmap font, tile painting
- `js/world.js`: maps, doors, creatures, chests, signs
- `js/lang.js`: languages. The English text in the code is the key, every other language is one dictionary
- `js/case.js`: colours of the housing, and the insides of the clear one
- `js/audio.js`: tunes and sound effects
- `js/game.js`: engine, rules, dialogue, drawing, input
- `test/playthrough.js`: a bot that finishes the whole quest with button presses (run `npm test` in the repository root)
- `test/edges.js`: crosses every screen edge both ways, at both tides, and after a reload
- `test/keys.js`: no order of opening doors may leave a dungeon door locked for good
- `test/lang.js`: every text is translated, drawable and fits; settings menu
- `test/buttons.js`: every item's button appears on the display, moves into the housing and works; the puffer dial
- `test/files.js`: save files and housing colours
- `fonts/`: Pixelify Sans, under the SIL Open Font License (`fonts/OFL.txt`)

The version is `VERSION` in `js/game.js` and is shown in the settings. Raise it with each release, together with the `?v=` of the script links in `index.html`.

## Tiles

Rooms are 8 rows of 10 characters.

| Outdoors | | Indoors | |
|---|---|---|---|
| `. , *` | grass, tuft, flowers | `#` `.` `n` | wall, floor, statue |
| `: s` | path, sand | `K` `Z` | locked door, boss door |
| `T P R Q` | tree, palm, cliff, stonework | `C` | shutter: opens on clearing the room, or on the plate if the room has one |
| `b X B` | bush, boulder, cracked cliff | `m _` | pushable block, plate |
| `D d` | cave door, house door | `X` | cracked wall |
| `S f` | sign, lamp | `E` | way out |

Everywhere: `W` deep water, `~` dry only at low tide, `=` log, walkable only at high tide, `O` pit.
