import { expect, test } from "vitest";
import { makeOrders, runNight } from "../src/sync";

const today = "2026-03-10";
const stored = makeOrders(100);

test("a normal night saves the new copy and runs the checks", () => {
  const source = makeOrders(104);
  const night = runNight(stored, source, today);
  expect(night.saved).toBe(true);
  expect(night.stored).toBe(source);
  expect(night.checks).toHaveLength(3);
});

test("an empty source keeps last night's copy and skips the checks", () => {
  const night = runNight(stored, [], today);
  expect(night).toMatchObject({ saved: false, checks: [] });
  expect(night.stored).toBe(stored);
});

test("a drop of exactly 20% saves; one order more is refused", () => {
  expect(runNight(stored, makeOrders(80), today).saved).toBe(true);
  expect(runNight(stored, makeOrders(79), today).saved).toBe(false);
});

test("the first ever run has nothing to compare with", () => {
  expect(runNight([], makeOrders(5), today).saved).toBe(true);
});

test("each check counts only its own problem", () => {
  const night = runNight([], [
    { id: 1, status: "open", due: "2026-03-09", mechanic: "Ana" },
    { id: 2, status: "open", due: today, mechanic: null },
    { id: 3, status: "done", due: "2026-01-01", mechanic: null },
    { id: 1, status: "done", due: today, mechanic: "Ben" },
  ], today);
  expect(night.checks.map((c) => c.count)).toEqual([1, 1, 1]);
});
