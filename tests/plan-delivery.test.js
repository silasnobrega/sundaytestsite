import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { PLAN_EMAIL, sendPlan } from "../plan-delivery.js";

// Every test runs against a fake fetch, so nothing is ever sent to FormSubmit.
const realFetch = globalThis.fetch;
let calls;
let reply;
beforeEach(() => {
  calls = [];
  reply = () => {
    throw new Error("This test did not set a reply");
  };
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return reply();
  };
});
after(() => {
  globalThis.fetch = realFetch;
});

const plan = { subject: "Test plan", replyTo: "visitor@example.com", fields: { Name: "Test Visitor", Town: "Hartford" } };
const json = (body, status = 200) => () => new Response(JSON.stringify(body), { status });

test("success: resolves and posts the plan once", async () => {
  reply = json({ success: "true", message: "The form was submitted successfully." });
  await sendPlan(plan);

  assert.equal(calls.length, 1);
  const { url, options } = calls[0];
  assert.equal(url, "https://formsubmit.co/ajax/" + PLAN_EMAIL);
  assert.equal(options.method, "POST");
  assert.equal(options.headers["Content-Type"], "application/json");
  assert.equal(options.headers.Accept, "application/json");
  assert.ok(options.signal instanceof AbortSignal);
  assert.deepEqual(JSON.parse(options.body), {
    Name: "Test Visitor",
    Town: "Hartford",
    _subject: "Test plan",
    _replyto: "visitor@example.com",
    _template: "table",
  });
});

test("success: a boolean true is accepted too", async () => {
  reply = json({ success: true });
  await sendPlan(plan);
});

test("unactivated form: 200 with success \"false\" rejects with FormSubmit's message", async () => {
  reply = json({ success: "false", message: "This form needs Activation." });
  await assert.rejects(sendPlan(plan), { message: "This form needs Activation." });
});

test("a 200 that does not confirm success rejects", async () => {
  reply = json({});
  await assert.rejects(sendPlan(plan), { message: "Plan was not accepted" });
});

test("server error: rejects even if the body claims success", async () => {
  reply = json({ success: "true" }, 500);
  await assert.rejects(sendPlan(plan), { message: "Plan was not accepted" });
});

test("server error: an HTML error page rejects", async () => {
  reply = () => new Response("<h1>502 Bad Gateway</h1>", { status: 502 });
  await assert.rejects(sendPlan(plan), SyntaxError);
});

test("network failure: rejects with the fetch error", async () => {
  const failure = new TypeError("fetch failed");
  reply = () => {
    throw failure;
  };
  await assert.rejects(sendPlan(plan), (error) => error === failure);
});
