# MediaMTX is the media engine

Next.js cannot speak RTSP. Rolling our own ffmpeg process-per-stream would mean we own segmentation, crash recovery, WebRTC, and playback muxing. Frigate is a full NVR with an AI stack and its own UI, which would make this dashboard redundant.

MediaMTX already pulls RTSP, writes fMP4 segments, serves HTTP playback, and exposes WHEP for live view, plus a control API so paths can be added without a restart. We write only what it does not do: size-based Quota, the dashboard, auth, and config reconciliation.
