# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Each entry starts with the project it belongs to.

## [Unreleased]

### Added

- Repository: `hidden` in `project.json` publishes a project without listing it on the landing page.
- The Long Ebb 0.1: the unfinished successor of Tidebell, with a bigger screen, scrolling rooms and its first maps. Not listed on the landing page.
- The Long Ebb: the Gnawer at the bottom of the Sluiceworks, fought with the belts over two floors. Ma comes home, reforges the sword, whose spin now sends shots back, and opens her smithy.
- The Long Ebb: the Sluiceworks, the first dungeon. Something bites one arm off the direction pad, and conveyor belts make up for it.
- The Long Ebb: the town of Hush with its people and houses, and the Listeners, blind foes that run to every noise.
- The Long Ebb: the opening can be played, from a new intro over the island to the causeway and into Hush. A new game can carry over a Tidebell save.
- Repository: [PUBLIC_TEMPLATE](https://github.com/MKuckert/PUBLIC_TEMPLATE) with agent rules, skills, git hooks and CI checks.
- Repository: a project with a `tsconfig.json` is compiled from TypeScript by the build and checked by `make check`. Needs Node 22.18.
- Repository: `versioned` in `project.json` publishes files under names that change with their content.
- Tidebell 0.8: a new game opens with a short intro: how the island lost its bell. Any button skips it.

### Changed

- Tidebell 0.6: the last boss is slower, shows when it is about to shoot, and can only be stunned again some seconds after it recovered.
- Tidebell 0.6: three hearts to find instead of five, six in total. Two chests hold shells instead. Hearts already found stay.
- Tidebell 0.7: the source is split into TypeScript modules, so it needs a build and a web server (`npm start`) instead of opening `index.html` directly.
- Tidebell 0.7: save files are upgraded step by step between versions. A save the game cannot read, such as one from a newer version, is backed up in the browser before its slot can be written over. Without room for the backup, the slot stays locked.

### Fixed

- Tidebell 0.8.1: in portrait the corners of the game screen no longer stick out over the rounded corners of the handheld's glass.
