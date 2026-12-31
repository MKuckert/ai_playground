# AI playground

A collection of independent small web projects, published together on GitHub Pages. `README.md` explains how to add one.

- Each root folder with a `project.json` is a project. Projects share no code, so each can be changed or deleted alone.
- Use relative URLs only: the site is served from `/ai_playground/<folder>/`.
- Bundle fonts and libraries in the project instead of loading them from other servers. Include their license, and list them as exceptions in `LICENSE` and the README.
- All projects share one web origin, so start every localStorage key with the project's name.
- Run `npm test` and `npm run build` before pushing. A push to `main` goes live.
