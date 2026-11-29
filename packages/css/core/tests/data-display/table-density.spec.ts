import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { compile } from "tailwindcss";
import postcss from "postcss";
import postcssJs from "postcss-js";
import { tableStyles } from "../../src/components/table";

const densities = [
  ["default", 12, 16],
  ["compact", 4, 8],
  ["comfortable", 16, 20],
] as const;
const sizes = [12, 13, 14];
const cssPath = new URL("../../dist/components/table.css", import.meta.url);
const candidates = [
  "table",
  "table-compact",
  "table-comfortable",
  "table-font-12",
  "table-font-13",
  "table-font-14",
  "text-[19px]",
];
for (const entry of [
  "component CSS",
  "component JS",
  "TypeScript style object",
  "standalone plugin",
]) {
  test(
    entry + " applies density separately from typography and utilities",
    async ({ page }) => {
      let css = readFileSync(cssPath, "utf8");
      if (entry === "component JS")
        css = (await import("../../dist/esm/components/table.js")).css;
      if (entry === "TypeScript style object") {
        const rules = postcss().process(tableStyles, { parser: postcssJs, from: undefined }).css;
        css = "@layer components {" + rules + "}";
      }
      const plugin = (await import("../../dist/standalone/duskmoonui.mjs"))
        .default;
      const source =
        "@layer components,utilities;" +
        (entry === "standalone plugin" ? '@plugin "dm";' : css) +
        "@layer utilities {@tailwind utilities;}";
      const compiler = await compile(source, {
        loadModule: async () => ({ module: plugin, base: process.cwd() }),
      });
      await page.setContent(
        "<style>" +
          compiler.build(candidates) +
          "</style>" +
          densities
            .flatMap(([d]) =>
              sizes.map(
                (s) =>
                  `<table id="t-${d}-${s}" class="table table-${d} table-font-${s}"><thead><tr><th>项目</th></tr></thead><tbody><tr><td>Data</td></tr></tbody></table>`,
              ),
            )
            .join(""),
      );
      for (const [d, block, inline] of densities)
        for (const size of sizes)
          for (const cell of ["td", "th"]) {
            const el = page.locator("#t-" + d + "-" + size + " " + cell);
            await expect(el).toHaveCSS("font-size", size + "px");
            await expect(el).toHaveCSS("padding-top", block + "px");
            await expect(el).toHaveCSS("padding-left", inline + "px");
          }
      await page
        .locator("table")
        .first()
        .evaluate((t) => t.classList.add("text-[19px]"));
      await expect(page.locator("td").first()).toHaveCSS("font-size", "19px");
    },
  );
}
