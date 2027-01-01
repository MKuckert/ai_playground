# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Each entry starts with the project it belongs to.

## [Unreleased]

### Added

- Repository: [PUBLIC_TEMPLATE](https://github.com/MKuckert/PUBLIC_TEMPLATE) with agent rules, skills, git hooks and CI checks.
- Repository: `versioned` in `project.json` publishes files under names that change with their content.

### Changed

- Tidebell: the source is split into JavaScript modules, so it needs a web server (`npm start`) instead of opening `index.html` directly.
