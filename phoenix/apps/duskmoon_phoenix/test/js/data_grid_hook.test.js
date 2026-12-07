import { expect, test } from "bun:test";
import { createElement } from "react";
import { createDuskmoonDataGrid } from "../../assets/js/react_data_grid/index.js";

const query = {
  keyword: "",
  filters: [],
  sorting: [],
  pageIndex: 0,
  pageSize: 20,
};

function mount(id = "orders", overrides = {}, options = {}) {
  const rendered = [];
  const events = [];
  const handlers = new Map();
  const errors = [];
  const mount = {};
  let unmounts = 0;
  const hook = Object.create(
    createDuskmoonDataGrid({
      ...options,
      mountRoot: (node) => {
        expect(node).toBe(mount);
        return {
          render: (tree) => rendered.push(tree.props),
          unmount: () => ++unmounts,
        };
      },
    }),
  );
  hook.el = {
    id,
    querySelector: () => mount,
    dispatchEvent: (event) => errors.push(event),
    dataset: {
      initial: JSON.stringify({
        mode: "server",
        columns: [],
        rows: [],
        query,
        rowId: "key",
        rowCount: 100,
        ...overrides,
      }),
      event: "orders",
      target: "#results",
    },
  };
  hook.handleEvent = (name, cb) => {
    handlers.set(name, cb);
    return name;
  };
  hook.removeHandleEvent = (name) => handlers.delete(name);
  hook.pushEventTo = (target, name, payload) => {
    expect(target).toBe("#results");
    expect(name).toBe("orders");
    events.push(payload);
  };
  hook.mounted();
  const deliver = (token, revision, props) =>
    handlers.get("data_grid.update")?.({ ...token, revision, props });
  return {
    hook,
    rendered,
    events,
    deliver,
    handlers,
    errors,
    mount,
    unmounts: () => unmounts,
  };
}

test("the default row callback remains available unless the HEEx component disables it", () => {
  const enabled = mount("orders", { rowActions: true });
  const disabled = mount("read-only-orders", { rowActions: false });
  const empty = mount("no-actions", { rowActions: [] });

  enabled.rendered.at(-1).onRowAction({}, "17", "open");
  expect(enabled.events.at(-1)).toMatchObject({
    type: "row",
    value: { rowId: "17", action: "open" },
  });
  expect(enabled.rendered.at(-1)).not.toHaveProperty("rowActions");
  expect(disabled.rendered.at(-1).onRowAction).toBeUndefined();
  expect(disabled.rendered.at(-1)).not.toHaveProperty("rowActions");
  expect(empty.rendered.at(-1).onRowAction).toBeUndefined();
  expect(empty.rendered.at(-1).rowActions).toEqual([]);
});

test("registered row action icon keys resolve locally and actions echo their configured names", () => {
  const receipt = createElement("svg");
  const { rendered, events, deliver } = mount(
    "orders",
    {
      rowActions: [
        {
          name: "receipt",
          label: "Receipt",
          description: "View receipt.",
          icon: "receipt",
        },
        { name: "open", label: "Open", description: "View record." },
        {
          name: "inspect",
          label: "Inspect",
          description: "View attributes.",
          icon: "toString",
        },
      ],
    },
    { actionIcons: { receipt } },
  );

  const props = rendered.at(-1);
  expect(props.rowActions).toEqual([
    {
      name: "receipt",
      label: "Receipt",
      description: "View receipt.",
      icon: receipt,
    },
    { name: "open", label: "Open", description: "View record." },
    { name: "inspect", label: "Inspect", description: "View attributes." },
  ]);
  expect(props.rowActions[0].icon).toBe(receipt);
  props.onRowAction({}, "17", props.rowActions[0].name);
  expect(events.at(-1)).toMatchObject({
    requestId: events[0].requestId,
    type: "row",
    value: { rowId: "17", action: "receipt" },
  });

  deliver(events[0], 1, { rows: [{ key: 17 }], loading: false });
  expect(rendered.at(-1).rowActions).toBe(props.rowActions);
});

test("late results, duplicates, other instances and disconnected callbacks cannot replace the page", () => {
  const a = mount(),
    b = mount();
  expect(a.events[0].type).toBe("sync");
  const initial = a.events[0];
  a.rendered.at(-1).onQueryChange({ ...query, pageIndex: 1 });
  const second = a.events[1];
  const rows = Array.from({ length: 20 }, (_, i) => ({ key: i + 21 }));
  a.deliver(second, 2, { rows, query: second.value, loading: false });
  const count = a.rendered.length;
  a.deliver(initial, 3, { rows: [] });
  a.deliver(second, 2, { rows: [] });
  a.deliver(b.events[0], 4, { rows: [] });
  expect(a.rendered).toHaveLength(count);
  expect(a.rendered.at(-1).rows).toEqual(rows);
  expect(a.rendered.at(-1).getRowId(rows[0])).toBe("21");
  a.hook.disconnected();
  expect(a.mount.inert).toBe(true);
  a.rendered.at(-1).onSelectionChange({ rowIds: ["21"] });
  expect(a.events).toHaveLength(2);
  a.hook.reconnected();
  expect(a.events[2].value.pageIndex).toBe(1);
  a.deliver(second, 5, { rows: [] });
  expect(a.rendered.at(-1).loading).toBe(true);
  a.deliver(a.events[2], 0, { rows, loading: false });
  expect(a.rendered.at(-1).rows).toHaveLength(20);
  a.hook.destroyed();
  a.hook.destroyed();
  expect(a.unmounts()).toBe(1);
  expect(a.handlers.size).toBe(0);
  const c = mount();
  expect(c.events[0].instanceId).not.toBe(initial.instanceId);
});

test("scroll commands wait for the committed page, reject stale scopes, and make no query", () => {
  const result = mount();
  const other = mount();
  const first = result.events[0];
  const command = result.handlers.get("data_grid.scroll_to_row");
  const calls = [];
  const api = {
    scrollToRow(rowId) {
      calls.push(rowId);
      return rowId === "39";
    },
  };

  result.rendered.at(-1).ref(api);
  command({ ...first, rowId: "39" });
  expect(calls).toEqual([]);

  result.rendered.at(-1).onQueryChange({ ...query, pageIndex: 1 });
  const second = result.events.at(-1);
  result.deliver(second, 0, { rows: [{ key: "39" }], loading: false });
  command({ ...first, rowId: "39" });
  command({ ...second, id: "another-grid", rowId: "39" });
  command({ ...second, instanceId: other.events[0].instanceId, rowId: "39" });
  command({ ...second, rowId: 39 });
  result.rendered.at(-1).ref(api);
  expect(calls).toEqual([]);

  result.deliver(second, 1, { rows: [{ key: "39" }] });
  command({ ...second, rowId: "39" });
  expect(calls).toEqual([]);
  result.rendered.at(-1).ref(api);
  expect(calls).toEqual(["39"]);
  command({ ...second, rowId: "absent" });
  expect(calls).toEqual(["39", "absent"]);
  expect(result.events.map(({ type }) => type)).toEqual(["sync", "query"]);

  result.rendered
    .at(-1)
    .onViewChange({ density: "compact", fontSize: 12, columns: [] });
  command({ ...result.events.at(-1), rowId: "39" });
  result.hook.disconnected();
  command({ ...second, rowId: "39" });
  result.hook.reconnected();
  command({ ...second, rowId: "39" });
  result.hook.destroyed();
  command({ ...result.events.at(-1), rowId: "39" });
  expect(calls).toEqual(["39", "absent"]);
  expect(result.handlers.size).toBe(0);
  other.hook.destroyed();
});

test("a client mount announces a token before any user action", () => {
  const client = mount("orders", {
    mode: "client",
    rows: [{ key: "original" }],
  });
  expect(client.events[0].type).toBe("sync");
  expect(client.rendered.at(-1).rows).toEqual([{ key: "original" }]);
  client.deliver(client.events[0], 0, {
    rows: [{ key: "confirmed" }],
    selection: { rowIds: ["confirmed"] },
  });
  expect(client.rendered.at(-1).rows).toEqual([{ key: "confirmed" }]);
  expect(client.rendered.at(-1).selection).toEqual({ rowIds: ["confirmed"] });
  expect(client.events).toHaveLength(1);
  client.hook.destroyed();
});

test("standalone column settings reduce pending edits and render only confirmed views", () => {
  const columns = [
    { id: "name", field: "name", label: "Name", valueType: "text" },
    {
      id: "amount",
      field: "amount",
      label: "Amount",
      valueType: "number",
      maxWidth: 200,
    },
  ];
  const result = mount("columns", {
    columnSettingsOnly: true,
    mode: undefined,
    rows: undefined,
    query: undefined,
    rowCount: undefined,
    columns,
    view: {},
    defaultView: { density: "compact", fontSize: 13 },
  });
  const controls = () => result.rendered.at(-1);
  const sync = result.events[0];
  const defaults = controls().view;
  expect(sync).toMatchObject({ id: "columns", type: "sync", value: null });
  expect(defaults).toMatchObject({ density: "compact", fontSize: 13 });
  expect(controls().rows).toBeUndefined();
  expect(result.handlers.has("data_grid.scroll_to_row")).toBe(false);
  result.deliver(sync, 0, { view: defaults, rows: [{ id: "discarded" }] });
  expect(result.hook.grid.rows).toBeUndefined();

  controls().onChange({ type: "visibility", columnId: "name", hidden: true });
  const first = result.events.at(-1);
  controls().onChange({ type: "width", columnId: "amount", width: 999 });
  const latest = result.events.at(-1);
  expect(latest.value.columns).toEqual([
    { id: "name", hidden: true, width: 160, pin: null },
    { id: "amount", hidden: false, width: 200, pin: null },
  ]);
  expect(latest.snapshot).toEqual({
    version: 1,
    gridId: "columns",
    schemaVersion: 1,
    view: latest.value,
  });
  result.deliver(first, 1, { view: first.value });
  expect(controls().view).toEqual(defaults);
  result.deliver(latest, 0, { view: latest.value });
  expect(controls().view).toEqual(latest.value);

  controls().onChange({ type: "reset", scope: "view" });
  const reset = result.events.at(-1);
  expect(reset.value).toEqual(defaults);
  expect(controls().view).toEqual(latest.value);
  result.hook.disconnected();
  result.hook.reconnected();
  const freshSync = result.events.at(-1);
  result.deliver(reset, 0, { view: reset.value });
  expect(controls().view).toEqual(latest.value);
  result.deliver(freshSync, 0, { view: reset.value });
  expect(controls().view).toEqual(defaults);
  expect(result.events.map(({ type }) => type)).toEqual([
    "sync",
    "view",
    "view",
    "view",
    "sync",
  ]);
  result.hook.destroyed();
  expect(result.unmounts()).toBe(1);
  expect(result.handlers.size).toBe(0);
});

test("controlled view and selection reconcile independently of query results", () => {
  const view = { density: "default", fontSize: 14, columns: [] };
  const selection = { rowIds: [] };
  const result = mount("orders", { view, selection });
  const sync = result.events[0];
  result.rendered.at(-1).onViewChange({ ...view, density: "compact" });
  expect(result.rendered.at(-1).view.density).toBe("default");
  expect(result.rendered.at(-1).pendingState.view.density).toBe("compact");
  const viewRequest = result.events.at(-1);
  result.rendered.at(-1).onSelectionChange({ rowIds: ["a"] });
  const selectionRequest = result.events.at(-1);
  expect(result.rendered.at(-1).selection.rowIds).toEqual([]);
  expect(result.rendered.at(-1).pendingState.selection.rowIds).toEqual(["a"]);

  result.deliver(sync, 0, {
    view,
    selection,
    rows: [{ key: "before" }],
    loading: false,
  });
  expect(result.rendered.at(-1).view.density).toBe("default");
  expect(result.rendered.at(-1).selection.rowIds).toEqual([]);
  expect(result.rendered.at(-1).pendingState.view.density).toBe("compact");
  expect(result.rendered.at(-1).pendingState.selection.rowIds).toEqual(["a"]);

  result.rendered.at(-1).onQueryChange({ ...query, keyword: "next" });
  const queryRequest = result.events.at(-1);
  const confirmedView = { ...view, fontSize: 12 };
  result.deliver(viewRequest, 2, {
    view: confirmedView,
    rows: [{ key: "unrelated" }],
    selection,
  });
  result.deliver(selectionRequest, 3, { selection: { rowIds: ["b"] } });
  expect(result.rendered.at(-1).view).toEqual(confirmedView);
  expect(result.rendered.at(-1).selection.rowIds).toEqual(["b"]);
  expect(result.rendered.at(-1).pendingState).toEqual({
    query: queryRequest.value,
  });
  expect(result.rendered.at(-1).rows).toEqual([]);
  result.deliver(queryRequest, 0, {
    rows: [{ key: "latest" }],
    loading: false,
  });
  expect(result.rendered.at(-1).rows).toEqual([{ key: "latest" }]);
  expect(result.rendered.at(-1).pendingState).toEqual({});
  expect(result.rendered.at(-1).view).toEqual(confirmedView);
  expect(result.rendered.at(-1).selection.rowIds).toEqual(["b"]);
  expect(result.events.map(({ type }) => type)).toEqual([
    "sync",
    "view",
    "selection",
    "query",
  ]);

  result.rendered
    .at(-1)
    .onViewChange({ ...confirmedView, density: "comfortable" });
  const count = result.rendered.length;
  result.deliver(viewRequest, 4, { view });
  expect(result.rendered).toHaveLength(count);
  expect(result.rendered.at(-1).view.density).toBe("default");
  expect(result.rendered.at(-1).pendingState.view.density).toBe("comfortable");
  result.hook.destroyed();
});

test("a rapid search can compose with a pending sort and rejected queries roll back", () => {
  const result = mount();
  const sort = [{ columnId: "amount", direction: "asc" }];
  result.rendered.at(-1).onQueryChange({ ...query, sorting: sort });
  const first = result.events.at(-1);
  const proposed = result.rendered.at(-1).pendingState.query;
  expect(result.rendered.at(-1).query).toEqual(query);
  expect(proposed.sorting).toEqual(sort);
  expect(result.rendered.at(-1).rowCount).toBeUndefined();

  result.rendered.at(-1).onQueryChange({ ...proposed, keyword: "Paris" });
  const second = result.events.at(-1);
  expect(second.value).toEqual({ ...query, sorting: sort, keyword: "Paris" });
  result.deliver(first, 99, { query: first.value, rows: [{ key: "stale" }] });
  expect(result.rendered.at(-1).rows).toEqual([]);
  result.deliver(second, 0, {
    query,
    loading: false,
    error: "Unsupported query",
  });
  expect(result.rendered.at(-1).query).toEqual(query);
  expect(result.rendered.at(-1).error).toBe("Unsupported query");
  expect(result.rendered.at(-1).pendingState).toEqual({});
  expect(result.events).toHaveLength(3);
  result.hook.destroyed();
});

test("a silent client owner leaves the confirmed model, view and selection on screen", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { DataGrid } = await import("@duskmoon-dev/components/data-grid");
  const { createGridDefaults, reduceGridState } =
    await import("@duskmoon-dev/data-grid-core");
  const columns = [
    {
      id: "name",
      field: "name",
      label: "Name",
      valueType: "text",
      searchable: true,
      sort: {},
    },
  ];
  const accepted = createGridDefaults(columns);
  const result = mount("orders", {
    ...accepted,
    mode: "client",
    selectable: true,
    columns,
    rows: [
      { key: "a", name: "Lin" },
      { key: "b", name: "Mina" },
    ],
  });
  const proposals = () => ({
    ...accepted,
    ...result.rendered.at(-1).pendingState,
  });
  const submit = (action, channel, callback) => {
    const next = reduceGridState(proposals(), action, columns, accepted);
    result.rendered.at(-1)[callback](next[channel]);
  };

  submit({ type: "sort", columnId: "name" }, "query", "onQueryChange");
  submit({ type: "keyword", keyword: "Mina" }, "query", "onQueryChange");
  submit({ type: "density", density: "compact" }, "view", "onViewChange");
  submit({ type: "fontSize", fontSize: 12 }, "view", "onViewChange");
  submit(
    { type: "select", rowIds: ["a"], selected: true },
    "selection",
    "onSelectionChange",
  );
  submit(
    { type: "select", rowIds: ["b"], selected: true },
    "selection",
    "onSelectionChange",
  );
  const rendered = result.rendered.at(-1);
  expect(rendered.query).toEqual(accepted.query);
  expect(rendered.view).toEqual(accepted.view);
  expect(rendered.selection).toEqual(accepted.selection);
  expect(rendered.pendingState.query).toMatchObject({
    keyword: "Mina",
    sorting: [{ columnId: "name", direction: "asc" }],
  });
  expect(rendered.pendingState.view).toMatchObject({
    density: "compact",
    fontSize: 12,
  });
  expect(rendered.pendingState.selection).toEqual({ rowIds: ["a", "b"] });
  const html = renderToStaticMarkup(createElement(DataGrid, rendered));
  expect([...html.matchAll(/data-row-id="([^"]+)"/g)].map((m) => m[1])).toEqual(
    ["a", "b"],
  );
  expect(html).not.toContain('aria-sort="ascending"');

  result.hook.disconnected();
  result.hook.reconnected();
  expect(result.events.at(-1)).toMatchObject({
    type: "sync",
    value: accepted.query,
  });
  expect(result.rendered.at(-1).pendingState).toEqual({});
  result.hook.destroyed();
});

test("saved views reject invalid envelopes and restore controlled view without callbacks", async () => {
  const { createViewSnapshot, readViewSnapshot } =
    await import("@duskmoon-dev/data-grid-core");
  const visible = { density: "default", fontSize: 14, columns: [] };
  const incoming = { ...visible, density: "compact" };
  const result = mount("orders", {
    mode: "client",
    view: visible,
    savedView: createViewSnapshot("another-grid", 1, incoming),
  });
  const api = {
    restoreView(snapshot) {
      const { view } = readViewSnapshot(snapshot, "orders", []);
      result.rendered.at(-1).onViewChange(view);
    },
  };
  result.rendered.at(-1).ref(api);
  await Promise.resolve();
  expect(result.errors).toHaveLength(1);
  expect(result.errors[0].type).toBe("data-grid-invalid-view");
  expect(result.rendered.at(-1).view).toEqual(visible);

  result.deliver(result.events[0], 0, {
    savedView: createViewSnapshot("orders", 1, incoming),
  });
  result.rendered.at(-1).ref(api);
  await Promise.resolve();
  expect(result.rendered.at(-1).view).toEqual(incoming);
  expect(result.events.map(({ type }) => type)).toEqual(["sync"]);
  result.hook.destroyed();
});

test("the Phoenix snapshot channel renders the v1 fixture in contract order", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { createGridDefaults, reduceGridState } =
    await import("@duskmoon-dev/data-grid-core");
  const fixture = await Bun.file(
    new URL("../../../../../specs/data-grid/v1/fixture.json", import.meta.url),
  ).json();
  const defaults = createGridDefaults(fixture.columns, fixture.initial);
  let state = defaults;
  let tree;
  let deliver;
  let token;
  const hook = Object.create(
    createDuskmoonDataGrid({
      mountRoot: () => ({
        render: (element) => {
          tree = element;
        },
        unmount: () => {},
      }),
    }),
  );
  hook.el = {
    id: "contract",
    querySelector: () => ({}),
    dataset: {
      initial: JSON.stringify({
        columns: fixture.columns,
        rows: fixture.rows,
        rowId: "id",
        ...state,
      }),
    },
  };
  hook.handleEvent = (name, fn) => {
    if (name === "data_grid.update") deliver = fn;
  };
  hook.removeHandleEvent = () => {};
  hook.pushEvent = (_, payload) => {
    token = payload;
  };
  hook.mounted();
  for (const [revision, step] of fixture.steps.entries()) {
    if (step.action)
      state = reduceGridState(state, step.action, fixture.columns, defaults);
    deliver({
      ...token,
      revision,
      props: state,
    });
    const html = renderToStaticMarkup(tree);
    expect(
      [...html.matchAll(/data-row-id="([^"]+)"/g)].map((m) => m[1]),
    ).toEqual(step.rows);
    const pages = [
      ...html.matchAll(/<button\b[^>]* aria-label="Page (\d+)"[^>]*>/g),
    ];
    const active = pages.find(([button]) =>
      button.includes('aria-current="page"'),
    );
    expect(Number(active?.[1])).toBe(step.pageIndex + 1);
    expect(Number(pages.at(-1)?.[1])).toBe(Math.max(1, step.pageCount));
  }
  hook.destroyed();
});

test("toolbar and state content send named events and refresh owns a new query token", () => {
  const plus = createElement("svg");
  const { rendered, events, deliver } = mount(
    "orders",
    {
      mode: "client",
      toolbarTitle: "Orders",
      toolbarActions: [{ name: "edit", icon: "edit", requiresSelection: true }],
      selection: { rowIds: [] },
      scrollable: true,
      refreshable: true,
      emptyContent: "new",
      errorContent: "details",
      retry: false,
      showTotal: "range",
    },
    {
      actionIcons: { edit: plus },
      stateRenderers: {
        new: (send) =>
          createElement("button", { onClick: () => send("add") }, "Add Order"),
        details: () => createElement("details", null, "Error details"),
      },
    },
  );
  const props = rendered.at(-1);
  expect(props.className).toBe("data-grid-scrollable");
  expect(props.toolbarTitle.type).toBe("strong");
  expect(props.showTotal(50, [11, 20])).toBe("11–20 of 50");
  expect(props.toolbarActions[0]).toMatchObject({ icon: plus, disabled: true });
  expect(props.errorContent.type).toBe("details");
  expect(props.onRetry).toBeUndefined();
  props.emptyContent.props.onClick();
  expect(events.at(-1)).toMatchObject({
    type: "toolbar",
    value: { action: "add" },
  });
  const initial = events[0];
  deliver(initial, 1, { selection: { rowIds: ["3"] } });
  expect(rendered.at(-1).toolbarActions[0].disabled).toBeFalsy();
  rendered.at(-1).toolbarActions[0].onClick();
  expect(events.at(-1)).toMatchObject({
    type: "toolbar",
    value: { action: "edit" },
  });
  props.onRefresh();
  const refresh = events.at(-1);
  expect(refresh).toMatchObject({ type: "refresh", value: query });
  expect(refresh.requestId).toBeGreaterThan(initial.requestId);
  deliver(refresh, 0, { loading: true, rows: [{ key: 3 }] });
  deliver(initial, 2, { rows: [] });
  expect(rendered.at(-1)).toMatchObject({ loading: true, rows: [{ key: 3 }] });
});
