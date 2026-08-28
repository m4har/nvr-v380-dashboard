import { test } from "node:test";
import assert from "node:assert/strict";
import { findGaps } from "./timeline";

test("detects a hole between two segments", () => {
  const gaps = findGaps(
    [
      { start: 0, end: 100 },
      { start: 200, end: 300 },
    ],
    0,
    300,
  );
  assert.deepEqual(gaps, [{ start: 100, end: 200 }]);
});

test("contiguous segments are not a hole", () => {
  const gaps = findGaps(
    [
      { start: 0, end: 100 },
      { start: 100, end: 200 },
    ],
    0,
    200,
  );
  assert.deepEqual(gaps, []);
});

test("leading and trailing holes in the window", () => {
  const gaps = findGaps([{ start: 50, end: 80 }], 0, 100);
  assert.deepEqual(gaps, [
    { start: 0, end: 50 },
    { start: 80, end: 100 },
  ]);
});
