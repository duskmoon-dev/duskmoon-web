#!/usr/bin/env node
/** Pin design output without making the consuming build depend on Bun or YAML. */
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  readFile,
  writeFile,
  mkdir,
  rename,
  rm,
  lstat,
} from "node:fs/promises";
import { dirname, resolve, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const value = (name) =>
  args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const source = value("--source");
const requestedCommit = value("--commit");
const development = args.includes("--development");
const check = args.includes("--check");
if (!source || (!requestedCommit && !development)) {
  throw new Error(
    "Usage: node scripts/icons/sync.mjs --source ../design --commit <40-hex SHA> [--check]. Use --development only for an explicitly unpinned local preview.",
  );
}
const sourceRoot = resolve(source);
const git = (...parameters) =>
  execFileSync("git", ["-C", sourceRoot, ...parameters], {
    encoding: "utf8",
  }).trim();
const head = git("rev-parse", "HEAD");
const dirty = Boolean(git("status", "--porcelain"));
if (
  !development &&
  (!/^[0-9a-f]{40}$/.test(requestedCommit ?? "") ||
    head !== requestedCommit ||
    dirty)
) {
  throw new Error(
    "A production sync requires the exact clean design HEAD matching --commit. Commit design source and generated output first.",
  );
}
const generated = join(sourceRoot, "generated/icons");
const manifestBytes = await readFile(join(generated, "manifest.json"));
const manifest = JSON.parse(manifestBytes);
const hash = (data) => createHash("sha256").update(data).digest("hex");
const committed = new Map();
if (!development) {
  for (const line of git("ls-tree", "-r", "HEAD", "--", "generated/icons").split("\n")) {
    const match = /^(100644|100755) blob ([0-9a-f]{40})\tgenerated\/icons\/(.+)$/.exec(line);
    if (match) committed.set(match[3], match[2]);
  }
}
function verifyCommitBlob(path, bytes) {
  if (development) return;
  const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
  if (committed.get(path) !== blob) {
    throw new Error(`Generated output does not belong to the pinned Git commit: ${path}`);
  }
}
verifyCommitBlob("manifest.json", manifestBytes);
const safe = (path) =>
  typeof path === "string" &&
  path.length > 0 &&
  !path.includes("\\") &&
  !path.startsWith("/") &&
  path.split("/").every((part) => part && part !== "." && part !== "..");
if (
  manifest.schemaVersion !== 1 ||
  !manifest.files ||
  !Array.isArray(manifest.managedPaths)
) {
  throw new Error("Unsupported icon manifest");
}
const verified = new Map();
for (const [path, expected] of Object.entries(manifest.files)) {
  if (!safe(path) || !/^[0-9a-f]{64}$/.test(expected))
    throw new Error(`Invalid manifest path/hash: ${path}`);
  const file = join(generated, path);
  if (!(await lstat(file)).isFile())
    throw new Error(`Generated output must be a regular file: ${path}`);
  const bytes = await readFile(file);
  if (hash(bytes) !== expected)
    throw new Error(`Generated file hash mismatch: ${path}`);
  verifyCommitBlob(path, bytes);
  verified.set(path, bytes);
}
for (const path of manifest.managedPaths) {
  if (!safe(path) || (path !== "manifest.json" && !verified.has(path)))
    throw new Error(`Unverified managed path: ${path}`);
}
const targets = new Map();
for (const [path, bytes] of verified) {
  if (path.startsWith("ts/"))
    targets.set(`packages/engines/icons/src/generated/${path.slice(3)}`, bytes);
  if (path.startsWith("rust/"))
    targets.set(
      `yew/packages/duskmoon/src/icons/generated/${path.slice(5)}`,
      bytes,
    );
  if (path === "elixir/icons.ex")
    targets.set(
      "phoenix/apps/duskmoon_phoenix/lib/duskmoon_phoenix/generated/icons.ex",
      bytes,
    );
}
if (
  !targets.has("packages/engines/icons/src/generated/types.ts") ||
  !targets.has("yew/packages/duskmoon/src/icons/generated/mod.rs") ||
  !targets.has(
    "phoenix/apps/duskmoon_phoenix/lib/duskmoon_phoenix/generated/icons.ex",
  )
) {
  throw new Error(
    "Manifest is missing a required TypeScript, Rust, or Elixir target",
  );
}
// Native select backgrounds cannot inherit page currentColor through a data URL.
// Use original geometry with the existing neutral affordance color; the origin
// SVG and all other adapter output retain currentColor.
const select = manifest.icons.find((icon) => icon.id === "ui:chevron-down");
const selectPath = select?.files?.svg?.outline;
const selectSvg = verified.get(selectPath)?.toString();
if (!selectSvg)
  throw new Error(
    "Missing original chevron-down SVG for native select affordance",
  );
const dataUrl = `url("data:image/svg+xml,${encodeURIComponent(selectSvg.replaceAll("currentColor", "#6b7280").trim())}")`;
targets.set(
  "packages/css/core/src/icons/select.ts",
  Buffer.from(
    `// Generated by scripts/icons/sync.mjs from the pinned original design catalog.\nexport const originalSelectBackground = ${JSON.stringify(dataUrl)};\n`,
  ),
);
targets.set(
  "packages/css/core/src/icons/select.css",
  Buffer.from(
    `/* Generated from original ui:chevron-down; do not edit geometry here. */\n:where(.select) { --dm-original-select-arrow: ${dataUrl}; }\n`,
  ),
);
const lock = {
  schemaVersion: 1,
  source: "https://github.com/duskmoon-dev/design",
  sourceCommit: development ? null : head,
  upstreamBaseCommit: head,
  uncommitted: development,
  developmentSnapshot: development ? { sourceHead: head, dirty } : undefined,
  catalogVersion: manifest.catalogVersion,
  generatorVersion: manifest.generatorVersion,
  contentHash: manifest.contentHash,
  sourceHash: manifest.sourceHash,
  manifestHash: hash(manifestBytes),
  iconCount: manifest.iconCount,
  files: Object.fromEntries(
    [...targets]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([path, bytes]) => [path, hash(bytes)]),
  ),
};
targets.set(
  "icons.lock.json",
  Buffer.from(`${JSON.stringify(lock, null, 2)}\n`),
);
let previous;
try {
  previous = JSON.parse(await readFile(join(root, "icons.lock.json"), "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const obsolete = Object.keys(previous?.files ?? {}).filter(
  (path) => !targets.has(path),
);
const allowedTarget = (path) =>
  safe(path) &&
  (path.startsWith("packages/engines/icons/src/generated/") ||
    path.startsWith("yew/packages/duskmoon/src/icons/generated/") ||
    path ===
      "phoenix/apps/duskmoon_phoenix/lib/duskmoon_phoenix/generated/icons.ex" ||
    path.startsWith("packages/css/core/src/icons/"));
for (const path of obsolete)
  if (!allowedTarget(path))
    throw new Error(`Unexpected previously managed target: ${path}`);
if (check) {
  const differences = [];
  for (const [path, bytes] of targets) {
    try {
      if (!(await readFile(join(root, path))).equals(bytes))
        differences.push(path);
    } catch (error) {
      if (error.code === "ENOENT") differences.push(path);
      else throw error;
    }
  }
  differences.push(...obsolete);
  if (differences.length)
    throw new Error(`Pinned icon output is stale: ${differences.join(", ")}`);
  console.log(
    `Verified ${manifest.iconCount} original icons against ${lock.sourceCommit ?? "an unpinned development snapshot"}.`,
  );
} else {
  // Stage and verify every file before replacing anything. Rename is atomic per
  // file; retain bytes for rollback so a failed multi-target update is restored.
  const transaction = join(root, `.icons-sync-${randomUUID()}`);
  const prior = new Map();
  const changed = [];
  try {
    for (const [path, bytes] of targets) {
      const staged = join(transaction, path);
      await mkdir(dirname(staged), { recursive: true });
      await writeFile(staged, bytes);
      if (hash(await readFile(staged)) !== hash(bytes))
        throw new Error(`Staging mismatch: ${path}`);
    }
    for (const path of [...targets.keys(), ...obsolete]) {
      try {
        prior.set(path, await readFile(join(root, path)));
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        prior.set(path, null);
      }
    }
    for (const path of targets.keys()) {
      const destination = join(root, path);
      if (relative(root, destination).startsWith(`..${sep}`))
        throw new Error("Target escaped repository");
      await mkdir(dirname(destination), { recursive: true });
      await rename(join(transaction, path), destination);
      changed.push(path);
    }
    for (const path of obsolete) {
      await rm(join(root, path), { force: true });
      changed.push(path);
    }
  } catch (error) {
    for (const path of changed.reverse()) {
      const bytes = prior.get(path);
      if (bytes === null) await rm(join(root, path), { force: true });
      else await writeFile(join(root, path), bytes);
    }
    throw error;
  } finally {
    await rm(transaction, { recursive: true, force: true });
  }
  console.log(
    `Synced ${manifest.iconCount} original icons. ${development ? "DEVELOPMENT SNAPSHOT: not pinned to a release commit." : `Pinned to ${head}.`}`,
  );
}
