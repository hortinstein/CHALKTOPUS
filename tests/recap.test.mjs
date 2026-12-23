import test from "node:test";
import assert from "node:assert/strict";
import { groupYears, summarize, overlap } from "../recap/stats.mjs";

function session(Dates, grades = {}) {
  return { Dates, Location: "CENTRAL ROCK", ...grades };
}

test("years come from dated sessions, sorted even across leap days", () => {
  const groups = groupYears([
    session("2024-02-29"),
    session(null),
    session("2024-01-03"),
    session("2023-12-31"),
  ]);
  assert.deepEqual(Object.keys(groups), ["2023", "2024"]);
  assert.equal(groups[2024][0].Dates, "2024-01-03");
  assert.equal(summarize(groups[2024]).monthly[1].sessions, 1);
});

test("only completed climbs count, and two sessions can share a day", () => {
  const r = summarize([
    session("2025-01-01", {
      vb_completed: 1,
      v2_completed: 4,
      v3_completed: 2,
      v6_tried: 1,
    }),
    session("2025-01-01", { v4_completed: 3 }),
    session("2025-12-31", { v5_tried: 2 }),
  ]);
  assert.deepEqual(
    [r.sessions, r.days.size, r.sends, r.hard, r.top, r.topCount],
    [3, 2, 10, 5, "V4", 3],
  );
  assert.deepEqual(r.bestDay, ["2025-01-01", 10]);
  assert.equal(r.monthly[11].sends, 0);
  assert.equal(r.average, "3.3");
});

test("matched comparisons use both boundaries inclusively", () => {
  const a = ["2024-01-01", "2024-03-01", "2024-09-24"].map((d) => session(d));
  const b = ["2025-03-01", "2025-09-24", "2025-12-01"].map((d) => session(d));
  const range = overlap(a, b);
  assert.deepEqual(range, ["03-01", "09-24"]);
  assert.equal(summarize(a, ...range).sessions, 2);
  assert.equal(summarize(b, ...range).sessions, 2);
  assert.equal(overlap(a.slice(0, 1), b), null);
  assert.equal(summarize(a, "04-01", "05-01").top, "—");
});

test("each log uses its own progress grade, including matched ranges", () => {
  const rows = [
    session("2026-02-01", { v2_completed: 3 }),
    session("2026-03-01", {
      vb_completed: 4,
      v1_completed: 2,
      v3_completed: 1,
    }),
  ];
  const alexis = summarize(rows, "03-01", "03-31", "v1");
  assert.equal(alexis.threshold, "V1");
  assert.equal(alexis.hard, 3);
  assert.equal(alexis.monthly[2].hard, 3);
  assert.equal(alexis.sends, 7);
  assert.equal(summarize(rows).hard, 1);
});
