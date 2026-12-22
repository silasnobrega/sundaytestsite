export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function dots(report) {
  const items = Array.from({ length: report.tested }, (_, i) =>
    '<i class="' + (i < report.above ? "is-above" : "") + '" style="animation-delay:' + i * 25 + 'ms"></i>',
  ).join("");
  return (
    '<div class="town-dots" aria-hidden="true">' + items + "</div>" +
    '<p class="town-key" aria-hidden="true"><span class="is-above">Above guideline</span><span>Within guideline</span></p>'
  );
}

// Shared by the Learn page lookup and the /order EWG tab. Levels are listed, not charted,
// because a report can mix ppb and ppt.
export function reportHtml(report) {
  const rows = report.findings
    .map((f) => "<div><dt>" + esc(f.name) + (f.detail ? "<br><small>" + esc(f.detail) + "</small>" : "") + "</dt><dd>" + esc(f.value) + "</dd></div>")
    .join("");
  const also = report.also ? "Some homes here are served by " + esc(report.also) + " instead.<br>" : "";
  if (report.ownReport) {
    return (
      '<p class="town-stat">Measured levels from ' + esc(report.ownReport) + "</p>" +
      '<dl class="town-findings">' + rows + "</dl>" +
      '<p class="town-source">' + esc(report.utility) + '. <a href="' + esc(report.url) + '" target="_blank" rel="noopener noreferrer">View the report</a><br>' +
      also +
      "The report says all of its results met legal limits. EWG's health guidelines are stricter: 0.15 ppb for trihalomethanes and 0.1 ppb for haloacetic acids. This is utility-wide data, not a test of your tap.</p>"
    );
  }
  return (
    '<p class="town-stat"><strong>' + report.above + (report.tested ? " of " + report.tested : "") + "</strong> detected contaminants exceed EWG health guidelines</p>" +
    (report.tested ? dots(report) : "") +
    '<dl class="town-findings">' + rows + "</dl>" +
    '<p class="town-source">' + esc(report.utility) + '. <a href="' + esc(report.ewg) + '" target="_blank" rel="noopener noreferrer">View EWG report</a><br>' +
    also +
    "EWG guidelines are stricter than legal limits. This is utility-wide data, not a test of your tap.</p>"
  );
}

// For towns where we don't have EWG numbers, or where homes are split between utilities.
export function utilityHtml(utilities) {
  const rows = utilities.map((u) => {
    const href = u.url || "https://www.ewg.org/tapwater/system.php?pws=" + u.pws;
    const label = u.url ? "View 2025 report" : "View EWG report";
    const score = u.tested ? "<br><strong>" + u.above + " of " + u.tested + "</strong> contaminants above EWG guidelines" : "";
    return "<div><dt>" + esc(u.name) + score + '</dt><dd><a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + label + "</a></dd></div>";
  }).join("");
  return (
    '<p class="town-stat">' + (utilities.length > 1 ? "Your water likely comes from one of these utilities" : "Your water likely comes from this utility") + "</p>" +
    '<dl class="town-findings">' + rows + "</dl>" +
    '<p class="town-source">' +
    (utilities.some((u) => u.tested) ? "EWG guidelines are stricter than legal limits. This is utility-wide data, not a test of your tap.<br>" : "") +
    'Check your water bill to confirm. A free 10-minute kitchen-sink test checks hardness, iron, chlorine and more at your own tap.</p>'
  );
}
