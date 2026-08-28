import { test } from "node:test";
import assert from "node:assert/strict";
import { pickDeletions } from "./retention";

test("no deletion when under quota", () => {
  const segs = [
    { id: "a", bytes: 100, startedAt: 1 },
    { id: "b", bytes: 100, startedAt: 2 },
  ];
  assert.deepEqual(pickDeletions(segs, 200, 500), []);
});

test("deletes oldest until under quota", () => {
  const segs = [
    { id: "old", bytes: 400, startedAt: 1 },
    { id: "mid", bytes: 400, startedAt: 2 },
    { id: "new", bytes: 300, startedAt: 3 },
  ];
  assert.deepEqual(pickDeletions(segs, 1100, 500), ["old", "mid"]);
});

test("stops once remaining fits", () => {
  const segs = [
    { id: "a", bytes: 10, startedAt: 1 },
    { id: "b", bytes: 10, startedAt: 2 },
  ];
  assert.deepEqual(pickDeletions(segs, 20, 15), ["a"]);
});
