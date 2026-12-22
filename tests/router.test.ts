import { expect, test } from "vitest";
import { createRouter, sign } from "../src/router";

const SECRET = "demo-secret";
const body = (over = {}) =>
  JSON.stringify({ id: "evt_1", title: "Where is my bike?", category: "order-status", ...over });

test("a signed, routine request goes to the agent", async () => {
  const handle = createRouter(SECRET);
  expect(await handle(body(), await sign(body(), SECRET))).toMatchObject({ status: 200, outcome: "agent" });
});

test("a changed body is refused, and does not use up the event id", async () => {
  const handle = createRouter(SECRET);
  const signature = await sign(body(), SECRET);
  expect(await handle(body({ category: "refund" }), signature)).toMatchObject({ status: 401, outcome: "rejected" });
  expect(await handle(body(), signature)).toMatchObject({ outcome: "agent" });
});

test("missing and malformed signatures are refused", async () => {
  const handle = createRouter(SECRET);
  for (const bad of ["", "zz", "abc"]) expect(await handle(body(), bad)).toMatchObject({ status: 401 });
});

test("the same event delivered twice is handled once, even at the same moment", async () => {
  const handle = createRouter(SECRET);
  const signature = await sign(body(), SECRET);
  const results = await Promise.all([handle(body(), signature), handle(body(), signature)]);
  expect(results.map((r) => r.outcome).sort()).toEqual(["agent", "duplicate"]);
});

test("money goes to a person; an unknown category goes to triage", async () => {
  const handle = createRouter(SECRET);
  for (const [id, category, owner] of [["a", "refund", "Store manager"], ["b", "constructor", "Triage desk"]]) {
    const b = body({ id, category });
    expect(await handle(b, await sign(b, SECRET))).toMatchObject({ outcome: "person", owner });
  }
});

test("a signed body that is not a valid event is a 400", async () => {
  const handle = createRouter(SECRET);
  for (const b of ["not json", "null", '{"id":1}']) {
    expect(await handle(b, await sign(b, SECRET))).toMatchObject({ status: 400 });
  }
});
