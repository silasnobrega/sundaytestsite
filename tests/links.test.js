import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";

const SITE = "https://www.sundaywaterct.com";
const root = new URL("../", import.meta.url);
const read = (file) => readFileSync(new URL(file, root), "utf8");

// The pages Vite builds: the home page and the PAGES list in vite.config.js.
const extra = JSON.parse(read("vite.config.js").match(/const PAGES = (\[[^\]]*\]);/)[1]);
const pages = new Map([["/", "index.html"], ...extra.map((name) => ["/" + name, name + "/index.html"])]);
const html = new Map([...pages].map(([route, file]) => [route, read(file).replace(/<!--[\s\S]*?-->/g, "")]));
const ids = new Map([...html].map(([route, text]) => [route, new Set([...text.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));

// Exact-case check: Windows ignores case in file names, the live server may not.
function isFile(path) {
  let dir = root;
  const parts = path.split("/").filter(Boolean);
  for (const [i, part] of parts.entries()) {
    if (!readdirSync(dir).includes(part)) return false;
    dir = new URL(encodeURIComponent(part) + (i < parts.length - 1 ? "/" : ""), dir);
  }
  return parts.length > 0 && statSync(dir).isFile();
}

// Returns why a link is broken, or "" if it is fine or leaves the site.
function problem(link, from) {
  const url = new URL(link.replaceAll("&amp;", "&"), SITE + from);
  if (url.origin !== SITE) return "";
  const path = decodeURIComponent(url.pathname);
  const route = path.replace(/(.)\/$/, "$1");
  if (pages.has(route)) {
    const id = decodeURIComponent(url.hash.slice(1));
    return id && !ids.get(route).has(id) ? "missing section" : "";
  }
  if (!isFile(path)) return "missing page or asset";
  // A full address is not rewritten by the build, so only assets/ is published under its own name.
  return link.startsWith(SITE) && !path.startsWith("/assets/") ? "not published by the build" : "";
}

// Links in markup, including markup that scripts write as strings.
function attributeLinks(text) {
  const links = [...text.matchAll(/(?<![\w-])(?:href|src|poster|action)="([^"'\n]*)"/g)].map((m) => m[1]);
  for (const [, set] of text.matchAll(/(?<![\w-])srcset="([^"'\n]*)"/g)) {
    links.push(...set.split(",").map((part) => part.trim().split(/\s+/)[0]));
  }
  return links.filter(Boolean);
}

const cssLinks = (text) => [...text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1]);

// Full addresses on this site, as used by canonical links, social tags and structured data.
// A structured data "@id" is skipped: it names a thing and need not match anything on the page.
const siteLinks = (text) => [...text.replace(/"@id":\s*"[^"]*"/g, "").matchAll(/"(https:\/\/www\.sundaywaterct\.com[^"]*)"/g)]
  .map((m) => m[1]);

const broken = (links, from, file) => links
  .map((link) => [link, problem(link, from)])
  .filter(([, why]) => why)
  .map(([link, why]) => file + ": " + link + " (" + why + ")");

test("every link and file used by a page exists", () => {
  const found = [...pages].flatMap(([route, file]) => {
    const text = html.get(route);
    const links = [...attributeLinks(text), ...cssLinks(text), ...siteLinks(text)];
    assert.ok(links.length, "no links read from " + file);
    return broken(links, route, file);
  });
  assert.deepEqual(found, []);
});

test("every link and file used by scripts and styles exists", () => {
  const files = readdirSync(root).filter((name) => /\.(js|css)$/.test(name) && name !== "vite.config.js");
  const found = files.flatMap((file) => {
    const text = read(file);
    const links = file.endsWith(".css") ? cssLinks(text) : attributeLinks(text);
    // A bare "#section" in a script can be written into any page, so one of them must have it.
    const anchors = links.filter((link) => link.startsWith("#"));
    const lost = anchors.filter((link) => ![...ids.values()].some((set) => set.has(link.slice(1))));
    return [
      ...lost.map((link) => file + ": " + link + " (missing section)"),
      ...broken(links.filter((link) => !link.startsWith("#")), "/", file),
    ];
  });
  assert.deepEqual(found, []);
});

test("the link check catches broken links", () => {
  for (const link of ["/nowhere", "#nowhere", "/#nowhere", "/order#systems", "/assets/img/nowhere.webp",
    "/assets/img/Logo.png", "/assets/img", SITE + "/styles.css"]) {
    assert.notEqual(problem(link, "/"), "", link);
  }
  for (const link of ["/", "/order?system=whole", "/#systems", "#top", "assets/img/logo.png",
    "tel:+14752414486", "https://www.epa.gov/nowhere"]) {
    assert.equal(problem(link, "/"), "", link);
  }
});
