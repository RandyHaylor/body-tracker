# Only as an installed app

In a browser tab there is only a page that says how to install the app (user, 2026-12-31): on iPhones and iPads from any browser there, everywhere else with Chrome.

- **Start:** `index.html` loads `startAppOrInstallPage.js`, and that loads the app only where it is installed. On localhost, while developing, it always loads the app.
- **Texts and steps:** `installPageTexts.js`. Which steps someone gets: `findInstallGuide.js`.
- **Old browsers must be able to read** `startAppOrInstallPage.js` and everything it imports, to tell people that their browser is too old. So these files import no JSON and use no recent syntax. Everything else is loaded later, with `import()`. A test checks it.
