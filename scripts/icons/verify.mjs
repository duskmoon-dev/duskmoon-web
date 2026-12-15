#!/usr/bin/env node
/** Verify checked-in snapshots without fetching design or running its generator. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, lstat } from "node:fs/promises";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const lock = JSON.parse(await readFile(join(root, "icons.lock.json"), "utf8"));
assert.equal(lock.schemaVersion, 1, "Unsupported icon lock schema");
assert.equal(lock.source, "https://github.com/duskmoon-dev/design");
for (const key of ["contentHash", "sourceHash", "manifestHash"]) {
  assert.match(lock[key], /^[0-9a-f]{64}$/, `Invalid ${key}`);
}
for (const [path, expected] of Object.entries(lock.files)) {
  assert(!path.startsWith("/") && !path.includes("\\") && path.split("/").every((part) => part && part !== "." && part !== ".."), `Invalid icon path: ${path}`);
  assert.match(expected, /^[0-9a-f]{64}$/);
  const file = join(root, path);
  assert((await lstat(file)).isFile(), `Expected regular icon file: ${path}`);
  assert.equal(createHash("sha256").update(await readFile(file)).digest("hex"), expected, `Icon snapshot drift: ${path}`);
}
if (process.argv.includes("--release")) {
  assert.equal(lock.uncommitted, false, "Original icons are an uncommitted local candidate; pin a reviewed design commit before release");
  assert.match(lock.sourceCommit ?? "", /^[0-9a-f]{40}$/, "Original icon sourceCommit is not pinned");
}
console.log(`Verified ${Object.keys(lock.files).length} icon adapter files (${lock.sourceCommit ?? "uncommitted local candidate"}).`);
