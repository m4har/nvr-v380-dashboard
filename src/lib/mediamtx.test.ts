import { test } from "node:test";
import assert from "node:assert/strict";
import { embedRtspCreds, leftoverTranscodePath, liveMtxPath, previewMtxPath, recordPathFor } from "./mediamtx";

const bare = "rtsp://192.168.1.12:554/live/ch00_0";

test("embeds user and password when both are set", () => {
  assert.equal(
    embedRtspCreds(bare, "admin", "s3cret"),
    "rtsp://admin:s3cret@192.168.1.12:554/live/ch00_0",
  );
});

test("omits userinfo when password is empty (MTX 1.20 rejects user:@host)", () => {
  assert.equal(embedRtspCreds(bare, "admin", ""), bare);
});

test("omits userinfo when username is empty", () => {
  assert.equal(embedRtspCreds(bare, "", "s3cret"), bare);
});

test("percent-encodes reserved characters in both sides", () => {
  assert.equal(
    embedRtspCreds(bare, "ad min", "p@ss:1"),
    "rtsp://ad%20min:p%40ss%3A1@192.168.1.12:554/live/ch00_0",
  );
});

test("recordPath includes MTX %path placeholder", () => {
  assert.equal(
    recordPathFor("/data/recordings"),
    "/data/recordings/%path/%Y-%m-%d_%H-%M-%S-%f",
  );
});

test("liveMtxPath never suffixes _h264; preview uses _p", () => {
  assert.equal(liveMtxPath({ mtxPath: "cam_abc_0", videoCodec: "h264" }), "cam_abc_0");
  assert.equal(liveMtxPath({ mtxPath: "cam_abc_0", videoCodec: "hevc" }), "cam_abc_0");
  assert.equal(leftoverTranscodePath("cam_abc_0"), "cam_abc_0_h264");
  assert.equal(previewMtxPath("cam_abc_0"), "cam_abc_0_p");
  assert.equal(
    liveMtxPath({ mtxPath: "cam_abc_0", previewUrl: "rtsp://cam/live/ch00_1" }, { preview: true }),
    "cam_abc_0_p",
  );
  assert.equal(liveMtxPath({ mtxPath: "cam_abc_0", previewUrl: null }, { preview: true }), "cam_abc_0");
});
