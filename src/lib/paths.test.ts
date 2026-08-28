import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { isPathInside, listAllowedDirs, parentIfAllowed } from "./paths";

test("accepts a child of the root", () => {
  const root = path.resolve("/data/recordings");
  const child = path.resolve("/data/recordings/cam1");
  assert.equal(isPathInside(child, root), true);
});

test("rejects parent traversal", () => {
  const root = path.resolve("/data/recordings");
  const child = path.resolve("/data/recordings/../etc");
  assert.equal(isPathInside(child, root), false);
});

test("rejects a sibling path", () => {
  const root = path.resolve("/data/recordings");
  const child = path.resolve("/etc/passwd");
  assert.equal(isPathInside(child, root), false);
});

test("listAllowedDirs skips missing roots and keeps existing ones", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nvr-root-"));
  const listed = listAllowedDirs(["/this/path/does-not-exist-nvr", dir]);
  assert.deepEqual(
    listed.map((e) => e.path),
    [fs.realpathSync(dir)],
  );
});

test("parentIfAllowed returns null at an allowlisted root", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nvr-root-"));
  const real = fs.realpathSync(dir);
  assert.equal(parentIfAllowed(real, [real]), null);
});
