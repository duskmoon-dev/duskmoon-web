import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = join(import.meta.dirname, "../..");
const readManifest = (path) => JSON.parse(readFileSync(path, "utf8"));
const groups = ["dependencies", "optionalDependencies", "peerDependencies", "devDependencies"];
const workspace = new Map();

for (const pattern of readManifest(join(root, "package.json")).workspaces) {
  for (const file of new Bun.Glob(`${pattern}/package.json`).scanSync({ cwd: root })) {
    const dir = dirname(file);
    const manifest = readManifest(join(root, file));
    if (workspace.has(manifest.name)) throw new Error(`Duplicate workspace ${manifest.name}`);
    workspace.set(manifest.name, { dir, ...manifest });
  }
}

const localDependencies = (pkg) => Object.keys(Object.assign({}, ...groups.map((group) => pkg[group])))
  .filter((name) => workspace.has(name));
const publicPackages = new Set([...workspace.values()]
  .filter(({ dir, private: isPrivate }) => dir.startsWith("packages/") && !isPrivate)
  .map(({ name }) => name));

function addDependents(changed) {
  let oldSize;
  do {
    oldSize = changed.size;
    for (const [name, pkg] of workspace) {
      if (localDependencies(pkg).some((dependency) => changed.has(dependency))) changed.add(name);
    }
  } while (oldSize !== changed.size);
}

function addPrerequisites(names) {
  for (const name of names) {
    for (const dependency of localDependencies(workspace.get(name))) names.add(dependency);
  }
}

function dependsOnPhoenix(path) {
  return /^(phoenix\/|packages\/phoenix\/|apps\/(duskmoon_)?storybook\/)/.test(path);
}

// Inputs consumed across workspaces without a package.json dependency.
const sharedInputs = [
  ["specs/data-grid/", ["@duskmoon-dev/data-grid-core"]],
  ["specs/visualization/", ["@duskmoon-dev/visualization-core"]],
  ["apps/shared/data-grid/", ["@duskmoon-dev/react-docs", "@duskmoon-dev/elements-docs", "@duskmoon-dev/playground"]],
  ["apps/css-docs/src/components/showcase/", ["@duskmoon-dev/react-docs", "@duskmoon-dev/elements-docs"]],
  ["apps/elements-playground/orders-grid-demo.", ["@duskmoon-dev/elements-docs"]],
  ["validation/data-grid-react/", ["@duskmoon-dev/components"]],
  ["validation/data-grid-elements/", ["@duskmoon-dev/el-pro-data-grid"]],
  ["validation/elements-docs.mjs", ["@duskmoon-dev/elements-docs"]],
  ["validation/markdown-input-browser.mjs", ["@duskmoon-dev/el-markdown-input"]],
  ["validation/react-", ["@duskmoon-dev/components", "@duskmoon-dev/art-components"]],
  ["validation/visualization-", ["@duskmoon-dev/visualization-core"]],
  ["validation/code-engine-", ["@duskmoon-dev/code-engine"]],
  ["validation/date-time-picker-browser.mjs", ["@duskmoon-dev/el-date-time-picker"]],
  ["validation/settings-browser.mjs", ["@duskmoon-dev/el-settings"]],
];

export function affected(paths) {
  const shared = !paths || paths.some((path) =>
    /^(package\.json$|bun\.lock$|bunfig\.toml$|VERSION$|\.gitattributes$|devenv\.[^/]+$|scripts\/|\.github\/workflows\/)/.test(path));
  const changed = new Set(shared ? workspace.keys() : []);
  for (const path of paths ?? []) {
    for (const [prefix, consumers] of sharedInputs) {
      if (path.startsWith(prefix)) {
        for (const name of consumers) changed.add(name);
      }
    }
    const owner = [...workspace.values()].find(({ dir }) => path.startsWith(`${dir}/`));
    if (owner) {
      changed.add(owner.name);
    } else if (path.startsWith("packages/")) {
      const family = path.split("/").slice(0, 2).join("/");
      for (const pkg of workspace.values()) {
        if (pkg.dir.startsWith(`${family}/`)) changed.add(pkg.name);
      }
    }
  }
  addDependents(changed);
  const js = [...changed].filter((name) => publicPackages.has(name) || workspace.get(name).dir.startsWith("apps/"));
  return {
    js,
    phoenix: shared || (paths ?? []).some((path) => dependsOnPhoenix(path) || /^validation\/(data-grid-phoenix|phoenix-native)\//.test(path)) ||
      js.some((name) => publicPackages.has(name)),
    yew: shared || changed.has("@duskmoon-dev/core") || changed.has("@duskmoon-dev/data-grid-core") || changed.has("@duskmoon-dev/icons") ||
      (paths ?? []).some((path) => /^(yew\/|apps\/shared\/data-grid\/|validation\/(data-grid-yew\/|yew-consumer\.rs$))/.test(path)),
  };
}

async function packageScript(name, script) {
  const pkg = workspace.get(name);
  console.log(`RUN ${name} ${script}`);
  const child = Bun.spawn(["bun", "run", script], {
    cwd: join(root, pkg.dir),
    stdout: "inherit",
    stderr: "inherit",
    stdin: "inherit",
  });
  if ((await child.exited) !== 0) throw new Error(`${name} ${script} failed`);
}

const sourceTests = new Bun.Glob("{src,test,tests}/**/*{.test,.spec,_test,_spec}.{ts,tsx,js,jsx,mjs,cjs,mts,cts}");

export function hasPackageTests(pkg) {
  if (sourceTests.scanSync({ cwd: join(root, pkg.dir) }).next().done) return false;
  if (!pkg.scripts?.test) throw new Error(`${pkg.name} has source tests but no test script in ${pkg.dir}/package.json`);
  return true;
}

async function runGraph(names, script) {
  const pending = new Set();
  for (const name of names) {
    const pkg = workspace.get(name);
    if (script === "test" && !hasPackageTests(pkg)) {
      console.log(`SKIP ${name}: no source test files`);
      continue;
    }
    if (!pkg.scripts?.[script]) continue;
    pending.add(name);
  }
  while (pending.size) {
    const ready = [...pending].filter((name) =>
      localDependencies(workspace.get(name)).every((dependency) => !pending.has(dependency)));
    if (!ready.length) throw new Error(`Workspace cycle: ${[...pending].join(", ")}`);
    for (let offset = 0; offset < ready.length; offset += 6) {
      const results = await Promise.allSettled(
        ready.slice(offset, offset + 6).map((name) => packageScript(name, script)),
      );
      const failures = results.filter((result) => result.status === "rejected");
      if (failures.length) throw new AggregateError(failures.map((result) => result.reason), `${script} failed`);
    }
    for (const name of ready) pending.delete(name);
  }
}

function runCheck(command) {
  const result = Bun.spawnSync(command, { cwd: root, stdout: "inherit", stderr: "inherit" });
  if (result.exitCode !== 0) throw new Error(`${command.join(" ")} failed`);
}

if (import.meta.main) await main();

async function main() {
  const [command, ...args] = process.argv.slice(2).filter((argument) => argument !== "--");
  if (command === "build" || command === "build-apps") {
    const targets = new Set(args.length ? args : command === "build" ? publicPackages :
      [...workspace.values()]
        .filter(({ dir }) => dir.startsWith("apps/") && !dependsOnPhoenix(dir + "/"))
        .map(({ name }) => name));
    for (const name of targets) if (!workspace.has(name)) throw new Error(`Unknown workspace ${name}`);
    addPrerequisites(targets);
    await runGraph(targets, "build");
  } else if (command === "test") {
    const targets = args.length ? args : publicPackages;
    for (const name of targets) if (!publicPackages.has(name)) throw new Error(`Unknown public JS package ${name}`);
    await runGraph(targets, "test");
  } else if (command === "plan" || command === "check") {
    const [base] = args;
    let paths;
    if (base) {
      const result = Bun.spawnSync(["git", "diff", "--name-only", "--no-renames", "-z", base, "HEAD", "--"], { cwd: root });
      if (result.exitCode !== 0) throw new Error(result.stderr.toString());
      paths = result.stdout.toString().split("\0").filter(Boolean);
    }
    const plan = affected(paths);
    if (command === "plan") {
      console.log(JSON.stringify(plan));
    } else {
      const tests = new Set(plan.js.filter((name) => publicPackages.has(name)));
      const apps = plan.js.filter((name) => workspace.get(name).dir.startsWith("apps/") &&
        !dependsOnPhoenix(workspace.get(name).dir + "/"));
      const targets = new Set([...tests, ...apps]);
      addPrerequisites(targets);
      await runGraph(targets, "build");
      await runGraph(tests, "test");
      if (tests.has("@duskmoon-dev/components")) {
        runCheck(["node", "validation/react-bundles.mjs"]);
      }
      if (tests.has("@duskmoon-dev/components") || tests.has("@duskmoon-dev/art-components")) {
        runCheck(["node", "validation/react-consumer.mjs"]);
      }
      if ([...tests].some((name) => workspace.get(name).dir.startsWith("packages/react/"))) {
        runCheck(["bun", "scripts/js/react-boundary.mjs"]);
      }
    }
  } else {
    throw new Error("Usage: bun scripts/js/workspace.mjs build|build-apps|test [package ...] or plan|check [git base]");
  }
}
