import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { lstat, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8" });
  if (result.error) throw result.error;
  assert.equal(
    result.status,
    0,
    `${command} ${args.join(" ")}\n${result.stdout}\n${result.stderr}`,
  );
  return result.stdout;
}

const root = fileURLToPath(new URL("../../", import.meta.url));
const work = await mkdtemp(join(tmpdir(), "duskmoon-grid-react-"));
try {
  const tarballs = [
    "packages/css/core",
    "packages/engines/data-grid-core",
    "packages/react/components",
  ].map((directory) => {
    const [pack] = JSON.parse(
      run(
        "npm",
        ["pack", "--ignore-scripts", "--json", "--pack-destination", work],
        join(root, directory),
      ),
    );
    return [pack.name, "file:./" + pack.filename];
  });
  await writeFile(
    join(work, "package.json"),
    JSON.stringify(
      {
        private: true,
        type: "module",
        dependencies: {
          ...Object.fromEntries(tarballs),
          react: "19.3.1",
          "react-dom": "19.3.1",
          "@types/react": "19.2.18",
          "@types/react-dom": "19.2.4",
        },
      },
      null,
      2,
    ),
  );
  run(
    "npm",
    [
      "install",
      "--ignore-scripts",
      "--prefer-offline",
      "--no-audit",
      "--no-fund",
    ],
    work,
  );
  const lock = JSON.parse(
    await readFile(join(work, "package-lock.json"), "utf8"),
  );
  for (const [name, source] of tarballs) {
    assert((await lstat(join(work, "node_modules", name))).isDirectory());
    assert.equal(
      lock.packages[`node_modules/${name}`].resolved,
      source.replace("./", ""),
    );
  }

  await writeFile(
    join(work, "types.tsx"),
    `
import { createRef } from "react";
import { DataGrid, Search, FilterBar, FilterChips, ColumnSettings } from "@duskmoon-dev/components/data-grid";
import type { DataGridColumn, DataGridHandle, DataResult, QueryState } from "@duskmoon-dev/components/data-grid";
import { Table } from "@duskmoon-dev/components/table";
type Row = { id: string; units: number };
const ref = createRef<DataGridHandle>();
const columns: DataGridColumn<Row>[] = [
  { id: "units", field: "units", label: "Units", valueType: "number", filter: {}, sort: {} },
];
const grid = <DataGrid gridId="packed" getRowId={(row) => row.id}
  rows={[{ id: "r1", units: 2 }]} columns={columns} selectable ref={ref} />;
const legacy = <Table dataSource={[{ id: "r1", units: 2 }]} rowKey="id"
  columns={[{ dataIndex: "units", render: (_, row) => row.units }]} />;
const search = <Search value="" onSubmit={(text) => console.log(text)} />;
export { grid, legacy, search, FilterBar, FilterChips, ColumnSettings };
export type { DataResult, QueryState };
`,
  );
  for (const module of ["NodeNext", "ESNext"]) {
    run(
      join(root, "node_modules/.bin/tsc"),
      [
        "types.tsx",
        "--strict",
        "--noEmit",
        "--jsx",
        "react-jsx",
        "--target",
        "ES2022",
        "--module",
        module,
        "--moduleResolution",
        module === "NodeNext" ? "NodeNext" : "Bundler",
      ],
      work,
    );
  }

  await writeFile(
    join(work, "ssr.mjs"),
    `
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DataGrid } from "@duskmoon-dev/components/data-grid";
import { Table } from "@duskmoon-dev/components/table";
assert.equal(typeof window, "undefined");
const html = renderToStaticMarkup(createElement(DataGrid, {
  gridId: "packed",
  columns: [{ id: "amount", field: "amount", label: "Amount", valueType: "number", sort: {} }],
  rows: [{ id: "second-page", amount: 10 }], getRowId: (row) => row.id,
  mode: "server", rowCount: 20, defaultQuery: { pageIndex: 1, pageSize: 10 },
}));
assert.match(html, /data-row-id="second-page"/);
assert.match(html, /<button[^>]*aria-current="page"[^>]*>2</);
assert.match(html, /aria-label="Jump to page"/);
assert.match(html, /aria-label="Page size"/);

assert.match(renderToStaticMarkup(createElement(Table, {
  dataSource: [{ amount: 42 }], columns: [{ dataIndex: "amount", title: "Amount" }],
})), />42</);
`,
  );
  const tree = run("npm", ["ls", "--all", "--json"], work);
  const packages = JSON.parse(tree);
  const names = new Set();
  function collect(node) {
    for (const [name, pkg] of Object.entries(node.dependencies ?? {})) {
      names.add(name);
      collect(pkg);
    }
  }
  collect(packages);
  assert.equal(
    [...names].some(
      (name) =>
        name.startsWith("@duskmoon-dev/el-") ||
        name === "@duskmoon-dev/elements",
    ),
    false,
  );
  assert.equal(
    run("npm", ["ls", "--parseable", "--all", "react"], work)
      .split("\n")
      .filter((line) => line.endsWith("/node_modules/react")).length,
    1,
  );
  run(process.execPath, ["ssr.mjs"], work);

  await writeFile(
    join(work, "browser.tsx"),
    `
import React from "react";
import { createRoot } from "react-dom/client";
import { DataGrid, type DataGridHandle } from "@duskmoon-dev/components/data-grid";
import "@duskmoon-dev/components/styles.css";
const grid = React.createRef<DataGridHandle>();
const rows = [{ id: "r1", units: 10 }, { id: "r2", units: 2 }, ...Array.from({ length: 100 }, (_, i) => ({
  id: "r" + (i + 3), units: 150 - i,
}))];
Object.assign(window, { locate: (id: string) => grid.current!.scrollToRow(id) });
createRoot(document.querySelector("#app")!).render(<DataGrid
  gridId="packed" ref={grid} rows={rows} pagination={false} getRowId={(row) => row.id}
  columns={[{ id: "units", field: "units", label: "Units", valueType: "number", sort: {} }]}
  selectable defaultView={{ density: "compact", fontSize: 13 }} virtual={{ height: 250 }}
  onRowAction={(_, id) => { document.querySelector("#app")!.setAttribute("data-opened", id); }}
/>);
`,
  );
  run(
    "bun",
    ["build", "browser.tsx", "--production", "--minify", "--outdir", "dist"],
    work,
  );
  const [javascript, css] = await Promise.all([
    readFile(join(work, "dist/browser.js")),
    readFile(join(work, "dist/browser.css")),
  ]);
  const server = createServer((request, response) => {
    if (request.url === "/browser.js")
      return response
        .writeHead(200, { "Content-Type": "text/javascript" })
        .end(javascript);
    if (request.url === "/browser.css")
      return response.writeHead(200, { "Content-Type": "text/css" }).end(css);
    response
      .writeHead(200, { "Content-Type": "text/html" })
      .end(
        '<!doctype html><html lang="en" data-theme="sunshine"><head><link rel="stylesheet" href="/browser.css"></head><body><div id="app"></div><script type="module" src="/browser.js"></script></body></html>',
      );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const browser = await chromium.launch({
      executablePath: process.env.CHROME_BIN,
    });
    try {
      const page = await browser.newPage();
      await page.goto(`http://127.0.0.1:${server.address().port}`);
      await page.getByRole("button", { name: "Sort Units" }).click();
      const first = page.locator("tr[data-row-id]").first();
      assert.equal(await first.getAttribute("data-row-id"), "r2");
      await first.getByRole("checkbox").check();
      assert.equal(await first.getByRole("checkbox").isChecked(), true);
      const open = first.getByRole("button", { name: "Open", exact: true });
      await first.getByRole("checkbox").press("Tab");
      assert.equal(
        await open.evaluate((button) => button.matches(":focus-visible")),
        true,
      );
      const fitted = await open.evaluate((button) => {
        const cell = button.closest("td").getBoundingClientRect();
        const rect = button.getBoundingClientRect();
        const style = getComputedStyle(button);
        return [
          rect.top - cell.top,
          cell.bottom - rect.bottom,
          style.outlineOffset,
          style.outlineWidth,
          style.outlineStyle,
          style.boxShadow,
          getComputedStyle(button.closest("table")).fontSize,
        ];
      });
      assert(
        fitted[0] > 0 && fitted[1] > 0,
        `Row action was clipped: ${fitted}`,
      );
      assert.equal(
        fitted[6],
        "13px",
        `Packed Core stylesheet typography: ${fitted}`,
      );
      assert.equal(
        fitted[4],
        "solid",
        `Missing keyboard focus outline: ${fitted}`,
      );
      assert(
        parseFloat(fitted[2]) + parseFloat(fitted[3]) <=
          Math.min(fitted[0], fitted[1]),
        `Focus outline extends outside the row: ${fitted}`,
      );
      assert.equal(fitted[5], "none");
      await page.keyboard.press("Enter");
      assert.equal(
        await page.locator("#app").getAttribute("data-opened"),
        "r2",
      );
      const target = page.locator('tr[data-row-id="r64"]');
      assert.equal(await target.count(), 0);
      assert.equal(await page.evaluate(() => window.locate("r64")), true);
      await target.waitFor();
      assert.equal(
        await target.evaluate((row) => {
          const viewport = row
            .closest(".data-grid-viewport")
            .getBoundingClientRect();
          const header = row.closest("table").tHead.getBoundingClientRect();
          const bounds = row.getBoundingClientRect();
          return (
            bounds.top >= header.bottom - 1 &&
            bounds.bottom <= viewport.bottom + 1
          );
        }),
        true,
      );
      const viewport = page.locator(".data-grid-viewport");
      const top = await viewport.evaluate((node) => node.scrollTop);
      assert.equal(await page.evaluate(() => window.locate("missing")), false);
      assert.equal(await viewport.evaluate((node) => node.scrollTop), top);
    } finally {
      await browser.close();
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  console.log(
    "Packed React DataGrid passed strict NodeNext and Bundler types, Node SSR, and Chromium interactions.",
  );
} finally {
  await rm(work, { recursive: true, force: true });
}
