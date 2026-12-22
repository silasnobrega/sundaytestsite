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
