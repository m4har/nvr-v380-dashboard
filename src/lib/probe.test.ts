import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyHitsWarning, isNvrHost } from "./probe";
import { pairMainPreview } from "./pair-streams";

test("empty hits: this NVR address", () => {
  assert.match(
    emptyHitsWarning({
      rtspOpen: false,
      onvif: false,
      port: 554,
      onvifPort: 8899,
      host: "201.168.0.122",
      own: true,
    }),
    /201\.168\.0\.122 is this NVR/,
  );
});

test("localhost is the NVR", () => {
  assert.equal(isNvrHost("127.0.0.1"), true);
  assert.equal(isNvrHost("localhost"), true);
});

test("empty hits: ONVIF without RTSP", () => {
  assert.match(
    emptyHitsWarning({ rtspOpen: false, onvif: true, port: 554, onvifPort: 8899 }),
    /RTSP :554 is closed/,
  );
});

test("empty hits: open RTSP, unknown paths", () => {
  assert.match(
    emptyHitsWarning({ rtspOpen: true, onvif: false, port: 554, onvifPort: 8899 }),
    /path hint/,
  );
});

test("pairs ch00_0 Main and ch00_1 Preview, ignores ch01", () => {
  const hits = [
    { url: "rtsp://cam:554/live/ch01_0", height: 2160 },
    { url: "rtsp://cam:554/live/ch00_1", height: 720 },
    { url: "rtsp://cam:554/live/ch00_0", height: 2160 },
  ];
  const p = pairMainPreview(hits);
  assert.equal(p?.main.url, "rtsp://cam:554/live/ch00_0");
  assert.equal(p?.preview?.url, "rtsp://cam:554/live/ch00_1");
});

test("preview omitted when only Main exists", () => {
  const p = pairMainPreview([{ url: "rtsp://cam:554/live/ch00_0", height: 2160 }]);
  assert.equal(p?.preview, null);
});

test("falls back to tallest hit when no ch00_0", () => {
  const p = pairMainPreview([{ url: "rtsp://cam:554/onvif1", height: 1080 }]);
  assert.equal(p?.main.url, "rtsp://cam:554/onvif1");
});
