import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Vite copies public/ to the root of dist as it is.
const root = new URL("../", import.meta.url);
const read = (file) => readFileSync(new URL(file, root), "utf8");

// The pages Vite builds: the home page and the PAGES list in vite.config.js.
const extra = JSON.parse(read("vite.config.js").match(/const PAGES = (\[[^\]]*\]);/)[1]);
const files = ["index.html", ...extra.map((name) => name + "/index.html")];

const canonicals = files.map((file) => {
  const found = read(file).match(/<link rel="canonical" href="([^"]+)"/);
  assert.ok(found, "no canonical address in " + file);
  return found[1];
});

test("the sitemap lists exactly the canonical address of each page", () => {
  const listed = [...read("public/sitemap.xml").matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(listed.sort(), [...canonicals].sort());
});

test("robots.txt allows the site and points to the sitemap", () => {
  const robots = read("public/robots.txt");
  assert.match(robots, /^User-agent: \*$/m);
  assert.doesNotMatch(robots, /^Disallow:[ \t]*\S/m);
  const sitemap = new URL("/sitemap.xml", canonicals[0]).href;
  assert.ok(robots.split(/\r?\n/).includes("Sitemap: " + sitemap));
});
