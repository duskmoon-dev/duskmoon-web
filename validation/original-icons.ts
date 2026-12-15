/** Local browser gate: hydration, SVG semantics, selected state, RTL and focus. */
import React from "react";
import { renderToString } from "react-dom/server";
import { chromium } from "@playwright/test";
import { mkdtemp, writeFile, rm, readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import assert from "node:assert/strict";
import { Fixture } from "./original-icons/Fixture";

const root = resolve(import.meta.dir, "..");
const temporary = await mkdtemp(join(root, ".icon-browser-"));
const prefix = "original-icon-gate-";
let server: ReturnType<typeof Bun.serve> | undefined;
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
try {
  const entry = join(temporary, "client.ts");
  await writeFile(
    entry,
    `import React from 'react'; import {hydrateRoot} from 'react-dom/client'; import {Fixture} from ${JSON.stringify(join(root, "validation/original-icons/Fixture.tsx"))}; hydrateRoot(document.getElementById('app'), React.createElement(Fixture), {identifierPrefix:${JSON.stringify(prefix)}}); requestAnimationFrame(() => { window.__iconsHydrated = true; });`,
  );
  const result = await Bun.build({
    entrypoints: [entry],
    target: "browser",
    minify: true,
  });
  assert.equal(result.success, true);
  const script = await result.outputs[0].text();
  const css = await readFile(
    join(root, "packages/css/core/dist/index.css"),
    "utf8",
  );
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><link rel="stylesheet" href="/style.css"><div id="app">${renderToString(React.createElement(Fixture), { identifierPrefix: prefix })}</div><script type="module" src="/client.js"></script></html>`;
  server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const path = new URL(request.url).pathname;
      return new Response(
        path === "/client.js" ? script : path === "/style.css" ? css : html,
        {
          headers: {
            "content-type":
              path === "/client.js"
                ? "text/javascript"
                : path === "/style.css"
                  ? "text/css"
                  : "text/html",
          },
        },
      );
    },
  });
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 900, height: 520 },
    deviceScaleFactor: 2,
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(`http://127.0.0.1:${server.port}`);
  await page.waitForFunction(
    () => (window as unknown as { __iconsHydrated: boolean }).__iconsHydrated,
  );
  assert.equal(
    await page.getByRole("img", { name: "日历", exact: true }).count(),
    1,
  );
  assert.equal(
    await page.getByRole("img", { name: "收藏", exact: true }).count(),
    1,
  );
  assert.equal(
    await page
      .locator("title[id]")
      .evaluateAll((titles) => new Set(titles.map((title) => title.id)).size),
    2,
  );
  assert.equal(
    await page
      .getByRole("img", { name: "未选中" })
      .evaluate((node) => getComputedStyle(node).fill),
    "none",
  );
  assert.equal(
    await page
      .getByRole("img", { name: "已选中" })
      .getAttribute("data-icon-variant"),
    "solid",
  );
  assert.equal(
    await page
      .getByRole("img", { name: "下一步" })
      .locator("g")
      .getAttribute("transform"),
    "translate(24 0) scale(-1 1)",
  );
  assert.equal(
    await page.getByRole("img", { name: "向右" }).locator("g").count(),
    0,
  );
  await page.getByRole("button", { name: "关闭" }).focus();
  assert.equal(
    await page
      .getByRole("button", { name: "关闭" })
      .evaluate((node) => node === document.activeElement),
    true,
  );
  const rating = page.getByRole("radiogroup", { name: "满意度" });
  const half = await rating.locator(".rating-original-half").evaluate((node) => ({
    width: node.getBoundingClientRect().width,
    full: node.parentElement!.getBoundingClientRect().width,
    glyph: node.querySelector("svg")!.getBoundingClientRect().width,
  }));
  assert.equal(half.width, half.full / 2);
  assert.equal(half.glyph, half.full);
  await rating.getByRole("radio").nth(2).press("Space");
  assert.equal(
    await rating
      .getByRole("radio")
      .nth(2)
      .locator("svg")
      .getAttribute("data-icon-variant"),
    "solid",
  );
  assert.deepEqual(errors, []);
  if (process.env.ICON_SCREENSHOT)
    await page.screenshot({ path: process.env.ICON_SCREENSHOT });
  console.log(
    "Original icon browser gate passed: SSR hydration, unique titles, focus, currentColor, variants and RTL.",
  );
} finally {
  await browser?.close();
  await server?.stop();
  await rm(temporary, { recursive: true, force: true });
}
