# Changeling character sheets

Character sheets and a dice roller that know the rules of *Changeling: The Lost*, first edition. A fan-made helper for a home game. It isn't connected to the game's publisher and doesn't replace the book.

- **Play**: Health, Willpower, Glamour, Clarity and your own trackers. Defense, Speed and the rest are worked out, and a tap shows the sum. Saved rolls, weapons, vehicles, the gifts of a seeming or kith, and modes such as armor or a car that change several numbers at once.
- **Traits**: tap Attributes and Skills to build a dice pool. Untrained penalties, wounds, 9-again and 8-again, Merits, blessings and curses are applied for you and can be switched off.
- **Magic**: Contracts with their cost, dice and catch, courts and Mantle, harvesting, tokens, and a pledge maker that keeps the balance.
- **Story**: Experience and what it can buy, belongings, notes.
- **Rules**: short reference texts with one search over all of it.
- **Characters**: as many as you like, made step by step, copied as text to keep or send.

The reference texts are short summaries in new words. They were checked against fan references, not the book. Where those disagree the app says "Check the book".

## Running it

It is a plain static site without a build step. Serve the folder with any static server, for example `npx http-server`. Characters stay in the browser that made them. Published as a Claude artifact, the same files keep the characters in the artifact's database, so they follow you between devices.

## The code

`index.html` loads the scripts in order. `js/data/` holds the reference data, `js/rules.js` the rules as plain functions, `js/store.js` saving, undo and syncing, `js/hedge.js` the picture at the top, `js/ui.js` the shared controls, and `js/views/` one file per page.

Tests: run `node --test` in this folder.

Fonts are under the SIL Open Font License (`fonts/OFL.txt`), the library's licenses are in `vendor/LICENSES.txt`.
