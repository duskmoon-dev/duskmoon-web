import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

// The release check runs in the isolated tarball installation.
const require = createRequire(resolve("package.json"));
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const root = "@duskmoon-dev/components";

function bundle(contents, format = "esm") {
  return build({
    stdin: { contents, resolveDir: process.cwd() },
    bundle: true,
    platform: "browser",
    format,
    external: ["react", "react-dom"],
    define: { "process.env.NODE_ENV": '"production"' },
    minify: true,
    logLevel: "error",
    outdir: "out",
    write: false,
    metafile: true,
  });
}

const budgets = [
  ["Button", root, 6_000],
  ["Input", root, 6_000],
  ["Chat", root, 35_000],
  ["DataGrid", root + "/data-grid", 85_000],
];
for (const [name, entry, limit] of budgets) {
  const result = await bundle(`export { ${name} } from "${entry}";`);
  const [file] = result.outputFiles;
  assert.equal(result.outputFiles.length, 1);
  assert.deepEqual(Object.values(result.metafile.outputs)[0].exports, [name]);
  const size = gzipSync(file.contents).length;
  console.log(`${entry} ${name}: ${size} bytes gzip`);
  assert(size <= limit, `${name} exceeded ${limit} bytes gzip`);
}

// A bare import must still initialize the root globals and DmMessage defaults.
// The plain message subpath by itself has no three-message limit.
for (const entry of [root, root + "/dm-message", null]) {
  const result = await bundle(`
    ${entry ? `import "${entry}";` : ""}
    export { message, MessageHolder } from "${root}/message";
  `, "cjs");
  const module = { exports: {} };
  const window = {};
  runInNewContext(result.outputFiles[0].text, { module, window, require });
  const { message, MessageHolder } = module.exports;
  for (let i = 1; i <= 4; i++) message.info("sample-" + i, 0);
  const html = renderToStaticMarkup(createElement(MessageHolder));
  assert.equal(html.includes("sample-1"), entry === null, entry ?? "message");
  for (let i = 2; i <= 4; i++) assert(html.includes("sample-" + i), entry ?? "message");
  assert.equal(!!window.__duskmoon_react_version, entry === root);
  if (entry === root) {
    assert(window.__duskmoon_react_theme);
    assert.equal(typeof window.__duskmoon_react_helpers.getDmTheme, "function");
  }
}

const styles = await bundle(`import "${root}/styles.css";`);
assert(styles.outputFiles.some((file) => file.path.endsWith(".css") && file.contents.length > 0));
