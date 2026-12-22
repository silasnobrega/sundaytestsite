// Plans are emailed to this inbox by FormSubmit (formsubmit.co), so the site needs no server.
// FormSubmit holds everything back until the activation link it emails here is clicked once.
export const PLAN_EMAIL = "silas@sundaywaterct.com";
const ENDPOINT = "https://formsubmit.co/ajax/" + PLAN_EMAIL;
const TIMEOUT_MS = 15000;

// Resolves only when FormSubmit confirms it accepted the plan; rejects otherwise.
export async function sendPlan({ subject, replyTo, fields }) {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ ...fields, _subject: subject, _replyto: replyTo, _template: "table" }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const result = await response.json();
  // An unactivated form answers 200 with success "false".
  if (!response.ok || String(result.success) !== "true") {
    throw new Error(result.message || "Plan was not accepted");
  }
}
