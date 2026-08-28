# No JPEG stills

MediaMTX `runOnAvailable` spawned ffmpeg at 1 frame / 2 s per Channel. The live grid uses WebRTC, not those files. Idle ffmpeg does not fit 1 GB, so stills are gone and the MediaMTX image has no ffmpeg.
