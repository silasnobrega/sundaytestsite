import { SUNDAY_WATER } from "./water-data.js";
import { EWG_STATE_URL } from "./ewg-data.js";
import { esc, recommend, reportFor, resolvePlace, saveStart } from "./configurator.js";

const EXAMPLE_TOWN = "Berlin";

function dots(report) {
  const items = Array.from({ length: report.tested }, (_, i) =>
    '<i class="' + (i < report.above ? "is-above" : "") + '" style="animation-delay:' + i * 25 + 'ms"></i>',
  ).join("");
  return (
    '<div class="town-dots" aria-hidden="true">' + items + "</div>" +
    '<p class="town-key" aria-hidden="true"><span class="is-above">Above guideline</span><span>Within guideline</span></p>'
  );
}

function reportHtml(report) {
  const rows = report.findings
    .map((f) => "<div><dt>" + esc(f.name) + "</dt><dd>" + esc(f.value) + "</dd></div>")
    .join("");
  return (
    '<p class="town-stat"><strong>' + report.above + " of " + report.tested + "</strong> detected contaminants exceed EWG health guidelines</p>" +
    dots(report) +
    '<dl class="town-findings">' + rows + "</dl>" +
    '<p class="town-source">' + esc(report.utility) + '. <a href="' + esc(report.ewg) + '" target="_blank" rel="noopener noreferrer">View EWG report</a><br>' +
    "EWG guidelines are stricter than legal limits. This is utility-wide data, not a test of your tap.</p>"
  );
}

function matchHtml(source) {
  const system = SUNDAY_WATER.systems[recommend(source)];
  return (
    '<div class="town-match"><p><span>Your match</span><strong>' + esc(system.name) + " · " + esc(system.priceLabel) + "</strong></p>" +
    '<a class="btn btn-ink" href="/order" data-continue>Continue</a></div>'
  );
}

function resultHtml(label, town, source) {
  const report = reportFor(town, source);
  let body;
  if (source === "well") {
    body =
      '<p class="town-stat">Private wells aren\'t covered by EWG utility reports</p>' +
      '<p class="town-source">A free 10-minute kitchen-sink test checks hardness, iron, and more at your tap.</p>';
  } else if (report) {
    body = reportHtml(report);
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

  const list = form.querySelector("#town-list");
  Object.keys(SUNDAY_WATER.towns).sort().forEach((town) => {
    const option = document.createElement("option");
    option.value = town + ", CT";
    list.appendChild(option);
  });

  function setSource(next) {
    source = next;
    buttons.forEach((btn) => {
      const on = btn.dataset.townSource === next;
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", String(on));
    });
  }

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
    error.hidden = place.ok;
    error.textContent = place.ok ? "" : "Enter a Connecticut address, town, or 5-digit ZIP that starts with 06.";
    input.classList.toggle("is-invalid", !place.ok);
    input.setAttribute("aria-invalid", String(!place.ok));
    if (!place.ok) {
      input.focus();
      return;
    }
    // Until the visitor chooses, start from how most homes in the town get their water.
    if (!picked) {
      const town = SUNDAY_WATER.towns[place.town];
      setSource(town && town.water === "well" ? "well" : "city");
    }
    shown = { ...place, text: input.value.trim() };
    render();
    panel.focus({ preventScroll: true });
    if (window.matchMedia("(max-width: 899px)").matches) panel.scrollIntoView({ block: "start" });
  });

  panel.addEventListener("click", (event) => {
    if (event.target.closest("[data-continue]")) saveStart({ place: shown.text, source });
  });
}
