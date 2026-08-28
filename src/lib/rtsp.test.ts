import { test } from "node:test";
import assert from "node:assert/strict";
import { rtspPathname, rtspUrl } from "./rtsp";

test("parses RTSP pathname", () => {
  assert.equal(rtspPathname("rtsp://201.168.0.33:554/live/ch00_0"), "/live/ch00_0");
});

test("builds RTSP URL", () => {
  assert.equal(rtspUrl("201.168.0.33", 554, "live/ch01_0"), "rtsp://201.168.0.33:554/live/ch01_0");
});
