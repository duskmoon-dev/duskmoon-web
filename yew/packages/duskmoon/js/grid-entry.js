// Trunk receives a self-contained build of these same npm engine imports.
import { attachGridLayout } from "./grid-layout.js";
import { createGridBridge } from "@duskmoon-dev/data-grid-core/bridge";
import { createGridDefaults, normalizeView, queryKey, readViewSnapshot } from "@duskmoon-dev/data-grid-core";

export function mountGrid(viewport, probe, initial, notify, emit) {
  const config = JSON.parse(initial);
  let options = config;
  let state;
  let lastPublishedState;
  let lastPublishedColumns;
  let lastPublishedWidth;
  let revision = 0;
  let destroyed = false;
  let frame;
  let header;
  let initialized = false;
  let virtualMounted = false;
  let requestedRow;
  const doc = viewport.ownerDocument;
  const host = doc.defaultView;
  const removeLayout = attachGridLayout(viewport);
  const defaults = createGridDefaults(config.columns, config.defaults);
  const controlledView = config.state?.view;
  const restored = !controlledView && config.savedView
    ? readViewSnapshot(config.savedView, config.gridId, config.columns).view : undefined;
  state = {
    ...defaults,
    ...config.state,
    view: controlledView ? normalizeView(controlledView, config.columns) : restored ?? defaults.view,
  };
  const grid = createGridBridge({ ...config, defaults, state }, publish, (event) => {
    if (!destroyed) emit(JSON.stringify(event));
  });

  function publish(snapshot) {
    if (destroyed) return;
    state = snapshot.state;
    if (options.virtual && snapshot.totalSize === undefined) return;
    const active = doc.activeElement;
    const row = viewport.contains(active) ? active.closest("[data-row-id]") : undefined;
    const activeCell = row && active.closest("[data-column-id]");
    if (row && (!snapshot.rows.some(({ id }) => id === row.dataset.rowId) ||
      (activeCell && !snapshot.columns.some(({ id }) => id === activeCell.dataset.columnId)))) {
      viewport.focus({ preventScroll: true });
    }

    const columnsKey = JSON.stringify(snapshot.columns);
    const viewportWidth = viewport.clientWidth;
    const geometryChanged = state.view !== lastPublishedState?.view || columnsKey !== lastPublishedColumns;
    const payload = JSON.stringify({
      ...snapshot,
      state: state === lastPublishedState ? undefined : state,
      columns: columnsKey === lastPublishedColumns ? undefined : snapshot.columns,
      viewportWidth,
    });
    lastPublishedState = state;
    lastPublishedColumns = columnsKey;
    lastPublishedWidth = viewportWidth;
    notify(payload);
    if (initialized && geometryChanged) scheduleMeasure();
  }

  function layoutHeight(element) {
    if (!element) return 0;
    const height = Number.parseFloat(host.getComputedStyle(element).height);
    return Number.isFinite(height) ? height : element.offsetHeight;
  }

  function geometry() {
    // Scroll offsets and virtual geometry are in CSS pixels, before zoom.
    const height = layoutHeight(probe);
    const headerHeight = layoutHeight(viewport.querySelector("thead"));
    const active = doc.activeElement;
    return {
      rowHeight: Math.max(1, height),
      overscan: options.overscan,
      focusedRowId: viewport.contains(active) ? active.closest("[data-row-id]")?.dataset.rowId : undefined,
      scrollMargin: headerHeight,
      scrollPaddingStart: headerHeight,
    };
  }

  function scheduleMeasure() {
    if (destroyed || frame !== undefined) return;
    frame = host.requestAnimationFrame(() => {
      frame = undefined;
      const nextHeader = viewport.querySelector("thead");
      if (nextHeader !== header) {
        if (header) observer.unobserve(header);
        header = nextHeader;
        if (header) observer.observe(header);
      }
      if (options.virtual && viewport.isConnected && viewport.clientHeight > 0) {
        const layout = geometry();
        if (virtualMounted) {
          grid.measure(layout);
        } else {
          virtualMounted = true;
          grid.mount(viewport, layout);
        }
      }
      if (requestedRow !== undefined && virtualMounted) {
        const id = requestedRow;
        requestedRow = undefined;
        grid.scrollToRow(id);
      }
      if (viewport.isConnected && viewport.clientWidth !== lastPublishedWidth) {
        publish(grid.snapshot());
      }
    });
  }

  const observer = new host.ResizeObserver(scheduleMeasure);
  viewport.addEventListener("focusin", scheduleMeasure);
  viewport.addEventListener("focusout", scheduleMeasure);
  observer.observe(probe);
  observer.observe(viewport);
  doc.fonts?.ready.then(scheduleMeasure);
  if (!options.virtual) publish(grid.snapshot());
  initialized = true;
  scheduleMeasure();

  return {
    update(raw) {
      const patch = JSON.parse(raw);
      const columns = patch.columns ?? options.columns;
      const previousVirtual = options.virtual;
      if (patch.savedView && !(patch.controlled ?? options.controlled).includes("view")) {
        const view = readViewSnapshot(patch.savedView, config.gridId, columns).view;
        patch.state = { ...patch.state, view };
      }
      if (patch.state) {
        patch.state = { ...state, ...patch.state };
        if (patch.state.view !== state.view) patch.state.view = normalizeView(patch.state.view, columns);
      }
      delete patch.savedView;
      for (const key of ["rowCount", "hasNextPage"]) {
        if (patch[key] === null) patch[key] = undefined;
      }
      options = { ...options, ...patch };
      grid.update({ ...patch, revision: ++revision });
      if (previousVirtual && !options.virtual) {
        requestedRow = undefined;
        if (virtualMounted) {
          virtualMounted = false;
          grid.unmount();
        }
      }
      scheduleMeasure();
    },
    key(raw) {
      return queryKey(JSON.parse(raw));
    },
    act(raw) {
      const action = JSON.parse(raw);
      if (action.type === "locate") {
        requestedRow = options.virtual ? action.rowId ?? undefined : undefined;
        if (requestedRow !== undefined) scheduleMeasure();
      }
      else if (action.type === "selectPage") grid.selectPage(action.selected);
      else if (action.type === "row") grid.rowAction(action.rowId, action.action);
      else grid.dispatch(action);
    },
    destroy() {
      destroyed = true;
      requestedRow = undefined;
      if (frame !== undefined) host.cancelAnimationFrame(frame);
      viewport.removeEventListener("focusin", scheduleMeasure);
      viewport.removeEventListener("focusout", scheduleMeasure);
      observer.disconnect();
      removeLayout();
      grid.destroy();
    },
  };
}
