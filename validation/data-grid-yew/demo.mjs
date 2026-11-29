// Run against an existing Yew preview from the repository root.
// bun validation/data-grid-yew/demo.mjs [preview URL ending in /#/components/data-grid]
import assert from "node:assert/strict";
import { expect } from "@playwright/test";
import { chromium, firefox } from "playwright";

const url =
  process.argv[2] ??
  "http://localhost:8000/duskmoon-web/yew/#/components/data-grid";

async function verifyRecords(page) {
  assert.equal((await page.goto(url)).status(), 200);
  const demo = page.locator(".records-demo");
  const grid = demo.locator(".data-grid");
  const toolbar = demo.getByRole("group", { name: "Record actions" });
  const add = toolbar.getByRole("button", { name: "Add", exact: true });
  const edit = toolbar.getByRole("button", { name: "Edit", exact: true });
  const remove = toolbar.getByRole("button", { name: "Delete", exact: true });
  const count = demo.locator(".records-demo-title > span");
  const viewport = grid.getByRole("region", { name: "Data rows" });
  const table = grid.getByRole("table");
  const pager = grid.getByRole("navigation", { name: "Data grid pagination" });
  const pageButton = (number) =>
    pager.getByRole("button", { name: `Page ${number}`, exact: true });
  const previous = pager.getByRole("button", { name: "Previous page" });
  const next = pager.getByRole("button", { name: "Next page" });
  const row = (id) => table.locator(`[data-row-id="${id}"]`);
  const checkbox = (id) =>
    row(id).getByRole("checkbox", { name: `Select ${id}`, exact: true });
  const cell = (id, column) => row(id).locator(`[data-column-id="${column}"]`);
  const dialog = (name) => demo.getByRole("dialog", { name, exact: true });

  const first = "record-000001";
  const second = "record-000024";
  await expect(row(first)).toBeVisible({ timeout: 10000 });
  await expect(count).toHaveText("125 records");
  await expect(table).toHaveAttribute("aria-rowcount", "126");
  await expect(pageButton(7)).toBeVisible();
  await expect(pager.getByRole("combobox", { name: "Page size" })).toHaveValue(
    "20",
  );
  for (const button of [add, edit, remove]) {
    await expect(button).toHaveText("");
    await expect(button.locator("svg")).toHaveCount(1);
  }
  await expect(add).toBeEnabled();
  await expect(edit).toBeDisabled();
  await expect(remove).toBeDisabled();

  const openRow = row(first).getByRole("button", { name: "Open" });
  await openRow.press("Enter");
  const record = dialog("Record 1");
  await expect(record).toContainText(first);
  await expect(record).toContainText("41");
  await page.keyboard.press("Escape");
  await expect(record).toBeHidden();
  await expect(openRow).toBeFocused();

  await checkbox(first).click();
  await expect(count).toHaveText("125 records · 1 selected");
  await expect(edit).toBeEnabled();
  await expect(remove).toBeEnabled();
  await edit.press("Enter");
  const singleEdit = dialog("Edit Record 1");
  await expect(singleEdit.getByRole("textbox", { name: "Name" })).toHaveValue(
    "Record 1",
  );
  await page.keyboard.press("Escape");
  await expect(singleEdit).toBeHidden();
  await expect(edit).toBeFocused();

  // The short simulated request can settle before Playwright's next poll.
  // Capture the actual pager at the instant the viewport becomes busy.
  async function turnPage(button, currentPage) {
    const observed = await viewport.evaluateHandle((element) => {
      const grid = element.closest(".data-grid");
      const nav = grid.querySelector("nav");
      const measure = () => ({
        height: nav.getBoundingClientRect().height,
        pages: Array.from(nav.querySelectorAll("button"), b => b.getAttribute("aria-label")),
        current: nav.querySelector('[aria-current="page"]')?.textContent,
      });
      const state = { before: measure(), pending: null };
      const observer = new MutationObserver(() => {
        if (element.getAttribute("aria-busy") === "true") {
          state.pending = measure();
          observer.disconnect();
        }
      });
      observer.observe(element, { attributes: true, attributeFilter: ["aria-busy"] });
      return { state, observer };
    });
    try {
      await button.click();
      await expect.poll(() => observed.evaluate(({ state }) => !!state.pending)).toBe(true);
      const { before, pending } = await observed.evaluate(({ state }) => state);
      assert.equal(pending.current, String(currentPage));
      assert.deepEqual(pending.pages, before.pages);
      assert.ok(Math.abs(pending.height - before.height) < 0.01);
    } finally {
      await observed.evaluate(({ observer }) => observer.disconnect());
      await observed.dispose();
    }
  }
  await turnPage(next, 1);
  await expect(row(second)).toBeVisible();
  await expect(pageButton(2)).toHaveAttribute("aria-current", "page");
  await expect(edit).toBeEnabled();

  await checkbox(second).click();
  await expect(count).toHaveText("125 records · 2 selected");
  await expect(cell(second, "status")).toHaveText("Blocked");
  await edit.click();
  const bulkEdit = dialog("Edit 2 records");
  await expect(bulkEdit.getByRole("textbox", { name: "Name" })).toHaveValue("");
  await expect(bulkEdit.getByRole("combobox", { name: "Status" })).toHaveValue(
    "",
  );
  await bulkEdit.getByRole("spinbutton", { name: "Score" }).fill("0");
  await bulkEdit.getByRole("button", { name: "Save changes" }).click();
  await expect(bulkEdit).toBeHidden();
  await expect(edit).toBeFocused();
  await expect(cell(second, "score")).toHaveText("0");
  await expect(cell(second, "name")).toHaveText("Record 24");
  await expect(cell(second, "status")).toHaveText("Blocked");
  await expect(checkbox(second)).toBeChecked();

  await turnPage(previous, 2);
  await expect(row(first)).toBeVisible();
  await expect(pageButton(1)).toHaveAttribute("aria-current", "page");
  await expect(cell(first, "score")).toHaveText("0");
  await expect(cell(first, "name")).toHaveText("Record 1");
  await expect(cell(first, "status")).toHaveText("Ready");
  await expect(checkbox(first)).toBeChecked();

  await remove.click();
  const bulkDelete = dialog("Delete 2 records");
  await expect(bulkDelete).toContainText(first);
  await expect(bulkDelete).toContainText(second);
  await bulkDelete.getByRole("button", { name: "Cancel" }).click();
  await expect(bulkDelete).toBeHidden();
  await expect(remove).toBeFocused();
  await expect(count).toHaveText("125 records · 2 selected");

  await remove.click();
  await bulkDelete.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(bulkDelete).toBeHidden();
  await expect(add).toBeFocused();
  await expect(count).toHaveText("123 records");
  await expect(table).toHaveAttribute("aria-rowcount", "124");
  await expect(edit).toBeDisabled();
  await expect(remove).toBeDisabled();
  await expect(row(first)).toHaveCount(0);

  await add.press("Enter");
  const addition = dialog("Add record");
  await addition
    .getByRole("textbox", { name: "Name" })
    .fill("Added from the demo");
  await addition.getByRole("spinbutton", { name: "Score" }).fill("42");
  await addition
    .getByRole("combobox", { name: "Status" })
    .selectOption("Blocked");
  await addition.getByRole("button", { name: "Add record" }).click();
  await expect(addition).toBeHidden();
  await expect(add).toBeFocused();
  await expect(count).toHaveText("124 records");
  await expect(table).toHaveAttribute("aria-rowcount", "125");

  await pageButton(7).click();
  const added = "record-000126";
  await expect(row(added)).toBeVisible();
  await expect(cell(added, "name")).toHaveText("Added from the demo");
  await expect(cell(added, "score")).toHaveText("42");
  await expect(cell(added, "status")).toHaveText("Blocked");

  const kept = "record-000125";
  await checkbox(kept).click();
  await checkbox(added).click();
  await row(added).getByRole("button", { name: "Delete" }).click();
  const rowDelete = dialog("Delete Added from the demo");
  await rowDelete.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(rowDelete).toBeHidden();
  await expect(count).toHaveText("123 records · 1 selected");
  await expect(row(added)).toHaveCount(0);
  await expect(checkbox(kept)).toBeChecked();
  await expect(remove).toBeEnabled();
  await expect(add).toBeFocused();
  await pageButton(2).click();
  await expect(pageButton(2)).toHaveAttribute("aria-current", "page");
  await expect(row("record-000025")).toBeVisible();
  await expect(row(second)).toHaveCount(0);
  await expect(count).toHaveText("123 records · 1 selected");
}

const browsers = [
  ["chromium", chromium, process.env.CHROME_BIN],
  ["firefox", firefox, process.env.FIREFOX_BIN],
];
for (const [name, engine, executablePath] of browsers) {
  if (process.env.GRID_BROWSER && process.env.GRID_BROWSER !== name) continue;
  const browser = await engine.launch({ executablePath });
  try {
    const page = await browser.newPage({
      viewport: { width: 1360, height: 900 },
    });
    await verifyRecords(page);
    console.log(`${name} Yew Records interactions passed at ${url}`);
  } finally {
    await browser.close();
  }
}
