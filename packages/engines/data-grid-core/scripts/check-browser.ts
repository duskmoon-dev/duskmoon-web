import { chromium, firefox } from "@playwright/test"

const bundle = await Bun.build({
  entrypoints: [
    new URL("../src/bridge.ts", import.meta.url).pathname,
    new URL("../src/index.ts", import.meta.url).pathname,
    new URL("../../../../specs/data-grid/v1/scale.mjs", import.meta.url).pathname,
  ],
  target: "browser",
  format: "esm",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
})
if (!bundle.success) throw new Error(bundle.logs.join("\n"))
const toImportUrl = async (name: string) => {
  const output = bundle.outputs.find((item) => item.path.endsWith(`/${name}.js`))
  if (!output) throw new Error(`Missing browser bundle ${name}`)
  return `data:text/javascript;base64,${Buffer.from(await output.arrayBuffer()).toString("base64")}`
}
const [bridgeUrl, coreUrl, fixturesUrl] = await Promise.all(["bridge", "index", "scale"].map(toImportUrl))

for (const type of [chromium, firefox]) {
  const executablePath = process.env[type.name() === "chromium" ? "CHROME_BIN" : "FIREFOX_BIN"]
  const browser = await type.launch({ executablePath })
  try {
    for (const count of [10_000, 100_000]) {
      const page = await browser.newPage()
      await page.setContent(`
        <meta charset="utf-8">
        <div id="viewport" style="height:300px;width:600px;overflow:auto;overflow-anchor:none">
          <div style="height:30px;position:sticky;top:0;z-index:1;background:white">Header</div>
          <div id="rows" style="position:relative"></div>
        </div>
      `)
      const report = await page.evaluate(async ({ count, bridgeUrl, coreUrl, fixturesUrl }) => {
        const [{ createGridBridge }, { createGridDefaults }, { columns, makeRows }] = await Promise.all(
          [bridgeUrl, coreUrl, fixturesUrl].map((url) => import(url)),
        )
        const rows = makeRows(count).map(({ id, ...values }: { id: string; [key: string]: unknown }) => ({ id, values }))
        const state = createGridDefaults(columns, { query: { pageSize: count } })
        const viewport = document.querySelector<HTMLDivElement>("#viewport")!
        const body = document.querySelector<HTMLDivElement>("#rows")!
        let updates = 0
        let queryEvents = 0
        let maxMounted = 0
        let current: ReturnType<ReturnType<typeof import("../src/bridge.js")["createGridBridge"]>["snapshot"]>
        const t0 = performance.now()
        const bridge = createGridBridge({ columns, rows, state, revision: 0 }, (snapshot: typeof current) => {
          current = snapshot
          updates++
          maxMounted = Math.max(maxMounted, snapshot.rows.length)
          body.style.height = `${snapshot.totalSize}px`
          body.replaceChildren(...snapshot.rows.map(({ id, start, size }) => {
            const row = document.createElement("div")
            row.textContent = id
            row.dataset.id = id
            row.style.cssText = `position:absolute;top:${start}px;height:${size}px;width:100%;white-space:nowrap`
            return row
          }))
        }, ({ type }: { type: string }) => {
          if (type === "query") queryEvents++
        })
        const layout = { rowHeight: 24, scrollMargin: 30, scrollPaddingStart: 30, overscan: 5 }
        bridge.mount(viewport, layout)
        const firstDisplayMs = performance.now() - t0

        function require(condition: unknown, message: string) {
          if (!condition) throw new Error(message)
        }
        async function waitFor(condition: () => boolean, description: string) {
          for (let frame = 0; frame < 60; frame++) {
            if (condition()) return
            await new Promise(requestAnimationFrame)
          }
          throw new Error(`Layout did not reach ${description}`)
        }
        const mounted = (id: string) => current.rows.some((row) => row.id === id)
        const exactAnchor = (id: string) => {
          const row = body.querySelector(`[data-id="${id}"]`)
          if (!row) return undefined
          return row.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 30
        }

        require(current!.totalSize === rows.length * 24, "Virtual height includes the full query result")
        const index = Math.floor(rows.length / 2)
        const id = rows[index].id
        bridge.measure({ ...layout, focusedRowId: "row-1" })
        const scrollStarted = performance.now()
        viewport.scrollTop = 24 * index + 8
        await waitFor(() => mounted(id), "middle of result")
        const scrollMs = performance.now() - scrollStarted
        require(mounted("row-1"), "Focused row remains mounted")
        const before = exactAnchor(id)
        require(before === -8, `Anchor reached correct pixel offset, saw ${before}`)
        bridge.measure({ ...layout, rowHeight: 36, focusedRowId: "row-1" })
        await waitFor(() => exactAnchor(id) === before, "anchor after changing density")
        require(current!.totalSize === rows.length * 36, "Virtual height updated with row density")
        require(queryEvents === 0, "Scroll and measure emitted no query")
        require(maxMounted <= 26, `At most 26 rows mounted, saw ${maxMounted}`)

        const beforeQuery = performance.now()
        bridge.dispatch({ type: "keyword", keyword: "上海" })
        bridge.dispatch({ type: "sort", columnId: "units" })
        const queryMs = performance.now() - beforeQuery
        await waitFor(() => viewport.scrollTop === 0, "top after query change")
        require(queryEvents === 2, "Each query emitted once")
        require(current!.rowCount! > 0 && current!.rowCount! < rows.length, "Keyword changed the result")
        const beforeDestroy = updates
        bridge.destroy()
        viewport.dispatchEvent(new Event("scroll"))
        await new Promise(requestAnimationFrame)
        require(updates === beforeDestroy, "Destroyed bridge detached its listener")
        return { count: rows.length, maxMounted, firstDisplayMs, queryMs, scrollMs }
      }, { count, bridgeUrl, coreUrl, fixturesUrl })
      console.log(type.name(), browser.version(), JSON.stringify(report))
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
