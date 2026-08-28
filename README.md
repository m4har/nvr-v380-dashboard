# NVR

Self-hosted camera recording. Next.js console, MediaMTX for RTSP ingest, SQLite for index and login. Public landing is the Railway-facing SaaS page. The live grid lives at `/live` after sign-in.

## Product screens (Playwright)

Captured by `npm run test:capture` (Chromium, 1440x900, dark).

### Landing

![NVR landing page](docs/screenshots/landing.png)

Record RTSP to disk you control, with a per-camera quota and browser review.

### Sign in

![NVR sign in](docs/screenshots/login.png)

Local auth. No public registration. Admin is seeded from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## Development (local)

Need Node 22 and ffprobe on PATH (Test connection uses ffprobe). Docker is used for MediaMTX.

Login and the dashboard work without MediaMTX. **Save camera does not.** The app registers each Channel on the MediaMTX control API (`MEDIAMTX_API`, default `http://127.0.0.1:9997`). If that port is closed you get: `MediaMTX is not running at http://127.0.0.1:9997`.

### 1. Env and database

```bash
cp .env.example .env
npm install
npx playwright install chromium
npm run db:seed
```

Keep `MEDIAMTX_API=http://127.0.0.1:9997` while Next runs on the host.

### 2. MediaMTX (required before adding cameras)

```bash
mkdir -p data/recordings
docker compose up -d --build mediamtx
curl -sf http://127.0.0.1:9997/v3/config/global/get >/dev/null
```

A 200 from curl means the API is up. Logs: `docker compose logs -f mediamtx`. Stop: `docker compose stop mediamtx`.

Published ports: `9997` API, `8554` RTSP, `8889` WebRTC, `9996` playback, `8189` ICE.

### 3. App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign in (`ADMIN_EMAIL` / `ADMIN_PASSWORD`), then **Health**. Empty cameras with no MediaMTX error is fine; Save camera will still fail if step 2 was skipped.

Quota sweep and Disk Guard run inside the Next process (every 5 minutes). `npm run worker` is optional if you want that loop without the dashboard.

### Cameras

One Camera (one LAN IP), one Channel. Test connection, then Save: records `/live/ch00_0` (Main) and plays `/live/ch00_1` (Preview) on the live grid. See `/help/v380` for unlocking RTSP. If you already saved two HD Channels, delete the Camera and add it again.

## Tests

```bash
npm test                 # quota, path allowlist, timeline gaps
npm run test:capture     # writes docs/screenshots/*.png
```

## Deployment

Recording needs the Next app and MediaMTX on the same private LAN as the cameras. Do not port-forward camera RTSP. Prefer H.264 on the Camera. Live grid plays Preview; channel detail and recording use Main.

This stack is sized for about **1 GB RAM** (one Camera, one Channel with Preview, one viewer). Do not run Caddy next to Dokploy Traefik.

### Docker Compose (app + MediaMTX)

Supported self-host path. Set at least `HOOK_SECRET`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CREDENTIAL_KEY`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env`. Compose overrides `MEDIAMTX_API` to `http://mediamtx:9997` inside the app container.

On Dokploy, Traefik should route the public host to `app:3000` only. Publish MediaMTX `8889` and `8189` tcp/udp on the VPS. Set `WEBRTC_ADDITIONAL_HOSTS` to the public or LAN IP browsers use, or ICE fails. Set `HOOK_APP_URL=http://app:3000` (default in Compose). Local MediaMTX-only with Next on the host: `HOOK_APP_URL=http://host.docker.internal:3000`.

```bash
docker compose up --build -d
```

App is on `3000` (cgroup 256 MB). MediaMTX is 384 MB. Check the API: `curl -sf http://127.0.0.1:9997/v3/config/global/get`.

### Railway

`railway.toml` runs the Next dashboard only (`npm run start`). It does not start MediaMTX.

Use Railway for the public landing and sign-in UI if you want. For recording, either:

- Point `MEDIAMTX_API`, `MEDIAMTX_PLAYBACK`, and `MEDIAMTX_WEBRTC` at a MediaMTX instance the Railway process can reach (same VPC / private network), or
- Deploy the full stack with Docker Compose on a VPS instead.

Set at least `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (HTTPS origin), `CREDENTIAL_KEY`, `HOOK_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Persist `SQLITE_PATH` and the recording directory on a volume.

```bash
railway up
```

## V380

RTSP is off by default. Follow `/help/v380` after sign-in. Audio is not present on V380 RTSP.
