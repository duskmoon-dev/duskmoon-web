import { expect, test } from "bun:test";
import { affected, hasPackageTests } from "./workspace.mjs";

test("components with source tests cannot silently omit the test script", () => {
  for (const name of ["autocomplete", "datepicker", "time-input"]) {
    const dir = `packages/elements/components/${name}`;
    const pkg = require(`../../${dir}/package.json`);
    expect(hasPackageTests({ ...pkg, dir })).toBe(true);
    expect(() => hasPackageTests({ ...pkg, dir, scripts: {} })).toThrow("no test script");
  }
});

test("visualization fixtures select the engine, React renderer and docs", () => {
  const plan = affected(["specs/visualization/v1/fixtures/heatmap.json"]);
  expect(plan.js).toContain("@duskmoon-dev/visualization-core");
  expect(plan.js).toContain("@duskmoon-dev/visualization");
  expect(plan.js).toContain("@duskmoon-dev/react-docs");
  expect(plan.yew).toBe(false);
});

test("order samples reach every demo, including the Trunk build hook", () => {
  const plan = affected(["apps/shared/data-grid/orders.ts"]);
  expect(plan.js.sort()).toEqual([
    "@duskmoon-dev/elements-docs", "@duskmoon-dev/playground", "@duskmoon-dev/react-docs",
  ]);
  expect(plan.yew).toBe(true);
  expect(plan.phoenix).toBe(false);
});

test("cross-app showcase and playground imports select their docs consumers", () => {
  const showcase = affected(["apps/css-docs/src/components/showcase/ComponentShowcase.astro"]);
  expect(showcase.js).toContain("@duskmoon-dev/react-docs");
  expect(showcase.js).toContain("@duskmoon-dev/elements-docs");
  const grid = affected(["apps/elements-playground/orders-grid-demo.ts"]);
  expect(grid.js).toContain("@duskmoon-dev/elements-docs");
});

test("validation changes select the associated framework checks", () => {
  const react = affected(["validation/data-grid-react/data-grid.spec.mjs"]);
  expect(react.js).toContain("@duskmoon-dev/components");
  expect(react.js).toContain("@duskmoon-dev/react-docs");
  expect(affected(["validation/data-grid-elements/fixture.ts"]).js).toContain("@duskmoon-dev/el-pro-data-grid");
  expect(affected(["validation/elements-docs.mjs"]).js).toEqual(["@duskmoon-dev/elements-docs"]);
  const markdown = affected(["validation/markdown-input-browser.mjs"]);
  expect(markdown.js).toContain("@duskmoon-dev/el-markdown-input");
  expect(markdown.js).toContain("@duskmoon-dev/elements-docs");
  expect(affected(["validation/react-bundles.mjs"]).js).toContain("@duskmoon-dev/components");
  expect(affected(["validation/data-grid-phoenix/storybook.mjs"]).phoenix).toBe(true);
  expect(affected(["validation/data-grid-yew/demo.mjs"]).yew).toBe(true);
  expect(affected(["docs/release.md"])).toEqual({ js: [], phoenix: false, yew: false });
});
