import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect as baseExpect } from "@playwright/test";
import { chromium, firefox } from "playwright";
import { columns, makeRows } from "../../specs/data-grid/v1/scale.mjs";

const sizes = [10_000, 100_000];
const expect = baseExpect.configure({ timeout: 30_000 });

if (process.argv[2] === "--fixtures") {
  const target = process.argv[3];
  for (const size of sizes) {
    await writeFile(
      join(target, `scale-${size}.json`),
      JSON.stringify({ columns, rows: makeRows(size) }),
    );
  }
  process.exit(0);
}

const origin = process.argv[2];
if (!origin) throw new Error("Pass the URL of a running packed scale consumer");
const rowsSelector = "tbody tr[data-row-id]";

async function clickAndMark(button) {
  await button.evaluate((node) => {
    performance.clearMarks("grid-action");
    node.addEventListener("click", () => performance.mark("grid-action"), {
      capture: true,
      once: true,
    });
  });
  await button.click();
  return button
    .page()
    .evaluate(() => performance.getEntriesByName("grid-action")[0].startTime);
}

async function nextPaint(page, start = 0) {
  return page.evaluate(async (start) => {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    return Math.round(performance.now() - start);
  }, start);
}

async function scrollSample(viewport, count) {
  return viewport.evaluate(async (node, count) => {
    function firstRow() {
      const top =
        node.getBoundingClientRect().top +
        node.querySelector("thead").getBoundingClientRect().height;
      return [...node.querySelectorAll("tbody tr[data-row-id]")].find(
        (row) => row.getBoundingClientRect().bottom > top + 0.1,
      )?.dataset.rowId;
    }

    const mounted = () => node.querySelectorAll("tbody tr[data-row-id]").length;
    const sizes = [];
    const durations = [];
    const movement = (step) =>
      new Promise((resolve) => {
        const start = performance.now();
        node.scrollTop = step;
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            durations.push(performance.now() - start);
            sizes.push(mounted());
            resolve();
          }),
        );
      });
    const initial = node.scrollTop;
    const rowHeight = node
      .querySelector("tbody tr[data-row-id]")
      .getBoundingClientRect().height;
    await movement(rowHeight * (count / 2 - 1));
    const middle = firstRow();
    const middleMounted = mounted();
    for (let step = 1; step <= 12; step++) {
      await movement(node.scrollTop + 130);
    }
    await movement(node.scrollHeight);
    const last = node.querySelector("tbody tr[data-row-id]:last-child")?.dataset
      .rowId;
    await movement(initial);
    return {
      middle,
      middleMounted,
      last,
      maxMounted: Math.max(...sizes),
      maxFramePairMs: Math.round(Math.max(...durations)),
    };
  }, count);
}

for (const engine of [chromium, firefox]) {
  if (process.env.BROWSER && process.env.BROWSER !== engine.name()) continue;
  const browser = await engine.launch(
    engine === chromium && process.env.CHROME_BIN
      ? { executablePath: process.env.CHROME_BIN }
      : {},
  );
  try {
    for (const count of sizes) {
      const page = await browser.newPage({
        viewport: { width: 1152, height: 860 },
      });
      page.setDefaultTimeout(60_000);
      const errors = [];
      const gridEvents = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("websocket", (socket) => {
        if (!new URL(socket.url()).pathname.endsWith("/live/websocket")) return;
        socket.on("framesent", ({ payload }) => {
          if (
            typeof payload !== "string" ||
            !payload.includes("data_grid.event")
          )
            return;
          const frame = JSON.parse(payload);
          if (frame[4]?.event === "data_grid.event")
            gridEvents.push(frame[4].value);
        });
      });
      try {
        const response = await page.goto(new URL(`/${count}`, origin).href, {
          timeout: 120_000,
          waitUntil: "domcontentloaded",
        });
        assert(
          response?.ok(),
          `Packed HEEx route failed with ${response?.status()}`,
        );
        const grid = page.locator("#packed-scale");
        const rows = grid.locator(rowsSelector);
        const table = grid.getByRole("table");
        const events = page.locator("#events");
        const viewport = grid.locator(".data-grid-viewport");
        await expect(rows.first()).toHaveAttribute("data-row-id", "row-1");
        const mountMs = await nextPaint(page);
        await expect(events).toHaveAttribute("data-sync", "1");
        await expect(table).toHaveAttribute("aria-rowcount", String(count + 1));
        await expect(table).toHaveAttribute("aria-colcount", "14");
        await expect(table).toHaveCSS("font-size", "14px");
        const initialMounted = await rows.count();
        assert(
          initialMounted > 3 && initialMounted < 35,
          `Initial mounted rows: ${initialMounted}`,
        );
        assert.equal(
          gridEvents.filter((event) => event.type === "sync").length,
          1,
        );
        const beforeScroll = gridEvents.length;

        const scroll = await scrollSample(viewport, count);
        assert.equal(scroll.middle, `row-${count / 2}`);
        assert.equal(scroll.last, `row-${count}`);
        assert(
          scroll.maxMounted < 35,
          `Scroll mounted rows: ${scroll.maxMounted}`,
        );
        await page
          .getByRole("button", { name: "Locate middle record" })
          .click();
        const middleRow = grid.locator(`tr[data-row-id="row-${count / 2}"]`);
        await expect
          .poll(() =>
            middleRow.evaluate((row) => {
              const bounds = row.getBoundingClientRect();
              const header = row.closest("table").tHead.getBoundingClientRect();
              const viewport = row
                .closest(".data-grid-viewport")
                .getBoundingClientRect();
              return (
                bounds.top >= header.bottom - 1 &&
                bounds.bottom <= viewport.bottom + 1
              );
            }),
          )
          .toBe(true);
        await expect(events).toHaveAttribute("data-query", "0");
        await expect(events).toHaveAttribute(
          "data-total",
          String(beforeScroll),
        );
        assert.equal(gridEvents.length, beforeScroll);

        const minimum = makeRows(count).reduce((smallest, row) =>
          row.units < smallest.units ? row : smallest,
        );
        let start = await clickAndMark(
          grid.getByRole("button", { name: "Sort Units", exact: true }),
        );
        await expect(rows.first()).toHaveAttribute("data-row-id", minimum.id);
        const sortMs = await nextPaint(page, start);
        await expect(events).toHaveAttribute("data-query", "1");

        const search = grid.getByRole("searchbox", {
          name: "Search",
          exact: true,
        });
        await search.evaluate((input) => {
          performance.clearMarks("grid-search");
          input.addEventListener(
            "input",
            () => performance.mark("grid-search"),
            {
              capture: true,
              once: true,
            },
          );
        });
        await search.fill(`Record ${count}`);
        start = await page.evaluate(
          () => performance.getEntriesByName("grid-search")[0].startTime,
        );
        await expect(rows).toHaveCount(1);
        await expect(rows.first()).toHaveAttribute(
          "data-row-id",
          `row-${count}`,
        );
        const searchMs = await nextPaint(page, start);
        await expect(events).toHaveAttribute("data-query", "2");
        assert.deepEqual(
          gridEvents
            .filter((event) => event.type === "query")
            .map((event) => event.value.pageSize),
          [count, count],
        );

        assert.deepEqual(errors, []);
        console.log(
          JSON.stringify({
            browser: engine.name(),
            version: browser.version(),
            rows: count,
            initialMounted,
            mountMs,
            sortMs,
            searchMs,
            scroll,
            initialHtmlBytes:
              Number(response.headers()["content-length"]) || undefined,
            liveViewEventsOnScroll: 0,
          }),
        );
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
