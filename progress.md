# Progress

Notes from one session to the next. Each session starts with no memory, so anything the next one needs goes here. Keep it short: replace stale notes instead of piling up.

## Now

- `npm run build` and `npm test` pass. Tests live in `tests/*.test.js`.
- Water data tests are written and pass (`tests/water-data.test.js`); the task is blocked only on checking two numbers.
- Price tests are in `tests/prices.test.js`; it reads the expected prices from the "Prices:" line in `AGENTS.md`.
- `sendPlan` tests are in `tests/plan-delivery.test.js`; they replace `fetch` with a fake, so nothing reaches FormSubmit.
- Loop sessions can't run shell commands with quotes inside braces (e.g. `node -e`) or some chains such as `sed ...; grep ...`; read and edit files with the file tools.
- The site's `.js` files import cleanly in Node, so tests can import them directly without a browser.
- Link tests are in `tests/links.test.js`; they read the page list from `PAGES` in `vite.config.js`.
- `robots.txt` and `sitemap.xml` are in `public/` (Vite copies it to the root of `dist`). A new page needs a sitemap entry; `tests/sitemap.test.js` fails without one.
- No `- [ ]` tasks are left in `roadmap.md`. The water data task is still blocked.

## Log

Newest first: date, task, what changed, how it was checked.

- 2026-12-25, robots and sitemap: added `public/robots.txt`, `public/sitemap.xml` (the three canonical addresses) and `tests/sitemap.test.js`. No page changed. Checked: `npm run build` passes, both files are in `dist` and match `public/`, `npm test` 70/70.
- 2026-12-25, link tests: added `tests/links.test.js`, which checks links, files and `#section` targets in the three pages, the root scripts and `styles.css`. Outside links are not checked. No broken links found; no site code changed. Checked: `npm test` 68/68 (includes sample broken links the check must catch), `npm run build` passes.
- 2026-12-25, `sendPlan` tests: added `tests/plan-delivery.test.js` with a fake `fetch`, covering success, an unactivated form, server errors (JSON and HTML bodies), a network failure and the request sent. No site code changed. Checked: `npm test` 65/65, `npm run build` passes.
- 2026-12-25, price tests: added `tests/prices.test.js` covering `water-data.js`, the structured data, system columns, specs and FAQ in `index.html`, and the system cards and dock price in `order/index.html`. All prices already agreed; no site code changed. Checked: `npm test` 58/58, `npm run build` passes. No price was deliberately altered to watch a test fail.

- 2026-12-25, water data tests (blocked): added `tests/water-data.test.js`. All three "Done when" checks pass, plus the same count check for `utilities`. No data changed. Checked: `npm test` 50/50, `npm run build` passes.
- 2026-12-25, address suggestion tests: added `tests/address-suggest.test.js` for `rankPlaces` with made-up map results. No site code changed. Checked: `npm test` 46/46, `npm run build` passes.
- 2026-12-25, address lookup tests: added `tests/configurator.test.js` for `resolvePlace`, `hasStreet` and `completeAddress`. Fixed two bugs it found in `configurator.js`: out-of-state addresses such as "Salem, MA 01970" were accepted as Connecticut towns, and "24 Main St Hartford CT" (no commas) got a second town appended. Checked: `npm test` 36/36, `npm run build` passes. Not checked in a browser.
- 2026-12-25, `npm test` setup: added the `test` script (`node --test`, no new packages) and `tests/recommend.test.js`, which covers all 16 source/sign combinations of `recommend` and `reasonFor` and all 9 pairs of `differenceFrom`. Checked: `npm test` 27/27, `npm run build` passes.

## Blocked

- Water data tests: the tests are done, but some numbers in `water-data.js` need checking against their EWG pages. No web access here, so nothing was changed.
  - Check first: `eastLyme` and `newLondon` have identical PFOA (1.91 ppt) and PFOS (1.76 ppt). It could be real (shared water) or one page's numbers copied onto the other. Pages: https://www.ewg.org/tapwater/system.php?pws=CT0450011 and https://www.ewg.org/tapwater/system.php?pws=CT0950011
  - Worth a look: `mdc` and `middletown` show HAA9 (31.3, 30.7 ppb) below HAA5 (33.1, 32.9 ppb), although HAA9 includes HAA5. This can happen if EWG averaged different years.
  - If they match the pages, change this task to `- [x]`. If not, give a session the right numbers.

## Ideas for Silas

- Address suggestions can list one house twice, with and without its ZIP, if the map returns both. Should the one without a ZIP be dropped?
- "5 Washington St" typed with no town resolves as the town of Washington, so the first order screen accepts it. Should a street with no town or ZIP be asked for one instead?
- Out-of-state text is only caught when it ends in a non-06 ZIP or a comma and a state. "Chester NY" with neither still reads as Chester, CT.
