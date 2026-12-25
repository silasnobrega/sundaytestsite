import { test } from "node:test";
import assert from "node:assert/strict";
import { SIGNS, differenceFrom, reasonFor, recommend } from "../recommend.js";

const WELL = "No utility treats a private well for you, so Whole Home covers the most: sediment, taste, smell and hardness.";
const CITY = "City water is usually treated with chlorine. The carbon tank targets chlorine, taste and smell at every tap.";
const STAINS = "Rusty stains can mean iron or sediment. The sediment filter targets dirt, sand and rust, and our sink test checks your iron.";
const SCALE = "White scale and spots usually mean hard water. The softener targets the minerals that cause them.";
const TASTE = "The carbon tank targets taste and smell at every tap.";

// Every water source with every set of signs: [source, signs, system, reasons].
const CASES = [
  ["city", [], "carbon", [CITY]],
  ["city", ["scale"], "softener", [SCALE]],
  ["city", ["taste"], "carbon", [CITY]],
  ["city", ["stains"], "whole", [STAINS]],
  ["city", ["scale", "taste"], "whole", [SCALE, TASTE]],
  ["city", ["scale", "stains"], "whole", [STAINS, SCALE]],
  ["city", ["taste", "stains"], "whole", [STAINS, TASTE]],
  ["city", ["scale", "taste", "stains"], "whole", [STAINS, SCALE, TASTE]],
  ["well", [], "whole", [WELL]],
  ["well", ["scale"], "whole", [WELL, SCALE]],
  ["well", ["taste"], "whole", [WELL]],
  ["well", ["stains"], "whole", [WELL, STAINS]],
  ["well", ["scale", "taste"], "whole", [WELL, SCALE]],
  ["well", ["scale", "stains"], "whole", [WELL, STAINS, SCALE]],
  ["well", ["taste", "stains"], "whole", [WELL, STAINS]],
  ["well", ["scale", "taste", "stains"], "whole", [WELL, STAINS, SCALE]],
];

test("the table covers every source and sign combination", () => {
  const signs = Object.keys(SIGNS);
  assert.deepEqual(signs, ["scale", "taste", "stains"]);
  const seen = new Set(CASES.map(([source, picked]) => source + ":" + [...picked].sort()));
  assert.equal(seen.size, 2 * 2 ** signs.length);
});

for (const [source, signs, system, reasons] of CASES) {
  const name = `${source} with ${signs.join(" + ") || "no signs"}`;
  test(`${name}: recommends ${system} and says why`, () => {
    // The order signs were ticked in must not change the answer.
    for (const picked of [signs, [...signs].reverse()]) {
      assert.equal(recommend(source, picked), system);
      assert.deepEqual(reasonFor(source, picked), reasons);
    }
  });
}

test("signs default to none", () => {
  assert.equal(recommend("city"), "carbon");
  assert.equal(recommend("well"), "whole");
  assert.deepEqual(reasonFor("city"), [CITY]);
  assert.deepEqual(reasonFor("well"), [WELL]);
});

// Every chosen system against every matched system: [chosen, match, lines].
const DIFFERENCES = [
  ["whole", "whole", []],
  ["whole", "carbon", ["Your choice adds a sediment filter for dirt, sand and rust, plus a softener for hard water."]],
  ["whole", "softener", ["Your choice adds a sediment filter for dirt, sand and rust, plus a carbon tank for chlorine, taste and smell."]],
  ["carbon", "whole", ["It doesn’t include a sediment filter for dirt, sand and rust, or a softener for hard water."]],
  ["carbon", "carbon", []],
  ["carbon", "softener", ["Your choice adds a carbon tank for chlorine, taste and smell.", "It doesn’t include a softener for hard water."]],
  ["softener", "whole", ["It doesn’t include a sediment filter for dirt, sand and rust, or a carbon tank for chlorine, taste and smell."]],
  ["softener", "carbon", ["Your choice adds a softener for hard water.", "It doesn’t include a carbon tank for chlorine, taste and smell."]],
  ["softener", "softener", []],
];

for (const [chosen, match, lines] of DIFFERENCES) {
  test(`choosing ${chosen} when matched to ${match}`, () => {
    assert.deepEqual(differenceFrom(chosen, match), lines);
  });
}
