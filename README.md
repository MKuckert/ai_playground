# AI playground

Small games and experiments, built together with AI.

**Website:** https://mkuckert.github.io/ai_playground/

| Project | |
|---|---|
| [Tidebell](tidebell/) | A pixel-art island adventure for phones. [Play it](https://mkuckert.github.io/ai_playground/tidebell/) |

## Add a project

1. Create a folder in the root. Its name becomes the web address.
2. Put an `index.html` in it. Use relative paths (`js/app.js`, not `/js/app.js`), since the site lives under `/ai_playground/`.
3. Add a `project.json`:

   ```json
   {
     "title": "My project",
     "description": "One or two sentences for the landing page.",
     "action": "Open it",
     "cover": "cover.png",
     "background": "#ffd02e",
     "text": "#1b1233"
   }
   ```

   Only `title` and `description` are required. `order` (a number) changes the position on the landing page, and `site` publishes a subfolder in place of the whole project folder.
4. Optional: add tests as `test/*.js`. Each one is a script that exits with 0 when it passes.
5. Add a row to the table above.

Push to `main`. GitHub Actions runs all tests, builds the landing page and publishes the site. Pull requests are tested but not published.

Everything in a project folder is published except `test/`, `README.md`, `project.json`, `node_modules/` and hidden files.

## Work on it locally

Needs Node 22 or newer.

```sh
npm install
npx playwright install chromium   # once, for the tests
npm test
npm start                         # builds and serves the site at http://localhost:8080
```
