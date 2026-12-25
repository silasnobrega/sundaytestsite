import { test } from "node:test";
import assert from "node:assert/strict";
import { SUNDAY_WATER } from "../water-data.js";
import { CT_ZIPS } from "../ewg-data.js";

const { reports, utilities, towns } = SUNDAY_WATER;

test("every town's report and utilities exist", () => {
  for (const [name, town] of Object.entries(towns)) {
    if (town.report !== undefined) assert.ok(Object.hasOwn(reports, town.report), name + ": no report " + town.report);
    if (town.utilities !== undefined) {
      assert.ok(town.utilities.length > 0, name + ": empty utilities list");
      for (const key of town.utilities) assert.ok(Object.hasOwn(utilities, key), name + ": no utility " + key);
    }
  }
});

test("every ZIP points to a real town", () => {
  const zips = Object.entries(CT_ZIPS);
  assert.ok(zips.length > 0);
  for (const [zip, town] of zips) {
    assert.match(zip, /^06\d{3}$/, town + ": bad ZIP " + JSON.stringify(zip));
    assert.ok(Object.hasOwn(towns, town), zip + ": no town " + town);
  }
});

function checkCounts(label, { above, tested }) {
  assert.ok(Number.isInteger(above) && Number.isInteger(tested), label + ": counts must be whole numbers");
  assert.ok(above >= 0 && above <= tested, label + ": " + above + " above guidelines of " + tested + " tested");
}

test("no report has more contaminants above guidelines than it tested", () => {
  for (const [key, report] of Object.entries(reports)) {
    // A utility's own report lists measured levels only, with no counts.
    if (report.ownReport) assert.deepEqual([report.above, report.tested], [undefined, undefined], key);
    else checkCounts(key, report);
  }
});

test("no utility has more contaminants above guidelines than it tested", () => {
  for (const [key, utility] of Object.entries(utilities)) {
    // Utilities with no EWG page link to their own report and show no score.
    if (utility.url) assert.deepEqual([utility.above, utility.tested], [undefined, undefined], key);
    else checkCounts(key, utility);
  }
});
