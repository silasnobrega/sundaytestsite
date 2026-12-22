import { SUNDAY_WATER } from "./water-data.js";
import { EWG_STATE_URL } from "./ewg-data.js";
import { initAddressSuggest, usualSource } from "./address-suggest.js";
import { reportFor, resolvePlace, saveStart, utilitiesFor } from "./configurator.js";
import { reasonFor, recommend } from "./recommend.js";
import { esc, reportHtml, utilityHtml } from "./water-report.js";

const EXAMPLE_TOWN = "Berlin";

function matchHtml(source) {
  const system = SUNDAY_WATER.systems[recommend(source)];
  return (
    '<div class="town-match"><p><span>Your match</span><strong>' + esc(system.name) + " · " + esc(system.priceLabel) + "</strong></p>" +
    '<a class="btn btn-ink" href="/order" data-continue>Continue</a>' +
    '<p class="town-why">' + esc(reasonFor(source).join(" ")) + ' Not ready to choose? <a href="/water-test" data-continue>Book a free water test</a>.</p></div>'
  );
}

function resultHtml(label, town, source) {
  const report = reportFor(town, source);
  const utilities = utilitiesFor(town, source);
  let body;
  if (source === "well") {
    body =
      '<p class="town-stat">Private wells aren\'t covered by EWG utility reports</p>' +
      '<p class="town-source">A free 10-minute kitchen-sink test checks hardness, iron, and more at your tap.</p>';
  } else if (report) {
    body = reportHtml(report);
  } else if (utilities) {
    body = utilityHtml(utilities);
  } else {
    body =
      '<p class="town-stat">Look up your utility on EWG</p>' +
      '<p class="town-source">We don\'t have your utility\'s report on this page yet. <a href="' + EWG_STATE_URL +
      '" target="_blank" rel="noopener noreferrer">View Connecticut EWG reports</a></p>';
  }
  return '<p class="town-label">' + esc(label) + "</p>" + body + matchHtml(source);
}

export function initTownCheck() {
  const form = document.querySelector("#town-form");
  if (!form) return;
  const input = form.querySelector("#town-place");
  const error = form.querySelector("#town-error");
  const panel = document.querySelector("#town-result");
  const buttons = [...form.querySelectorAll("[data-town-source]")];
  let source = "city";
  let picked = false;
  let shown = null;

  function setSource(next) {
    source = next;
    buttons.forEach((btn) => {
      const on = btn.dataset.townSource === next;
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", String(on));
    });
  }

  // Until the visitor chooses, start from how most homes in the town get their water.
  function guessSource(town) {
    if (!picked) setSource(usualSource(town) || "city");
  }

  function setError(message) {
    error.hidden = !message;
    error.textContent = message;
    input.classList.toggle("is-invalid", Boolean(message));
    input.setAttribute("aria-invalid", String(Boolean(message)));
  }

  const address = initAddressSuggest(input, (text) => {
    setError("");
    guessSource(resolvePlace(text).town);
  });

  function render() {
    panel.innerHTML = resultHtml(shown.town ? shown.town + ", CT" : shown.zip, shown.town, source);
  }

  panel.innerHTML =
    '<p class="town-label">Example: ' + EXAMPLE_TOWN + ", CT</p>" + reportHtml(reportFor(EXAMPLE_TOWN, "city"));

  buttons.forEach((btn) => btn.addEventListener("click", () => {
    picked = true;
    setSource(btn.dataset.townSource);
    if (shown) render();
  }));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const place = resolvePlace(input.value);
    setError(place.ok ? "" : "Pick your address from the list, or add your Connecticut town or ZIP.");
    if (!place.ok) {
      input.focus();
      address.suggest();
      return;
    }
    guessSource(place.town);
    shown = { ...place, text: input.value.trim() };
    render();
    panel.focus({ preventScroll: true });
    if (window.matchMedia("(max-width: 899px)").matches) panel.scrollIntoView({ block: "start" });
  });

  panel.addEventListener("click", (event) => {
    if (event.target.closest("[data-continue]")) saveStart({ place: shown.text, source });
  });
}
