# Retention Sweep and Disk Guard run in the app process

A second Node (`npx tsx` worker container) is another heap on the same SQLite file. On a 1 GB VPS that second runtime is the first thing that OOMs.

The 5-minute tick starts from Next instrumentation in the app process. If the dashboard dies, sweeps pause until it restarts. Recording in MediaMTX continues.
