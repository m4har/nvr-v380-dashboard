# CCTV NVR

Self-hosted recording of IP cameras onto server storage, with a web dashboard for live preview, playback, and quota.

## Language

**Camera**:
A physical device. One host, one credential pair, one Quota shared by every Channel on it.
_Avoid_: Device, NVR, site

**Channel**:
One recorded picture of a Camera. Typically one Channel per Camera. It has a Main RTSP URL that is recorded, and optionally a Preview URL of the same picture at lower resolution.
_Avoid_: Stream, lens, camera (when you mean the Channel)

**Main**:
The RTSP path recorded to Segments, typically `/live/ch00_0`. Channel-detail live uses Main.
_Avoid_: HD, substream (when you mean Main), `ch01_*` as a second Channel on a stitched v380

**Preview**:
The RTSP path the live grid plays, typically `/live/ch00_1`. Same picture as Main, smaller. Not recorded.
_Avoid_: Substream (in UI copy), thumbnail, still

**Segment**:
One fMP4 file produced by recording a Channel. It has a start time, a duration, a byte size, and the Storage Root it was written to.
_Avoid_: Clip, recording, file (when you mean an indexed recording)

**Storage Root**:
A directory on the server where Segments live. Exactly one Root is Active and receives new recordings. Every Root remains readable for playback.
_Avoid_: Disk, volume, mount, folder

**Quota**:
The maximum total bytes a Camera may keep, summed across all of its Channels.
_Avoid_: Limit, retention days, cap (when you mean bytes)

**Retention Sweep**:
Deletion of the oldest Segments of one Camera until that Camera is back under its Quota.
_Avoid_: Cleanup, GC, janitor (when you mean the camera-scoped rule)

**Disk Guard**:
Emergency deletion of the oldest Segments across every Camera when free disk space drops below a threshold, regardless of Quota.
_Avoid_: Retention Sweep (that is per Camera)

**Active Storage Root**:
The single Storage Root that new Segments are written to.
_Avoid_: Current disk, default path

**Watch**:
Channel-detail live of Main. The live grid autoplays Preview when present.
_Avoid_: Stream, player session, preview still
