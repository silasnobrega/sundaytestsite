import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SUNDAY_WATER } from "../water-data.js";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

const NAMES = { whole: "Whole Home", carbon: "Carbon + RO", softener: "Softener + RO" };
const IDS = Object.keys(NAMES);
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// AGENTS.md is the source of truth, so its prices are read rather than repeated here.
const priceLine = read("AGENTS.md").match(/^- Prices:.*$/m)?.[0] ?? "";
const PRICES = Object.fromEntries(IDS.map((id) => {
  const found = priceLine.match(new RegExp(escapeRe(NAMES[id]) + " (\\$\\d{1,3}(?:,\\d{3})*)"));
  return [id, found?.[1]];
}));
const digits = (label) => Number(label.replace(/[$,]/g, ""));

const home = read("index.html");
const order = read("order/index.html");

// The deposit terms are the only other dollar amounts a page may show.
const DEPOSIT = ["$500", "$0"];

test("AGENTS.md lists a price for every system", () => {
  for (const id of IDS) assert.ok(PRICES[id], "no price for " + NAMES[id]);
});

test("water-data.js matches AGENTS.md", () => {
  const { systems } = SUNDAY_WATER;
  assert.deepEqual(Object.keys(systems).sort(), [...IDS].sort());
  for (const id of IDS) {
    assert.equal(systems[id].name, NAMES[id]);
    assert.equal(systems[id].priceLabel, PRICES[id], id);
    assert.equal(systems[id].price, digits(PRICES[id]), id);
  }
});

test("index.html structured data matches AGENTS.md", () => {
  const blocks = [...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const offers = blocks.flatMap((block) => JSON.parse(block[1]).hasOfferCatalog?.itemListElement ?? []);
  assert.equal(offers.length, IDS.length);
  for (const id of IDS) {
    const offer = offers.find((item) => item.itemOffered.name === NAMES[id]);
    assert.ok(offer, "no offer for " + NAMES[id]);
    assert.equal(Number(offer.price), digits(PRICES[id]), id);
    assert.equal(offer.priceCurrency, "USD");
  }
});

test("index.html system columns match AGENTS.md", () => {
  const columns = [...home.matchAll(/\?system=(\w+)">[^<]*<\/a><\/h3>\s*<p class="col-price">([^<]*)<\/p>/g)];
  assert.deepEqual(columns.map((m) => m[1]).sort(), [...IDS].sort());
  for (const [, id, price] of columns) assert.equal(price, PRICES[id], id);
});

test("index.html specs and FAQ text match AGENTS.md", () => {
  for (const id of IDS) {
    const pattern = new RegExp(escapeRe(NAMES[id]) + "(?: is)? (\\$[\\d,]*\\d)", "g");
    const stated = [...home.matchAll(pattern)].map((m) => m[1]);
    // Once in the specs list and once in the FAQ.
    assert.equal(stated.length, 2, NAMES[id]);
    for (const price of stated) assert.equal(price, PRICES[id], NAMES[id]);
  }
});

test("order/index.html system cards match AGENTS.md", () => {
  const cards = [...order.matchAll(/data-system="(\w+)"[^>]*>\s*<span class="sys-top"><strong>([^<]*)<\/strong><b>([^<]*)<\/b>/g)];
  assert.deepEqual(cards.map((m) => m[1]).sort(), [...IDS].sort());
  for (const [, id, name, price] of cards) {
    assert.equal(name, NAMES[id]);
    assert.equal(price, PRICES[id], id);
  }
});

test("order/index.html starting dock price is the Whole Home price", () => {
  assert.equal(order.match(/id="dock-price">([^<]*)</)?.[1], PRICES.whole);
});

test("no page shows an unknown dollar amount", () => {
  const allowed = new Set([...Object.values(PRICES), ...DEPOSIT]);
  for (const [file, html] of [["index.html", home], ["order/index.html", order]]) {
    for (const [amount] of html.matchAll(/\$\d[\d,]*(?<!,)/g)) {
      assert.ok(allowed.has(amount), file + " shows " + amount);
    }
  }
});
