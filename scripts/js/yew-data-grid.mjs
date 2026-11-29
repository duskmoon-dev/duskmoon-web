// Build the Trunk asset from the same engine imports resolved by npm consumers.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const root = join(import.meta.dirname, "../..");
const crate = join(root, "yew/packages/duskmoon/js");
const pkg = (name) => join(root, "node_modules", name);
const core = JSON.parse(
  readFileSync(join(pkg("@duskmoon-dev/data-grid-core"), "package.json")),
);
const licenses = Object.keys(core.dependencies)
  .map((name) => {
    const license = readFileSync(join(pkg(name), "LICENSE"), "utf8");
    return name + " " + core.dependencies[name] + "\n" + license;
  })
  .join("\n\n");
const build = await Bun.build({
  entrypoints: [join(crate, "grid-entry.js")],
  target: "browser",
  format: "esm",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
});
if (!build.success)
  throw new AggregateError(build.logs, "Yew DataGrid bridge build failed");
const outputs = {
  "data-grid.js":
    "/* Duskmoon data-grid-core " +
    core.version +
    ", protocol v1. See data-grid-LICENSE.txt. */\n" +
    (await build.outputs[0].text()),
  "data-grid-LICENSE.txt": licenses,
};
for (const [file, value] of Object.entries(outputs)) {
  const path = join(crate, file);
  if (process.argv.includes("--check")) {
    if (readFileSync(path, "utf8") !== value)
      throw new Error("Regenerate " + path);
  } else writeFileSync(path, value);
}
