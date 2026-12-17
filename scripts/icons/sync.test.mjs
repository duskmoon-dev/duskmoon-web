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
const license = {
  spdx: "CC-BY-NC-ND-4.0",
  url: "https://creativecommons.org/licenses/by-nc-nd/4.0/",
  credit: "Fixture artist",
  source: "https://example.org/ui",
};
const original = `<svg stroke="currentColor"><!-- SPDX-License-Identifier: ${license.spdx} --><!-- ${license.credit} | ${license.source} | ${license.url} --><path d="M0 0L1 1"/></svg>`;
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
  await writeFile(join(source, art), original);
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
        uiArtworkLicense: ${JSON.stringify(license)},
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

test("standalone icon packages share the CC BY-NC-ND 4.0 license", async () => {
  const read = (path) =>
    readFile(new URL(`../../${path}`, import.meta.url), "utf8");
  const npm = JSON.parse(await read("packages/engines/icons/package.json"));
  assert.equal(npm.license, "CC-BY-NC-ND-4.0");
  assert.match(
    await read("phoenix/apps/duskmoon_icons/mix.exs"),
    /^\s*licenses:\s*\["CC-BY-NC-ND-4\.0"\]/m,
  );
  assert.match(
    await read("yew/packages/icons/Cargo.toml"),
    /^license\s*=\s*"CC-BY-NC-ND-4\.0"$/m,
  );

  const terms = await read("packages/engines/icons/LICENSE");
  assert.match(
    terms,
    /^Attribution-NonCommercial-NoDerivatives 4\.0 International/,
  );
  for (const path of ["phoenix/apps/duskmoon_icons", "yew/packages/icons"]) {
    assert.equal(await read(`${path}/LICENSE`), terms, path);
  }
});

test("UI attribution matches the pinned design in each package README", async () => {
  const read = (path) =>
    readFile(new URL(`../../${path}`, import.meta.url), "utf8");
  const { uiArtworkLicense } = JSON.parse(await read("icons.lock.json"));
  assert.equal(uiArtworkLicense.spdx, "CC-BY-NC-ND-4.0");
  for (const path of [
    "packages/engines/icons",
    "packages/css/core",
    "phoenix/apps/duskmoon_icons",
    "yew/packages/icons",
  ]) {
    const readme = await read(`${path}/README.md`);
    for (const key of ["credit", "source", "url"])
      assert.ok(
        readme.includes(uiArtworkLicense[key]),
        `${path} missing ${key}`,
      );
  }
});

test("a missing UI credit fails before writing the icon snapshot", async () => {
  const data = await fixture();
  try {
    assert.equal(data.run("--commit", data.commit).status, 0);
    const path = join(data.consumer, "icons.lock.json");
    const before = await readFile(path, "utf8");
    await writeFile(
      join(data.source, art),
      original.replace(license.credit, ""),
    );
    const result = data.run("--development");
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Missing UI artwork notice on ui:chevron-down/);
    assert.equal(await readFile(path, "utf8"), before);
  } finally {
    await rm(data.directory, { recursive: true, force: true });
  }
});

test("generates Web packages without upstream build artifacts and detects drift", async () => {
  const data = await fixture();
  try {
    assert.equal(data.run("--commit", data.commit).status, 0);
    const lock = JSON.parse(
      await readFile(join(data.consumer, "icons.lock.json"), "utf8"),
    );
    assert.equal(lock.sourceCommit, data.commit);
    assert.deepEqual(lock.uiArtworkLicense, license);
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
      original.replace("M0 0L1 1", "M4 4L8 8"),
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
      for (const value of Object.values(license))
        assert.ok(svg.includes(value), file);
      assert.notEqual(before.files[file], lock.files[file]);
    }
  } finally {
    await rm(data.directory, { recursive: true, force: true });
  }
});
