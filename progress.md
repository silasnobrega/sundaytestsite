# Progress

Notes from one session to the next. Each session starts with no memory, so anything the next one needs goes here. Keep it short: replace stale notes instead of piling up.

## Now

- `npm run build` and `npm test` pass. Tests live in `tests/*.test.js`.
- Loop sessions can't run shell commands with quotes inside braces (e.g. `node -e`); edit files with the file tools.
- The site's `.js` files import cleanly in Node, so tests can import them directly without a browser.

## Log

Newest first: date, task, what changed, how it was checked.

- 2026-12-25, address suggestion tests: added `tests/address-suggest.test.js` for `rankPlaces` with made-up map results. No site code changed. Checked: `npm test` 46/46, `npm run build` passes.
- 2026-12-25, address lookup tests: added `tests/configurator.test.js` for `resolvePlace`, `hasStreet` and `completeAddress`. Fixed two bugs it found in `configurator.js`: out-of-state addresses such as "Salem, MA 01970" were accepted as Connecticut towns, and "24 Main St Hartford CT" (no commas) got a second town appended. Checked: `npm test` 36/36, `npm run build` passes. Not checked in a browser.
- 2026-12-25, `npm test` setup: added the `test` script (`node --test`, no new packages) and `tests/recommend.test.js`, which covers all 16 source/sign combinations of `recommend` and `reasonFor` and all 9 pairs of `differenceFrom`. Checked: `npm test` 27/27, `npm run build` passes.

## Blocked

## Ideas for Silas

- Address suggestions can list one house twice, with and without its ZIP, if the map returns both. Should the one without a ZIP be dropped?
- "5 Washington St" typed with no town resolves as the town of Washington, so the first order screen accepts it. Should a street with no town or ZIP be asked for one instead?
- Out-of-state text is only caught when it ends in a non-06 ZIP or a comma and a state. "Chester NY" with neither still reads as Chester, CT.
