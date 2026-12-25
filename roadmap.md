# Roadmap

What to build, in order. `loop/run.mjs` works down this list, one task per fresh Claude session.

- `- [ ]` to do, `- [x]` done, `- [!]` blocked and needs Silas (the reason is in `progress.md`).
- Keep each task small enough for one sitting, and say how to tell it is done.
- Only Silas adds or rewords tasks. Sessions put their ideas in `progress.md`.
- Leave out anything that changes how a page looks. These sessions can't see the page, so they can't do the Tesla comparison in `AGENTS.md`. Do those in a normal session.

## Tasks

- [ ] Set up `npm test` with Node's built-in test runner (`node --test`, no new packages) and a `tests/` folder. Done when tests cover every city/well and sign combination in `recommend.js`, plus `differenceFrom`, and `npm test` passes.
- [ ] Test address lookup in `configurator.js`: `resolvePlace`, `hasStreet` and `completeAddress`. Done when tests cover towns inside street names ("5 Washington St, Hartford"), West Hartford vs Hartford, shared ZIPs, a town alone, a ZIP alone, and text that is not in Connecticut.
- [ ] Test address suggestions: `rankPlaces` in `address-suggest.js`, using made-up map results and no network. Done when tests cover typos, duplicates, out-of-state results, and keeping the house number the visitor typed.
- [ ] Test the water data in `water-data.js` and `ewg-data.js`. Done when tests prove every town's report and utilities exist, every ZIP points to a real town, and no report has more contaminants above guidelines than it tested. If a number looks wrong, block the task and report it. Never change water data without a source.
- [ ] Test that prices agree everywhere. Done when a test fails if `water-data.js`, `index.html` (including its structured data) or `order/index.html` differs from the prices in `AGENTS.md`.
- [ ] Test `sendPlan` in `plan-delivery.js` with a fake `fetch`. Done when tests cover success, an unactivated form (200 with success "false"), a server error and a network failure. The tests must never contact FormSubmit.
- [ ] Test internal links and files. Done when a test fails if any page links to a missing page, section or asset.
- [ ] Add `robots.txt` and `sitemap.xml` for the three pages, using each page's existing canonical address. Done when both files are in `dist` after `npm run build` and a test checks that the sitemap matches the canonical addresses.
