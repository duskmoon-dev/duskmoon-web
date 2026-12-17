#!/usr/bin/env bun
/** Generate Web package sources from a trusted design checkout. */
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  readFile,
  writeFile,
  mkdir,
  lstat,
  rename,
  rm,
  realpath,
} from "node:fs/promises";
import { dirname, resolve, join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { emitPackages } from "./emit.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const value = (name) =>
  args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const source = value("--source");
const requestedCommit = value("--commit");
const development = args.includes("--development");
const check = args.includes("--check");
if (!source || development === args.includes("--commit")) {
  throw new Error(
    "Usage: bun scripts/icons/sync.mjs --source ../design --commit <40-hex SHA> [--check]. Use --development only for an explicitly unpinned local preview.",
  );
}
const sourceRoot = await realpath(source);
const git = (...parameters) =>
  execFileSync("git", ["-C", sourceRoot, ...parameters], {
    encoding: "utf8",
  }).trim();
if ((await realpath(git("rev-parse", "--show-toplevel"))) !== sourceRoot)
  throw new Error("--source must be the design repository root");
const head = git("rev-parse", "HEAD");
// Also reject ignored files inside the raw source and reader trees.
const dirty = Boolean(
  git("status", "--porcelain", "--untracked-files=all") ||
  git("ls-files", "--others", "--", "icons", "scripts/icons"),
);
if (
  !development &&
  (!/^[0-9a-f]{40}$/.test(requestedCommit ?? "") ||
    head !== requestedCommit ||
    dirty)
) {
  throw new Error(
    "A production sync requires the exact clean design HEAD matching --commit.",
  );
}

// A clean status can still hide local changes to files marked assume-unchanged.
// Verify every reader and raw source blob before loading the catalog.
if (!development) {
  const entries = git("ls-tree", "-rz", "HEAD", "--", "icons", "scripts/icons");
  for (const entry of entries.split("\0").filter(Boolean)) {
    const match = /^(?:100644|100755) blob ([0-9a-f]{40})\t(.+)$/s.exec(entry);
    if (!match)
      throw new Error("Expected only regular files in the design sources");
    const [, expected, path] = match;
    const file = join(sourceRoot, path);
    if (!(await lstat(file)).isFile())
      throw new Error(`Invalid source: ${path}`);
    const content = await readFile(file);
    const actual = createHash("sha1")
      .update(`blob ${content.length}\0`)
      .update(content)
      .digest("hex");
    if (actual !== expected)
      throw new Error(`Source differs from the pinned commit: ${path}`);
  }
}

// Only the platform-neutral reader is shared. No upstream build or package
// outputs are needed. Review the source checkout before running generation.
const reader = pathToFileURL(join(sourceRoot, "scripts/icons/build.ts"));
const { readCatalog } = await import(reader.href);
const catalog = readCatalog(sourceRoot);
const {
  spdx,
  credit,
  source: artworkSource,
  url,
} = catalog.uiArtworkLicense ?? {};
if (
  spdx !== "CC-BY-NC-ND-4.0" ||
  url !== "https://creativecommons.org/licenses/by-nc-nd/4.0/"
) {
  throw new Error("Review the design UI artwork license before syncing");
}
const notices = [
  "SPDX-License-Identifier: " + spdx,
  credit,
  artworkSource,
  url,
];
for (const icon of catalog.icons) {
  if (!icon.id.startsWith("ui:")) continue;
  for (const [variant, { svg }] of Object.entries(icon.variants)) {
    if (!notices.every((value) => value && svg.includes(value))) {
      throw new Error(`Missing UI artwork notice on ${icon.id}/${variant}`);
    }
  }
}
const targets = emitPackages(catalog);
const hash = (data) => createHash("sha256").update(data).digest("hex");
const safe = (path) =>
  typeof path === "string" &&
  path.length > 0 &&
  !path.includes("\\") &&
  !path.startsWith("/") &&
  path.split("/").every((part) => part && part !== "." && part !== "..");
const lock = {
  schemaVersion: 2,
  source: "https://github.com/duskmoon-dev/design",
  sourceCommit: development ? null : head,
  upstreamBaseCommit: head,
  uncommitted: development,
  developmentSnapshot: development ? { sourceHead: head, dirty } : undefined,
  catalogVersion: catalog.catalogVersion,
  generatorVersion: catalog.generatorVersion,
  contentHash: catalog.contentHash,
  sourceHash: catalog.sourceHash,
  uiArtworkLicense: catalog.uiArtworkLicense,
  iconCount: catalog.icons.length,
  files: Object.fromEntries(
    [...targets]
      .sort(([a], [b]) => a.localeCompare(b, "en"))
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
    path.startsWith("yew/packages/icons/src/generated/") ||
    path === "phoenix/apps/duskmoon_icons/lib/duskmoon/icons/generated.ex" ||
    path.startsWith("packages/css/core/src/icons/"));
for (const path of [...targets.keys(), ...obsolete])
  if (path !== "icons.lock.json" && !allowedTarget(path))
    throw new Error(`Unexpected managed target: ${path}`);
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
    `Verified ${catalog.icons.length} original icons against ${lock.sourceCommit ?? "an unpinned development snapshot"}.`,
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
    `Generated ${catalog.icons.length} original icons. ${development ? "DEVELOPMENT SNAPSHOT: not pinned to a release commit." : `Pinned to ${head}.`}`,
  );
}
