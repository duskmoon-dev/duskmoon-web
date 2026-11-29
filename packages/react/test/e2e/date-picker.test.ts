import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { expect, test } from "@playwright/test";
import { Appointment } from "./date-picker.fixture";

test("server-rendered pickers submit before hydration and deliver real input events after it", async ({
  page,
}) => {
  const html = renderToString(createElement(Appointment));
  await page.setContent(`<div id="root">${html}</div>`);
  const form = page.locator("form");
  const input = page.getByRole("textbox", { name: "Appointment date" });
  const submitted = () =>
    form.evaluate((node) => Object.fromEntries(new FormData(node)));
  expect(await submitted()).toEqual({ day: "2026-12-01", time: "09:30:00" });

  await input.fill("2026-12-03");
  const entry = fileURLToPath(
    new URL("./date-picker.fixture.tsx", import.meta.url),
  );
  const script = execFileSync(
    "bun",
    ["build", entry, "--target=browser", "--format=iife", "--minify"],
    { encoding: "utf8" },
  );
  await page.addScriptTag({ content: script });
  await expect(form.locator(".dm-datetime-trigger")).toHaveCount(2);
  const edited = { day: "2026-12-03", time: "09:30:00" };
  expect(await submitted()).toEqual(edited);
  await input.fill("2026-12-05");
  await expect(form.getByLabel("Date input event")).toHaveText("2026-12-05");
  expect(await submitted()).toEqual(edited);
  await input.press("Enter");
  expect(await submitted()).toEqual({ ...edited, day: "2026-12-05" });
});
