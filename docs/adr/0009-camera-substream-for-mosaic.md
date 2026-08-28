# Camera substream for the live mosaic

v380 stitches both sensors into one Main frame (`/live/ch00_0`). A second Channel on `ch01_*` was a second HD pull of the same idea. Mosaic uses the camera Preview path (`/live/ch00_1`) as a MediaMTX on-demand path (`_p`), not ffmpeg and not a second Channel. Recording stays Main copy-as-is ([0007](./0007-h264-required-for-live.md)).
