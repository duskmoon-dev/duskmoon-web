import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

const chrome = process.env.CHROME_BIN || Bun.which("google-chrome") || Bun.which("chromium") ||
  (process.platform === "darwin" && "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
assert(chrome, "Set CHROME_BIN to run the Elements docs bundle check");

const dist = resolve("apps/elements-docs/dist");
const page = await Bun.file(join(dist, "docs/components/button/index.html")).text();
const inline = [];
new HTMLRewriter().on("script:not([src])", {
  text(chunk) { inline.push(chunk.text); },
}).transform(page);

const probe = `<script>
  customElements.whenDefined("el-dm-button").then(() => {
    const button = document.querySelector("el-dm-button");
    if (button?.shadowRoot?.querySelector("button")) button.dataset.upgraded = "true";
  });
</script>`;
const scripts = new Map();
const missing = new Set();
const profile = mkdtempSync(join(tmpdir(), "duskmoon-docs-"));

// Include the chunks Chrome requests through dynamic imports and module preloads.
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === "/") {
      return new Response(page.replace("</body>", probe + "</body>"), {
        headers: { "Content-Type": "text/html" },
      });
    }
    const asset = path.match(/\/_astro\/([\w.-]+)$/)?.[1];
    if (asset) {
      const file = Bun.file(join(dist, "_astro", asset));
      if (await file.exists()) {
        if (/\.m?js$/.test(asset)) scripts.set(asset, gzipSync(await file.arrayBuffer()).length);
        return new Response(file);
      }
    }
    if (asset || request.headers.get("sec-fetch-dest") === "script") missing.add(path);
    return new Response(null, { status: 404 });
  },
});

try {
  const browser = Bun.spawn([
    chrome, "--headless", "--disable-gpu", "--disable-background-networking", "--no-first-run",
    ...(process.env.GITHUB_ACTIONS === "true" && process.platform === "linux" ? ["--no-sandbox"] : []),
    "--user-data-dir=" + profile, "--virtual-time-budget=10000", "--dump-dom", server.url.href,
  ], { stdout: "pipe", stderr: "pipe", timeout: 30000 });
  const [status, html, errors] = await Promise.all([
    browser.exited, browser.stdout.text(), browser.stderr.text(),
  ]);
  assert.equal(status, 0, errors);
  assert.equal(missing.size, 0, "Missing assets: " + [...missing].join(", "));
  assert(/<el-dm-button\b[^>]*data-upgraded="true"/.test(html), "Button demo did not initialize");
  assert(scripts.size, "Expected JavaScript requests on the Button page");
  const external = [...scripts.values()].reduce((sum, size) => sum + size, 0);
  const embedded = gzipSync(inline.join("\n")).length;
  console.log(`Elements docs Button: ${scripts.size} scripts, ${external} external + ${embedded} inline bytes gzip`);
  assert(external + embedded <= 100_000, "Button page exceeded 100 KB gzip");
} finally {
  server.stop(true);
  rmSync(profile, { recursive: true, force: true });
}
