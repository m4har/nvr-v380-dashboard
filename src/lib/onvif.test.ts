import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canonicalizeOnvifRtsp,
  clampPtzAxis,
  parseAdvertisedAudio,
  parseAudioSourceCount,
  parseMediaXAddr,
  parseProfiles,
  parseProfileTokens,
  parsePtzXAddr,
  parseStreamUri,
  parseVideoSourceCount,
} from "./onvif";
import { parsePresets } from "./onvif-ptz";

const caps = `<tt:Media><tt:XAddr>http://201.168.0.33:8899/onvif/media_service</tt:XAddr></tt:Media>`;

const profiles = `<trt:GetProfilesResponse><trt:Profiles fixed="true" token="PROFILE_000"><tt:Name>PROFILE_000</tt:Name><tt:VideoEncoderConfiguration token="V_ENC_000"><tt:Encoding>H264</tt:Encoding><tt:Resolution><tt:Width>1920</tt:Width><tt:Height>2160</tt:Height></tt:Resolution></tt:VideoEncoderConfiguration><tt:AudioEncoderConfiguration token="A_ENC_000"><tt:Encoding>AAC</tt:Encoding></tt:AudioEncoderConfiguration></trt:Profiles><trt:Profiles token="PROFILE_001"><tt:Name>PROFILE_001</tt:Name><tt:VideoEncoderConfiguration><tt:Encoding>H264</tt:Encoding><tt:Resolution><tt:Width>640</tt:Width><tt:Height>720</tt:Height></tt:Resolution></tt:VideoEncoderConfiguration></trt:Profiles></trt:GetProfilesResponse>`;

test("parses media XAddr", () => {
  assert.equal(parseMediaXAddr(caps), "http://201.168.0.33:8899/onvif/media_service");
});

test("parses profiles", () => {
  const p = parseProfiles(profiles);
  assert.equal(p.length, 2);
  assert.equal(p[0].token, "PROFILE_000");
  assert.equal(p[0].videoEncoding, "H264");
  assert.equal(p[0].audioEncoding, "AAC");
  assert.equal(p[0].width, 1920);
  assert.equal(p[0].height, 2160);
  assert.equal(p[1].width, 640);
  assert.deepEqual(parseProfileTokens(profiles), ["PROFILE_000", "PROFILE_001"]);
  assert.equal(parseAdvertisedAudio(profiles), true);
});

test("parses GetStreamUri", () => {
  assert.equal(
    parseStreamUri("<tt:Uri>rtsp://201.168.0.33/live/ch00_0</tt:Uri>"),
    "rtsp://201.168.0.33/live/ch00_0",
  );
});

test("parses PTZ XAddr and clamps velocity", () => {
  assert.equal(
    parsePtzXAddr(`<tt:PTZ><tt:XAddr>http://201.168.0.33:8899/onvif/ptz_service</tt:XAddr></tt:PTZ>`),
    "http://201.168.0.33:8899/onvif/ptz_service",
  );
  assert.equal(clampPtzAxis(2), 1);
  assert.equal(clampPtzAxis(-3), -1);
  assert.equal(clampPtzAxis(Number.NaN), 0);
});

test("parses PTZ presets", () => {
  const xml = `<tptz:GetPresetsResponse><tptz:Preset token="1"><tt:Name>Door</tt:Name></tptz:Preset></tptz:GetPresetsResponse>`;
  assert.deepEqual(parsePresets(xml), [{ token: "1", name: "Door" }]);
});

test("counts ONVIF sources", () => {
  assert.equal(parseVideoSourceCount(`<trt:VideoSources token="V_SRC_000"></trt:VideoSources>`), 1);
  assert.equal(parseAudioSourceCount(`<trt:AudioSources token="AudioSourceToken"><tt:Channels>2</tt:Channels></trt:AudioSources>`), 1);
});

test("adds default RTSP port and rewrites loopback", () => {
  assert.equal(
    canonicalizeOnvifRtsp("rtsp://201.168.0.33/live/ch00_0", "201.168.0.33"),
    "rtsp://201.168.0.33:554/live/ch00_0",
  );
  assert.equal(
    canonicalizeOnvifRtsp("rtsp://127.0.0.1:554/live/ch01_0", "201.168.0.33"),
    "rtsp://201.168.0.33:554/live/ch01_0",
  );
});
