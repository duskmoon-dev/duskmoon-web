import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { makeRows } from "../../specs/data-grid/v1/scale.mjs";

const route = "components/data-grid/";
const dataRows = ".data-grid-viewport tbody tr[data-row-id]";

function grid(page, id) {
  return page.locator(`[data-grid-id="${id}"]`);
}

test("keyboard radio filters can be canceled and cleared, and update the result range", async ({
  page,
}) => {
  await page.goto(route);
  const local = grid(page, "local");
  const trigger = local.getByRole("button", { name: "Advanced search" });
  const search = local.getByRole("dialog", {
    name: "Advanced search",
    exact: true,
  });
  const apply = search.getByRole("button", { name: "Search", exact: true });
  const radios = (label) =>
    search.getByRole("radiogroup", { name: `${label} value` });
  const total = local.locator(".pagination-info");

  await expect(total).toHaveText("1–3/6");
  await trigger.click();
  await expect(search.getByRole("radio", { checked: true })).toHaveCount(0);
  await radios("Enabled").getByRole("radio", { name: "True" }).focus();
  await page.keyboard.press("ArrowRight");
  await radios("Kind").getByRole("radio", { name: "Beta" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    radios("Enabled").getByRole("radio", { name: "False" }),
  ).toBeChecked();
  await expect(
    radios("Kind").getByRole("radio", { name: "Gamma" }),
  ).toBeChecked();
  await apply.click();
  await expect(local.locator(dataRows)).toHaveCount(1);
  await expect(local.locator(dataRows)).toHaveAttribute("data-row-id", "s4");
  await expect(total).toHaveText("1–1/1");

  await trigger.click();
  const clear = (label) =>
    search.getByRole("button", { name: `Clear ${label} value` });
  await clear("Kind").press("Enter");
  await search.getByRole("button", { name: "Cancel", exact: true }).click();
  await trigger.click();
  await expect(
    radios("Kind").getByRole("radio", { name: "Gamma" }),
  ).toBeChecked();
  await clear("Kind").press("Enter");
  await clear("Enabled").press("Enter");
  await apply.click();
  await expect(total).toHaveText("1–3/6");
  await local.getByRole("button", { name: "Next page" }).click();
  await expect(total).toHaveText("4–6/6");

  await trigger.click();
  await search
    .getByRole("combobox", { name: "Amount condition" })
    .selectOption("gt");
  await search.getByRole("spinbutton", { name: "Amount value" }).fill("2");
  await apply.click();
  await expect(local.locator(dataRows)).toHaveAttribute("data-row-id", "s1");
  await expect(total).toHaveText("1–1/1");
});

test("timestamp pickers stay inside Advanced search and apply zoned bounds", async ({
  page,
}) => {
  await page.goto(route);
  const local = grid(page, "local");
  const trigger = local.getByRole("button", { name: "Advanced search" });
  const search = local.getByRole("dialog", {
    name: "Advanced search",
    exact: true,
  });
  const picker = search.getByRole("dialog", {
    name: "Choose utc",
    exact: true,
  });
  const from = search.getByRole("textbox", { name: "Updated from (UTC)" });
  const to = search.getByRole("textbox", { name: "Updated to (UTC)" });
  const operator = search.getByRole("combobox", { name: "Updated condition" });
  const apply = search.getByRole("button", { name: "Search", exact: true });
  const rowIds = () =>
    local
      .locator(dataRows)
      .evaluateAll((rows) => rows.map((row) => row.dataset.rowId));
  const expectBoundsToFit = async () => {
    for (const field of [from, to]) {
      await expect(field).not.toHaveValue("");
      expect(
        await field.evaluate((input) => input.scrollWidth - input.clientWidth),
      ).toBeLessThanOrEqual(1);
    }
  };

  await trigger.click();
  await from.fill("2026-11-01 00:00:00");
  await expect(picker).toBeVisible();
  await to.fill("2026-11-01 01:00:00");
  await to.press("Enter");
  await expect(picker).toBeHidden();
  await expect(search).toBeVisible();
  await expectBoundsToFit();
  await apply.click();
  await expect.poll(rowIds).toEqual(["s1", "s2", "s3"]);

  const mobile = { width: 390, height: 740 };
  await page.setViewportSize(mobile);
  await trigger.click();
  await expectBoundsToFit();
  await from.scrollIntoViewIfNeeded();
  await from.press("ArrowDown");
  await expect(picker).toBeVisible();
  const bounds = await picker.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(mobile.width + 1);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(mobile.height + 1);
  await page.keyboard.press("Escape");
  await expect(picker).toBeHidden();
  await expect(search).toBeVisible();
  await expect(from).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(search).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await operator.selectOption("gte");
  const single = search.getByRole("textbox", { name: "Updated value (UTC)" });
  await single.fill("2026-11-01 01:00:00");
  await picker.getByRole("button", { name: "Apply", exact: true }).click();
  await apply.click();
  await expect.poll(rowIds).toEqual(["s2", "s4"]);
  await trigger.click();
  await operator.selectOption("isNull");
  await apply.click();
  await expect.poll(rowIds).toEqual(["s5", "s6"]);
});

function gridSettings(scope) {
  const dialog = scope.getByRole("dialog", {
    name: "Grid settings",
    exact: true,
  });
  return {
    trigger: scope.getByRole("button", { name: "Grid settings", exact: true }),
    dialog,
    display: dialog.getByRole("region", { name: "Display", exact: true }),
    columns: dialog.getByRole("region", { name: "Columns", exact: true }),
    done: dialog.getByRole("button", { name: "Done", exact: true }),
  };
}

async function readScroll(viewport) {
  return viewport.evaluate((element) => {
    const top =
      element.getBoundingClientRect().top +
      element.querySelector("thead").getBoundingClientRect().height;
    const rows = [...element.querySelectorAll("tr[data-row-id]")];
    const visible = rows.filter(
      (row) => row.getBoundingClientRect().bottom > top + 0.1,
    );
    const first = visible[0];
    return {
      mounted: rows.length,
      first: first?.dataset.rowId,
      relativeTop: first ? first.getBoundingClientRect().top - top : null,
      height: first?.getBoundingClientRect().height,
      gap:
        visible.length > 1
          ? visible[1].getBoundingClientRect().top -
            first.getBoundingClientRect().bottom
          : null,
      scroll: element.scrollTop,
    };
  });
}

async function activate(button) {
  await button.evaluate((element) => {
    performance.clearMarks("grid-action");
    element.addEventListener("click", () => performance.mark("grid-action"), {
      capture: true,
      once: true,
    });
  });
  await button.click();
  return button
    .page()
    .evaluate(() => performance.getEntriesByName("grid-action")[0].startTime);
}

async function elapsed(page, start) {
  return page.evaluate(async (start) => {
    await new Promise((resume) => requestAnimationFrame(resume));
    return Math.round(performance.now() - start);
  }, start);
}

test("shares the component docs sidebar with Table and contains narrow grid scrolling", async ({
  page,
}) => {
  const sidebar = page.getByRole("complementary", {
    name: "Documentation navigation",
  });
  const categories = sidebar.getByRole("navigation", {
    name: "Browse by category",
  });
  const entry = (name) => categories.getByRole("link", { name, exact: true });
  const geometry = () =>
    sidebar.evaluate((navigation) => {
      const navBox = navigation.getBoundingClientRect();
      const contentBox = navigation.parentElement
        .querySelector(":scope > article")
        .getBoundingClientRect();
      return {
        navLeft: navBox.left,
        navRight: navBox.right,
        contentLeft: contentBox.left,
        contentRight: contentBox.right,
        stacked: contentBox.top >= navBox.bottom,
        navPosition: getComputedStyle(navigation).position,
      };
    });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("components/table/");
  await expect(entry("Table")).toHaveAttribute("aria-current", "page");
  const tableDesktop = await geometry();
  expect(tableDesktop.navRight).toBeLessThan(tableDesktop.contentLeft);
  expect(tableDesktop.navPosition).toBe("sticky");
  await entry("DataGrid").click();
  await expect(page).toHaveURL(/\/components\/data-grid\/?$/);
  await expect(
    page.getByRole("heading", { name: "DataGrid", exact: true }),
  ).toBeVisible();
  await expect(entry("DataGrid")).toHaveAttribute("aria-current", "page");
  await expect(entry("Table")).not.toHaveAttribute("aria-current", "page");
  const dataGridDesktop = await geometry();
  expect(dataGridDesktop.navLeft).toBe(tableDesktop.navLeft);
  expect(dataGridDesktop.navRight).toBe(tableDesktop.navRight);
  expect(dataGridDesktop.contentLeft).toBe(tableDesktop.contentLeft);
  expect(dataGridDesktop.contentRight).toBe(tableDesktop.contentRight);
  expect(dataGridDesktop.navPosition).toBe(tableDesktop.navPosition);

  await sidebar.getByRole("link", { name: "Local data", exact: true }).click();
  await expect(page).toHaveURL(/#local-data$/);
  const search = sidebar.getByRole("searchbox", { name: "Find documentation" });
  await search.fill("DataGrid");
  await expect(entry("DataGrid")).toBeVisible();
  await expect(entry("Table")).toHaveCount(0);
  await sidebar.getByRole("button", { name: "Clear" }).click();
  await expect(entry("Table")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 740 });
  const dataGridMobile = await geometry();
  expect(dataGridMobile.stacked).toBe(true);
  expect(dataGridMobile.navPosition).toBe("static");
  expect(dataGridMobile.navLeft).toBe(dataGridMobile.contentLeft);
  expect(dataGridMobile.navRight).toBe(dataGridMobile.contentRight);
  const sizing = await grid(page, "local").evaluate((element) => {
    const viewport = element.querySelector(".data-grid-viewport");
    viewport.scrollLeft = 100;
    return {
      pageClient: document.documentElement.clientWidth,
      pageScroll: document.documentElement.scrollWidth,
      gridWidth: element.getBoundingClientRect().width,
      sectionWidth: element.closest("section").getBoundingClientRect().width,
      tableClient: viewport.clientWidth,
      tableScroll: viewport.scrollWidth,
      offset: viewport.scrollLeft,
    };
  });
  expect(sizing.pageScroll).toBe(sizing.pageClient);
  expect(sizing.gridWidth).toBeCloseTo(sizing.sectionWidth);
  expect(sizing.tableScroll).toBeGreaterThan(sizing.tableClient);
  expect(sizing.offset).toBeGreaterThan(0);
  await entry("Table").click();
  await expect(page).toHaveURL(/\/components\/table\/?$/);
  await expect(entry("Table")).toHaveAttribute("aria-current", "page");
  expect(await geometry()).toEqual(dataGridMobile);
});

test("preserves the anchored virtual row through a late font, zoom and resize", async ({
  page,
}) => {
  const faceUrl = "/__data-grid-late-font.woff2";
  const font = new URL(
    "../../node_modules/katex/dist/fonts/KaTeX_Main-Regular.woff2",
    import.meta.url,
  );
  let releaseFont;
  const fontGate = new Promise((resolve) => {
    releaseFont = resolve;
  });
  await page.route(`**${faceUrl}`, async (route) => {
    await fontGate;
    await route.fulfill({
      path: fileURLToPath(font),
      contentType: "font/woff2",
    });
  });

  try {
    await page.goto(route);
    await expect(grid(page, "server").locator(dataRows)).toHaveCount(20);
    await page
      .getByRole("button", { name: "10,000 rows", exact: true })
      .click();
    const scope = grid(page, "large");
    const viewport = scope.getByRole("region", { name: "Table viewport" });
    await expect(scope.locator(dataRows).first()).toHaveAttribute(
      "data-row-id",
      "row-1",
    );
    const request = page.waitForRequest(`**${faceUrl}`);
    await page.addStyleTag({
      content: `
      @font-face {
        font-family: GridLateFont;
        src: url("${faceUrl}") format("woff2");
        font-display: swap;
        size-adjust: 200%;
      }
      [data-grid-id="large"] {
        font-family: GridLateFont, sans-serif;
        --dm-table-row-min-size: 6ch;
      }
    `,
    });
    await request;
    await page.getByRole("button", { name: "Go to middle row" }).click();
    await expect
      .poll(async () => (await readScroll(viewport)).first)
      .toBe("row-5000");
    await viewport.evaluate((element) => {
      element.scrollTop += 7;
    });
    await expect
      .poll(async () => (await readScroll(viewport)).relativeTop)
      .toBeLessThan(-4);
    const before = await readScroll(viewport);
    expect(
      await page.evaluate(() =>
        document.fonts.check("14px GridLateFont", "Record"),
      ),
    ).toBe(false);

    releaseFont();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() =>
        document.fonts.check("14px GridLateFont", "Record"),
      ),
    ).toBe(true);
    await expect
      .poll(async () => (await readScroll(viewport)).height)
      .toBeGreaterThan(before.height + 8);
    await expect
      .poll(async () => (await readScroll(viewport)).first)
      .toBe(before.first);
    const afterFont = await readScroll(viewport);
    expect(Math.abs(afterFont.relativeTop - before.relativeTop)).toBeLessThan(
      1,
    );
    expect(Math.abs(afterFont.gap)).toBeLessThan(0.6);

    await scope.evaluate((element) => {
      element.style.zoom = "1.25";
    });
    await page.setViewportSize({ width: 700, height: 740 });
    await expect
      .poll(async () => (await readScroll(viewport)).height)
      .toBeGreaterThan(afterFont.height * 1.2);
    console.log(
      JSON.stringify({
        before,
        afterFont,
        zoomGeometry: await readScroll(viewport),
        zoomUnits: await viewport.evaluate((element) => {
          const sizer = element.querySelector(":scope > [aria-hidden]");
          return {
            zoom: element.currentCSSZoom,
            probeZoom: sizer?.currentCSSZoom,
            probe: sizer?.getBoundingClientRect().height,
            height: sizer && getComputedStyle(sizer).height,
            rowStyle: element.querySelector("tr[data-row-id] td")?.style.height,
          };
        }),
      }),
    );
    await expect
      .poll(async () => (await readScroll(viewport)).first)
      .toBe(before.first);
    const afterZoom = await readScroll(viewport);
    expect(
      Math.abs(afterZoom.relativeTop - afterFont.relativeTop * 1.25),
    ).toBeLessThan(1.5);
    expect(Math.abs(afterZoom.height - afterFont.height * 1.25)).toBeLessThan(
      1,
    );
    expect(Math.abs(afterZoom.gap)).toBeLessThan(0.6);
    expect(afterZoom.mounted).toBeLessThan(35);
    console.log(JSON.stringify({ before, afterFont, afterZoom }));
  } finally {
    releaseFont();
  }
});

for (const count of [10_000, 100_000]) {
  test(`keeps production rendering bounded at ${count.toLocaleString("en-US")} rows`, async ({
    page,
  }, testInfo) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(route);
    await expect(grid(page, "server").locator(dataRows)).toHaveCount(20);

    const scope = grid(page, "large");
    const viewport = scope.locator(".data-grid-viewport");
    const rows = scope.locator(dataRows);
    const metrics = { browser: testInfo.project.name, rows: count };
    let start = await activate(
      page.getByRole("button", {
        name: `${count.toLocaleString("en-US")} rows`,
        exact: true,
      }),
    );
    await expect(rows.first()).toHaveAttribute("data-row-id", "row-1");
    await expect(scope.getByRole("table")).toHaveAttribute(
      "aria-rowcount",
      String(count + 1),
    );
    await expect(scope.getByRole("table")).toHaveAttribute(
      "aria-colcount",
      "13",
    );
    metrics.mountMs = await elapsed(page, start);
    metrics.initialMounted = await rows.count();
    expect(metrics.initialMounted).toBeGreaterThan(3);
    expect(metrics.initialMounted).toBeLessThan(35);

    const middle = `row-${count / 2}`;
    start = await activate(
      page.getByRole("button", { name: "Go to middle row" }),
    );
    await expect
      .poll(async () => (await readScroll(viewport)).first, { timeout: 15_000 })
      .toBe(middle);
    metrics.jumpMs = await elapsed(page, start);
    const baseline = await readScroll(viewport);
    metrics.middleMounted = baseline.mounted;
    expect(baseline.mounted).toBeLessThan(35);
    expect(Math.abs(baseline.gap)).toBeLessThan(0.6);
    await expect(
      scope.getByRole("checkbox", { name: `Select row ${middle}` }),
    ).toBeVisible();
    metrics.scroll = await viewport.evaluate(async (element) => {
      const initial = element.scrollTop;
      const heights = [];
      const counts = [];
      for (let step = 1; step <= 12; step++) {
        const start = performance.now();
        element.scrollTop = initial + step * 130;
        await new Promise((resume) =>
          requestAnimationFrame(() => requestAnimationFrame(resume)),
        );
        heights.push(performance.now() - start);
        counts.push(element.querySelectorAll("tr[data-row-id]").length);
      }
      element.scrollTop = initial;
      return {
        maxFramePairMs: Math.round(Math.max(...heights)),
        maxMounted: Math.max(...counts),
      };
    });
    expect(metrics.scroll.maxMounted).toBeLessThan(35);
    await expect
      .poll(async () => (await readScroll(viewport)).first)
      .toBe(middle);

    if (count === 10_000) {
      const settings = gridSettings(scope);
      await settings.trigger.press("Enter");
      for (const density of ["compact", "comfortable", "default"]) {
        await settings.display
          .getByRole("combobox", { name: "Density" })
          .selectOption(density);
        for (const size of [12, 13, 14]) {
          await settings.display
            .getByRole("combobox", { name: "Font size" })
            .selectOption(String(size));
          await expect(scope.locator("table")).toHaveCSS(
            "font-size",
            `${size}px`,
          );
          await expect
            .poll(async () => (await readScroll(viewport)).first)
            .toBe(middle);
          const densityGeometry = await readScroll(viewport);
          expect(Math.abs(densityGeometry.gap)).toBeLessThan(0.6);
          expect(densityGeometry.mounted).toBeLessThan(35);
        }
      }
      await settings.done.click();
      await expect(settings.dialog).toBeHidden();

      await page.setViewportSize({ width: 390, height: 740 });
      await expect
        .poll(async () => (await readScroll(viewport)).first)
        .toBe(middle);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(390);
      await settings.trigger.click();
      const { columns } = settings;
      await expect(
        columns.getByRole("searchbox", { name: "Find columns" }),
      ).toBeFocused();
      const dialog = await settings.dialog.boundingBox();
      expect(dialog.x + dialog.width).toBeLessThanOrEqual(390);
      const name = columns.locator('[data-column-setting-id="name"]');
      const city = columns.locator('[data-column-setting-id="city"]');
      await name.locator("[draggable=true]").dragTo(city);
      await expect(
        columns.locator("[data-column-setting-id]").first(),
      ).toHaveAttribute("data-column-setting-id", "city");
      await columns
        .getByRole("button", { name: "Move Name earlier" })
        .press("Enter");
      await expect(
        columns.locator("[data-column-setting-id]").first(),
      ).toHaveAttribute("data-column-setting-id", "name");
      await columns
        .getByRole("spinbutton", { name: "Width of Name" })
        .fill("245");
      await columns
        .getByRole("combobox", { name: "Pin Name" })
        .selectOption("left");
      await columns
        .getByRole("checkbox", { name: "City", exact: true })
        .uncheck();
      await page.keyboard.press("Escape");
      await expect(settings.trigger).toBeFocused();
      await expect(settings.dialog).toBeHidden();
      await expect
        .poll(async () => (await readScroll(viewport)).first)
        .toBe(middle);
      await viewport.evaluate((node) => {
        node.scrollLeft = 160;
      });
      const pinned = await scope
        .locator(`[data-row-id="${middle}"] td[data-column-id="name"]`)
        .boundingBox();
      const view = await viewport.boundingBox();
      expect(Math.abs(pinned.x - view.x - 48)).toBeLessThan(2);
      await page.setViewportSize({ width: 1152, height: 860 });
    }

    const units = makeRows(count).reduce((smallest, row) =>
      row.units < smallest.units ? row : smallest,
    );
    start = await activate(
      scope.getByRole("button", { name: "Sort Units", exact: true }),
    );
    await expect(rows.first()).toHaveAttribute("data-row-id", units.id);
    metrics.sortMs = await elapsed(page, start);
    await expect.poll(async () => (await readScroll(viewport)).scroll).toBe(0);
    const search = scope.getByRole("searchbox", {
      name: "Search",
      exact: true,
    });
    await search.fill(`Record ${count}`);
    start = await search.evaluate((input) => {
      performance.clearMarks("grid-search");
      input.form.addEventListener(
        "submit",
        () => performance.mark("grid-search"),
        {
          capture: true,
          once: true,
        },
      );
      input.form.requestSubmit();
      return performance.getEntriesByName("grid-search")[0].startTime;
    });
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toHaveAttribute("data-row-id", `row-${count}`);
    metrics.searchMs = await elapsed(page, start);
    expect(errors).toEqual([]);
    await testInfo.attach("measurements.json", {
      body: JSON.stringify(metrics, null, 2),
      contentType: "application/json",
    });
    console.log(JSON.stringify(metrics));
  });
}

test("applies server paging, latest response, error retry and a saved view", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto(route);
  const server = grid(page, "server");
  const search = server.getByRole("searchbox", { name: "Search" });
  await expect(server.locator(dataRows)).toHaveCount(20);
  await server.getByRole("button", { name: "Next page" }).click();
  await expect(server.locator(dataRows).first()).toHaveAttribute(
    "data-row-id",
    "row-21",
  );
  await expect(server.locator(dataRows)).toHaveCount(20);
  const serverPagination = server.getByRole("navigation", {
    name: "Data grid pagination",
  });
  await expect(serverPagination.locator('[aria-current="page"]')).toHaveText(
    /Page\s*2/,
  );
  await expect(
    serverPagination.getByRole("button", { name: "Page 2", exact: true }),
  ).toHaveCount(0);
  await expect(
    serverPagination.getByRole("combobox", { name: "Page size" }),
  ).toBeVisible();
  await expect(
    serverPagination.getByRole("spinbutton", { name: "Jump to page" }),
  ).toBeVisible();

  // Pause delivery until both UI submissions have registered their timers.
  await page.clock.pauseAt(
    new Date((await page.evaluate(() => Date.now())) + 60_000),
  );
  async function submit(keyword) {
    await search.evaluate((input, keyword) => {
      const { set } = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      );
      set.call(input, keyword);
      input.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }, keyword);
    await search.evaluate((input) => input.form.requestSubmit());
  }
  await submit("Record 2");
  await expect(
    server.getByRole("region", { name: "Table viewport" }),
  ).toHaveAttribute("aria-busy", "true");
  await submit("Record 19");
  await page.clock.runFor(60);
  await expect(server.locator(dataRows)).toHaveCount(1);
  await expect(server.locator(dataRows).first()).toHaveAttribute(
    "data-row-id",
    "row-19",
  );
  await expect(server).toHaveAttribute("data-delivery-id", "4");
  await page.clock.runFor(500);
  await expect(server).toHaveAttribute("data-delivery-id", "3");
  await expect(server.locator(dataRows).first()).toHaveAttribute(
    "data-row-id",
    "row-19",
  );
  await page.clock.resume();
  await server.getByRole("button", { name: "Simulate error" }).click();
  await expect(server.getByRole("alert")).toBeVisible();
  await server.getByRole("button", { name: "Retry" }).click();
  await expect(server.getByRole("alert")).toHaveCount(0);
  await expect(server.locator(dataRows).first()).toHaveAttribute(
    "data-row-id",
    "row-19",
  );
  await server.getByRole("checkbox", { name: "Unknown total" }).uncheck();
  await expect(
    server.getByRole("button", { name: "Page 1", exact: true }),
  ).toHaveAttribute("aria-current", "page");

  const dense = grid(page, "dense");
  await dense.getByRole("button", { name: "Record 1", exact: true }).click();
  await expect(page.getByText("Opened row-1")).toBeVisible();
  await dense.getByRole("button", { name: "Save view" }).click();
  const settings = gridSettings(dense);
  await settings.trigger.press("Enter");
  await settings.display
    .getByRole("combobox", { name: "Font size" })
    .selectOption("14");
  await expect(dense.locator("table")).toHaveCSS("font-size", "14px");
  await settings.done.click();
  await dense.getByRole("button", { name: "Restore view" }).click();
  await expect(dense.locator("table")).toHaveCSS("font-size", "12px");
});

test("keeps known and unknown server pagination stable until page results arrive", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto(route);
  const server = grid(page, "server");
  const viewport = server.getByRole("region", { name: "Table viewport" });
  const nav = server.getByRole("navigation", { name: "Data grid pagination" });
  const next = nav.getByRole("button", { name: "Next page", exact: true });
  const current = nav.locator('[aria-current="page"]');
  const jump = nav.getByRole("spinbutton", { name: "Jump to page" });
  const rows = server.locator(dataRows);
  const geometry = () =>
    nav.evaluate((element) => {
      const grid = element.closest("[data-grid-id]").getBoundingClientRect();
      const pagination = element.getBoundingClientRect();
      return {
        top: pagination.top - grid.top,
        width: pagination.width,
        height: pagination.height,
        controls: [
          ...element.querySelectorAll(
            "button, input, select, [aria-current=page]",
          ),
        ].map((control) => {
          const box = control.getBoundingClientRect();
          return [
            box.left - pagination.left,
            box.top - pagination.top,
            box.width,
            box.height,
          ];
        }),
      };
    });

  async function advance(previousMax, nextMax, nextRow) {
    await expect(next).toHaveCSS("opacity", "1");
    await expect(nav).toHaveCSS("opacity", "1");
    const previousPage = await current.textContent();
    const previousDelivery = Number(
      await server.getAttribute("data-delivery-id"),
    );
    const layout = await geometry();
    const controls = await nav
      .locator("button, input, select")
      .elementHandles();
    try {
      await expect(jump).toHaveAttribute("max", String(previousMax));
      await next.press("Enter");
      await expect(viewport).toHaveAttribute("aria-busy", "true");
      await expect(next).toBeEnabled();
      await expect(next).toBeFocused();
      await expect(next).toHaveCSS("opacity", "1");
      await expect(nav).toHaveCSS("opacity", "1");
      await expect(current).toHaveText(previousPage);
      await expect(jump).toHaveAttribute("max", String(previousMax));
      await expect(
        nav.getByRole("combobox", { name: "Page size" }),
      ).toBeVisible();
      expect(
        await Promise.all(
          controls.map((control) =>
            control.evaluate((element) => element.isConnected),
          ),
        ),
      ).toEqual(controls.map(() => true));
      const { top: pendingTop, ...pendingGroup } = await geometry();
      const { top: settledTop, ...settledGroup } = layout;
      expect(pendingTop).toBeCloseTo(settledTop, 2);
      expect(pendingGroup).toEqual(settledGroup);
      await next.press("Enter");
      await page.clock.runFor(1000);
      await expect(rows.first()).toHaveAttribute("data-row-id", nextRow);
      await expect(server).toHaveAttribute(
        "data-delivery-id",
        String(previousDelivery + 1),
      );
      await expect(jump).toHaveAttribute("max", String(nextMax));
    } finally {
      await Promise.all(controls.map((control) => control.dispose()));
    }
  }

  await expect(rows.first()).toHaveAttribute("data-row-id", "row-1");
  await expect(current).toHaveText(/Page\s*1/);
  await page.clock.pauseAt(
    new Date((await page.evaluate(() => Date.now())) + 60_000),
  );
  await advance(2, 3, "row-21");
  await expect(current).toHaveText(/Page\s*2/);
  await server.getByRole("checkbox", { name: "Unknown total" }).press("Space");
  await page.clock.runFor(1000);
  await expect(
    nav.getByRole("button", { name: "Page 2", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await advance(4, 4, "row-41");
  await expect(
    nav.getByRole("button", { name: "Page 3", exact: true }),
  ).toHaveAttribute("aria-current", "page");
});

test("uses a shared pagination control for page numbers, page size and jumping", async ({
  page,
}) => {
  await page.goto(route);
  const local = grid(page, "local");
  const rows = local.locator(dataRows);
  const pagination = local.getByRole("navigation", {
    name: "Data grid pagination",
  });
  const current = pagination.getByRole("button", {
    name: "Page 1",
    exact: true,
  });
  const second = pagination.getByRole("button", {
    name: "Page 2",
    exact: true,
  });
  const size = pagination.getByRole("combobox", { name: "Page size" });
  const jump = pagination.getByRole("spinbutton", { name: "Jump to page" });

  await expect(pagination).toHaveClass(/\bpagination\b/);
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(size).toHaveValue("3");
  await expect(jump).toBeVisible();
  const visibleSummaries = await pagination
    .getByText(/^Page \d+ of \d+$/)
    .evaluateAll(
      (nodes) =>
        nodes.filter((element) => {
          const { width, height } = element.getBoundingClientRect();
          return width > 1 && height > 1;
        }).length,
    );
  expect(visibleSummaries).toBe(0);

  await jump.fill("2");
  await jump.press("Enter");
  await expect(second).toHaveAttribute("aria-current", "page");
  await expect(rows.first()).toHaveAttribute("data-row-id", "s4");
  await size.selectOption("10");
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(second).toHaveCount(0);
  await expect(rows).toHaveCount(6);
});

test("keeps record identity and actions visible while scrolling, with keyboard and hover help", async ({
  page,
}) => {
  await page.goto(route);
  const dense = grid(page, "dense");
  const viewport = dense.getByRole("region", { name: "Table viewport" });
  const record = dense.locator('tr[data-row-id="row-1"]');
  const name = record.getByRole("button", { name: "Record 1", exact: true });
  const action = record.getByRole("button", { name: "Open", exact: true });
  const tooltip = record.getByRole("tooltip");
  await expect(action).toBeVisible();
  const positions = () =>
    viewport.evaluate((element) => {
      const row = element.querySelector('tr[data-row-id="row-1"]');
      const { left, right } = element.getBoundingClientRect();
      return {
        name:
          row.querySelector('[data-column-id="name"]').getBoundingClientRect()
            .left - left,
        city:
          row.querySelector('[data-column-id="city"]').getBoundingClientRect()
            .left - left,
        action:
          right -
          row
            .querySelector('[data-column-id="$action"]')
            .getBoundingClientRect().right,
        actionHeader:
          right -
          element.querySelector("thead th:last-child").getBoundingClientRect()
            .right,
        scrollLeft: element.scrollLeft,
      };
    });
  const before = await positions();
  await viewport.evaluate((element) => {
    element.scrollLeft = 420;
  });
  const after = await positions();
  expect(after.scrollLeft).toBeGreaterThan(100);
  expect(before.city - after.city).toBeCloseTo(after.scrollLeft, 0);
  expect(after.name).toBeCloseTo(before.name, 0);
  for (const geometry of [before, after]) {
    expect(geometry.action).toBeCloseTo(0, 0);
    expect(geometry.actionHeader).toBeCloseTo(0, 0);
  }

  await name.focus();
  await page.keyboard.press("Tab");
  await expect(action).toBeFocused();
  await expect(tooltip).toBeVisible();
  await expect(tooltip.getByText("Open", { exact: true })).toBeVisible();
  await expect(tooltip).toContainText("Review the record’s city and status.");
  await expect(action).toHaveAccessibleDescription(/city and status/);
  await name.focus();
  await expect(tooltip).toBeHidden();
  await action.hover();
  await expect(tooltip).toBeVisible();
  await action.press("Enter");
  await expect(page.getByText("Opened row-1", { exact: true })).toBeVisible();
});

test("adds, edits and deletes records locally with cancellable dialogs", async ({
  page,
}) => {
  await page.goto(route);
  const dense = grid(page, "dense");
  const add = page
    .locator("#saved-view")
    .getByRole("button", { name: "Add record", exact: true });
  const addDialog = page.getByRole("dialog", {
    name: "Add record",
    exact: true,
  });
  const editDialog = page.getByRole("dialog", {
    name: "Edit record",
    exact: true,
  });
  const deleteDialog = page.getByRole("dialog", {
    name: "Delete record",
    exact: true,
  });
  const name = (dialog) =>
    dialog.getByRole("textbox", { name: /^\*?\s*Name$/ });
  const city = (dialog) =>
    dialog.getByRole("textbox", { name: /^\*?\s*City$/ });
  const record = dense.locator('tr[data-row-id="row-61"]');

  await add.press("Enter");
  await expect(addDialog).toBeVisible();
  await expect(name(addDialog)).toBeFocused();
  await name(addDialog).fill("Discarded draft");
  await addDialog.getByRole("button", { name: "Cancel" }).click();
  await expect(addDialog).toBeHidden();
  await expect(add).toBeFocused();
  await expect(record).toHaveCount(0);

  await add.click();
  await expect(name(addDialog)).toHaveValue("");
  await name(addDialog).fill("New stock order");
  await city(addDialog).fill("Oslo");
  await addDialog.getByRole("spinbutton", { name: "Units" }).fill("7");
  await addDialog.getByRole("spinbutton", { name: "Cost" }).fill("12.50");
  await addDialog
    .getByRole("combobox", { name: "Status" })
    .selectOption("pending");
  await addDialog.getByRole("button", { name: "Save record" }).click();
  await expect(addDialog).toBeHidden();
  await expect(
    record.getByRole("button", { name: "New stock order" }),
  ).toBeVisible();
  await expect(record.locator('[data-column-id="units"]')).toHaveText("7");
  await expect(record.locator('[data-column-id="cost"]')).toHaveText("12.5");
  await expect(record.locator('[data-column-id="status"]')).toHaveText(
    "pending",
  );

  const edit = record.getByRole("button", { name: "Edit", exact: true });
  await expect(edit).toHaveAccessibleDescription(
    /record’s name, city, units, cost, or status/,
  );
  await edit.press("Enter");
  await expect(name(editDialog)).toHaveValue("New stock order");
  await expect(city(editDialog)).toHaveValue("Oslo");
  await name(editDialog).fill("Discarded edit");
  await page.keyboard.press("Escape");
  await expect(editDialog).toBeHidden();
  await expect(edit).toBeFocused();
  await expect(
    record.getByRole("button", { name: "New stock order" }),
  ).toBeVisible();

  await edit.click();
  await name(editDialog).fill("Updated stock order");
  await city(editDialog).fill("Bergen");
  await editDialog
    .getByRole("combobox", { name: "Status" })
    .selectOption("archived");
  await editDialog.getByRole("button", { name: "Save changes" }).click();
  await expect(editDialog).toBeHidden();
  await expect(
    record.getByRole("button", { name: "Updated stock order" }),
  ).toBeVisible();
  await record
    .getByRole("button", { name: "Open", exact: true })
    .press("Enter");
  await expect(
    page.getByRole("status").filter({ hasText: "Opened row-61" }),
  ).toContainText("Updated stock order in Bergen. Status archived.");

  const selection = record.getByRole("checkbox", { name: "Select row row-61" });
  const selectAll = dense.getByRole("checkbox", {
    name: "Select all rows on this page",
  });
  await selection.check();
  await expect(selectAll).toHaveJSProperty("indeterminate", true);
  const remove = record.getByRole("button", { name: "Delete", exact: true });
  await expect(remove).toHaveAccessibleDescription(
    /confirm removing this record/,
  );
  await remove.click();
  await expect(deleteDialog).toHaveAccessibleDescription(
    /Updated stock order \(row-61\)/,
  );
  const cancelDelete = deleteDialog.getByRole("button", { name: "Cancel" });
  await expect(cancelDelete).toBeFocused();
  await cancelDelete.press("Enter");
  await expect(deleteDialog).toBeHidden();
  await expect(remove).toBeFocused();
  await expect(selection).toBeChecked();

  await remove.press("Enter");
  await deleteDialog
    .getByRole("button", { name: "Delete record", exact: true })
    .click();
  await expect(deleteDialog).toBeHidden();
  await expect(record).toHaveCount(0);
  await expect(add).toBeFocused();
  await expect(selectAll).toHaveJSProperty("indeterminate", false);
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Deleted Updated stock order." }),
  ).toBeVisible();
});

test("applies toolbar actions to one record or multiple records selected across pages", async ({
  page,
}) => {
  await page.goto(route);
  const section = page.locator("#saved-view");
  const dense = grid(page, "dense");
  const group = section.getByRole("group", { name: "Record actions" });
  const add = group.getByRole("button", { name: "Add record", exact: true });
  const edit = group.getByRole("button", {
    name: "Edit selected records",
    exact: true,
  });
  const remove = group.getByRole("button", {
    name: "Delete selected records",
    exact: true,
  });
  const row = (id) => dense.locator(`tr[data-row-id="row-${id}"]`);
  const field = (id, column) => row(id).locator(`[data-column-id="${column}"]`);
  const select = (id) =>
    row(id).getByRole("checkbox", {
      name: `Select row row-${id}`,
      exact: true,
    });
  const pagination = dense.getByRole("navigation", {
    name: "Data grid pagination",
  });
  const pageButton = (number) =>
    pagination.getByRole("button", { name: `Page ${number}`, exact: true });
  const single = page.getByRole("dialog", { name: "Edit record", exact: true });
  const multiple = page.getByRole("dialog", {
    name: "Edit selected records",
    exact: true,
  });
  const confirmation = page.getByRole("dialog", {
    name: "Delete selected records",
    exact: true,
  });
  const city = (dialog) =>
    dialog.getByRole("textbox", { name: /^\*?\s*City$/ });
  const geometry = () =>
    section.evaluate((element) => {
      const header = element
        .querySelector(".record-demo-heading")
        .getBoundingClientRect();
      const actions = element
        .querySelector(".record-demo-actions")
        .getBoundingClientRect();
      const grid = element
        .querySelector('[data-grid-id="dense"]')
        .getBoundingClientRect();
      const bar = element
        .querySelector(".data-grid-toolbar")
        .getBoundingClientRect();
      const viewport = element
        .querySelector(".data-grid-viewport")
        .getBoundingClientRect();
      return {
        rightInset: header.right - actions.right,
        actionsWidth: actions.width,
        actionsHeight: actions.height,
        toolbarHeight: bar.height,
        viewportTop: viewport.top - grid.top,
      };
    });

  await expect(add).toBeEnabled();
  await expect(edit).toBeDisabled();
  await expect(remove).toBeDisabled();
  await expect(group.locator("button svg")).toHaveCount(3);
  for (const control of [add, edit, remove])
    await expect(control).toHaveText("");
  const before = await geometry();
  expect(Math.abs(before.rightInset)).toBeLessThanOrEqual(1);
  await add.focus();
  const tooltip = group.getByRole("tooltip");
  await expect(tooltip.getByText("Add record", { exact: true })).toBeVisible();
  await expect(tooltip).toContainText("Create a record in this table.");

  await select(1).press("Space");
  await expect(select(1)).toBeChecked();
  await expect(edit).toBeEnabled();
  await expect(remove).toBeEnabled();
  expect(await geometry()).toEqual(before);
  await expect(edit).toHaveAccessibleDescription(
    /Change fields on the selected records/,
  );
  await expect(remove).toHaveAccessibleDescription(
    /confirm removing the selected records/,
  );
  await edit.press("Enter");
  await expect(
    single.getByRole("textbox", { name: /^\*?\s*Name$/ }),
  ).toHaveValue("Record 1");
  await city(single).fill("Ghent");
  await single.getByRole("button", { name: "Save changes" }).click();
  await expect(single).toBeHidden();
  await expect(edit).toBeFocused();
  await expect(field(1, "city")).toHaveText("Ghent");
  await expect(select(1)).toBeChecked();
  const firstCost = await field(1, "cost").textContent();
  await remove.press("Enter");
  const singleDelete = page.getByRole("dialog", {
    name: "Delete record",
    exact: true,
  });
  await expect(singleDelete).toHaveAccessibleDescription(/Record 1 \(row-1\)/);
  await page.keyboard.press("Escape");
  await expect(singleDelete).toBeHidden();
  await expect(remove).toBeFocused();

  await pageButton(2).click();
  await expect(pageButton(2)).toHaveAttribute("aria-current", "page");
  await expect(edit).toBeEnabled();
  await expect(remove).toBeEnabled();
  await select(21).press("Space");
  await expect(select(21)).toBeChecked();
  const secondCost = await field(21, "cost").textContent();
  const secondCity = await field(21, "city").textContent();
  const secondStatus = await field(21, "status").textContent();
  await edit.press("Enter");
  await expect(multiple.getByText(/Editing 2 selected records/)).toBeVisible();
  await expect(city(multiple)).toHaveValue("");
  const status = multiple.getByRole("combobox", {
    name: "Status",
    exact: true,
  });
  await expect(status).toHaveValue("");
  const saveBulk = multiple.getByRole("button", { name: "Save changes" });
  await saveBulk.click();
  await expect(multiple).toBeHidden();
  await expect(field(21, "city")).toHaveText(secondCity);

  await edit.press("Enter");
  await city(multiple).fill("Discarded city");
  await status.selectOption("archived");
  await multiple.getByRole("button", { name: "Cancel" }).click();
  await expect(multiple).toBeHidden();
  await expect(edit).toBeFocused();
  await expect(field(21, "city")).toHaveText(secondCity);
  await edit.press("Enter");
  await expect(city(multiple)).toHaveValue("");
  await expect(status).toHaveValue("");
  await city(multiple).fill("Kyoto");
  await multiple.getByRole("spinbutton", { name: "Units" }).fill("0");
  await saveBulk.click();
  await expect(multiple).toBeHidden();
  await expect(field(21, "city")).toHaveText("Kyoto");
  await expect(field(21, "units")).toHaveText("0");
  await expect(field(21, "cost")).toHaveText(secondCost);
  await expect(field(21, "status")).toHaveText(secondStatus);
  await expect(select(21)).toBeChecked();
  await pageButton(1).click();
  await expect(select(1)).toBeChecked();
  await expect(field(1, "city")).toHaveText("Kyoto");
  await expect(field(1, "units")).toHaveText("0");
  await expect(field(1, "cost")).toHaveText(firstCost);

  await remove.press("Enter");
  await expect(confirmation).toHaveAccessibleDescription(
    /Remove 2 selected records from this table/,
  );
  const cancelDelete = confirmation.getByRole("button", { name: "Cancel" });
  await expect(cancelDelete).toBeFocused();
  await cancelDelete.press("Enter");
  await expect(confirmation).toBeHidden();
  await expect(remove).toBeFocused();
  await expect(select(1)).toBeChecked();
  await remove.press("Enter");
  await confirmation
    .getByRole("button", { name: "Delete records", exact: true })
    .click();
  await expect(confirmation).toBeHidden();
  await expect(row(1)).toHaveCount(0);
  await expect(dense.getByRole("table")).toHaveAttribute("aria-rowcount", "59");
  await expect(edit).toBeDisabled();
  await expect(remove).toBeDisabled();
  await expect(add).toBeFocused();
  await expect(
    section.getByRole("status").filter({ hasText: "Deleted 2 records." }),
  ).toBeVisible();
  await dense
    .getByRole("searchbox", { name: "Search", exact: true })
    .fill("Record 21");
  await expect(dense.locator(dataRows)).toHaveCount(0);
});

test("opens a single compact Grid settings dialog without shifting the grid", async ({
  page,
}) => {
  await page.goto(route);
  const local = grid(page, "local");
  const toolbar = local.locator(".data-grid-toolbar");
  const settings = gridSettings(local);
  const search = settings.columns.getByRole("searchbox", {
    name: "Find columns",
  });
  const density = settings.display.getByRole("combobox", {
    name: "Density",
    exact: true,
  });
  const size = settings.display.getByRole("combobox", {
    name: "Font size",
    exact: true,
  });
  const multiSort = settings.display.getByRole("checkbox", {
    name: "Multi-column sorting",
    exact: true,
  });
  const layout = () =>
    local.evaluate((element) => ({
      toolbarHeight: element
        .querySelector(".data-grid-toolbar")
        .getBoundingClientRect().height,
      viewportTop:
        element.querySelector(".data-grid-viewport").getBoundingClientRect()
          .top - element.getBoundingClientRect().top,
    }));

  await expect(settings.trigger).toHaveCount(1);
  await expect(settings.trigger).toHaveText("");
  await expect(settings.trigger.locator("svg")).toBeVisible();
  await expect(
    toolbar.getByRole("button", { name: "Columns", exact: true }),
  ).toHaveCount(0);
  await expect(
    toolbar
      .getByText(
        /^(Grid settings|Columns|Density|Font size|Multi-column sorting)$/,
      )
      .filter({ visible: true }),
  ).toHaveCount(0);
  await expect(settings.dialog).toBeHidden();
  const baseline = await layout();

  await settings.trigger.press("Enter");
  await expect(search).toBeFocused();
  expect(await layout()).toEqual(baseline);
  await density.selectOption("comfortable");
  await size.selectOption("14");
  await multiSort.press("Space");
  await expect(multiSort).toBeChecked();
  await expect(local).toHaveClass(/\btable-comfortable\b/);
  await expect(local.locator("table")).toHaveCSS("font-size", "14px");
  await settings.columns
    .getByRole("checkbox", { name: "Name", exact: true })
    .press("Space");
  await settings.done.press("Enter");
  await expect(settings.dialog).toBeHidden();
  await expect(settings.trigger).toBeFocused();
  await expect(
    local.getByRole("columnheader", { name: "Name", exact: true }),
  ).toHaveCount(0);
  expect(await layout()).toEqual(baseline);

  await settings.trigger.press("Space");
  await expect(search).toBeFocused();
  await expect(density).toHaveValue("comfortable");
  await expect(size).toHaveValue("14");
  await expect(multiSort).toBeChecked();
  await search.press("Escape");
  await expect(settings.dialog).toBeHidden();
  await expect(settings.trigger).toBeFocused();

  await local
    .getByRole("button", { name: "Sort Amount", exact: true })
    .press("Enter");
  await local
    .getByRole("button", { name: "Sort Updated", exact: true })
    .press("Enter");
  await local
    .getByRole("button", { name: "Query details", exact: true })
    .press("Enter");
  const sorts = local
    .getByRole("dialog", { name: "Query details", exact: true })
    .getByRole("region", { name: "Sort", exact: true });
  await expect(sorts.getByRole("listitem")).toHaveText([
    /Amount ascending/,
    /Updated ascending/,
  ]);
});

test("centers selection checkboxes at each density in virtual and nonvirtual rows", async ({
  page,
}) => {
  await page.goto(route);

  async function expectCentered(checkbox, context) {
    const { x, y, clearance } = await checkbox.evaluate((input) => {
      const cell = input.closest("th, td");
      const slot = cell.getBoundingClientRect();
      const box = input.getBoundingClientRect();
      const clearances = [
        box.left - slot.left,
        slot.right - box.right,
        box.top - slot.top,
        slot.bottom - box.bottom,
      ];
      for (
        let parent = input.parentElement;
        parent !== cell;
        parent = parent.parentElement
      ) {
        const style = getComputedStyle(parent);
        const bounds = parent.getBoundingClientRect();
        if (style.overflowX !== "visible") {
          clearances.push(box.left - bounds.left, bounds.right - box.right);
        }
        if (style.overflowY !== "visible") {
          clearances.push(box.top - bounds.top, bounds.bottom - box.bottom);
        }
      }
      return {
        x: (box.left + box.right - slot.left - slot.right) / 2,
        y: (box.top + box.bottom - slot.top - slot.bottom) / 2,
        clearance: Math.min(...clearances),
      };
    });
    expect(Math.abs(x), `${context} horizontal center`).toBeLessThanOrEqual(1);
    expect(Math.abs(y), `${context} vertical center`).toBeLessThanOrEqual(1);
    expect(clearance, `${context} clipping`).toBeGreaterThanOrEqual(0);
  }

  for (const id of ["dense", "large"]) {
    if (id === "large") {
      await page
        .getByRole("button", { name: "10,000 rows", exact: true })
        .click();
    }
    const scope = grid(page, id);
    const settings = gridSettings(scope);
    const density = settings.display.getByRole("combobox", { name: "Density" });
    const header = scope.getByRole("checkbox", {
      name: "Select all rows on this page",
    });
    const first = scope.getByRole("checkbox", {
      name: "Select row row-1",
      exact: true,
    });
    await expect(header).toBeEnabled();
    await expect(first).toBeVisible();
    for (const value of ["compact", "default", "comfortable"]) {
      await settings.trigger.press("Enter");
      await density.selectOption(value);
      await settings.done.click();
      await expect(settings.dialog).toBeHidden();
      await expect(header).toHaveJSProperty("indeterminate", false);
      await expectCentered(header, `${id} ${value} header`);
      await expectCentered(first, `${id} ${value} row`);
      await first.press("Space");
      await expect(first).toBeChecked();
      await expect(header).toHaveJSProperty("indeterminate", true);
      await expectCentered(header, `${id} ${value} indeterminate header`);
      await expectCentered(first, `${id} ${value} selected row`);
      await first.press("Space");
      await expect(first).not.toBeChecked();
    }
  }
});

test("uses quick and advanced search without shifting query controls or rows during drafts", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto(route);
  const local = grid(page, "local");
  const rows = local.locator(dataRows);
  const rowIds = () =>
    rows.evaluateAll((nodes) => nodes.map((row) => row.dataset.rowId));
  const layout = () =>
    local.evaluate((element) => ({
      toolbarHeight: element
        .querySelector(".data-grid-toolbar")
        .getBoundingClientRect().height,
      viewportTop:
        element.querySelector(".data-grid-viewport").getBoundingClientRect()
          .top - element.getBoundingClientRect().top,
    }));
  const before = await layout();
  const quickSearch = local.getByRole("searchbox", {
    name: "Search",
    exact: true,
  });
  const advanced = local.getByRole("button", {
    name: "Advanced search",
    exact: true,
  });
  const searchDialog = local.getByRole("dialog", {
    name: "Advanced search",
    exact: true,
  });
  const searchBar = local.locator(".data-grid-search-box");
  const searchPopover = local.locator(
    ".data-grid-advanced-search-popover:popover-open",
  );
  await quickSearch.fill("CAFÉ");
  await expect.poll(rowIds).toEqual(["s4", "s5"]);
  await expect(searchDialog).toBeHidden();
  expect(await layout()).toEqual(before);
  const clearSearch = local.getByRole("button", {
    name: "Clear search",
    exact: true,
  });
  await clearSearch.click();
  await expect.poll(rowIds).toEqual(["s1", "s2", "s3"]);
  await expect(quickSearch).toBeFocused();
  await quickSearch.fill("中文");
  await quickSearch.press("Enter");
  await expect.poll(rowIds).toEqual(["s1", "s3"]);
  await clearSearch.click();
  await expect.poll(rowIds).toEqual(["s1", "s2", "s3"]);

  await local
    .getByRole("button", { name: "Sort Amount", exact: true })
    .press("Enter");
  await expect.poll(rowIds).toEqual(["s4", "s2", "s3"]);
  expect(await layout()).toEqual(before);
  const nameCondition = searchDialog.getByRole("combobox", {
    name: "Name condition",
  });
  const amountCondition = searchDialog.getByRole("combobox", {
    name: "Amount condition",
  });
  const keywords = searchDialog.getByRole("searchbox", { name: "Keywords" });
  const nameValue = searchDialog.getByRole("textbox", { name: "Name value" });
  const amountFrom = searchDialog.getByRole("spinbutton", {
    name: "Amount from",
  });
  const amountTo = searchDialog.getByRole("spinbutton", { name: "Amount to" });
  const cancel = searchDialog.getByRole("button", {
    name: "Cancel",
    exact: true,
  });
  await advanced.press("Enter");
  await expect(searchPopover).toHaveCSS("opacity", "1");
  const bar = await searchBar.boundingBox();
  const desktopPanel = await searchPopover.boundingBox();
  expect(Math.abs(desktopPanel.x - bar.x)).toBeLessThanOrEqual(2);
  await expect(nameCondition).toBeVisible();
  await expect(amountCondition).toBeVisible();
  await expect(
    searchDialog.getByRole("combobox", { name: "Kind condition" }),
  ).toBeVisible();
  await expect(nameValue).toBeVisible();
  await expect(amountFrom).toBeVisible();
  await expect(amountTo).toBeVisible();
  await expect(keywords).toHaveValue("");
  await keywords.fill("alpha");
  await nameValue.pressSequentially("alpha");
  await amountFrom.fill("0");
  await amountTo.fill("2");
  expect(await rowIds()).toEqual(["s4", "s2", "s3"]);
  await expect(quickSearch).toHaveValue("");
  expect(await layout()).toEqual(before);
  await searchDialog
    .getByRole("button", { name: "Search", exact: true })
    .click();
  await expect(searchDialog).toBeHidden();
  await expect(advanced).toBeFocused();
  await expect.poll(rowIds).toEqual(["s2"]);
  await expect(quickSearch).toHaveValue("alpha");
  expect(await layout()).toEqual(before);

  await advanced.press("Enter");
  await expect(keywords).toHaveValue("alpha");
  await expect(nameValue).toHaveValue("alpha");
  await expect(amountFrom).toHaveValue("0");
  await keywords.fill("omega");
  await nameValue.fill("omega");
  await amountTo.fill("50");
  expect(await rowIds()).toEqual(["s2"]);
  await cancel.click();
  await expect(searchDialog).toBeHidden();
  await expect(advanced).toBeFocused();
  await expect(quickSearch).toHaveValue("alpha");
  await expect.poll(rowIds).toEqual(["s2"]);

  const original = page.viewportSize();
  const mobile = { width: 390, height: 740 };
  await page.setViewportSize(mobile);
  const narrow = await layout();
  await advanced.press("Enter");
  await expect(searchPopover).toHaveCSS("opacity", "1");
  for (const surface of [searchDialog, searchPopover]) {
    const panel = await surface.boundingBox();
    expect(panel.x).toBeGreaterThanOrEqual(-1);
    expect(panel.x + panel.width).toBeLessThanOrEqual(mobile.width + 1);
    expect(panel.y).toBeGreaterThanOrEqual(-1);
    expect(panel.y + panel.height).toBeLessThanOrEqual(mobile.height + 1);
  }
  await expect(keywords).toHaveValue("alpha");
  await expect(nameCondition).toHaveValue("contains");
  await expect(nameValue).toHaveValue("alpha");
  await expect(amountCondition).toHaveValue("range");
  await expect(amountFrom).toHaveValue("0");
  await expect(amountTo).toHaveValue("2");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    mobile.width,
  );
  expect(await layout()).toEqual(narrow);
  await cancel.click();
  await page.setViewportSize(original);

  const queryTrigger = local.getByRole("button", { name: "Query details" });
  const details = local.getByRole("dialog", { name: "Query details" });
  const clearKeyword = details.getByRole("button", {
    name: /Clear search.*alpha/i,
  });
  const removeFilter = details.getByRole("button", {
    name: /Remove filter Name contains alpha/i,
  });
  const removeAmount = details.getByRole("button", {
    name: /Remove filter Amount.*0.*2/i,
  });
  const removeSort = details.getByRole("button", {
    name: "Remove sort Amount",
  });
  await queryTrigger.hover();
  await expect(clearKeyword).toBeVisible();
  await expect(removeFilter).toBeVisible();
  await expect(removeAmount).toBeVisible();
  await expect(removeSort).toBeVisible();
  expect(await layout()).toEqual(before);
  await page.mouse.move(0, 0);
  await expect(details).toBeHidden();

  await queryTrigger.click();
  await expect(details).toBeVisible();
  await page.mouse.move(0, 0);
  await page.clock.runFor(250);
  await expect(details).toBeVisible();
  expect(await layout()).toEqual(before);
  await removeSort.click();
  await expect(removeSort).toHaveCount(0);
  await expect(removeFilter).toBeVisible();
  await details.getByRole("button", { name: "Reset query" }).click();
  await expect(
    details.getByText("No search, filters or sorting applied."),
  ).toBeVisible();
  await expect(
    details.getByRole("button", { name: "Reset query" }),
  ).toHaveCount(0);
  await expect(rows).toHaveCount(3);
  await expect(quickSearch).toHaveValue("");
  expect(await layout()).toEqual(before);
  await page.keyboard.press("Escape");
  await expect(details).toBeHidden();
  await expect(queryTrigger).toBeFocused();
  await local.getByRole("checkbox", { name: "Select row s2" }).press("Space");
  await expect(
    local.getByRole("checkbox", { name: "Select row s2" }),
  ).toBeChecked();

  const settings = gridSettings(local);
  await settings.trigger.press("Enter");
  await expect(
    settings.columns.getByRole("searchbox", { name: "Find columns" }),
  ).toBeFocused();
  await settings.columns
    .getByRole("checkbox", { name: "Name", exact: true })
    .press("Space");
  await page.keyboard.press("Escape");
  await expect(settings.trigger).toBeFocused();
  await expect(
    local.getByRole("columnheader", { name: "Name", exact: true }),
  ).toHaveCount(0);
});
