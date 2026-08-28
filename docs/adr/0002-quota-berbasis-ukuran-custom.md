# Quota is size-based and owned by us

MediaMTX can delete by age (`recordDeleteAfter`) but not by total bytes. The product requirement is a per-Camera byte Quota (for example 10 GB), then drop oldest Segments.

We keep `recordDeleteAfter` off, index each finished Segment in SQLite (path, start, duration, bytes, Storage Root), and run a Retention Sweep on segment-complete plus a periodic safety pass. Bytes come from `stat` on the file, because the MediaMTX hook does not send size.
