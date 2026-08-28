import path from "node:path";

function req(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

export const env = {
  sqlitePath: req("SQLITE_PATH", "./data/nvr.db"),
  credentialKey: req("CREDENTIAL_KEY", "0123456789abcdef0123456789abcdef"),
  hookSecret: req("HOOK_SECRET", "replace-hook-secret"),
  mtxApi: req("MEDIAMTX_API", "http://127.0.0.1:9997"),
  mtxPlayback: req("MEDIAMTX_PLAYBACK", "http://127.0.0.1:9996"),
  mtxWebrtc: req("MEDIAMTX_WEBRTC", "http://127.0.0.1:8889"),
  snapshotDir: req("SNAPSHOT_DIR", "./data/snapshots"),
  storageRoots: req("STORAGE_ROOTS", "/mnt,/media,/data,/tmp").split(",").map((s) => s.trim()),
  defaultStorageRoot: path.resolve(req("DEFAULT_STORAGE_ROOT", "./data/recordings")),
  displayTz: req("DISPLAY_TZ", "Asia/Jakarta"),
  diskGuardFreePct: Number(req("DISK_GUARD_FREE_PCT", "5")),
  adminEmail: req("ADMIN_EMAIL", "admin@localhost.com"),
  adminPassword: req("ADMIN_PASSWORD", "changeme"),
};
