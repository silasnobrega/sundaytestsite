import { SUNDAY_WATER, INCLUDED_ITEMS } from "./water-data.js";
import { CT_ZIPS, EWG_STATE_URL } from "./ewg-data.js";
import { initAddressSuggest, usualSource } from "./address-suggest.js";
import { PLAN_EMAIL, sendPlan } from "./plan-delivery.js";
import { SIGNS, differenceFrom, reasonFor, recommend } from "./recommend.js";
import { esc, reportHtml, utilityHtml } from "./water-report.js";

const SYSTEMS = SUNDAY_WATER.systems;
const TOWNS = Object.keys(SUNDAY_WATER.towns).sort((a, b) => b.length - a.length);
const SCREEN_NAMES = {
  1: "Home Details",
  2: "EWG Match and System Recommendation",
  3: "Lock Your Plan",
};

export function findTown(input) {
  const text = " " + String(input || "").toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ") + " ";
  if (!text.trim()) return null;
  // The town comes last in an address, so "5 Washington St, Hartford" is Hartford.
  // TOWNS is longest first, so "West Hartford" wins over "Hartford" on a tie.
  let best = null;
  let bestEnd = -1;
  for (const town of TOWNS) {
    const name = " " + town.toLowerCase() + " ";
    const at = text.lastIndexOf(name);
    if (at !== -1 && at + name.length > bestEnd) {
      best = town;
      bestEnd = at + name.length;
    }
  }
  return best;
}

export function findZip(input) {
  const match = String(input || "").match(/\b(06\d{3})\b/);
  return match ? match[1] : null;
}

// "…, Stonington, CT 06378" names its town outright, which beats a ZIP that several towns share.
function findStatedTown(input) {
  const match = String(input || "").match(/(?:^|,)\s*([a-z ]+?)\s*,?\s+(?:ct|connecticut)\b[\s,]*(?:06\d{3}(?:-\d{4})?)?\s*$/i);
  return (match && TOWNS.find((town) => town.toLowerCase() === match[1].toLowerCase())) || null;
}

// Many Connecticut town names exist elsewhere, so an address that ends in another state is turned
// away: a ZIP outside 06, or another state after a comma. (Washington is also a town here.)
const OTHER_STATE = new RegExp(
  ",\\s*(?:a[klrz]|c[ao]|d[ce]|fl|ga|hi|i[adln]|k[sy]|la|m[adeinost]|n[cdehjmvy]|o[hkr]|pa|ri|s[cd]|t[nx]|ut|v[at]|w[aivy]" +
  "|alabama|alaska|arizona|arkansas|california|colorado|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa" +
  "|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska" +
  "|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon" +
  "|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|west virginia" +
  "|wisconsin|wyoming)\\.?$",
  "i",
);

function isOutsideCt(input) {
  const text = String(input || "").trim().replace(/[\s,]+(?:usa|united states)$/i, "");
  return /\s(?!06)\d{5}(?:-\d{4})?$/.test(text) || OTHER_STATE.test(text);
}

export function resolvePlace(input) {
  if (isOutsideCt(input)) return { town: null, zip: null, ok: false };
  const zip = findZip(input);
  const town = findStatedTown(input) || (zip && CT_ZIPS[zip]) || findTown(input);
  return { town, zip, ok: Boolean(town || zip) };
}

// True for "24 Main Street, Berlin"; false for a town, a ZIP, or "24 Berlin".
export function hasStreet(input) {
  let text = " " + String(input || "").toLowerCase().replace(/\b06\d{3}(?:-\d{4})?\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim() + " ";
  const town = resolvePlace(input).town;
  const at = town ? text.lastIndexOf(" " + town.toLowerCase() + " ") : -1;
  if (at !== -1) text = text.slice(0, at) + " ";
  return /^ \d+[a-z]?(?: \d+)* (?!(?:ct|connecticut) $)(?:[a-z] )?[a-z0-9]{2,}/.test(text);
}

// Finishes "24 Main St" with the town already looked up, unless the text ends in a place itself.
export function completeAddress(input, town) {
  const text = String(input || "").trim().replace(/[\s,]+$/, "");
  const named = findTown(text);
  const ends = named && text.toLowerCase().endsWith(named.toLowerCase());
  // "24 Main St Hartford CT" has no commas. The street ending tells it from "5 Windsor Ct".
  const stated = named && new RegExp(
    "(?:\\b" + named + ",?\\s+connecticut|\\b(?:st|street|rd|road|ave|avenue|dr|drive|ln|lane|ct|court|way|blvd|turnpike|tpke)\\.?\\s+" + named + ",?\\s+ct)\\.?$",
    "i",
  ).test(text);
  if (!town || !text || findZip(text) || ends || stated || findStatedTown(text) || isOutsideCt(text)) return text;
  return text + ", " + town + ", CT";
}

export function readSystemFromUrl() {
  const id = new URLSearchParams(window.location.search).get("system");
  return id && Object.prototype.hasOwnProperty.call(SYSTEMS, id) ? id : null;
}

export function reportFor(townName, source) {
  if (source !== "city" || !townName) return null;
  const town = SUNDAY_WATER.towns[townName];
  const report = town && town.report && SUNDAY_WATER.reports[town.report];
  return report ? { ...report, also: town.also } : null;
}

export function utilitiesFor(townName, source) {
  if (source !== "city" || !townName) return null;
  const town = SUNDAY_WATER.towns[townName];
  return (town && town.utilities && town.utilities.map((key) => SUNDAY_WATER.utilities[key])) || null;
}

// Carries an address between pages, once, without putting it in the URL.
const START_KEY = "sundayWaterStart";

export function saveStart(start) {
  try { sessionStorage.setItem(START_KEY, JSON.stringify(start)); } catch (_) {}
}

export function takeStart() {
  try {
    const start = JSON.parse(sessionStorage.getItem(START_KEY));
    sessionStorage.removeItem(START_KEY);
    return start;
  } catch (_) {
    return null;
  }
}

function sourceLabel(source) {
  return source === "well" ? "Private Well" : "City Water";
}

function placeLabel(state) {
  if (state.town) return state.town + ", CT";
  if (state.zip) return state.zip;
  return "Connecticut";
}

export function initConfigurator() {
  const root = document.querySelector("#configure");
  if (!root) return null;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => [...document.querySelectorAll(sel)];
  const live = $("#order-live");
  const dock = $("#order-dock");
  const dockPrice = $("#dock-price");
  const dockContinue = $("#dock-continue");
  const urlSystem = readSystemFromUrl();

  const state = {
    screen: 1,
    place: "",
    town: null,
    zip: null,
    source: null,
    system: urlSystem || "carbon",
    recommended: "carbon",
    signs: [],
    userPicked: Boolean(urlSystem),
    pay: "deposit",
    tab: "ewg",
    locked: false,
    contact: { name: "", phone: "", email: "", window: "" },
  };
  let sending = false;
  let lastSent = null;

  function setError(input, errorEl, message) {
    if (input) input.classList.toggle("is-invalid", Boolean(message));
    if (!errorEl) return;
    errorEl.hidden = !message;
    errorEl.textContent = message || "";
  }

  function currentReport() {
    return reportFor(state.town, state.source);
  }

  function applyRecommendation() {
    state.recommended = recommend(state.source, state.signs);
    if (!state.userPicked) state.system = state.recommended;
  }

  function renderSystems() {
    $$(".sys-card").forEach((card) => {
      const on = card.dataset.system === state.system;
      card.classList.toggle("is-selected", on);
      card.setAttribute("aria-checked", String(on));
      const tag = card.querySelector("[data-tag]");
      tag.textContent = card.dataset.system === state.recommended ? "Recommended" : "";
    });
    dockPrice.textContent = SYSTEMS[state.system].priceLabel;
    renderReason();
  }

  function renderReason() {
    const match = SYSTEMS[state.recommended];
    const own = state.system !== state.recommended;
    const lines = reasonFor(state.source, state.signs);
    $("#screen2-title").textContent = own ? "Your System" : "Your Recommended System";
    $("#reason").innerHTML =
      "<h2>Why we suggest " + esc(match.name) + "</h2>" +
      lines.map((line) => "<p>" + esc(line) + "</p>").join("") +
      (own
        ? "<h2>You chose " + esc(SYSTEMS[state.system].name) + "</h2><p>" + esc(differenceFrom(state.system, state.recommended).join(" ")) + "</p>"
        : "") +
      "<p>The free sink test confirms the fit before you sign.</p>";
  }

  function renderEwgPanel() {
    const panel = $("#panel-ewg");
    if (state.source === "well") {
      panel.innerHTML =
        '<p class="ewg-metric">Private wells aren\'t covered by EWG utility reports</p>' +
        '<p class="ewg-note">A free 10-minute kitchen-sink test checks hardness, iron, and more at your tap.</p>';
      return;
    }

    const report = currentReport();
    const utilities = utilitiesFor(state.town, state.source);
    if (!report && utilities) {
      panel.innerHTML = utilityHtml(utilities);
      return;
    }
    if (!report) {
      const label = state.town || state.zip || "Connecticut";
      panel.innerHTML =
        '<p class="ewg-metric">Public water data for ' + esc(label) + "</p>" +
        '<a class="ewg-report" href="' + EWG_STATE_URL + '" target="_blank" rel="noopener noreferrer">View Connecticut EWG reports</a>' +
        '<p class="ewg-note">Our free sink test shows what is in the water at your own tap.</p>';
      return;
    }

    panel.innerHTML = reportHtml(report);
  }

  function renderRemovedPanel() {
    $("#panel-removed").innerHTML =
      '<ul class="plain-list">' +
      "<li><strong>Sediment</strong><span>Targets dirt, sand, and rust at the main line.</span></li>" +
      "<li><strong>Catalytic carbon</strong><span>Targets chlorine, taste, and smell for every tap.</span></li>" +
      "<li><strong>Softener</strong><span>Targets hardness minerals that leave scale and spots.</span></li>" +
      "<li><strong>Reverse osmosis</strong><span>Targets drinking-water contaminants at the kitchen sink.</span></li>" +
      "</ul>";
  }

  function renderIncludedPanel() {
    const sys = SYSTEMS[state.system];
    const items = sys.includes.concat(INCLUDED_ITEMS).concat([
      "90-day full-refund removal guarantee",
    ]);
    $("#panel-included").innerHTML =
      '<ul class="plain-list">' +
      items.map((item) => "<li><strong>" + esc(item) + "</strong></li>").join("") +
      "</ul>";
  }

  function renderTabs() {
    $$(".ewg-tab").forEach((tab) => {
      const on = tab.dataset.tab === state.tab;
      tab.classList.toggle("is-selected", on);
      tab.setAttribute("aria-selected", String(on));
    });
    $$(".tab-panel").forEach((panel) => {
      const on = panel.dataset.panel === state.tab;
      panel.classList.toggle("is-active", on);
      panel.hidden = !on;
    });
    const report = currentReport();
    $("#tab-ewg").textContent = report && report.ownReport ? "Your Water" : "Your EWG Water";
    renderEwgPanel();
    renderRemovedPanel();
    renderIncludedPanel();
  }

  function renderScreen2() {
    $("#edit-address").textContent = placeLabel(state) + " · " + sourceLabel(state.source) + "   Edit";
    renderSystems();
    renderTabs();
  }

  function summaryHtml(includeVisit) {
    const sys = SYSTEMS[state.system];
    return (
      '<dl class="sum">' +
      "<div><dt>System</dt><dd>" + esc(sys.name) + "</dd></div>" +
      "<div><dt>Price</dt><dd>" + esc(sys.priceLabel) + "</dd></div>" +
      "<div><dt>Home</dt><dd>" + esc(placeLabel(state)) + "</dd></div>" +
      "<div><dt>Water</dt><dd>" + esc(sourceLabel(state.source)) + "</dd></div>" +
      "<div><dt>Deposit</dt><dd>" + (state.pay === "deposit" ? "$500 at signing" : "$0 if financed") + "</dd></div>" +
      "<div><dt>Due today</dt><dd>$0</dd></div>" +
      (includeVisit ? "<div><dt>Visit</dt><dd>" + esc(state.contact.window) + "</dd></div>" : "") +
      "</dl>"
    );
  }

  function renderScreen3() {
    $("#edit-system").textContent = SYSTEMS[state.system].name + " · " + SYSTEMS[state.system].priceLabel + "   Edit";
    $("#order-summary").innerHTML = summaryHtml();
    $$("[data-pay]").forEach((btn) => {
      const on = btn.dataset.pay === state.pay;
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-checked", String(on));
    });
  }

  function planFields() {
    const sys = SYSTEMS[state.system];
    return {
      Name: state.contact.name,
      Phone: state.contact.phone,
      Email: state.contact.email,
      Address: state.place,
      Town: placeLabel(state),
      Water: sourceLabel(state.source),
      ...(state.signs.length ? { Noticed: state.signs.map((sign) => SIGNS[sign]).join(", ") } : {}),
      System: sys.name + " " + sys.priceLabel,
      Deposit: state.pay === "deposit" ? "$500 at signing" : "Financing — $0 deposit",
      "Due today": "$0",
      "Verification window": state.contact.window,
    };
  }

  function planText() {
    const lines = Object.entries(planFields()).map(([label, value]) => label + ": " + value);
    return ["Sunday Water plan", ...lines, "CT HIC.0707727"].join("\n");
  }

  function mailtoHref(subject, body) {
    return "mailto:" + PLAN_EMAIL + "?subject=" + encodeURIComponent(subject) + (body ? "&body=" + encodeURIComponent(body) : "");
  }

  function renderPlan() {
    const card = $("#plan-card");
    $("#lock-panel").hidden = true;
    card.hidden = false;
    card.innerHTML =
      "<h2>Your Plan Is Locked</h2>" +
      '<p class="plan-lede">Silas will reach out to confirm your 10-minute visit.</p>' +
      summaryHtml(true) +
      '<p class="fine">Have photos of your main shutoff or install wall? <a href="' +
      esc(mailtoHref("Photos for my Sunday Water plan")) + '">Email them to Silas</a>.</p>' +
      '<div class="plan-actions">' +
      '<button type="button" class="btn btn-ink" id="copy-plan">Copy</button>' +
      '<button type="button" class="btn btn-ink" id="print-plan">Print</button>' +
      '<button type="button" class="btn btn-ink" id="edit-plan">Edit</button>' +
      "</div>";
    $("#copy-plan").addEventListener("click", async (event) => {
      const btn = event.currentTarget;
      let label = "Copied";
      try { await navigator.clipboard.writeText(planText()); } catch (_) { label = "Couldn't copy"; }
      btn.textContent = label;
      if (live) live.textContent = label;
      setTimeout(() => { btn.textContent = "Copy"; }, 2000);
    });
    $("#print-plan").addEventListener("click", () => window.print());
    $("#edit-plan").addEventListener("click", () => {
      state.locked = false;
      card.hidden = true;
      $("#lock-panel").hidden = false;
      updateDock();
      $("#screen3-title").focus();
    });
    card.focus();
  }

  function updateDock() {
    const mobile = window.matchMedia("(max-width: 899px)").matches;
    const show = !state.locked && (state.screen === 2 || mobile);
    dock.classList.toggle("is-visible", show);
    dock.classList.toggle("is-solo", state.screen === 1);
    if (state.screen === 1) {
      dockPrice.textContent = "";
      dockContinue.textContent = "See System Recommendation";
    } else if (state.screen === 2) {
      dockPrice.textContent = SYSTEMS[state.system].priceLabel;
      dockContinue.textContent = "Continue";
    } else {
      dockPrice.textContent = SYSTEMS[state.system].priceLabel;
      dockContinue.textContent = "Lock My Plan";
    }
    if (state.locked) dock.classList.remove("is-visible");
  }

  function showScreen(next, { back = false, focus = true } = {}) {
    state.screen = next;
    $$(".order-screen").forEach((screen) => {
      const on = Number(screen.dataset.screen) === next;
      screen.hidden = !on;
      screen.classList.toggle("is-active", on);
      screen.classList.toggle("is-back", on && back);
    });
    if (next === 2) renderScreen2();
    if (next === 3) {
      renderScreen3();
      // Looking up a town or ZIP is enough to see prices, but a visit needs a street address.
      if (!state.locked) $("#cfg-address").closest(".suggest").hidden = hasStreet(state.place);
    }
    updateDock();
    if (live) live.textContent = SCREEN_NAMES[next];
    if (focus) {
      const heading = next === 3 && state.locked ? $("#plan-card") : $("#screen" + next + "-title");
      if (heading) heading.focus();
    }
    window.scrollTo(0, 0);
  }

  function goTo(next, { replace = false } = {}) {
    const back = next < state.screen;
    const payload = { sundayScreen: next };
    if (replace) history.replaceState(payload, "", window.location.href);
    else history.pushState(payload, "", window.location.href);
    showScreen(next, { back });
  }

  function validateHome() {
    const placeInput = $("#cfg-place");
    const resolved = resolvePlace(placeInput.value);
    let ok = true;
    if (!placeInput.value.trim()) {
      setError(placeInput, $("#place-error"), "Enter a Connecticut street address, town, or 5-digit ZIP.");
      ok = false;
    } else if (!resolved.ok) {
      setError(placeInput, $("#place-error"), "Pick your address from the list, or add your Connecticut town or ZIP.");
      placeInput.focus();
      address.suggest();
      ok = false;
    } else {
      setError(placeInput, $("#place-error"), "");
    }
    if (!state.source) {
      setError(null, $("#source-error"), "Choose City Water or Private Well.");
      ok = false;
    } else {
      setError(null, $("#source-error"), "");
    }
    if (!ok) return false;
    state.place = placeInput.value.trim();
    state.town = resolved.town;
    state.zip = resolved.zip;
    applyRecommendation();
    return true;
  }

  // The address asked for at the lock step replaces the town or ZIP from the first screen.
  function takeAddress() {
    const input = $("#cfg-address");
    if (input.closest(".suggest").hidden) return true;
    const text = completeAddress(input.value, state.town);
    const { town, zip, ok } = resolvePlace(text);
    if (!ok || !hasStreet(text)) {
      setError(input, $("#address-error"), "Enter your street address with the house number, like 24 Main Street, " + (state.town || "Berlin") + ".");
      return false;
    }
    setError(input, $("#address-error"), "");
    input.value = text;
    $("#cfg-place").value = text;
    state.place = text;
    state.town = town;
    state.zip = zip;
    renderScreen3();
    return true;
  }

  function validateLock() {
    const name = $("#cfg-name");
    const phone = $("#cfg-phone");
    const email = $("#cfg-email");
    const windowField = $("#cfg-window");
    let ok = takeAddress();
    if (!name.value.trim()) { setError(name, $("#name-error"), "Enter your full name."); ok = false; }
    else setError(name, $("#name-error"), "");
    const digits = phone.value.replace(/\D/g, "");
    if (digits.length < 10) { setError(phone, $("#phone-error"), "Enter a 10-digit phone number."); ok = false; }
    else setError(phone, $("#phone-error"), "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { setError(email, $("#email-error"), "Enter a valid email."); ok = false; }
    else setError(email, $("#email-error"), "");
    if (!windowField.value) { setError(windowField, $("#window-error"), "Choose a verification window."); ok = false; }
    else setError(windowField, $("#window-error"), "");
    $("#form-error").hidden = ok;
    $("#form-error").textContent = ok ? "" : "Check the highlighted fields.";
    if (!ok) return false;
    state.contact = {
      name: name.value.trim(),
      phone: phone.value.trim(),
      email: email.value.trim(),
      window: windowField.value,
    };
    return true;
  }

  function setSending(on) {
    sending = on;
    [dockContinue, $("#lock-form button[type=submit]")].forEach((btn) => {
      btn.disabled = on;
      btn.textContent = on ? "Sending…" : "Lock My Plan";
    });
    if (on && live) live.textContent = "Sending your plan";
  }

  function showSendError() {
    const box = $("#form-error");
    box.innerHTML =
      "Your plan didn't send. Try again, call <a href=\"tel:+14752414486\">475-241-4486</a>, or " +
      '<a href="' + esc(mailtoHref("My Sunday Water plan", planText())) + '">email it to Silas</a>.';
    box.hidden = false;
    box.scrollIntoView({ block: "center" });
  }

  async function lockPlan() {
    if (sending || !validateLock()) return;
    try { localStorage.setItem("sundayWaterPlan", JSON.stringify({
      place: state.place,
      town: state.town,
      zip: state.zip,
      source: state.source,
      signs: state.signs,
      system: state.system,
      pay: state.pay,
      contact: state.contact,
    })); } catch (_) {}
    const text = planText();
    // Reopening a plan and locking it unchanged should not email Silas twice.
    if (text !== lastSent) {
      setSending(true);
      try {
        await sendPlan({
          subject: (lastSent ? "Updated plan: " : "New plan: ") + state.contact.name + ", " + SYSTEMS[state.system].name,
          replyTo: state.contact.email,
          fields: planFields(),
        });
        lastSent = text;
      } catch (_) {
        showSendError();
        return;
      } finally {
        setSending(false);
      }
    }
    state.locked = true;
    renderPlan();
    updateDock();
    window.scrollTo(0, 0);
    if (live) live.textContent = "Your Plan Is Locked";
  }

  const sourceHint = $("#source-hint");
  let sourcePicked = false;

  function setSource(source) {
    state.source = source;
    $$("[data-source]").forEach((item) => {
      const on = item.dataset.source === source;
      item.classList.toggle("is-selected", on);
      item.setAttribute("aria-checked", String(on));
    });
    setError(null, $("#source-error"), "");
  }

  $$("[data-source]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sourcePicked = true;
      sourceHint.hidden = true;
      setSource(btn.dataset.source);
    });
  });

  // Start from how most homes in the town get their water, and say so, until the visitor chooses.
  const address = initAddressSuggest($("#cfg-place"), (text) => {
    setError($("#cfg-place"), $("#place-error"), "");
    const { town } = resolvePlace(text);
    const usual = usualSource(town);
    if (sourcePicked || !usual) return;
    setSource(usual);
    sourceHint.textContent = "Most homes in " + town + " use " + (usual === "well" ? "a private well" : "city water") + ". Change it if yours is different.";
    sourceHint.hidden = false;
  });

  initAddressSuggest($("#cfg-address"), takeAddress);

  $$(".sys-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.system = card.dataset.system;
      state.userPicked = true;
      renderSystems();
      renderIncludedPanel();
    });
  });

  $$("[data-sign]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sign = btn.dataset.sign;
      const on = !state.signs.includes(sign);
      state.signs = Object.keys(SIGNS).filter((key) => (key === sign ? on : state.signs.includes(key)));
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", String(on));
      const before = state.recommended;
      applyRecommendation();
      renderSystems();
      renderIncludedPanel();
      if (live && state.recommended !== before) live.textContent = "Recommended: " + SYSTEMS[state.recommended].name;
    });
  });

  $("#test-instead").addEventListener("click", () => saveStart({ place: state.place, source: state.source }));

  $$("[data-pay]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.pay = btn.dataset.pay;
      renderScreen3();
    });
  });

  $$(".ewg-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.tab = tab.dataset.tab;
      renderTabs();
    });
  });

  $("#home-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validateHome()) return;
    goTo(2);
  });

  $("#lock-form").addEventListener("submit", (event) => {
    event.preventDefault();
    lockPlan();
  });

  $("#edit-address").addEventListener("click", () => {
    if (history.state && history.state.sundayScreen === 2) history.back();
    else goTo(1);
  });

  $("#edit-system").addEventListener("click", () => {
    if (history.state && history.state.sundayScreen === 3) history.back();
    else goTo(2);
  });

  dockContinue.addEventListener("click", () => {
    if (state.screen === 1) {
      if (!validateHome()) return;
      goTo(2);
      return;
    }
    if (state.screen === 2) {
      goTo(3);
      return;
    }
    lockPlan();
  });

  window.addEventListener("popstate", (event) => {
    // Stay put until the plan has sent, so the choices on screen match the email.
    if (sending) {
      history.pushState({ sundayScreen: 3 }, "", window.location.href);
      return;
    }
    const next = event.state && event.state.sundayScreen ? event.state.sundayScreen : 1;
    if (next < 3) state.locked = false;
    if (!state.locked) {
      $("#lock-panel").hidden = false;
      $("#plan-card").hidden = true;
    }
    showScreen(next, { back: next < state.screen });
  });

  window.addEventListener("resize", updateDock);

  history.replaceState({ sundayScreen: 1 }, "", window.location.href);
  showScreen(1, { focus: false });

  const start = takeStart();
  if (start && start.place) {
    $("#cfg-place").value = start.place;
    const sourceBtn = $$("[data-source]").find((btn) => btn.dataset.source === start.source);
    if (sourceBtn) sourceBtn.click();
    if (validateHome()) goTo(2);
  }
  return state;
}
