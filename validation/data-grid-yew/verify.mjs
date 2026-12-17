import { chromium, expect, firefox } from "@playwright/test";
import { mkdir, mkdtemp, readFile, writeFile, copyFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, normalize, resolve } from "node:path";
import { columns, makeRows } from "../../specs/data-grid/v1/scale.mjs";
import fixture from "../../specs/data-grid/v1/fixture.json";

const root = resolve(import.meta.dirname, "../..");
const version = (await readFile(join(root, "VERSION"), "utf8")).trim();
const archive = resolve(process.argv[2] ?? join(root, "yew/target/package", `yew-duskmoon-${version}.crate`));
const temp = await mkdtemp(join(tmpdir(), "duskmoon-yew-packed-"));
const run = async (args, options = {}) => {
  const child = Bun.spawn(args, { cwd: temp, stdin: "inherit", stdout: "inherit", stderr: "inherit", ...options });
  if (await child.exited !== 0) throw new Error(args.join(" "));
};

const settingsFor = (scope) => {
  const trigger = scope.getByRole("button", { name: "Grid settings", exact: true });
  const dialog = scope.getByRole("dialog", { name: "Grid settings", exact: true });
  return {
    trigger,
    dialog,
    display: dialog.getByRole("region", { name: "Display", exact: true }),
    columns: dialog.getByRole("region", { name: "Columns", exact: true }),
    done: () => dialog.getByRole("button", { name: "Done", exact: true }).press("Enter"),
  };
};
const pagesFor = (scope) => scope.getByRole("navigation", { name: "Data grid pagination" });
const queryPanelFor = (scope) => scope.getByRole("dialog", { name: "Query details", exact: true });
async function queryAction(scope, label) {
  const panel = queryPanelFor(scope);
  await scope.getByRole("button", { name: "Query details", exact: true }).press("Enter");
  await panel.getByRole("button", { name: label, exact: true }).press("Enter");
  if (await panel.isVisible()) await panel.page().keyboard.press("Escape");
  await expect(panel).toBeHidden();
}

let server;
try {
  await mkdir(join(temp, "src"));
  await run(["tar", "-xmzf", archive]);
  const name = basename(archive, ".crate");
  // A staged release can reference workspace crates that aren't on crates.io yet.
  const patches = [];
  for (const dependency of ["code-engine", "duskmoon-icons"]) {
    const sibling = name.replace(/^yew-duskmoon-/, dependency + "-");
    const file = join(dirname(archive), sibling + ".crate");
    if (sibling === name || !(await Bun.file(file).exists())) continue;
    await run(["tar", "-xmzf", file]);
    patches.push(`${dependency} = { path = "./${sibling}" }`);
  }
  const packed = join(temp, name);
  for (const file of ["js/data-grid-LICENSE.txt", "js/data-grid.js"]) {
    const bytes = await readFile(join(packed, file), "utf8");
    if (file.endsWith(".txt") && (!bytes.includes("@tanstack/table-core") || !bytes.includes("@tanstack/virtual-core"))) {
      throw new Error("Missing dependency license inventory");
    }
    if (/\bfrom\s*["']@tanstack/.test(bytes)) throw new Error("Trunk bundle contains a bare dependency import");
  }
  await writeFile(join(temp, "Cargo.toml"), `
[package]
name = "packed-yew-grid"
version = "0.0.0"
edition = "2021"

[dependencies]
yew-duskmoon = { path = "./${name}" }
yew = { version = "0.23.0", features = ["csr"] }
js-sys = "0.3"
serde = { version = "1", features = ["derive", "rc"] }
serde_json = "1"
wasm-bindgen = "0.2"
wasm-bindgen-futures = "0.4"
web-sys = { version = "0.3", features = ["Window"] }

[patch.crates-io]
${patches.join("\n")}
`);
  await copyFile(join(packed, "Cargo.lock"), join(temp, "Cargo.lock"));
  await copyFile(join(import.meta.dirname, "main.rs"), join(temp, "src/main.rs"));
  await copyFile(join(root, "yew/example/src/routes/components/detail/pages/data_grid_demo.rs"), join(temp, "src/data_grid_demo.rs"));
  await writeFile(join(temp, "src/fixture.json"), JSON.stringify(fixture));
  await copyFile(join(root, "packages/css/core/dist/standalone/duskmoonui.css"), join(temp, "core.css"));
  await writeFile(join(temp, "index.html"), `<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Packed Yew DataGrid</title>
<link rel="icon" href="data:,">
<link data-trunk rel="css" href="core.css">
<style>body{margin:12px;font-family:system-ui}aside{margin-block:2rem}button{cursor:pointer}</style>
<link data-trunk rel="rust" data-wasm-opt="0"><main></main>`);
  // Resolve the local patches without discarding the packaged dependency versions.
  await run(["cargo", "tree", "--offline", "--depth", "1"]);
  const { NO_COLOR, ...buildEnv } = process.env;
  await run([process.env.TRUNK_BIN ?? "trunk", "build", "--release", "--locked"], {
    env: { ...buildEnv, CARGO_TARGET_DIR: process.env.CARGO_TARGET_DIR ?? join(root, "yew/target/verify-packed-data-grid") },
  });
  const dist = join(temp, "dist");
  const searchCounts = new Map();
  server = Bun.serve({
    hostname: "127.0.0.1", port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      const size = url.pathname.match(/^\/scale-(10000|100000)\.json$/)?.[1];
      if (size) {
        const rows = makeRows(Number(size));
        searchCounts.set(Number(size), rows.filter(({ city }) => city === "上海").length);
        return Response.json({ columns, rows });
      }
      const filename = normalize(join(dist, url.pathname === "/" ? "index.html" : url.pathname));
      if (filename !== dist && !filename.startsWith(dist + "/")) return new Response(null, { status: 404 });
      const file = Bun.file(filename);
      return await file.exists() ? new Response(file) : new Response(null, { status: 404 });
    },
  });

  const requestedBrowser = process.env.GRID_BROWSER;
  if (requestedBrowser && ![chromium.name(), firefox.name()].includes(requestedBrowser)) {
    throw new Error("GRID_BROWSER must be chromium or firefox");
  }
  for (const type of [chromium, firefox].filter((type) => !requestedBrowser || type.name() === requestedBrowser)) {
    const executablePath = process.env[type.name() === "chromium" ? "CHROME_BIN" : "FIREFOX_BIN"];
    const browser = await type.launch({ executablePath });
    try {
      const page = await browser.newPage({ viewport: { width: 700, height: 850 } });
      page.setDefaultTimeout(20_000);
      await page.addInitScript(() => {
        const parse = JSON.parse;
        globalThis.gridProjectionTrace = [];
        JSON.parse = (...args) => {
          const value = Reflect.apply(parse, JSON, args);
          const first = value?.rows?.[0];
          if (first?.id === "wire-a" && first.values) {
            globalThis.gridProjectionTrace.push({
              id: value.gridId ?? "patch",
              columnsChanged: Object.hasOwn(value, "columns"),
              fields: value.rows.map(({ values }) => Object.keys(values).sort()),
            });
          }
          return value;
        };
      });
      const failures = [];
      page.on("pageerror", (error) => {
        failures.push(error.message);
        console.error(type.name(), "page error", error.message);
      });
      page.on("console", (message) => {
        if (message.type() === "error") console.error(type.name(), "console error", message.text());
      });
      page.on("response", (response) => {
        if (response.status() >= 400) console.error(type.name(), response.status(), response.url());
      });
      await page.goto(server.url.toString(), { waitUntil: "commit", timeout: 60_000 });
      const controlled = page.locator("#packed-controlled");
      const saved = page.locator("#packed-saved");
      const controlledRows = controlled.locator("[data-row-id]");
      const controlledIds = () => controlledRows.evaluateAll((rows) => rows.map((row) => row.dataset.rowId));
      const counters = async () => Promise.all(["query", "view", "selection"].map(async (slice) =>
        Number(await controlled.getByLabel(`Controlled ${slice} callbacks`).textContent())));
      const assertAligned = async (scope) => {
        const headers = scope.locator("thead th");
        await expect(headers.nth(1)).toHaveText("Name");
        await expect(headers.nth(2)).toHaveText("Note");
        await expect(headers.nth(3).getByRole("button", { name: "Sort Rank", exact: true })).toBeVisible();
        await expect(scope.getByRole("columnheader", { name: "Name", exact: true })).toHaveCSS("position", "sticky");
        await expect(scope.getByRole("columnheader", { name: "Name", exact: true }))
          .toHaveAttribute("style", /width:\s*160px/);
        await expect(scope.locator("tbody td").first()).toHaveCSS("font-size", "13px");
      };
      await assertAligned(controlled);
      await assertAligned(saved);
      await expect(controlled.getByRole("cell", { name: "Native note c", exact: true })).toBeVisible();
      await expect(saved.getByRole("cell", { name: "Private renderer c", exact: true })).toBeVisible();
      const invalidAlert = page.locator("#packed-invalid").getByRole("alert");
      await expect(invalidAlert).toContainText("Invalid DataGrid view snapshot");
      await expect(invalidAlert).toHaveCSS("overflow-wrap", "anywhere");
      const projection = (id, fields) => page.evaluate(({ id, fields }) =>
        globalThis.gridProjectionTrace.some((record) => record.id === id && record.columnsChanged &&
          record.fields.length === 3 && record.fields.every((row) => JSON.stringify(row) === JSON.stringify(fields))),
        { id, fields });
      await expect.poll(() => projection("controlled", ["name", "rank"])).toBe(true);
      await expect.poll(() => projection("saved", ["name", "rank"])).toBe(true);
      await expect.poll(counters).toEqual([0, 0, 0]);

      await controlled.getByRole("button", { name: "Sort Rank", exact: true }).press("Enter");
      const controlledSettings = settingsFor(controlled);
      await controlledSettings.trigger.press("Enter");
      await controlledSettings.display.getByLabel("Density").selectOption("comfortable");
      await controlledSettings.done();
      await expect(controlledSettings.dialog).toBeHidden();
      await controlled.getByRole("checkbox", { name: "Select wire-a", exact: true }).press("Space");
      await expect.poll(counters).toEqual([1, 1, 1]);
      await expect.poll(controlledIds).toEqual(["wire-a", "wire-b", "wire-c"]);
      await expect(controlled.locator(".data-grid")).toHaveClass(/table-compact/);
      await expect(controlled.getByRole("checkbox", { name: "Select wire-a", exact: true })).not.toBeChecked();
      const viewSnapshot = JSON.parse(await controlled.getByLabel("Proposed view snapshot").textContent());
      expect(Object.keys(viewSnapshot).sort()).toEqual(["gridId", "schemaVersion", "version", "view"]);
      expect(viewSnapshot).toMatchObject({ gridId: "controlled", version: 1, schemaVersion: 2 });
      expect(viewSnapshot.view.columns).toEqual([
        { id: "name", hidden: false, width: 160, pin: "left" },
        { id: "note", hidden: false, width: 180, pin: null },
        { id: "rank", hidden: false, width: 160, pin: null },
      ]);

      await controlled.getByRole("button", { name: "Apply proposed grid state" }).press("Enter");
      await expect.poll(controlledIds).toEqual(["wire-b", "wire-c", "wire-a"]);
      await expect(controlled.locator(".data-grid")).toHaveClass(/table-comfortable/);
      await expect(controlled.getByRole("checkbox", { name: "Select wire-a", exact: true })).toBeChecked();
      await expect.poll(counters).toEqual([1, 1, 1]);
      await controlled.getByRole("button", { name: "Set external query" }).press("Enter");
      await expect(controlledRows).toHaveCount(0);
      await controlled.getByRole("button", { name: "Enable note search" }).press("Enter");
      await expect.poll(controlledIds).toEqual(["wire-c"]);
      await expect.poll(() => projection("patch", ["name", "note", "rank"])).toBe(true);
      await expect.poll(counters).toEqual([1, 1, 1]);
      console.log(type.name(), browser.version(), "controlled query/view/selection, view schema and batch wire projection passed");

      const standalone = page.locator("#packed-standalone");
      const standaloneColumns = standalone.locator("summary").getByText("Columns", { exact: true });
      await standaloneColumns.press("Enter");
      const standaloneSearch = standalone.getByRole("searchbox", { name: "Find column" });
      await standaloneSearch.fill("note");
      await expect(standalone.getByRole("group", { name: "Name", exact: true })).toHaveCount(0);
      await standalone.getByRole("combobox", { name: "Pin Note" }).selectOption("left");
      await expect(standalone.getByLabel("Standalone column action")).toContainText('"columnId":"note"');
      await standaloneSearch.press("Escape");
      await expect(standaloneColumns).toBeFocused();
      await expect(standaloneSearch).toBeHidden();

      const unknown = page.locator("#packed-unknown");
      const unknownPager = pagesFor(unknown);
      const unknownJump = unknownPager.getByRole("spinbutton", { name: "Jump to page" });
      const unknownCurrent = unknownPager.locator('[aria-current="page"]');
      await expect(unknown.locator('[data-row-id="unknown-1"]')).toBeVisible();
      await expect(unknown.getByRole("table")).toHaveAttribute("aria-rowcount", "-1");
      await expect(unknownPager.getByRole("button", { name: "Page 1", exact: true })).toHaveCount(0);
      await expect(unknownJump).toHaveAttribute("max", "2");
      await unknownJump.fill("3");
      await unknownJump.press("Enter");
      await expect(unknown.getByLabel("Unknown requests")).toHaveText("1");
      await unknownJump.fill("2");
      await unknownJump.press("Enter");
      await expect(unknown.locator('[data-row-id="unknown-3"]')).toBeVisible();
      await expect(unknownCurrent).toHaveText("Page 2");
      await unknownPager.getByRole("button", { name: "Next page" }).press("Enter");
      await expect(unknown.locator('[data-row-id="unknown-5"]')).toBeVisible();
      await expect(unknownPager.getByRole("button", { name: "Next page" })).toBeDisabled();
      await unknownPager.getByRole("combobox", { name: "Page size" }).selectOption("10");
      await expect(unknownCurrent).toHaveText("Page 1");
      await expect(unknown.locator("[data-row-id]")).toHaveCount(5);

      const local = page.locator("#packed-grid");
      const visible = local.locator("[data-row-id]");
      const ids = () => visible.evaluateAll((nodes) => nodes.map((row) => row.dataset.rowId));
      const keyword = local.getByRole("searchbox", { name: "Search records" });
      await expect(visible).toHaveCount(3, { timeout: 30_000 }).catch(async (error) => {
        console.error(type.name(), "initial viewport", await local.locator(".data-grid-viewport").evaluate((element) => ({
          html: element.outerHTML.slice(0, 3000),
          height: element.clientHeight,
          width: element.clientWidth,
          body: element.querySelector("tbody")?.innerHTML,
          headerHeight: element.querySelector("thead")?.getBoundingClientRect().height,
          scrollHeight: element.scrollHeight,
        })));
        throw error;
      });
      const queryState = async () => {
        const query = JSON.parse(await local.getByLabel("Last query").textContent());
        // Rust's typed rule uses Value::Null for the operand-free predicates.
        for (const rule of query.filters) {
          if (rule.operator === "isNull" || rule.operator === "isNotNull") delete rule.value;
        }
        return query;
      };
      const checkStep = async (index) => {
        const step = fixture.steps[index];
        await expect.poll(ids, { message: `Fixture step ${index} rows` }).toEqual(step.rows);
        await expect.poll(queryState, { message: `Fixture step ${index} query` }).toEqual(step.query);
        await expect(local.getByRole("table")).toHaveAttribute("aria-rowcount", String(step.rowCount + 1));
        await expect(pager.getByRole("button", { name: `Page ${step.pageIndex + 1}`, exact: true })).toHaveAttribute("aria-current", "page");
        await expect(pager.getByRole("button", { name: `Page ${step.pageCount}`, exact: true })).toBeVisible();
        await expect(pager.getByRole("button", { name: `Page ${step.pageCount + 1}`, exact: true })).toHaveCount(0);
      };
      const settings = settingsFor(local);
      const pager = pagesFor(local);
      const toolbar = local.locator(".data-grid-toolbar").first();
      const toolbarLayout = () => toolbar.evaluate((element) => ({
        height: element.getBoundingClientRect().height,
        viewport: element.closest(".data-grid").querySelector(".data-grid-viewport").getBoundingClientRect().top - element.getBoundingClientRect().top,
      }));
      const advanced = local.getByRole("button", { name: "Advanced search", exact: true });
      const draft = local.getByRole("dialog", { name: "Advanced search", exact: true });
      const group = (name) => draft.getByRole("group", { name, exact: true });
      const submit = async () => {
        await draft.getByRole("button", { name: "Search", exact: true }).press("Enter");
        await expect(draft).toBeHidden();
      };
      const resetQuery = () => queryAction(local, "Reset query");

      await checkStep(0);
      await expect(settings.trigger).toHaveText("");
      await expect(settings.trigger.locator("svg")).toBeVisible();
      await expect(toolbar.getByText(/^(Columns|Density|Font size|Multi-column sorting)$/).filter({ visible: true })).toHaveCount(0);
      const originalToolbar = await toolbarLayout();
      await expect(pager.getByRole("button", { name: "Previous page" })).toBeDisabled();
      await expect(pager.getByRole("button", { name: "Next page" })).toHaveText("");
      await expect(pager.getByRole("button", { name: "Next page" }).locator("svg")).toBeVisible();
      await expect(pager.getByRole("combobox", { name: "Page size" })).toHaveValue("3");
      await visible.first().locator("[data-renderer]").press("Enter");
      await expect(local.getByLabel("Last custom cell")).toHaveText("s1");
      const actionHeader = local.getByRole("columnheader", { name: "Actions", exact: true });
      const actionEdge = () => actionHeader.evaluate((cell) => Math.round(cell.getBoundingClientRect().right));
      const right = await actionEdge();
      const scrolled = await local.locator(".data-grid-viewport").evaluate((node) => {
        node.scrollLeft = node.scrollWidth;
        return node.scrollLeft;
      });
      expect(scrolled).toBeGreaterThan(0);
      await expect(actionHeader).toHaveCSS("position", "sticky");
      await expect.poll(actionEdge).toBe(right);
      const action = visible.first().getByRole("button", { name: "Edit", exact: true });
      await expect(action).toHaveText("");
      await expect(action.locator("svg")).toBeVisible();
      await expect(action).toHaveAccessibleDescription("Change this record.");
      await action.press("Enter");
      await expect(local.getByLabel("Last row action")).toHaveText("s1:edit");
      const selectFirst = local.getByRole("checkbox", { name: "Select s1" });
      const selectPage = local.getByRole("checkbox", { name: "Select current page" });
      await selectFirst.press("Space");
      await expect(selectPage).toHaveJSProperty("indeterminate", true);
      await selectFirst.press("Space");
      await expect(selectPage).toHaveJSProperty("indeterminate", false);
      const jump = pager.getByRole("spinbutton", { name: "Jump to page" });
      await jump.fill("2");
      await jump.press("Enter");
      await checkStep(1);
      await selectPage.press("Space");
      await expect(local.getByLabel("Selected count")).toHaveText("3");
      await expect(selectPage).toBeChecked();
      await keyword.fill(" ALPHA ");
      await checkStep(2);
      await expect(selectPage).not.toBeChecked();
      await settings.trigger.press("Enter");
      await expect(settings.columns.getByRole("searchbox", { name: "Find columns" })).toBeFocused();
      expect(await toolbarLayout()).toEqual(originalToolbar);
      await settings.columns.getByRole("checkbox", { name: "Name", exact: true }).press("Space");
      await settings.done();
      await expect(settings.dialog).toBeHidden();
      await expect(settings.trigger).toBeFocused();
      await checkStep(3);
      await queryAction(local, "Clear filters");
      await checkStep(4);
      await local.getByRole("button", { name: "Sort Amount", exact: true }).press("Enter");
      await checkStep(5);
      await settings.trigger.press("Enter");
      await settings.display.getByRole("checkbox", { name: "Multi-column sorting" }).press("Space");
      await settings.done();
      await local.getByRole("button", { name: "Sort Updated", exact: true }).press("Enter");
      await checkStep(6);
      const changes = local.getByLabel("Query changes");
      const beforeDraft = Number(await changes.textContent());
      await advanced.press("Enter");
      await group("Enabled").getByLabel("Enabled value").selectOption({ label: "False" });
      await expect(changes).toHaveText(String(beforeDraft));
      await submit();
      await expect(changes).toHaveText(String(beforeDraft + 1));
      await checkStep(7);
      await advanced.press("Enter");
      await group("Amount").getByLabel("Amount from").fill("0");
      await group("Amount").getByLabel("Amount through").fill("2");
      await submit();
      await checkStep(8);
      await advanced.press("Enter");
      await group("Kind").getByLabel("Kind operator").selectOption("in");
      await group("Kind").getByRole("checkbox", { name: "Beta" }).press("Space");
      await group("Kind").getByRole("checkbox", { name: "Gamma" }).press("Space");
      await submit();
      await checkStep(9);
      const unchanged = await changes.textContent();
      await advanced.press("Enter");
      await submit();
      await expect(changes).toHaveText(unchanged);
      await advanced.press("Enter");
      await group("Date").getByLabel("Date from").fill("2026-11-02");
      await group("Date").getByLabel("Date through").fill("2026-11-02");
      await submit();
      await checkStep(10);
      await resetQuery();
      await checkStep(11);
      await advanced.press("Enter");
      await group("Notes").getByLabel("Notes operator").selectOption("isNull");
      await submit();
      await checkStep(12);
      await resetQuery();
      await checkStep(13);
      await advanced.press("Enter");
      await group("Notes").getByLabel("Notes operator").selectOption("eq");
      await group("Notes").getByLabel("Notes value").fill("");
      await submit();
      await checkStep(14);
      await resetQuery();
      await checkStep(15);
      await keyword.fill("CAFÉ");
      await checkStep(16);
      console.log(type.name(), browser.version(), "17 shared UI fixture steps and native cell callback passed");

      const queryTrigger = local.getByRole("button", { name: "Query details", exact: true });
      await queryTrigger.hover();
      await expect(queryPanelFor(local).getByRole("button", { name: "Remove search" })).toBeVisible();
      await page.mouse.move(0, 0);
      await expect(queryPanelFor(local)).toBeHidden();
      await advanced.press("Enter");
      await draft.getByRole("searchbox", { name: "Keywords" }).fill("discarded");
      await draft.getByRole("searchbox", { name: "Keywords" }).press("Escape");
      await expect(draft).toBeHidden();
      await expect(advanced).toBeFocused();
      await expect(advanced).toHaveAttribute("aria-expanded", "false");
      await expect(keyword).toHaveValue("CAFÉ");
      await keyword.focus();
      await keyword.evaluate((input) => {
        input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
        input.value = "中文";
        input.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
      });
      await page.waitForTimeout(130);
      expect(await ids()).toEqual(fixture.steps[16].rows);
      await keyword.dispatchEvent("compositionend", { data: "中文" });
      await expect.poll(ids, { message: "IME composition commits after advanced search dismissal" }).toEqual(["s1", "s3"]);
      await settings.trigger.press("Enter");
      await settings.columns.getByRole("checkbox", { name: "Name", exact: true }).press("Space");
      await settings.columns.getByLabel("Pin Name").selectOption("left");
      await settings.columns.getByLabel("Width of Name").fill("192");
      await settings.columns.getByLabel("Width of Name").press("Tab");
      await settings.columns.getByRole("button", { name: "Move Name later" }).press("Enter");
      await expect(settings.columns.locator("[data-column-setting-id]").first()).toHaveAttribute("data-column-setting-id", "amount");
      await settings.columns.getByRole("checkbox", { name: "Notes", exact: true }).press("Space");
      await page.keyboard.press("Escape");
      await expect(settings.dialog).toBeHidden();
      await expect(settings.trigger).toBeFocused();
      await expect(local.getByRole("columnheader", { name: "Name" })).toHaveCSS("width", "192px");
      await expect(local.getByRole("columnheader", { name: "Notes" })).toHaveCount(0);
      await settings.trigger.press("Enter");
      await settings.dialog.getByRole("button", { name: "Reset view", exact: true }).press("Enter");
      await expect(settings.display.getByRole("checkbox", { name: "Multi-column sorting" })).not.toBeChecked();
      await settings.done();
      await expect(local.getByRole("columnheader", { name: "Notes" })).toBeVisible();

      const remote = page.locator("#packed-server");
      const locatingDemo = remote.locator("[data-grid-query-changes]");
      const demoViewport = remote.getByRole("region", { name: "Data rows" });
      const demoRows = remote.locator("[data-row-id]");
      const remotePager = pagesFor(remote);
      const remoteCurrentPage = remotePager.locator('[aria-current="page"]');
      const remoteSettings = settingsFor(remote);
      const nextPage = remotePager.getByRole("button", { name: "Next page", exact: true });
      const previousPage = remotePager.getByRole("button", { name: "Previous page", exact: true });
      const pagerGeometry = () => remotePager.evaluate((nav) => {
        const rect = nav.getBoundingClientRect();
        return [rect.width, rect.height, rect.top - nav.closest(".data-grid").getBoundingClientRect().top]
          .map((dimension) => Math.round(dimension * 100) / 100);
      });
      const top = () => demoViewport.evaluate((element) => element.scrollTop);
      const nextLayout = () => demoViewport.evaluate(() => new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const locate = async (id) => {
        await remote.getByRole("textbox", { name: "Loaded row ID" }).fill(id);
        await remote.getByRole("button", { name: "Locate row", exact: true }).press("Enter");
        await nextLayout();
      };
      const fullyVisible = (id) => remote.locator(`[data-row-id="${id}"]`)
        .evaluate((row, id) => {
          const viewport = row.closest(".data-grid-viewport");
          const bounds = viewport.getBoundingClientRect();
          const headerHeight = viewport.querySelector("thead").getBoundingClientRect().height;
          const rect = row.getBoundingClientRect();
          return row.dataset.rowId === id && rect.top >= bounds.top + headerHeight - 1 && rect.bottom <= bounds.bottom + 1;
        }, id);

      const demoSearch = remote.getByRole("searchbox", { name: "Search records" });
      await demoSearch.fill("Record 1");
      await demoSearch.press("Enter");
      await expect(remote.getByRole("table")).toHaveAttribute("aria-rowcount", "12");
      await remote.getByRole("button", { name: "Sort Score", exact: true }).press("Enter");
      await expect(demoRows.first()).toHaveAttribute("data-row-id", "record-000010");
      const localChanges = await locatingDemo.getAttribute("data-grid-query-changes");
      await expect.poll(top).toBe(0);
      await locate("record-000017");
      await expect.poll(top).toBeGreaterThan(0);
      await expect.poll(() => fullyVisible("record-000017")).toBe(true);
      await demoViewport.evaluate((element) => { element.scrollTop = 0; });
      await nextLayout();
      await locate("record-000017");
      await expect.poll(top).toBe(0);
      await remote.getByRole("button", { name: "Clear location" }).press("Enter");
      await locate("record-000017");
      await expect.poll(top).toBeGreaterThan(0);
      const anchoredTop = await top();
      await locate("record-000040");
      await expect.poll(top).toBe(anchoredTop);
      await expect(locatingDemo).toHaveAttribute("data-grid-query-changes", localChanges);
      await expect(locatingDemo).toHaveAttribute("data-grid-requests", "0");

      await remote.getByRole("button", { name: "Delayed server" }).press("Enter");
      await expect(remote.getByRole("button", { name: "Fail next query" })).toBeVisible();
      const remoteKeyword = remote.getByRole("searchbox", { name: "Search records" });
      await remoteKeyword.fill("Record 35");
      await remoteKeyword.press("Enter");
      await expect(remote.locator('[data-row-id="record-000035"]')).toBeVisible({ timeout: 20_000 }).catch(async (error) => {
        console.error(type.name(), "delayed server state", {
          input: await remoteKeyword.inputValue(), dom: await remote.innerText(),
        });
        throw error;
      });
      await page.waitForTimeout(450);
      await expect(remote.locator("[data-row-id]")).toHaveCount(1);
      const lastPagerGeometry = await pagerGeometry();
      await remote.getByRole("button", { name: "Fail next query" }).press("Enter");
      await remoteKeyword.fill("Record 12");
      await remoteKeyword.press("Enter");
      await expect(remote.getByRole("alert")).toContainText("sample server");
      await expect(remoteCurrentPage).toHaveText("Page 1");
      await expect(remotePager.getByRole("combobox", { name: "Page size" })).toHaveValue("20");
      expect(await pagerGeometry()).toEqual(lastPagerGeometry);
      await remote.getByRole("button", { name: "Retry" }).press("Enter");
      await expect(remote.locator('[data-row-id="record-000012"]')).toBeVisible();
      await queryAction(remote, "Clear filters");
      await expect(nextPage).toBeEnabled();
      const initialServerPage = await pagerGeometry();
      await nextPage.press("Enter");
      await expect(demoViewport).toHaveAttribute("aria-busy", "true");
      await expect(remoteCurrentPage).toHaveText("Page 1");
      expect(await pagerGeometry()).toEqual(initialServerPage);
      await expect(remote.locator("[data-row-id]").first()).toHaveAttribute("data-row-id", "record-000021");
      await expect(remoteCurrentPage).toHaveText("Page 2");
      const serverRequests = await locatingDemo.getAttribute("data-grid-requests");
      const serverChanges = await locatingDemo.getAttribute("data-grid-query-changes");
      await expect.poll(top).toBe(0);
      await locate("record-000121");
      await expect.poll(top).toBe(0);
      await locate("record-000039");
      await expect.poll(top).toBeGreaterThan(0);
      await expect.poll(() => fullyVisible("record-000039")).toBe(true);
      const pageTwoTop = await top();
      await locate("record-000012");
      await expect.poll(top).toBe(pageTwoTop);
      await expect(locatingDemo).toHaveAttribute("data-grid-requests", serverRequests);
      await expect(locatingDemo).toHaveAttribute("data-grid-query-changes", serverChanges);
      await previousPage.press("Enter");
      await expect(demoRows.first()).toHaveAttribute("data-row-id", "record-000001");
      await nextLayout();
      await expect.poll(top).toBe(0);
      console.log(type.name(), browser.version(), "stable-ID jumps, repeat/clear, and absent or off-page no-op passed");
      await nextPage.press("Enter");
      await expect(demoRows.first()).toHaveAttribute("data-row-id", "record-000021");
      await remote.getByRole("region", { name: "Data rows" }).evaluate((node) => { node.scrollTop = node.scrollHeight; });
      await expect(remote.locator('[data-row-id="record-000040"]')).toBeVisible();
      await remote.getByRole("button", { name: "Shrink result set" }).press("Enter");
      await expect(remote.locator("[data-row-id]").first()).toHaveAttribute("data-row-id", "record-000001");
      await expect(nextPage).toBeDisabled();
      await expect(remotePager.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute("aria-current", "page");
      const remoteDensity = remoteSettings.display.getByLabel("Density");
      await remoteSettings.trigger.press("Enter");
      await remoteDensity.selectOption("comfortable");
      await remoteSettings.done();
      await remote.getByRole("button", { name: "Save view" }).press("Enter");
      await remoteSettings.trigger.press("Enter");
      await remoteDensity.selectOption("compact");
      await remoteSettings.done();
      await remote.getByRole("button", { name: "Restore saved view" }).press("Enter");
      await expect(remote.locator(".data-grid")).toHaveClass(/table-comfortable/);
      await remoteSettings.trigger.press("Enter");
      await expect(remoteDensity).toHaveValue("comfortable");
      await remoteSettings.done();

      const scales = process.env.GRID_CHECK_SCALE === "0" ? [] : [10_000, 100_000];
      for (const size of scales) {
        const started = performance.now();
        await local.getByRole("button", { name: `${size.toLocaleString("en-US")} rows` }).press("Enter");
        await expect(local.getByLabel("Loaded fixture")).toHaveText(String(size), { timeout: 30_000 });
        await expect(visible.first()).toHaveAttribute("data-row-id", "row-1");
        const displayed = performance.now() - started;
        const viewport = local.locator(".data-grid-viewport");
        const scrollStarted = performance.now();
        const position = await viewport.evaluate((element) => {
          const rowHeight = element.querySelector("[data-row-id]").getBoundingClientRect().height;
          const maxY = element.scrollHeight - element.clientHeight;
          element.scrollTop = maxY / 2;
          return { rowHeight, maxY, top: element.scrollTop };
        });
        expect(position.maxY).toBeGreaterThan(size * 20);
        await expect(visible.first()).not.toHaveAttribute("data-row-id", "row-1");
        const scrollMs = performance.now() - scrollStarted;
        const readLayout = () => viewport.evaluate((element) => {
          const bottom = element.querySelector("thead").getBoundingClientRect().bottom;
          const row = [...element.querySelectorAll("[data-row-id]")].find(
            (row) => row.getBoundingClientRect().bottom > bottom + 0.5,
          );
          return { id: row?.dataset.rowId, height: row?.getBoundingClientRect().height };
        });
        const anchor = (await readLayout()).id;
        const assertAnchor = (message) => expect.poll(async () => (await readLayout()).id, { message }).toBe(anchor);
        await settings.trigger.press("Enter");
        await settings.display.getByLabel("Density").selectOption("compact");
        await assertAnchor("Preserve the anchor after changing density");
        expect(await visible.count()).toBeLessThan(32);
        const beforeFont = await viewport.evaluate((element) => element.scrollTop);
        await settings.display.getByLabel("Font size").selectOption("12");
        await expect(visible.first().locator("td").first()).toHaveCSS("font-size", "12px");
        expect(await viewport.evaluate((element) => element.scrollTop)).toBe(beforeFont);
        await settings.done();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(700);
        if (size === 10_000) {
          const beforeResize = await readLayout();
          await page.setViewportSize({ width: 510, height: 800 });
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(510);
          await assertAnchor("Preserve the anchor after resizing");
          const loaded = await page.evaluate(async () => {
            const face = new FontFace("Late grid font",
              'local("Arial"), local("Liberation Sans"), local("DejaVu Sans"), local("Helvetica")');
            document.fonts.add(face);
            await face.load();
            document.body.style.fontFamily = '"Late grid font", sans-serif';
            document.documentElement.style.fontSize = "18px";
            await document.fonts.ready;
            return {
              status: face.status,
              font: getComputedStyle(document.querySelector("#packed-grid tbody td")).fontFamily,
            };
          });
          expect(loaded.status).toBe("loaded");
          expect(loaded.font).toContain("Late grid font");
          await expect.poll(async () => (await readLayout()).height).toBeGreaterThan(beforeResize.height);
          await assertAnchor("Preserve the anchor after loading and applying the font");
          await page.evaluate(() => {
            document.body.style.removeProperty("font-family");
            document.documentElement.style.removeProperty("font-size");
          });
          await page.setViewportSize({ width: 700, height: 850 });
          await expect.poll(async () => (await readLayout()).height).toBe(beforeResize.height);
          await assertAnchor("Preserve the anchor after restoring font size and viewport");
          const cssScrollHeight = await viewport.evaluate((element) => element.scrollHeight);
          await viewport.evaluate((element) => { element.closest(".data-grid").style.zoom = "125%"; });
          await expect.poll(async () => (await readLayout()).height).toBeGreaterThan(beforeResize.height * 1.2);
          await assertAnchor("Preserve the anchor at 125% CSS zoom");
          const zoomedHeight = await viewport.evaluate((element) => element.scrollHeight);
          // Zoom can round cell borders differently. The full virtual list must stay in CSS pixels.
          expect(Math.abs(zoomedHeight - cssScrollHeight)).toBeLessThan(beforeResize.height);
          await viewport.evaluate((element) => { element.closest(".data-grid").style.removeProperty("zoom"); });
          await expect.poll(async () => (await readLayout()).height).toBe(beforeResize.height);
        }
        const mounted = await visible.count();
        const searchStarted = performance.now();
        await keyword.fill("上海");
        await keyword.press("Enter");
        await expect(local.getByRole("table")).toHaveAttribute("aria-rowcount", String(searchCounts.get(size) + 1));
        const searchMs = performance.now() - searchStarted;
        const sortStarted = performance.now();
        await local.getByRole("button", { name: "Sort Units", exact: true }).press("Enter");
        await expect(local.locator('th[aria-sort="ascending"]')).toContainText("Units");
        const sortMs = performance.now() - sortStarted;
        console.log(JSON.stringify({ browser: type.name(), version: browser.version(), size, mounted, anchor,
          displayedMs: Math.round(displayed), scrollMs: Math.round(scrollMs),
          searchMs: Math.round(searchMs), sortMs: Math.round(sortMs) }));
      }
      expect(failures).toEqual([]);
      console.log(type.name(), browser.version(), "packed Yew functional checks passed");
    } finally {
      await browser.close();
    }
  }
} finally {
  server?.stop();
  await rm(temp, { recursive: true, force: true });
}
