import fs from "node:fs";
import path from "node:path";

export function isPathInside(child: string, parent: string): boolean {
  const rel = path.relative(path.resolve(parent), path.resolve(child));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

export function resolveUnderAllowlist(input: string, roots: string[]): string {
  if (!input || input.includes("\0")) throw new Error("Invalid path");
  const resolved = path.resolve(input);
  let real: string;
  try {
    real = fs.existsSync(resolved) ? fs.realpathSync(resolved) : resolved;
  } catch {
    throw new Error("Path not readable");
  }
  const ok = roots.some((root) => {
    const r = path.resolve(root);
    const realRoot = fs.existsSync(r) ? fs.realpathSync(r) : r;
    return isPathInside(real, realRoot);
  });
  if (!ok) throw new Error("Path is outside allowed storage roots");
  return real;
}

export function allowlist(roots: string[]): string[] {
  const out: string[] = [];
  for (const root of roots) {
    const r = path.resolve(root);
    let real = r;
    try {
      if (fs.existsSync(r)) real = fs.realpathSync(r);
    } catch {
      real = r;
    }
    if (!out.includes(real)) out.push(real);
  }
  return out;
}

export function listAllowedDirs(roots: string[]): { name: string; path: string; dir: boolean }[] {
  return allowlist(roots)
    .filter((p) => {
      try {
        return fs.existsSync(p) && fs.statSync(p).isDirectory();
      } catch {
        return false;
      }
    })
    .map((p) => ({ name: p, path: p, dir: true }));
}

export function parentIfAllowed(dir: string, roots: string[]): string | null {
  const resolved = path.resolve(dir);
  const allowed = allowlist(roots);
  if (allowed.some((root) => root === resolved)) return null;
  const parent = path.dirname(resolved);
  if (parent === resolved) return null;
  const ok = allowed.some((root) => isPathInside(parent, root));
  return ok ? parent : null;
}

export function listDirSafe(dir: string, roots: string[]): { name: string; path: string; dir: boolean }[] {
  const resolved = resolveUnderAllowlist(dir, roots);
  const st = fs.statSync(resolved);
  if (!st.isDirectory()) throw new Error("Not a directory");
  return fs
    .readdirSync(resolved, { withFileTypes: true })
    .filter((d) => d.name !== "." && d.name !== "..")
    .map((d) => ({
      name: d.name,
      path: path.join(resolved, d.name),
      dir: d.isDirectory(),
    }))
    .sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name));
}
