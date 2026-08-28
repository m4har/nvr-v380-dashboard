# TLS is Traefik, not Caddy

Dokploy already terminates HTTPS. Compose no longer runs Caddy. Traefik routes the dashboard only (`app:3000`).

WebRTC stays on host ports (8889, 8189 tcp/udp). ICE does not go through Traefik. App cgroup 256 MB, MediaMTX 384 MB, so a dashboard leak is killed before recording.
