import assert from "node:assert/strict";
import { chromium, firefox } from "playwright";
import { expect as baseExpect } from "@playwright/test";
const expect = baseExpect.configure({ timeout: 30000 });

const origin = process.argv[2];
if (!origin)
  throw new Error("Pass the URL of a running Storybook with its assets built");

const ordersPath = "/components/data-display/data-grid";

async function verifyStickyGridEdges(browser) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 400 } });
  try {
    await page.goto(new URL(ordersPath, origin).href);
    for (const id of ["orders-refreshing", "orders-ledger"]) {
      const grid = page.locator(`[data-grid-id="${id}"]`);
      const viewport = grid.locator(".data-grid-viewport");
      // Stop with just the toolbar visible, then with half of the header visible.
      for (const fraction of [-0.5, 0.5]) {
        await viewport.evaluate((element, fraction) => {
          const head = element.querySelector("thead");
          window.scrollBy({
            top: element.getBoundingClientRect().top + fraction * head.offsetHeight - innerHeight,
            behavior: "instant",
          });
        }, fraction);
        await expect.poll(() =>
          grid.evaluate((element) => {
            const header = element.querySelector("thead").getBoundingClientRect();
            const pager = element.querySelector(".data-grid-pagination").getBoundingClientRect();
            return pager.top - header.bottom;
          }),
        ).toBeGreaterThanOrEqual(-1);
      }
      await viewport.evaluate((element) => {
        const appbar = document.querySelector(".storybook-appbar");
        window.scrollBy({
          top:
            element.getBoundingClientRect().top -
            appbar.getBoundingClientRect().bottom + 70,
          behavior: "instant",
        });
      });
      const edges = () =>
        grid.evaluate((element) => {
          const header = element.querySelector("thead").getBoundingClientRect();
          const pager = element.querySelector(".data-grid-pagination").getBoundingClientRect();
          const appbar = document.querySelector(".storybook-appbar").getBoundingClientRect();
          return {
            headerGap: Math.round(header.top - appbar.bottom),
            pagerGap: Math.round(innerHeight - pager.bottom),
          };
        });
      await expect.poll(edges).toEqual({ headerGap: 0, pagerGap: 0 });
      if (id === "orders-ledger") {
        const distance = await viewport.evaluate((element) => {
          element.scrollTop = 150;
          return element.scrollTop;
        });
        assert(distance > 0);
        await expect.poll(edges).toEqual({ headerGap: 0, pagerGap: 0 });
      }
    }
  } finally {
    await page.close();
  }
}

async function verifyOrderActions(page, grid) {
  const viewport = grid.getByRole("region", { name: "Table viewport" });
  const order = viewport.getByRole("columnheader", {
    name: "Order",
    exact: true,
  });
  const actions = viewport.getByRole("columnheader", {
    name: "Actions",
    exact: true,
  });
  await expect(order).toHaveCSS("position", "sticky");
  await expect(actions).toHaveCSS("position", "sticky");

  const pinnedEdges = async () => [
    await order.evaluate((header) =>
      Math.round(header.getBoundingClientRect().left),
    ),
    await actions.evaluate((header) =>
      Math.round(header.getBoundingClientRect().right),
    ),
  ];
  const edges = await pinnedEdges();
  const { tableScroll, documentScroll } = await viewport.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
    return {
      tableScroll: element.scrollLeft,
      documentScroll: document.documentElement.scrollLeft,
    };
  });
  assert(
    tableScroll > 0 && documentScroll === 0,
    "The narrow Orders table should scroll within the grid",
  );
  await expect.poll(pinnedEdges).toEqual(edges);

  const open = viewport
    .locator('tbody [data-row-id="1"]')
    .getByRole("button", { name: "Open", exact: true });
  await expect(open.locator("svg")).toBeVisible();
  await expect(open).toHaveText("");
  await open.hover();
  const tooltip = page
    .getByRole("tooltip")
    .filter({ hasText: "View details for this row." });
  await expect(tooltip).toBeVisible();
  await expect(tooltip.getByText("Open", { exact: true })).toBeVisible();
  await expect(open).toHaveAccessibleDescription(/View details for this row\./);

  await open.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Order #0001" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Lin 上海", { exact: true })).toBeVisible();
  await expect(dialog.getByText("$37.00", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Unpaid", { exact: true })).toBeVisible();
  await dialog
    .getByRole("button", { name: "Close", exact: true })
    .press("Enter");
  await expect(dialog).toBeHidden();
  await open.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
}

async function verifyOrderCrud(page) {
  await page.goto(new URL(ordersPath, origin).href);
  const grid = page.locator("#order-book");
  await expect(grid.locator("tbody [data-row-id]").first()).toHaveAttribute(
    "data-row-id",
    "1",
  );
  const headerOffset = () =>
    grid.evaluate(
      (element) =>
        element.getBoundingClientRect().top -
        document.getElementById("orders-heading").getBoundingClientRect().top,
    );
  const initialOffset = await headerOffset();

  const count = page.locator("#order-book-count");
  const add = page
    .getByRole("group", { name: "Order actions", exact: true })
    .getByRole("button", { name: "Add", exact: true });
  const addDialog = page.getByRole("dialog", {
    name: "Add order",
    exact: true,
  });
  const customer = addDialog.getByRole("textbox", {
    name: "Customer",
    exact: true,
  });
  await add.click();
  await customer.fill("Cancelled order");
  await addDialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(addDialog).toBeHidden();
  await expect(count).toHaveText("125 orders");

  await add.click();
  await expect(customer).toHaveValue("");
  await customer.fill("Harvest Market");
  await addDialog
    .getByRole("spinbutton", { name: "Amount (USD)" })
    .fill("12.45");
  await addDialog.getByRole("checkbox", { name: "Paid", exact: true }).check();
  await addDialog.getByRole("button", { name: "Save order" }).click();
  await expect(addDialog).toBeHidden();
  await expect(count).toHaveText("126 orders");
  await expect(page.locator("#order-notice")).toHaveText("Order #0126 added.");
  await expect.poll(headerOffset).toBe(initialOffset);

  const search = grid.getByRole("searchbox", { name: "Search", exact: true });
  await search.fill("Harvest Market");
  await search.press("Enter");
  const row = grid.locator('[data-row-id="126"]');
  const edit = row.getByRole("button", { name: "Edit", exact: true });
  const remove = row.getByRole("button", { name: "Delete", exact: true });
  await expect(
    row.getByRole("cell", { name: "$12.45", exact: true }),
  ).toBeVisible();
  await expect(count).toHaveText("1 order");
  await expect(edit).toHaveAccessibleDescription(/Change this order\./);
  await expect(remove).toHaveAccessibleDescription(/Remove this order\./);
  await expect(edit.locator("svg")).toBeVisible();
  await expect(remove.locator("svg")).toBeVisible();

  await edit.press("Enter");
  const editDialog = page.getByRole("dialog", { name: "Edit order #0126" });
  const amount = editDialog.getByRole("spinbutton", { name: "Amount (USD)" });
  const paid = editDialog.getByRole("checkbox", { name: "Paid", exact: true });
  await expect(amount).toHaveValue("12.45");
  await expect(paid).toBeChecked();
  await amount.fill("17.75");
  await paid.uncheck();
  await editDialog.getByRole("button", { name: "Save order" }).click();
  await expect(editDialog).toBeHidden();
  await expect(
    row.getByRole("cell", { name: "$17.75", exact: true }),
  ).toBeVisible();
  await expect(
    row.getByRole("cell", { name: "Unpaid", exact: true }),
  ).toBeVisible();

  await remove.click();
  const deleteDialog = page.getByRole("dialog", { name: "Delete order #0126" });
  await deleteDialog
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await expect(deleteDialog).toBeHidden();
  await expect(row).toHaveCount(1);
  await remove.click();
  await deleteDialog
    .getByRole("button", { name: "Delete order", exact: true })
    .click();
  await expect(deleteDialog).toBeHidden();
  await expect(row).toHaveCount(0);
  await expect(count).toHaveText("0 orders");
  await expect(page.locator("#order-notice")).toHaveText(
    "Order #0126 deleted.",
  );

  await search.fill("");
  await search.press("Enter");
  await expect(count).toHaveText("125 orders");
}

async function verifyOrderBatchCrud(page) {
  await page.goto(new URL(ordersPath, origin).href);
  const grid = page.locator("#order-book");
  const count = page.locator("#order-book-count");
  const actions = page.getByRole("group", {
    name: "Order actions",
    exact: true,
  });
  const action = (name) => actions.getByRole("button", { name, exact: true });
  const row = (id) => grid.locator(`tbody [data-row-id="${id}"]`);
  const select = (id) =>
    row(id).getByRole("checkbox", { name: `Select row ${id}`, exact: true });
  const cell = (id, name) => row(id).getByRole("cell", { name, exact: true });
  const navigate = async (direction, number, firstId) => {
    await paginationFor(grid)
      .getByRole("button", { name: `${direction} page`, exact: true })
      .click();
    await verifyKnownPage(grid, number, 7);
    await expect(grid.locator("tbody [data-row-id]").first()).toHaveAttribute(
      "data-row-id",
      firstId,
    );
  };

  await expect(actions.getByRole("button")).toHaveCount(3);
  for (const name of ["Add", "Edit", "Delete"]) {
    await expect(action(name)).toHaveText("");
    await expect(action(name).locator("svg")).toBeVisible();
  }
  await expect(action("Add")).toBeEnabled();
  await expect(action("Edit")).toBeDisabled();
  await expect(action("Delete")).toBeDisabled();
  await expect(count).toHaveText("125 orders");

  await select(1).click();
  await expect(select(1)).toBeChecked();
  await expect(action("Edit")).toBeEnabled();
  await expect(action("Delete")).toBeEnabled();
  await action("Edit").press("Enter");
  const singleEdit = page.getByRole("dialog", {
    name: "Edit order #0001",
    exact: true,
  });
  const singleCustomer = singleEdit.getByRole("textbox", {
    name: "Customer",
    exact: true,
  });
  await expect(singleCustomer).toHaveValue("Lin 上海");
  await singleCustomer.fill("Cancelled change");
  await singleEdit
    .getByRole("button", { name: "Cancel", exact: true })
    .press("Enter");
  await expect(singleEdit).toBeHidden();
  await expect(cell(1, "Lin 上海")).toBeVisible();
  await expect(select(1)).toBeChecked();

  await navigate("Next", 2, "21");
  await expect(action("Edit")).toBeEnabled();
  await expect(cell(24, "Kim")).toBeVisible();
  await expect(cell(24, "Paid")).toBeVisible();
  await select(24).click();
  await expect(select(24)).toBeChecked();
  await action("Edit").press("Enter");
  const batchEdit = page.getByRole("dialog", {
    name: "Edit 2 orders",
    exact: true,
  });
  await expect(
    batchEdit.getByRole("textbox", { name: "Customer", exact: true }),
  ).toHaveValue("");
  await expect(
    batchEdit.getByRole("combobox", { name: "Payment", exact: true }),
  ).toHaveValue("");
  const amount = batchEdit.getByRole("spinbutton", {
    name: "Amount (USD)",
    exact: true,
  });
  await expect(amount).toHaveValue("");
  await amount.fill("19.50");
  await batchEdit
    .getByRole("button", { name: "Save changes", exact: true })
    .click();
  await expect(batchEdit).toBeHidden();
  await expect(cell(24, "$19.50")).toBeVisible();
  await expect(cell(24, "Kim")).toBeVisible();
  await expect(cell(24, "Paid")).toBeVisible();
  await expect(select(24)).toBeChecked();
  await expect(count).toHaveText("125 orders");

  await navigate("Previous", 1, "1");
  await expect(cell(1, "$19.50")).toBeVisible();
  await expect(cell(1, "Lin 上海")).toBeVisible();
  await expect(cell(1, "Unpaid")).toBeVisible();
  await expect(select(1)).toBeChecked();
  await action("Delete").click();
  const batchDelete = page.getByRole("dialog", {
    name: "Delete 2 orders",
    exact: true,
  });
  await expect(batchDelete).toContainText("#0001");
  await expect(batchDelete).toContainText("#0024");
  await batchDelete
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await expect(batchDelete).toBeHidden();
  await expect(count).toHaveText("125 orders");
  await expect(select(1)).toBeChecked();

  await action("Delete").click();
  await batchDelete
    .getByRole("button", { name: "Delete orders", exact: true })
    .click();
  await expect(batchDelete).toBeHidden();
  await expect(count).toHaveText("123 orders");
  await expect(row(1)).toHaveCount(0);
  await expect(action("Edit")).toBeDisabled();
  await expect(action("Delete")).toBeDisabled();
  await navigate("Next", 2, "22");
  await expect(row(24)).toHaveCount(0);
  await expect(action("Edit")).toBeDisabled();
}

async function verifyOrderPinSettings(grid) {
  const tableGrid = grid.locator('[data-grid-id="order-book"]');
  const toolbar = tableGrid.locator(".data-grid-toolbar");
  const trigger = toolbar.getByRole("button", {
    name: "Grid settings",
    exact: true,
  });
  const panel = grid.getByRole("dialog", {
    name: "Grid settings",
    exact: true,
  });
  const columns = panel.getByRole("region", { name: "Columns", exact: true });
  const display = panel.getByRole("region", { name: "Display", exact: true });
  const search = columns.getByRole("searchbox", { name: "Find columns" });
  const done = panel.getByRole("button", { name: "Done", exact: true });
  const density = display.getByRole("combobox", {
    name: "Density",
    exact: true,
  });
  const size = display.getByRole("combobox", {
    name: "Font size",
    exact: true,
  });
  const multiSort = display.getByRole("checkbox", {
    name: "Multi-column sorting",
    exact: true,
  });
  const order = columns.getByRole("combobox", {
    name: "Pin Order",
    exact: true,
  });
  const payment = columns.getByRole("combobox", {
    name: "Pin Payment",
    exact: true,
  });
  const header = grid.locator('thead th[data-column-id="paid"]');
  const layout = () =>
    tableGrid.evaluate((element) => ({
      toolbarHeight: element
        .querySelector(".data-grid-toolbar")
        .getBoundingClientRect().height,
      viewportTop:
        element.querySelector(".data-grid-viewport").getBoundingClientRect()
          .top - element.getBoundingClientRect().top,
    }));

  await expect(trigger).toHaveCount(1);
  await expect(trigger).toHaveText("");
  await expect(trigger.locator("svg")).toBeVisible();
  await expect(
    toolbar
      .getByText(
        /^(Grid settings|Columns|Density|Font size|Multi-column sorting)$/,
      )
      .filter({ visible: true }),
  ).toHaveCount(0);
  const baseline = await layout();
  await trigger.press("Enter");
  await expect(search).toBeFocused();
  assert.deepEqual(await layout(), baseline);
  const initialDensity = await density.inputValue();
  const initialSize = await size.inputValue();
  await density.selectOption("comfortable");
  await expect(tableGrid).toHaveClass(/\btable-comfortable\b/);
  await size.selectOption("14");
  await expect(tableGrid.locator("table")).toHaveCSS("font-size", "14px");
  await expect(multiSort).toBeVisible();
  await expect(order).toHaveValue("left");
  for (const side of ["right", "left"]) {
    await payment.selectOption(side);
    await expect(payment).toHaveValue(side);
    await expect(header).toHaveCSS("position", "sticky");
    await expect
      .poll(() =>
        header.evaluate((cell, property) => cell.style[property], side),
      )
      .not.toBe("");
  }
  await panel.getByRole("button", { name: "Reset view", exact: true }).click();
  await expect(payment).toHaveValue("");
  await expect(density).toHaveValue(initialDensity);
  await expect(size).toHaveValue(initialSize);
  await done.press("Enter");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  assert.deepEqual(await layout(), baseline);
  await trigger.press("Space");
  await expect(search).toBeFocused();
  await search.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
}

async function verifySidebarParity(browser) {
  const page = await browser.newPage();
  const sidebar = page.getByRole("navigation", {
    name: "Components navigation",
  });
  const toggle = sidebar.getByRole("button", {
    name: /^(Collapse|Expand) navigation$/,
  });
  const neighborPath = "/components/data-display/table";

  const visit = async (path) => {
    await page.goto(new URL(path, origin).href);
    await expect(page.locator("[data-phx-main].phx-connected")).toBeVisible();
  };

  const sidebarState = async (active, expanded) => {
    await expect(sidebar).toBeInViewport();
    await expect(toggle).toHaveAccessibleName(
      expanded ? "Collapse navigation" : "Expand navigation",
    );
    await expect(toggle).toHaveAttribute("aria-expanded", String(expanded));
    await expect(toggle).toBeInViewport();
    await expect(
      sidebar.getByRole("link", { name: active, exact: true }),
    ).toHaveAttribute("aria-current", "page");
    const bounds = await sidebar.evaluate((menu) => {
      const { left, top, right, bottom } = menu.getBoundingClientRect();
      const documentWidth = document.documentElement.clientWidth;
      return {
        left: Math.round(left),
        top: Math.round(top),
        right: Math.round(right),
        bottom: Math.round(bottom),
        documentWidth,
      };
    });
    assert(
      bounds.left >= 0 &&
        bounds.left < bounds.right &&
        bounds.right <= bounds.documentWidth,
    );
    return bounds;
  };

  try {
    for (const width of [390, 1800]) {
      await page.setViewportSize({ width, height: 800 });
      await visit(neighborPath);
      const expanded = await sidebarState("Table", true);
      await toggle.press("Enter");
      const collapsed = await sidebarState("Table", false);
      assert(collapsed.right - collapsed.left < expanded.right - expanded.left);

      await visit(ordersPath);
      assert.deepEqual(await sidebarState("Data Grid", false), collapsed);
      await page.reload();
      await expect(page.locator("[data-phx-main].phx-connected")).toBeVisible();
      assert.deepEqual(await sidebarState("Data Grid", false), collapsed);

      const grid = page.locator("#order-book");
      if (width === 390) await verifyOrderActions(page, grid);
      else await verifyOrderPinSettings(grid);

      await toggle.press("Enter");
      assert.deepEqual(await sidebarState("Data Grid", true), expanded);
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          ),
        )
        .toBeLessThanOrEqual(1);
      await visit(neighborPath);
      assert.deepEqual(await sidebarState("Table", true), expanded);
    }
  } finally {
    await page.close();
  }
}

function paginationFor(grid) {
  return grid.getByRole("navigation", { name: "Data grid pagination" });
}

async function verifyKnownPage(grid, current, last) {
  const pagination = paginationFor(grid);
  const pageButton = (page) =>
    pagination.getByRole("button", { name: `Page ${page}`, exact: true });
  await expect(pageButton(current)).toHaveAttribute("aria-current", "page");
  await expect(pageButton(last)).toBeVisible();
  await expect(pageButton(last + 1)).toHaveCount(0);
}

async function verifyPaginationControls(grid) {
  const pagination = paginationFor(grid);
  await verifyKnownPage(grid, 1, 7);
  await expect(pagination.getByText(/^Page \d+ of \d+$/)).toBeHidden();

  const previous = pagination.getByRole("button", { name: "Previous page" });
  const next = pagination.getByRole("button", { name: "Next page" });
  await expect(previous).toBeDisabled();
  for (const arrow of [previous, next]) {
    await expect(arrow).toHaveText("");
    await expect(arrow.locator("svg")).toBeVisible();
  }

  const size = pagination.getByRole("combobox", { name: "Page size" });
  const jumper = pagination.getByRole("spinbutton", { name: "Jump to page" });
  await expect(size).toHaveValue("20");
  await expect(jumper).toBeVisible();
  await size.selectOption("50");
  await verifyKnownPage(grid, 1, 3);
  await jumper.fill("3");
  await jumper.press("Enter");
  await verifyKnownPage(grid, 3, 3);
  await expect(next).toBeDisabled();
  await expect(grid.locator("tbody [data-row-id]").first()).toHaveAttribute(
    "data-row-id",
    "101",
  );
}

async function verifyAdvancedSearch(page, events) {
  const grid = page.locator("#order-book");
  const count = page.locator("#order-book-count");
  const quickSearch = grid.getByRole("searchbox", {
    name: "Search",
    exact: true,
  });
  await quickSearch.fill("Lin");
  await expect(count).toHaveText("50 orders");
  await expect(grid.getByText("1–20/50", { exact: true })).toBeVisible();
  await grid.getByRole("button", { name: "Next page", exact: true }).click();
  await verifyKnownPage(grid, 2, 3);
  await expect(grid.getByText("21–40/50", { exact: true })).toBeVisible();

  const before = events.length;
  await grid
    .getByRole("button", { name: "Advanced search", exact: true })
    .click();
  const advanced = page.getByRole("dialog", {
    name: "Advanced search",
    exact: true,
  });
  await advanced
    .getByRole("searchbox", { name: "Keywords", exact: true })
    .fill("Béla");
  const customer = advanced.getByRole("combobox", {
    name: "Customer condition",
  });
  for (const label of ["Customer", "Amount", "Payment"])
    await expect(
      advanced.getByRole("group", { name: label, exact: true }),
    ).toBeVisible();
  await customer.selectOption("contains");
  await advanced.getByRole("textbox", { name: "Customer value" }).fill("Béla");
  await advanced.getByRole("spinbutton", { name: "Amount from" }).fill("0");
  await advanced.getByRole("spinbutton", { name: "Amount to" }).fill("0");
  await advanced.getByRole("radio", { name: "Paid", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(advanced.getByRole("radio", { name: "Unpaid" })).toBeChecked();

  const requests = () =>
    events
      .slice(before)
      .filter(
        ({ event, value }) =>
          event === "data_grid.event" && value?.type === "query",
      );
  assert.equal(requests().length, 0);
  const apply = advanced.getByRole("button", { name: "Search", exact: true });
  await expect(apply).toHaveCount(1);
  await apply.click();
  await expect(advanced).toBeHidden();
  await expect(count).toHaveText("1 order");
  await expect(grid.getByText("1–1/1", { exact: true })).toBeVisible();
  await verifyKnownPage(grid, 1, 1);
  await expect(grid.locator('tbody [data-row-id="113"]')).toBeVisible();
  assert.deepEqual(
    requests().map(({ value }) => value.value),
    [
      {
        keyword: "Béla",
        filters: [
          { columnId: "customer", operator: "contains", value: "Béla" },
          { columnId: "amount", operator: "range", value: [0, 0] },
          { columnId: "paid", operator: "eq", value: false },
        ],
        sorting: [],
        pageIndex: 0,
        pageSize: 20,
      },
    ],
  );

  await grid
    .getByRole("button", { name: "Advanced search", exact: true })
    .click();
  await advanced
    .getByRole("combobox", { name: "Amount condition" })
    .selectOption("lt");
  await advanced.getByRole("spinbutton", { name: "Amount value" }).fill("1");
  await apply.click();
  await expect(count).toHaveText("1 order");
  await expect(grid.locator('tbody [data-row-id="113"]')).toBeVisible();
  assert.deepEqual(requests().at(-1)?.value.value.filters, [
    { columnId: "customer", operator: "contains", value: "Béla" },
    { columnId: "amount", operator: "lt", value: 1 },
    { columnId: "paid", operator: "eq", value: false },
  ]);

  await page.setViewportSize({ width: 390, height: 740 });
  await grid
    .getByRole("button", { name: "Advanced search", exact: true })
    .click();
  const mobilePanel = await advanced.boundingBox();
  assert(
    mobilePanel &&
      mobilePanel.x >= 0 &&
      mobilePanel.x + mobilePanel.width <= 390,
  );
  await advanced.getByRole("button", { name: "Cancel", exact: true }).click();
  assert.equal(requests().length, 2);
}

async function verifyColumnSettings(page, events) {
  const before = events.length;
  await page.goto(
    new URL("/storybook/data_display/grid_column_settings", origin).href,
  );
  const settings = page.locator("#summary-columns");
  const fields = page.locator("#summary-fields [data-column-id]");
  const display = () =>
    fields.evaluateAll((elements) =>
      elements.map((element) => ({
        id: element.dataset.columnId,
        width: Number(element.dataset.width),
        pin: element.dataset.pin,
      })),
    );
  const defaults = ["customer", "amount", "paid"].map((id) => ({
    id,
    width: 160,
    pin: "none",
  }));
  await expect.poll(display).toEqual(defaults);
  await expect(settings.locator("table, [data-row-id]")).toHaveCount(0);

  const trigger = settings.getByRole("button", {
    name: "Columns",
    exact: true,
  });
  await trigger.press("Enter");
  const panel = settings.getByRole("dialog", { name: "Column settings" });
  const search = panel.getByRole("searchbox", { name: "Find columns" });
  await expect(search).toBeFocused();
  const beforeSearch = events.length;
  await search.fill("AMO");
  const columnOptions = panel.locator("[data-column-setting-id]");
  await expect(columnOptions).toHaveCount(1);
  await expect(columnOptions.first()).toHaveAttribute(
    "data-column-setting-id",
    "amount",
  );
  await expect.poll(display).toEqual(defaults);
  assert.equal(
    events.length,
    beforeSearch,
    "Searching the settings panel emitted a LiveView event",
  );

  const amount = panel.getByRole("checkbox", { name: "Amount", exact: true });
  await amount.press("Space");
  await expect.poll(display).toEqual([defaults[0], defaults[2]]);
  await expect(amount).not.toBeChecked();
  await search.fill("");
  await expect(columnOptions).toHaveCount(3);
  await amount.press("Space");
  await expect.poll(display).toEqual(defaults);

  await panel.getByRole("button", { name: "Move Paid earlier" }).press("Enter");
  const reordered = [defaults[0], defaults[2], defaults[1]];
  await expect.poll(display).toEqual(reordered);
  await panel.getByRole("spinbutton", { name: "Width of Amount" }).fill("216");
  const resized = [reordered[0], reordered[1], { ...reordered[2], width: 216 }];
  await expect.poll(display).toEqual(resized);
  await panel
    .getByRole("combobox", { name: "Pin Amount" })
    .selectOption("left");
  await expect
    .poll(display)
    .toEqual([{ ...resized[2], pin: "left" }, resized[0], resized[1]]);
  await panel.getByRole("button", { name: "Reset columns" }).press("Enter");
  await expect.poll(display).toEqual(defaults);
  await search.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(settings.locator("table, [data-row-id]")).toHaveCount(0);

  const outgoing = events.slice(before);
  assert.ok(
    outgoing.length > 0,
    "No confirmed column actions crossed LiveView",
  );
  assert.deepEqual(
    outgoing.filter(
      ({ event, value }) =>
        /(?:^|[._:-])(?:query|retry)(?:$|[._:-])/.test(event) ||
        ["query", "retry"].includes(value?.type),
    ),
    [],
    "Standalone settings emitted a query request",
  );
}

for (const engine of [chromium, firefox]) {
  if (process.env.BROWSER && process.env.BROWSER !== engine.name()) continue;
  const browser = await engine.launch(
    engine === chromium && process.env.CHROME_BIN
      ? { executablePath: process.env.CHROME_BIN }
      : {},
  );
  try {
    await verifyStickyGridEdges(browser);
    await verifySidebarParity(browser);
    console.log(
      engine.name(),
      browser.version(),
      "Orders sidebar matches Table, Grid settings opens without layout shift, and pinned actions stay in place",
    );
    const page = await browser.newPage({
      viewport: { width: 1060, height: 800 },
    });
    page.setDefaultTimeout(60000);
    const errors = [],
      queries = [],
      liveEvents = [];
    let offline = false;
    let holdGridUpdates = false;
    const heldGridUpdates = [];
    const transports = new Set();
    await page.routeWebSocket(/\/live\/websocket(?:\?|$)/, (socket) => {
      if (offline) return socket.close({ code: 1012, reason: "Offline" });
      const server = socket.connectToServer();
      transports.add(socket);
      server.onMessage((message) => {
        if (
          holdGridUpdates &&
          typeof message === "string" &&
          message.includes('"data_grid.update"')
        ) {
          heldGridUpdates.push(() => socket.send(message));
        } else {
          socket.send(message);
        }
      });
      server.onClose((code, reason) => {
        transports.delete(socket);
        socket.close({ code, reason });
      });
      socket.onClose((code, reason) => {
        transports.delete(socket);
        server.close({ code, reason });
      });
      socket.onMessage((payload) => {
        if (typeof payload === "string") {
          if (payload.includes("data_grid.event")) queries.push(payload);
          const wire = JSON.parse(payload);
          if (wire[3] === "event") liveEvents.push(wire[4]);
        }
        server.send(payload);
      });
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      window.gridUpdates = [];
      window.gridScrollCommands = [];
      window.addEventListener("phx:data_grid.update", ({ detail }) => {
        window.gridUpdates.push(detail.requestId);
      });
      window.addEventListener("phx:data_grid.scroll_to_row", ({ detail }) => {
        window.gridScrollCommands.push(detail);
      });
    });
    await page.goto(new URL(ordersPath, origin).href);
    const grid = page.locator("#order-book");
    const row = grid.locator("tbody [data-row-id]");
    await expect(row.first()).toHaveAttribute("data-row-id", "1", {
      timeout: 30000,
    });
    await page.setViewportSize({ width: 1800, height: 844 });
    const table = grid.getByRole("table");
    await expect
      .poll(() =>
        table.evaluate((node) => {
          const viewport = node.closest(".data-grid-viewport");
          return Math.abs(
            node.getBoundingClientRect().width - viewport.clientWidth,
          );
        }),
      )
      .toBeLessThanOrEqual(1);
    const desktopMargin = await grid.evaluate(
      (node) =>
        node.closest("#demo-content").getBoundingClientRect().right -
        node.getBoundingClientRect().right,
    );
    assert(
      desktopMargin >= 0 && desktopMargin <= 48,
      `Grid right margin: ${desktopMargin}`,
    );
    await verifyKnownPage(grid, 1, 7);
    await page.setViewportSize({ width: 1060, height: 800 });
    const beforePage = queries.length;
    holdGridUpdates = true;
    await grid.getByRole("button", { name: "Next page", exact: true }).click();
    await expect.poll(() => heldGridUpdates.length).toBe(1);
    await expect(
      grid.getByRole("region", { name: "Table viewport" }),
    ).toHaveAttribute("aria-busy", "true");
    await verifyKnownPage(grid, 1, 7);
    await expect(
      paginationFor(grid).getByRole("combobox", { name: "Page size" }),
    ).toHaveValue("20");
    assert.equal(
      queries.length,
      beforePage + 1,
      "Waiting for a page must not emit a corrective query",
    );
    holdGridUpdates = false;
    for (const release of heldGridUpdates.splice(0)) release();
    await expect(row.first()).toHaveAttribute("data-row-id", "21");
    await verifyKnownPage(grid, 2, 7);
    const events = queries.length;
    const viewport = grid.locator(".data-grid-viewport");
    const last = grid.locator('tbody [data-row-id="40"]');
    await expect(last).toHaveCount(0);
    await page.locator("#order-grid-demo-controls > summary").click();
    const locate = page.getByRole("spinbutton", { name: "Loaded row ID" });
    await locate.fill("40");
    await page.getByRole("button", { name: "Go to row" }).click();
    await expect(last).toBeInViewport();
    const scrollTop = await viewport.evaluate((element) => element.scrollTop);
    assert(scrollTop > 0, "The command did not scroll the grid");
    const command = await page.evaluate(() => window.gridScrollCommands.at(-1));
    assert.equal(command?.id, "order-book");
    assert.equal(command?.rowId, "40");
    assert.equal(command?.requestId, 2);
    assert.equal(queries.length, events);

    await locate.fill("125");
    await page.getByRole("button", { name: "Go to row" }).click();
    await page.waitForFunction(
      () => window.gridScrollCommands.at(-1)?.rowId === "125",
    );
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    assert.equal(
      await viewport.evaluate((element) => element.scrollTop),
      scrollTop,
    );
    assert.equal(queries.length, events);
    await viewport.evaluate((element) => {
      element.scrollTop = 0;
    });
    await expect(row.first()).toHaveAttribute("data-row-id", "21");
    assert.equal(queries.length, events);
    holdGridUpdates = true;
    const search = grid.getByRole("searchbox", { name: "Search", exact: true });
    await search.fill("Lin");
    await expect.poll(() => queries.at(-1)).toContain('"keyword":"Lin"');
    await grid
      .getByRole("button", { name: "Sort Amount", exact: true })
      .press("Enter");
    await expect.poll(() => queries.at(-1)).toContain('"columnId":"amount"');
    assert(queries.at(-1)?.includes('"keyword":"Lin"'));
    await verifyKnownPage(grid, 2, 7);
    await expect(
      grid.getByRole("region", { name: "Table viewport" }),
    ).toHaveAttribute("aria-busy", "true");
    await expect(grid.locator("[aria-sort]")).toHaveCount(0);
    holdGridUpdates = false;
    for (const release of heldGridUpdates.splice(0)) release();
    // The host deliberately replies to odd-numbered requests more slowly.
    await page.waitForFunction(() =>
      [3, 4].every((id) => window.gridUpdates.includes(id)),
    );
    await verifyKnownPage(grid, 1, 3);
    await expect(grid.locator('[aria-sort="ascending"]')).toContainText(
      "Amount",
    );
    await expect(row.first()).toHaveAttribute("data-row-id", "55");
    const selectOrder = row.first().getByRole("checkbox", {
      name: "Select row 55",
      exact: true,
    });
    await selectOrder.click();
    await expect(selectOrder).toBeChecked();
    await expect(
      page.locator("p[role=status]").filter({ hasText: "selection" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Fail next request" }).click();
    await grid.getByRole("button", { name: "Next page", exact: true }).click();
    await expect(grid.getByText("Temporary service error")).toBeVisible();
    await grid.getByRole("button", { name: "Retry", exact: true }).click();
    await verifyKnownPage(grid, 2, 3);
    await expect(row.first()).toBeVisible();
    assert.ok(queries.length > 0);
    offline = true;
    for (const socket of transports)
      await socket.close({ code: 1012, reason: "Connection interrupted" });
    await expect(grid.locator("[data-dm-grid-mount]")).toHaveJSProperty(
      "inert",
      true,
    );
    offline = false;
    await expect(row.first()).toBeVisible();
    await expect(grid.locator("[data-dm-grid-mount]")).toHaveJSProperty(
      "inert",
      false,
    );
    await verifyKnownPage(grid, 2, 3);
    await page.goto(new URL("/storybook/data_display/data_grid", origin).href);
    await expect(row.first()).toHaveAttribute("data-row-id", "1");
    await grid.getByRole("button", { name: "Next page", exact: true }).click();
    await expect(row.first()).toHaveAttribute("data-row-id", "21");
    const selectPage = grid.getByRole("checkbox", {
      name: "Select all rows on this page",
    });
    await page.locator("#order-grid-demo-controls > summary").click();
    const beforeSelection = queries.length;
    await selectPage.click();
    await expect(selectPage).toBeChecked();
    await expect(
      page.locator("p[role=status]").filter({ hasText: "selection" }),
    ).toBeVisible();
    const selected = queries
      .slice(beforeSelection)
      .map((frame) => JSON.parse(frame)[4].value);
    assert.deepEqual(
      selected.map((event) => event.type),
      ["selection"],
    );
    assert.deepEqual(
      selected[0].value.rowIds,
      Array.from({ length: 20 }, (_, i) => String(i + 21)),
    );

    const beforeShrink = queries.length;
    await page.getByRole("button", { name: "Use first 12 orders" }).click();
    await verifyKnownPage(grid, 1, 1);
    await expect(row.first()).toHaveAttribute("data-row-id", "1");
    await expect(
      grid.getByRole("button", { name: "Next page", exact: true }),
    ).toBeDisabled();
    await expect(selectPage).not.toBeChecked();
    const corrections = queries
      .slice(beforeShrink)
      .map((frame) => JSON.parse(frame)[4].value);
    assert.deepEqual(
      corrections.map((event) => [event.type, event.value.pageIndex]),
      [["query", 0]],
    );
    await page.getByRole("button", { name: "Use all 125 orders" }).click();
    await verifyKnownPage(grid, 1, 7);
    await grid.getByRole("button", { name: "Next page", exact: true }).click();
    await expect(row.first()).toHaveAttribute("data-row-id", "21");
    await expect(selectPage).toBeChecked();

    await page
      .locator('#psb-sidebar a[href="/storybook/data_display/badge"]')
      .click();
    await expect(grid).toHaveCount(0);
    await page
      .locator('#psb-sidebar a[href="/storybook/data_display/data_grid"]')
      .click();
    await expect(row.first()).toHaveAttribute("data-row-id", "1");
    await verifyPaginationControls(grid);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      browser.version(),
      "LiveView page navigation, page size, quick jump, loaded/absent row positioning, search, sort, page selection, reduced count, retry, reconnect and remount passed",
    );
    await verifyColumnSettings(page, liveEvents);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      browser.version(),
      "Standalone column search, visibility, keyboard reorder, width, pin and reset passed without query requests",
    );
    await verifyOrderCrud(page);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      browser.version(),
      "Native Add, Edit, Delete, cancellation and filtered order counts passed",
    );
    await verifyAdvancedSearch(page, liveEvents);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      browser.version(),
      "Debounced quick search and one atomic Advanced search request passed",
    );
    await verifyOrderBatchCrud(page);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      browser.version(),
      "Icon-only Order actions, cross-page selection, partial batch edits and confirmed deletion passed",
    );
  } finally {
    await browser.close();
  }
}
