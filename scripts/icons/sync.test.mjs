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
import { execFileSync, spawnSync } from "node:child_process";

const art = "icons/ui/navigation/chevron-down.outline.svg";
async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), "duskmoon-icon-sync-"));
  const source = join(directory, "source");
  const consumer = join(directory, "consumer");
  await mkdir(join(consumer, "scripts/icons"), { recursive: true });

  for (const name of ["sync.mjs", "emit.mjs"]) {
    await copyFile(
      fileURLToPath(new URL(name, import.meta.url)),
      join(consumer, "scripts/icons", name),
    );
  }
  // Stand in for the design reader when running without a design checkout.
  // CI also regenerates the complete package against the pinned design SHA.
  await mkdir(join(source, "icons/ui/navigation"), { recursive: true });
  await mkdir(join(source, "scripts/icons"), { recursive: true });
  await writeFile(
    join(source, art),
    '<svg stroke="currentColor"><path d="M0 0L1 1"/></svg>',
  );
  await writeFile(
    join(source, "scripts/icons/build.ts"),
    `import { readFileSync } from "node:fs";
    import { join } from "node:path";
    import { createHash } from "node:crypto";
    export function readCatalog(root: string) {
      const svg = readFileSync(join(root, "${art}"), "utf8");
      const hash = createHash("sha256").update(svg).digest("hex");
      return {
        schemaVersion: 1, catalogVersion: "test", generatorVersion: "test",
        uiArtworkLicense: {
          spdx: "CC-BY-NC-ND-4.0",
          url: "https://creativecommons.org/licenses/by-nc-nd/4.0/",
          source: "https://example.org/ui",
          credit: "Fixture artist",
        },
        sourceHash: hash, contentHash: hash, aliases: {}, roles: {},
        icons: [{
          id: "ui:chevron-down", defaultVariant: "outline", viewBox: [0,0,24,24],
          category: "navigation", labels: {}, status: "draft", rtl: "none",
          variants: { outline: { svg, style: {}, nodes: [] } },
        }],
      };
    }`,
  );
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
    spawnSync("bun", ["scripts/icons/sync.mjs", "--source", source, ...args], {
      cwd: consumer,
      encoding: "utf8",
    });
  return { directory, source, consumer, commit, git, run };
}

test("generates Web packages without upstream build artifacts and detects drift", async () => {
  const data = await fixture();
  try {
    assert.equal(data.run("--commit", data.commit).status, 0);
    const lock = JSON.parse(
      await readFile(join(data.consumer, "icons.lock.json"), "utf8"),
    );
    assert.equal(lock.sourceCommit, data.commit);
    assert.equal(lock.uncommitted, false);
    for (const directory of [
      "packages/engines/icons",
      "packages/css/core",
      "phoenix/apps/duskmoon_icons",
      "yew/packages/icons",
    ]) {
      const file = directory + "/ICON-LICENSE.md";
      assert.ok(lock.files[file], file);
      const notice = await readFile(join(data.consumer, file), "utf8");
      for (const value of Object.values(lock.uiArtworkLicense)) {
        assert.ok(notice.includes(value), file);
      }
      assert.match(notice, /no rights to brand drafts/);
      assert.equal(
        notice.includes("#6b7280"),
        directory === "packages/css/core",
      );
    }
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

test("rejects a missing UI artwork notice before replacing package files", async () => {
  const data = await fixture();
  try {
    assert.equal(data.run("--commit", data.commit).status, 0);
    const file = join(data.consumer, "packages/engines/icons/ICON-LICENSE.md");
    const original = await readFile(file, "utf8");
    const reader = join(data.source, "scripts/icons/build.ts");
    await writeFile(
      reader,
      (await readFile(reader, "utf8")).replace("uiArtworkLicense:", "other:"),
    );
    const result = data.run("--development");
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /UI artwork license/);
    assert.equal(await readFile(file, "utf8"), original);
  } finally {
    await rm(data.directory, { recursive: true, force: true });
  }
});

test("dirty or mismatched source cannot overwrite existing output", async () => {
  const data = await fixture();
  try {
    assert.equal(data.run("--commit", data.commit).status, 0);
    const before = await readFile(
      join(data.consumer, "icons.lock.json"),
      "utf8",
    );
    assert.notEqual(data.run("--commit", data.commit.slice(0, 8)).status, 0);
    assert.notEqual(data.run("--commit", "0".repeat(40)).status, 0);
    assert.notEqual(
      data.run("--commit", data.commit, "--development").status,
      0,
    );
    await writeFile(join(data.source, art), "<svg/>");
    assert.notEqual(data.run("--commit", data.commit).status, 0);
    data.git("update-index", "--assume-unchanged", art);
    assert.equal(data.git("status", "--porcelain"), "");
    const hidden = data.run("--commit", data.commit);
    assert.notEqual(hidden.status, 0);
    assert.match(hidden.stderr, /Source differs from the pinned commit/);
    assert.equal(
      await readFile(join(data.consumer, "icons.lock.json"), "utf8"),
      before,
    );
  } finally {
    await rm(data.directory, { recursive: true, force: true });
  }
});

test("a source SVG edit updates all targets and clears the pin", async () => {
  const data = await fixture();
  try {
    assert.equal(data.run("--commit", data.commit).status, 0);
    const readLock = async () =>
      JSON.parse(
        await readFile(join(data.consumer, "icons.lock.json"), "utf8"),
      );
    const before = await readLock();
    await writeFile(
      join(data.source, art),
      '<svg stroke="currentColor"><path d="M4 4L8 8"/></svg>',
    );
    assert.equal(data.run("--development").status, 0);
    const lock = await readLock();
    assert.equal(lock.sourceCommit, null);
    assert.equal(lock.upstreamBaseCommit, data.commit);
    assert.equal(lock.uncommitted, true);
    assert.equal(lock.developmentSnapshot.dirty, true);
    assert.notEqual(before.contentHash, lock.contentHash);
    for (const file of [
      "packages/engines/icons/src/generated/ui/chevron-down.ts",
      "yew/packages/icons/src/generated/ui/chevron_down.rs",
      "phoenix/apps/duskmoon_icons/lib/duskmoon/icons/generated.ex",
      "packages/css/core/src/icons/select.css",
      "packages/css/core/src/icons/select.ts",
    ]) {
      const code = await readFile(join(data.consumer, file), "utf8");
      const svg = file.startsWith("packages/css/")
        ? decodeURIComponent(code)
        : code;
      assert.ok(svg.includes("M4 4L8 8"), file);
      assert.notEqual(before.files[file], lock.files[file]);
    }
  } finally {
    await rm(data.directory, { recursive: true, force: true });
  }
});
