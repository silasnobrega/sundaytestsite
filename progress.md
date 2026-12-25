# Progress

Notes from one session to the next. Each session starts with no memory, so anything the next one needs goes here. Keep it short: replace stale notes instead of piling up.

## Now

- `npm run build` and `npm test` pass. Tests live in `tests/*.test.js`.
- Loop sessions can't run shell commands with quotes inside braces (e.g. `node -e`); edit files with the file tools.
- The site's `.js` files import cleanly in Node, so tests can import them directly without a browser.

## Log

Newest first: date, task, what changed, how it was checked.

- 2026-12-25, `npm test` setup: added the `test` script (`node --test`, no new packages) and `tests/recommend.test.js`, which covers all 16 source/sign combinations of `recommend` and `reasonFor` and all 9 pairs of `differenceFrom`. Checked: `npm test` 27/27, `npm run build` passes.

## Blocked

## Ideas for Silas
