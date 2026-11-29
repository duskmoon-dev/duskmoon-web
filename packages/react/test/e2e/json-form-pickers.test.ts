import { expect, test } from "@playwright/test";

const baseUrl = process.env.DOCS_TEST_URL ?? "http://127.0.0.1:4334";
const hydratedDemo =
  'astro-island[component-export="JsonSchemaFormDemo"]:not([ssr])';

test("date picker applies a calendar date, clears, closes, and resets in the generated form", async ({
  page,
}) => {
  const initial = "2026-10-12";
  const selected = "2026-10-15";
  await page.goto(`${baseUrl}/utilities/form/date-picker/`, {
    waitUntil: "domcontentloaded",
  });
  await expect(page.locator(hydratedDemo)).toBeAttached();
  const preview = page.getByRole("region", { name: "Generated form preview" });
  const input = preview.getByRole("textbox", { name: "Due date", exact: true });
  const dialog = preview.getByRole("dialog", { name: "Choose date" });
  await preview.getByRole("button", { name: "Open date picker" }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("listbox")).toHaveCount(0);
  await dialog
    .getByRole("button", { name: "Thursday, October 15, 2026" })
    .click();
  await expect(input).toHaveValue(selected);
  await expect(preview.locator(".schema-widget-value")).toHaveText(
    `Current value: "${initial}"`,
  );
  await dialog.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(dialog).toBeHidden();
  await preview.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(
    page.getByLabel("Submitted JSON", { exact: true }),
  ).toContainText(`"${selected}"`);
  await input.click();
  await expect(dialog).toBeVisible();
  await input.press("Escape");
  await expect(dialog).toBeHidden();
  await preview
    .getByRole("button", { name: "Clear selection", exact: true })
    .click();
  await expect(input).toHaveValue("");
  await preview
    .getByRole("button", { name: "Reset form", exact: true })
    .click();
  await expect(input).toHaveValue(initial);
  await expect(dialog).toBeHidden();
});

test("time columns select typed local values and keep manual partial input editable", async ({
  page,
}) => {
  await page.goto(`${baseUrl}/utilities/form/time-picker/`, {
    waitUntil: "domcontentloaded",
  });
  await expect(page.locator(hydratedDemo)).toBeAttached();
  const preview = page.getByRole("region", { name: "Generated form preview" });
  const input = preview.getByRole("textbox", {
    name: "Meeting time",
    exact: true,
  });
  await preview.getByRole("button", { name: "Open time picker" }).click();
  const dialog = preview.getByRole("dialog", { name: "Choose time" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("grid")).toHaveCount(0);
  await dialog
    .getByRole("listbox", { name: "Hour", exact: true })
    .selectOption("10");
  await dialog
    .getByRole("listbox", { name: "Minute", exact: true })
    .selectOption("35");
  await dialog
    .getByRole("listbox", { name: "Second", exact: true })
    .selectOption("45");
  await expect(preview.locator(".schema-widget-value")).toHaveText(
    'Current value: "09:30:00"',
  );
  await dialog.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(input).toHaveValue("10:35:45");
  await expect(preview.getByRole("dialog")).toHaveCount(0);
  await preview.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(
    page.getByLabel("Submitted JSON", { exact: true }),
  ).toContainText('"10:35:45"');
  await input.fill("12:3");
  await expect(input).toHaveValue("12:3");
  await input.press("Escape");
  await expect(input).toHaveValue("10:35:45");
  await expect(preview.getByRole("dialog")).toHaveCount(0);
  await preview
    .getByRole("button", { name: "Reset form", exact: true })
    .click();
  await expect(input).toHaveValue("09:30:00");
});

for (const preset of ["date-picker", "time-picker"] as const) {
  test(`${preset} dropdown fits a phone in both themes and closes outside`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/utilities/form/${preset}/`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator(hydratedDemo)).toBeAttached();
    const preview = page.getByRole("region", {
      name: "Generated form preview",
    });
    const trigger = preview.getByRole("button", {
      name: preset === "date-picker" ? "Open date picker" : "Open time picker",
    });
    for (const theme of ["light", "dark"]) {
      await trigger.click();
      const dialog = preview.getByRole("dialog");
      await expect(dialog).toBeVisible();
      const bounds = await dialog.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(390);
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(390);
      await page
        .getByRole("textbox", { name: "JSON Schema", exact: true })
        .click();
      await expect(dialog).toHaveCount(0);
      if (theme === "light") {
        await page.getByRole("button", { name: /^Theme preference:/ }).click();
        await page
          .locator("#docs-theme-preference")
          .getByText("Dark", { exact: true })
          .click();
        await expect(page.locator("html")).toHaveAttribute(
          "data-theme",
          "moonlight",
        );
      }
    }
  });
}

test("date picker year browsing preserves the value and uses edge navigation on phones", async ({
  page,
}) => {
  const initial = "2026-10-12";
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseUrl}/utilities/form/date-picker/`, {
    waitUntil: "domcontentloaded",
  });
  await expect(page.locator(hydratedDemo)).toBeAttached();
  const preview = page.getByRole("region", { name: "Generated form preview" });
  const input = preview.getByRole("textbox", { name: "Due date", exact: true });
  const output = page.getByLabel("Submitted JSON", { exact: true });
  for (const theme of ["light", "dark"]) {
    const originalOutput = await output.textContent();
    await preview.getByRole("button", { name: "Open date picker" }).click();
    const dialog = preview.getByRole("dialog", { name: "Choose date" });
    const heading = dialog.getByRole("button", {
      name: "October 2026, choose year",
    });
    await heading.click();
    const years = dialog.getByRole("grid", { name: "Choose a year" });
    await expect(years).toBeVisible();
    const currentYear = years.getByRole("button", {
      name: "2026",
      exact: true,
    });
    await expect(currentYear).toBeFocused();
    await dialog.getByRole("button", { name: "Next years" }).click();
    await expect(currentYear).toHaveCount(0);
    await dialog.getByRole("button", { name: "Previous years" }).click();
    const header = dialog.locator(".datepicker-header");
    const geometry = await header.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const previous = element
        .querySelector('[aria-label="Previous years"]')!
        .getBoundingClientRect();
      const next = element
        .querySelector('[aria-label="Next years"]')!
        .getBoundingClientRect();
      const title = element
        .querySelector(".dm-datetime-calendar-title")!
        .getBoundingClientRect();
      return {
        leftGap: previous.left - bounds.left,
        rightGap: bounds.right - next.right,
        previousRight: previous.right,
        titleLeft: title.left,
        titleRight: title.right,
        nextLeft: next.left,
      };
    });
    expect(geometry.leftGap).toBeLessThanOrEqual(12);
    expect(geometry.rightGap).toBeLessThanOrEqual(12);
    expect(geometry.previousRight).toBeLessThanOrEqual(geometry.titleLeft);
    expect(geometry.titleRight).toBeLessThanOrEqual(geometry.nextLeft);
    await years.getByRole("button", { name: "2027", exact: true }).click();
    await expect(
      dialog.getByRole("grid", { name: "October 2027" }),
    ).toBeVisible();
    await expect(input).toHaveValue(initial);
    await expect(output).toHaveText(originalOutput ?? "");
    await dialog
      .getByRole("button", { name: "Saturday, October 16, 2027" })
      .click();
    await expect(input).toHaveValue("2027-10-16");
    await dialog.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(dialog).toBeHidden();
    await preview.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(output).toContainText("2027-10-16");
    await preview
      .getByRole("button", { name: "Reset form", exact: true })
      .click();
    await expect(input).toHaveValue(initial);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(390);
    if (theme === "light") {
      await page.getByRole("button", { name: /^Theme preference:/ }).click();
      await page
        .locator("#docs-theme-preference")
        .getByText("Dark", { exact: true })
        .click();
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        "moonlight",
      );
    }
  }
});
