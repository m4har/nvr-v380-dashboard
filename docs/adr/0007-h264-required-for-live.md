# Live and playback assume H.264

Supersedes [0004-transcode-hanya-saat-ditonton.md](./0004-transcode-hanya-saat-ditonton.md).

Browsers play H.264 over WebRTC. On-demand `_h264` ffmpeg was the 1 GB killer. HEVC Channels still record stream-copy; live and rewind tell the operator to set the Camera to H.264. No libx264 path is created.
