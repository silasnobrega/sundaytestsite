import { test } from "node:test";
import assert from "node:assert/strict";
import { rankPlaces } from "../address-suggest.js";

// Made-up map results, shaped like the `properties` of a Photon feature.
const house = (housenumber, street, city, extra = {}) =>
  ({ type: "house", state: "Connecticut", housenumber, street, city, ...extra });
const road = (name, city, extra = {}) => ({ type: "street", state: "Connecticut", name, city, ...extra });

const values = (places, text) => rankPlaces(places, text).map((item) => item.value);

test("a house is shown with its town and five-digit ZIP", () => {
  assert.deepEqual(rankPlaces([house("24", "Main Street", "Berlin", { postcode: "06037-1234" })], "24 Main St"), [
    { main: "24 Main Street", sub: "Berlin, CT 06037", value: "24 Main Street, Berlin, CT 06037" },
  ]);
});

test("typos still find the street", () => {
  const main = [house("24", "Main Street", "Berlin")];
  // Swapped, missing and wrong letters.
  for (const text of ["24 Mian Street", "24 Mainn St", "24 Maim St"]) {
    assert.deepEqual(values(main, text), ["24 Main Street, Berlin, CT"], text);
  }
  // Three letters are too few to guess from.
  assert.deepEqual(values(main, "24 Man St"), []);
  // A long word can be two letters off.
  assert.deepEqual(values([road("Farmington Avenue", "Hartford")], "farmingtin avneue"), [
    "Farmington Avenue, Hartford, CT",
  ]);
});

test("a place that shares no name with what was typed is left out", () => {
  const places = [road("Maple Street", "Berlin"), road("Main Street", "Berlin")];
  assert.deepEqual(values(places, "main st"), ["Main Street, Berlin, CT"]);
  // "Street" alone is too common to count as a match.
  assert.deepEqual(values([road("Elm Street", "Berlin")], "main street"), []);
});

test("duplicates are listed once", () => {
  const twice = house("24", "Main Street", "Berlin", { postcode: "06037" });
  assert.deepEqual(values([twice, { ...twice, postcode: "06037-0001" }], "24 Main"), [
    "24 Main Street, Berlin, CT 06037",
  ]);
  // The map returns a long street in pieces, each with its own ZIP.
  const pieces = ["06105", "06106"].map((postcode) => road("Farmington Avenue", "Hartford", { postcode }));
  assert.deepEqual(values(pieces, "24 Farmington"), ["24 Farmington Avenue, Hartford, CT"]);
});

test("the same street in two towns is not a duplicate", () => {
  const places = [road("Main Street", "Berlin"), road("Main Street", "Hartford")];
  assert.deepEqual(values(places, "main st"), ["Main Street, Berlin, CT", "Main Street, Hartford, CT"]);
});

test("out-of-state results are left out", () => {
  const places = [
    house("24", "Main Street", "Salem", { state: "Massachusetts" }),
    road("Main Street", "Chester", { state: "New York" }),
    road("Main Street", "Berlin", { state: undefined }),
    road("Main Street", "Hartford"),
  ];
  assert.deepEqual(values(places, "main st"), ["Main Street, Hartford, CT"]);
  assert.deepEqual(values(places.slice(0, 3), "main st"), []);
});

test("the house number the visitor typed is kept when the map only knows the street", () => {
  const street = [road("Main Street", "Berlin", { postcode: "06037" })];
  // No ZIP, since a long street can cross several.
  assert.deepEqual(rankPlaces(street, "24 Main St"), [
    { main: "24 Main Street", sub: "Berlin, CT", value: "24 Main Street, Berlin, CT" },
  ]);
  assert.deepEqual(values(street, "  24B main st, berlin"), ["24B Main Street, Berlin, CT"]);
  assert.deepEqual(values(street, "Main St"), ["Main Street, Berlin, CT 06037"]);
});

test("the exact house comes first", () => {
  const places = [house("240", "Main Street", "Berlin"), house("24", "Main Street", "Berlin")];
  assert.deepEqual(values(places, "24 Main St"), [
    "24 Main Street, Berlin, CT",
    "240 Main Street, Berlin, CT",
  ]);
});

test("the town the visitor typed comes first", () => {
  const places = [road("Main Street", "Hartford"), road("Main Street", "Berlin")];
  assert.deepEqual(values(places, "main st berlin"), ["Main Street, Berlin, CT", "Main Street, Hartford, CT"]);
});

test("a result without a town or a usable address is left out", () => {
  assert.deepEqual(values([road("Main Street")], "main st"), []);
  // A shop or park on the street is not an address.
  const shop = { type: "house", state: "Connecticut", name: "Main Street Market", city: "Berlin" };
  assert.deepEqual(values([shop], "main st"), []);
  const district = { type: "locality", state: "Connecticut", name: "Main Street Historic District", city: "Berlin" };
  assert.deepEqual(values([district], "main st"), []);
});
