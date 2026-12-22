import { SUNDAY_WATER } from "./water-data.js";
import { CT_ZIPS } from "./ewg-data.js";

// Address suggestions as people type. Towns and ZIPs come from this site's own data. Street
// addresses come from Photon (photon.komoot.io), a free OpenStreetMap search with no key and no
// uptime promise, so the box must keep working as plain text whenever it doesn't answer.
const PHOTON_URL = "https://photon.komoot.io/api/";
const CT_BOX = "-73.73,40.95,-71.78,42.06";
const MAX_ITEMS = 5;
const TOWN_NAMES = Object.keys(SUNDAY_WATER.towns).sort();

const SHORT = {
  st: "street", rd: "road", ln: "lane", ave: "avenue", av: "avenue", dr: "drive", ct: "court", cir: "circle",
  blvd: "boulevard", pl: "place", ter: "terrace", tpke: "turnpike", tpk: "turnpike", hwy: "highway",
  pkwy: "parkway", sq: "square", trl: "trail", n: "north", s: "south", e: "east", w: "west", mt: "mount",
};

const GENERIC = new Set([...Object.keys(SHORT), ...Object.values(SHORT), "way", "connecticut"]);
const OTHER_STATE = /[\s,](ma|mass|massachusetts|ny|new york|ri|rhode island|nj|new jersey|vt|vermont|nh|new hampshire|me|maine|pa|fl|florida)[\s,]*(\d{5})?\s*$/i;

const words = (text) => text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);

// Edits needed to turn one word into the other; a swapped pair of letters counts as one.
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

function localMatches(text) {
  const typed = text.trim().toLowerCase();
  if (/^06\d{0,3}$/.test(typed)) {
    return Object.keys(CT_ZIPS).filter((zip) => zip.startsWith(typed)).sort()
      .map((zip) => ({ main: CT_ZIPS[zip], sub: "CT " + zip, value: CT_ZIPS[zip] + ", CT " + zip }));
  }
  const name = typed.replace(/,.*$/, "").trim();
  if (name.length < 2 || /\d/.test(name)) return [];
  let towns = TOWN_NAMES.filter((town) => town.toLowerCase().startsWith(name));
  if (!towns.length && name.length >= 4) {
    const limit = name.length >= 8 ? 2 : 1;
    towns = TOWN_NAMES.map((town) => [distance(name, town.toLowerCase()), town])
      .filter(([edits]) => edits <= limit).sort((a, b) => a[0] - b[0]).map(([, town]) => town);
  }
  return towns.map((town) => ({ main: town, sub: "CT", value: town + ", CT" }));
}

function toItem(place, number) {
  if (place.state !== "Connecticut") return null;
  const town = place.city || (SUNDAY_WATER.towns[place.name] && place.name);
  if (!town) return null;
  let main;
  if (place.housenumber && place.street) main = place.housenumber + " " + place.street;
  // The map knows the street but not this house: keep the number the visitor typed, and leave
  // out the ZIP, since a long street can cross several.
  else if (place.type === "street") main = (number ? number + " " : "") + place.name;
  else if (!number && ["district", "locality", "city"].includes(place.type)) main = place.name;
  else return null;
  const sure = !(number && place.type === "street");
  const sub = town + ", CT" + (sure && place.postcode ? " " + place.postcode.slice(0, 5) : "");
  return { main, sub, value: main === town ? sub : main + ", " + sub };
}

export function rankPlaces(places, text) {
  const number = (text.trim().match(/^\d+[a-z]?\b/i) || [""])[0];
  const typed = words(text).filter((word) => word !== number.toLowerCase());
  const names = typed.filter((word) => word.length >= 3 && !GENERIC.has(word) && !/^\d+$/.test(word));
  const seen = new Set();
  return places.map((place) => toItem(place, number)).filter((item) => {
    if (!item || seen.has(item.value) || /historic district/i.test(item.main)) return false;
    // The map search always finds something. Keep only places that share a name with what was
    // typed, allowing for a typo.
    const have = words(item.value);
    if (names.length && !names.some((name) => have.some((w) => w.startsWith(name) || (name.length >= 4 && distance(name, w) <= (name.length >= 8 ? 2 : 1))))) return false;
    seen.add(item.value);
    return true;
  }).map((item, order) => {
    const have = words(item.value);
    const hits = typed.filter((word) => have.some((w) => w.startsWith(word) || w === SHORT[word])).length;
    return { item, order, hits: hits + (number && have[0] === number.toLowerCase() ? 1 : 0) };
  }).sort((a, b) => b.hits - a.hits || a.order - b.order).map(({ item }) => item);
}

const cache = new Map();

async function askPhoton(q, signal) {
  const query = new URLSearchParams({ q, bbox: CT_BOX, limit: "15", lang: "en" });
  const response = await fetch(PHOTON_URL + "?" + query, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error("Photon " + response.status);
  return (await response.json()).features.map((feature) => feature.properties);
}

async function searchPlaces(text, signal) {
  const key = text.trim().toLowerCase().replace(/\s+/g, " ");
  if (cache.has(key)) return cache.get(key);
  let items = rankPlaces(await askPhoton(key, signal), text);
  // The box overlaps New York, so "york st" can come back all New York. Say the state, then
  // drop a house number the map may not have.
  const plain = key.replace(/[\s,]+(ct|connecticut)\b.*$/, "");
  if (!items.length) items = rankPlaces(await askPhoton(plain + ", connecticut", signal), text);
  if (!items.length && /^\d/.test(plain)) {
    items = rankPlaces(await askPhoton(plain.replace(/^\S+\s*/, "") + ", connecticut", signal), text);
  }
  cache.set(key, items);
  return items;
}

// How most homes in a town get their water, or null when it is split or unknown.
export function usualSource(town) {
  const known = SUNDAY_WATER.towns[town];
  return known && known.water !== "mixed" ? known.water : null;
}

export function initAddressSuggest(input, onPick) {
  const field = input.closest(".field");
  const box = document.createElement("div");
  box.className = "suggest";
  field.before(box);
  const panel = document.createElement("div");
  panel.className = "suggest-panel";
  panel.hidden = true;
  const list = document.createElement("ul");
  list.id = input.id + "-options";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "Address suggestions");
  const credit = document.createElement("p");
  credit.innerHTML = 'Addresses © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" tabindex="-1">OpenStreetMap</a>';
  panel.append(list, credit);
  box.append(field, panel);

  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-controls", list.id);
  input.setAttribute("aria-expanded", "false");

  let items = [];
  let active = -1;
  let timer = 0;
  let request = null;

  function setActive(next) {
    active = next;
    [...list.children].forEach((option, i) => option.setAttribute("aria-selected", String(i === active)));
    if (active >= 0) input.setAttribute("aria-activedescendant", list.children[active].id);
    else input.removeAttribute("aria-activedescendant");
  }

  function close() {
    panel.hidden = true;
    document.body.classList.remove("is-suggesting");
    input.setAttribute("aria-expanded", "false");
    setActive(-1);
  }

  function stop() {
    clearTimeout(timer);
    if (request) request.abort();
    request = null;
  }

  function show(next, fromMap) {
    items = next.slice(0, MAX_ITEMS);
    list.replaceChildren(...items.map((item, i) => {
      const option = document.createElement("li");
      option.id = list.id + "-" + i;
      option.setAttribute("role", "option");
      const main = document.createElement("strong");
      const sub = document.createElement("span");
      main.textContent = item.main;
      sub.textContent = item.sub;
      option.append(main, " ", sub);
      return option;
    }));
    credit.hidden = !fromMap;
    setActive(-1);
    panel.style.top = input.getBoundingClientRect().bottom - box.getBoundingClientRect().top + 4 + "px";
    panel.hidden = !items.length;
    document.body.classList.toggle("is-suggesting", Boolean(items.length));
    // On a phone the keyboard covers the lower half, so bring the box up to make room.
    if (items.length && window.matchMedia("(max-width: 899px)").matches) {
      const top = box.getBoundingClientRect().top;
      if (top > 120) window.scrollBy({ top: top - 64, behavior: "smooth" });
    }
    input.setAttribute("aria-expanded", String(Boolean(items.length)));
  }

  function pick(item) {
    stop();
    input.value = item.value;
    close();
    onPick(item.value);
  }

  function update() {
    stop();
    const text = input.value;
    const local = localMatches(text);
    if (local.length) {
      show(local, false);
      return;
    }
    if (text.replace(/[^a-z]/gi, "").length < 3 || OTHER_STATE.test(text)) {
      close();
      return;
    }
    timer = setTimeout(async () => {
      const mine = new AbortController();
      request = mine;
      const giveUp = setTimeout(() => mine.abort(), 5000);
      try {
        const found = await searchPlaces(text, mine.signal);
        if (request === mine && document.activeElement === input) show(found, true);
      } catch (_) {
        if (request === mine) close();
      } finally {
        clearTimeout(giveUp);
      }
    }, 250);
  }

  input.addEventListener("input", update);
  input.addEventListener("blur", () => { stop(); close(); });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      if (!panel.hidden && active >= 0) {
        event.preventDefault();
        pick(items[active]);
      } else {
        stop();
        close();
      }
    } else if (event.key === "Escape" && !panel.hidden) {
      event.preventDefault();
      close();
    } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !panel.hidden) {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((active + step + items.length + (active < 0 && step < 0 ? 1 : 0)) % items.length);
    }
  });
  // Keep focus in the box, so a tap on a suggestion doesn't close the list first.
  panel.addEventListener("mousedown", (event) => event.preventDefault());
  list.addEventListener("click", (event) => {
    const option = event.target.closest("[role=option]");
    if (option) pick(items[[...list.children].indexOf(option)]);
  });

  // For a submit that couldn't be placed: bring the suggestions back up.
  return { suggest: update };
}
