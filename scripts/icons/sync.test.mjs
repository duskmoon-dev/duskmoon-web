import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  copyFile,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";

const hash = (value) => createHash("sha256").update(value).digest("hex");
async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), "duskmoon-icon-sync-"));
  const source = join(directory, "source");
  const consumer = join(directory, "consumer");
  await mkdir(join(consumer, "scripts/icons"), { recursive: true });
  await copyFile(
    fileURLToPath(new URL("./sync.mjs", import.meta.url)),
    join(consumer, "scripts/icons/sync.mjs"),
  );
  const files = {
    "ts/types.ts": "export type Fixture = string;\n",
    "rust/mod.rs": "// fixture\n",
    "elixir/icons.ex": "# fixture\n",
    "svg/ui/chevron-down/outline.svg":
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke="currentColor"/>',
  };
  const manifest = {
    schemaVersion: 1,
    catalogVersion: "test",
    generatorVersion: "test",
    contentHash: hash("content"),
    sourceHash: hash("source"),
    iconCount: 1,
    icons: [
      {
        id: "ui:chevron-down",
        files: { svg: { outline: "svg/ui/chevron-down/outline.svg" } },
      },
    ],
    files: Object.fromEntries(
      Object.entries(files).map(([path, bytes]) => [path, hash(bytes)]),
    ),
    managedPaths: [...Object.keys(files), "manifest.json"],
  };
  for (const [path, bytes] of Object.entries({
    ...files,
    "manifest.json": JSON.stringify(manifest),
  })) {
    await mkdir(join(source, "generated/icons", path, ".."), {
      recursive: true,
    });
    await writeFile(join(source, "generated/icons", path), bytes);
  }
  const git = (...args) =>
    execFileSync("git", ["-C", source, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  git("init");
  git("add", ".");
  git(
    "-c",
    "user.name=Icon sync fixture",
    "-c",
    "user.email=fixture@example.invalid",
    "commit",
    "-m",
    "fixture",
  );
  const commit = git("rev-parse", "HEAD");
  const run = (...args) =>
    spawnSync(
      process.execPath,
      ["scripts/icons/sync.mjs", "--source", source, ...args],
      { cwd: consumer, encoding: "utf8" },
    );
  return { directory, source, consumer, commit, run };
}

test("clean exact commit sync and verification run entirely with Node", async () => {
  const data = await fixture();
  try {
    assert.equal(data.run("--commit", data.commit).status, 0);
    const lock = JSON.parse(
      await readFile(join(data.consumer, "icons.lock.json"), "utf8"),
    );
    assert.equal(lock.sourceCommit, data.commit);
    assert.equal(lock.uncommitted, false);
    assert.equal(data.run("--commit", data.commit, "--check").status, 0);
    await writeFile(
      join(data.consumer, "packages/engines/icons/src/generated/types.ts"),
      "drift",
    );
    assert.notEqual(data.run("--commit", data.commit, "--check").status, 0);
  } finally {
    await rm(data.directory, { recursive: true, force: true });
  }
});

test("dirty source and mismatched hashes cannot overwrite existing output", async () => {
  const data = await fixture();
  try {
    assert.equal(data.run("--commit", data.commit).status, 0);
    const before = await readFile(
      join(data.consumer, "icons.lock.json"),
      "utf8",
    );
    await writeFile(
      join(data.source, "generated/icons/ts/types.ts"),
      "unverified change",
    );
    assert.notEqual(data.run("--commit", data.commit).status, 0);
    assert.notEqual(data.run("--development").status, 0);
    assert.equal(
      await readFile(join(data.consumer, "icons.lock.json"), "utf8"),
      before,
    );
  } finally {
    await rm(data.directory, { recursive: true, force: true });
  }
});

test("development snapshots are explicitly uncommitted, never a pretend commit pin", async () => {
  const data = await fixture();
  try {
    await writeFile(join(data.source, "local-note.txt"), "uncommitted context");
    assert.equal(data.run("--development").status, 0);
    const lock = JSON.parse(
      await readFile(join(data.consumer, "icons.lock.json"), "utf8"),
    );
    assert.equal(lock.sourceCommit, null);
    assert.equal(lock.upstreamBaseCommit, data.commit);
    assert.equal(lock.uncommitted, true);
    assert.equal(lock.developmentSnapshot.dirty, true);
  } finally {
    await rm(data.directory, { recursive: true, force: true });
  }
});
