import { test } from "node:test";
import assert from "node:assert/strict";
import { completeAddress, hasStreet, resolvePlace } from "../configurator.js";

const place = (town, zip = null) => ({ town, zip, ok: Boolean(town || zip) });

function resolves(cases) {
  for (const [input, town = null, zip = null] of cases) {
    assert.deepEqual(resolvePlace(input), place(town, zip), JSON.stringify(input));
  }
}

test("a town inside a street name loses to the town that follows it", () => {
  resolves([
    ["5 Washington St, Hartford", "Hartford"],
    ["5 Washington St Hartford", "Hartford"],
    ["12 Berlin Turnpike, Newington, CT", "Newington"],
    ["40 Hartford Ave, New Britain, Connecticut", "New Britain"],
    ["7 Windsor Ave, East Windsor", "East Windsor"],
  ]);
});

test("West Hartford, East Hartford and New Hartford are not Hartford", () => {
  resolves([
    ["Hartford", "Hartford"],
    ["West Hartford", "West Hartford"],
    ["east hartford", "East Hartford"],
    ["24 Main Street, New Hartford, CT", "New Hartford"],
    ["24 Main Street, West Hartford, CT 06107", "West Hartford", "06107"],
  ]);
});

test("a stated town beats a ZIP shared with another town", () => {
  // 06355 is Mystic, which covers parts of Groton and Stonington.
  resolves([
    ["06355", "Groton", "06355"],
    ["24 Main Street, 06355", "Groton", "06355"],
    ["24 Main Street, Stonington, CT 06355", "Stonington", "06355"],
    ["24 Main Street, Stonington, Connecticut 06355-1234", "Stonington", "06355"],
  ]);
});

test("a town alone or a ZIP alone is enough", () => {
  resolves([
    ["Berlin", "Berlin"],
    ["  BERLIN, CT  ", "Berlin"],
    ["06037", "Berlin", "06037"],
    ["06037-1234", "Berlin", "06037"],
    // A Connecticut-shaped ZIP that no town has still gets through.
    ["06999", null, "06999"],
  ]);
});

test("text that is not in Connecticut is not accepted", () => {
  resolves([
    [""],
    [undefined],
    ["hello"],
    ["24 Main Street"],
    ["24 Main Street, Springfield, MA 01103"],
    ["90210"],
    // These towns exist in Connecticut too.
    ["24 Main Street, Salem, MA 01970"],
    ["24 Main Street, Chester, NY 10918"],
    ["24 Main Street, Berlin, NH"],
    ["24 Main Street, Windsor, Vermont"],
    ["24 Main Street Greenwich RI 02818"],
  ]);
});

test("Connecticut addresses that mention another state are still accepted", () => {
  resolves([
    ["24 New York Ave, Hartford", "Hartford"],
    ["24 Virginia Road, Berlin, CT", "Berlin"],
    ["12345 Main Street, Berlin", "Berlin"],
    ["24 Oak Ct, Berlin", "Berlin"],
    ["24 Main Street, Washington", "Washington"],
    ["24 Main Street, Berlin, CT 06037, USA", "Berlin", "06037"],
  ]);
});

test("hasStreet needs a house number and a street", () => {
  for (const input of [
    "24 Main Street, Berlin",
    "24 Main Street, Berlin, CT 06037",
    "24 Main Street",
    "24B Main St",
    "24 N Main St, Berlin",
    "5 Washington St, Hartford",
    "24 Berlin Turnpike, Berlin",
  ]) assert.equal(hasStreet(input), true, input);

  for (const input of [
    "",
    undefined,
    "Berlin",
    "Berlin, CT",
    "06037",
    "Berlin, CT 06037",
    "24 Berlin",
    "24 Berlin, CT 06037",
    "24, CT",
    "Main Street, Berlin",
  ]) assert.equal(hasStreet(input), false, String(input));
});

test("completeAddress adds the town already looked up", () => {
  assert.equal(completeAddress("24 Main St", "Berlin"), "24 Main St, Berlin, CT");
  assert.equal(completeAddress("  24 Main St, ", "Berlin"), "24 Main St, Berlin, CT");
  assert.equal(completeAddress("5 Washington St", "Hartford"), "5 Washington St, Hartford, CT");
});

test("completeAddress leaves text that already ends in a place", () => {
  for (const input of [
    "24 Main St, Hartford",
    "24 Main St, Hartford, CT",
    "24 Main St Hartford Connecticut",
    "24 Main St Hartford CT",
    "24 Main St 06103",
    "24 Main St, Salem, MA 01970",
  ]) assert.equal(completeAddress(input, "Berlin"), input, input);

  // "Ct" here means Court, so the town is still missing.
  assert.equal(completeAddress("5 Windsor Ct", "Berlin"), "5 Windsor Ct, Berlin, CT");
  assert.equal(completeAddress("24 Main St", null), "24 Main St");
  assert.equal(completeAddress("", "Berlin"), "");
});
