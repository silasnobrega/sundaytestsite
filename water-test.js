import { initAddressSuggest } from "./address-suggest.js";
import { completeAddress, hasStreet, resolvePlace, takeStart } from "./configurator.js";
import { PLAN_EMAIL, sendPlan } from "./plan-delivery.js";
import { esc } from "./water-report.js";

// The free water test booking page: four fields, no system to choose.
export function initWaterTest() {
  const form = document.querySelector("#test-form");
  if (!form) return;
  const $ = (sel) => document.querySelector(sel);
  const place = $("#test-place");
  const name = $("#test-name");
  const phone = $("#test-phone");
  const time = $("#test-window");
  const submit = form.querySelector("button[type=submit]");
  const formError = $("#test-form-error");
  const live = $("#test-live");
  let sending = false;
  let source = null;

  function setError(input, message) {
    const box = $("#" + input.id + "-error");
    input.classList.toggle("is-invalid", Boolean(message));
    input.setAttribute("aria-invalid", String(Boolean(message)));
    box.hidden = !message;
    box.textContent = message;
    return !message;
  }

  function checkPlace() {
    const ok = resolvePlace(place.value).ok && hasStreet(place.value);
    return setError(place, ok ? "" : "Enter your street address and town, like 24 Main Street, Berlin.");
  }

  function validate() {
    const checks = [
      [place, checkPlace()],
      [name, setError(name, name.value.trim() ? "" : "Enter your name.")],
      [phone, setError(phone, phone.value.replace(/\D/g, "").length >= 10 ? "" : "Enter a 10-digit phone number.")],
      [time, setError(time, time.value ? "" : "Choose a time that works.")],
    ];
    const first = checks.find(([, ok]) => !ok);
    if (first) first[0].focus();
    return !first;
  }

  function fields() {
    const { town, zip } = resolvePlace(place.value);
    return {
      Name: name.value.trim(),
      Phone: phone.value.trim(),
      Address: completeAddress(place.value, town),
      Town: town ? town + ", CT" : zip,
      ...(source ? { Water: source === "well" ? "Private Well" : "City Water" } : {}),
      "Best time": time.value,
    };
  }

  function setSending(on) {
    sending = on;
    submit.disabled = on;
    submit.textContent = on ? "Sending…" : "Book My Free Test";
    if (on) live.textContent = "Sending your request";
  }

  function showSendError(sent) {
    const body = Object.entries(sent).map(([label, value]) => label + ": " + value).join("\n");
    const mail = "mailto:" + PLAN_EMAIL + "?subject=" + encodeURIComponent("Free water test") + "&body=" + encodeURIComponent(body);
    formError.innerHTML =
      'Your request didn’t send. Try again, call <a href="tel:+14752414486">475-241-4486</a>, or <a href="' + esc(mail) + '">email it to Silas</a>.';
    formError.hidden = false;
    formError.scrollIntoView({ block: "center" });
  }

  function showBooked(sent) {
    const card = $("#test-done");
    card.innerHTML =
      "<h1>Request Received</h1>" +
      '<p class="plan-lede">Silas will reach out to confirm the day and time of your free test.</p>' +
      '<dl class="sum">' +
      Object.entries(sent).filter(([label]) => label !== "Town")
        .map(([label, value]) => "<div><dt>" + esc(label) + "</dt><dd>" + esc(value) + "</dd></div>").join("") +
      "<div><dt>Cost</dt><dd>Free</dd></div></dl>" +
      '<p class="fine">Need to change something? Call <a href="tel:+14752414486">475-241-4486</a>.</p>';
    $("#test-panel").hidden = true;
    card.hidden = false;
    card.focus();
    window.scrollTo(0, 0);
    live.textContent = "Request received";
  }

  initAddressSuggest(place, checkPlace);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    formError.hidden = true;
    if (sending || !validate()) return;
    const sent = fields();
    setSending(true);
    try {
      await sendPlan({ subject: "Free water test: " + sent.Name + ", " + sent.Town, fields: sent });
      showBooked(sent);
    } catch (_) {
      showSendError(sent);
    } finally {
      setSending(false);
    }
  });

  const start = takeStart();
  if (start && start.place) {
    place.value = start.place;
    source = start.source;
  }
}
