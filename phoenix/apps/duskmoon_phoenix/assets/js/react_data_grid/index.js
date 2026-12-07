import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { ColumnSettings, DataGrid } from "@duskmoon-dev/components/data-grid";
import {
  createGridDefaults,
  normalizeView,
  reduceGridState,
} from "@duskmoon-dev/data-grid-core";

const controlChannels = ["view", "selection"];

function channelFor(type) {
  if (
    type === "query" ||
    type === "sync" ||
    type === "retry" ||
    type === "refresh"
  )
    return "query";
  if (controlChannels.includes(type)) return type;
  return null;
}

/** Register local cell renderers and row action icons by their metadata keys. */
export function createDuskmoonDataGrid({
  renderers = {},
  actionIcons = {},
  stateRenderers = {},
  mountRoot = createRoot,
} = {}) {
  return {
    mounted() {
      this.mount = this.el.querySelector("[data-dm-grid-mount]");
      this.gridRoot = mountRoot(this.mount);
      this.grid = JSON.parse(this.el.dataset.initial);
      this.instanceId = Array.from(
        crypto.getRandomValues(new Uint32Array(4)),
        (n) => n.toString(16).padStart(8, "0"),
      ).join("");
      this.pendingQuery = this.grid.query;
      this.pendingState = {};
      this.nextRequestId = 0;
      this.requests = { query: null, view: null, selection: null };
      this.controlRequestId = { view: 0, selection: 0 };
      this.savedView = this.grid.savedView;
      delete this.grid.savedView;
      this.bindGrid = (api) => {
        this.api = api;
        if (!api) return;
        this.renderPending = false;
        this.flushScroll();
        if (this.savedView != null) {
          // Let the commit finish before an imperative restore can schedule state.
          queueMicrotask(() => this.restoreSavedView(api));
        }
      };
      this.connected = true;
      this.gridRef = this.handleEvent("data_grid.update", (message) =>
        this.receiveGrid(message),
      );
      if (!this.grid.columnSettingsOnly) {
        this.scrollRef = this.handleEvent(
          "data_grid.scroll_to_row",
          (command) => {
            if (this.acceptsScroll(command)) {
              this.pendingScroll = command;
              this.flushScroll();
            }
          },
        );
      }
      this.sendGrid("sync", this.pendingQuery ?? null);
    },

    acceptsScroll(command) {
      return (
        this.gridRoot &&
        this.connected &&
        !this.grid.loading &&
        command?.id === this.el.id &&
        command.instanceId === this.instanceId &&
        command.requestId === this.requests.query?.id &&
        typeof command.rowId === "string" &&
        command.rowId.length > 0
      );
    },

    flushScroll() {
      if (this.renderPending || !this.api || !this.pendingScroll) return;
      const command = this.pendingScroll;
      this.pendingScroll = null;
      if (this.acceptsScroll(command)) this.api.scrollToRow(command.rowId);
    },

    restoreSavedView(api) {
      if (
        !this.connected ||
        !this.gridRoot ||
        this.api !== api ||
        this.savedView == null
      )
        return;
      const snapshot = this.savedView;
      this.savedView = null;
      this.restoring = true;
      try {
        api.restoreView(snapshot);
      } catch (error) {
        this.el.dispatchEvent(
          new CustomEvent("data-grid-invalid-view", {
            bubbles: true,
            composed: true,
            detail: {
              message: error instanceof Error ? error.message : String(error),
            },
          }),
        );
      } finally {
        this.restoring = false;
      }
    },

    receiveGrid(message) {
      if (
        !this.gridRoot ||
        !this.connected ||
        message?.id !== this.el.id ||
        message.instanceId !== this.instanceId ||
        !Number.isSafeInteger(message.revision) ||
        !message.props ||
        typeof message.props !== "object" ||
        Array.isArray(message.props)
      )
        return;
      const channel = Object.keys(this.requests).find(
        (key) => this.requests[key]?.id === message.requestId,
      );
      if (!channel) return;
      const request = this.requests[channel];
      if (message.revision <= request.revision) return;
      request.revision = message.revision;
      const { view, selection, savedView, ...data } = message.props;
      if (this.grid.columnSettingsOnly) {
        if (
          (channel !== "query" && channel !== "view") ||
          !view ||
          typeof view !== "object" ||
          Array.isArray(view) ||
          !this.receiveControl("view", {
            requestId: message.requestId,
            props: { view },
          })
        )
          return;
      } else if (channel === "query") {
        this.grid = { ...this.grid, ...data };
        if (Object.hasOwn(data, "query")) this.pendingQuery = data.query;
        if (
          Object.hasOwn(data, "query") ||
          data.loading === false ||
          (data.loading !== true && Object.hasOwn(data, "rows")) ||
          data.error != null
        )
          this.clearPending("query");
        if (this.grid.rowCount === null) delete this.grid.rowCount;
        for (const control of controlChannels)
          this.receiveControl(control, message);
      } else if (!this.receiveControl(channel, message)) {
        return;
      }
      this.renderGrid();
    },

    receiveControl(channel, { requestId, props }) {
      if (requestId < this.controlRequestId[channel]) return false;
      const restore = channel === "view" && Object.hasOwn(props, "savedView");
      if (!restore && !Object.hasOwn(props, channel)) return false;
      this.controlRequestId[channel] = requestId;
      this.clearPending(channel);
      if (Object.hasOwn(props, channel)) this.grid[channel] = props[channel];
      if (channel === "view") this.savedView = restore ? props.savedView : null;
      return true;
    },

    clearPending(channel) {
      if (!Object.hasOwn(this.pendingState, channel)) return;
      const pending = { ...this.pendingState };
      delete pending[channel];
      this.pendingState = pending;
    },

    sendGrid(type, value) {
      if (!this.gridRoot || !this.connected || this.restoring) return;
      const channel = channelFor(type);
      const requestId = channel ? ++this.nextRequestId : this.requests.query.id;
      if (channel) this.requests[channel] = { id: requestId, revision: -1 };
      if (channel === "query") {
        this.pendingScroll = null;
        if (this.grid.columnSettingsOnly)
          this.controlRequestId.view = requestId;
        if (type === "query") {
          this.pendingQuery = value;
          if (this.grid.query != null)
            this.pendingState = { ...this.pendingState, query: value };
        }
        if (this.grid.mode === "server") {
          this.grid.rows = [];
          this.grid.loading = true;
          delete this.grid.error;
          delete this.grid.rowCount;
          delete this.grid.hasNextPage;
          delete this.grid.facets;
        }
        this.renderGrid();
      } else if (channel) {
        this.controlRequestId[channel] = requestId;
        if (channel === "view") this.savedView = null;
        if (this.grid[channel] != null) {
          this.pendingState = { ...this.pendingState, [channel]: value };
          this.renderGrid();
        }
      }
      const payload = {
        id: this.el.id,
        instanceId: this.instanceId,
        requestId,
        type,
        value,
      };
      if (type === "view") {
        payload.snapshot = {
          version: 1,
          gridId: this.el.id,
          schemaVersion: this.grid.schemaVersion ?? 1,
          view: value,
        };
      }
      const { event, target } = this.el.dataset;
      if (target) this.pushEventTo(target, event, payload);
      else this.pushEvent(event, payload);
    },

    renderGrid() {
      if (this.grid.columnSettingsOnly) {
        this.renderColumnSettings();
        return;
      }
      const {
        columns,
        rowId = "id",
        rowActions = true,
        toolbarActions,
        toolbarTitle,
        emptyContent,
        errorContent,
        refreshable,
        retry = true,
        scrollable,
        label,
        showTotal,
        ...props
      } = this.grid;
      const sendAction = (action) => this.sendGrid("toolbar", { action });
      const content = (key) => {
        if (key == null) return undefined;
        if (!Object.hasOwn(stateRenderers, key))
          throw new Error("Unknown grid state renderer: " + key);
        return stateRenderers[key](sendAction);
      };
      const selected = props.selection ?? this.lastSelection;
      if (this.columnSource !== columns) {
        this.columnSource = columns;
        this.gridColumns = columns.map((column) => {
          if (!column.renderer) return column;
          if (!Object.hasOwn(renderers, column.renderer))
            throw new Error("Unknown grid renderer: " + column.renderer);
          return { ...column, renderCell: renderers[column.renderer] };
        });
      }
      if (this.rowIdField !== rowId) {
        this.rowIdField = rowId;
        this.getRowId = (row) => {
          const key = row[rowId];
          if (typeof key !== "string" && typeof key !== "number")
            throw new TypeError("Missing stable row ID");
          return String(key);
        };
      }
      if (this.actionSource !== rowActions) {
        this.actionSource = rowActions;
        this.gridActions = Array.isArray(rowActions)
          ? rowActions.map(({ icon, ...action }) =>
              typeof icon === "string" && Object.hasOwn(actionIcons, icon)
                ? { ...action, icon: actionIcons[icon] }
                : action,
            )
          : undefined;
      }
      this.renderPending = true;
      this.gridRoot.render(
        createElement(DataGrid, {
          ...props,
          ...(label && { role: "region", "aria-label": label }),
          className: scrollable
            ? ["data-grid-scrollable", props.className]
                .filter(Boolean)
                .join(" ")
            : props.className,
          toolbarTitle:
            toolbarTitle != null
              ? createElement("strong", null, toolbarTitle)
              : undefined,
          toolbarActions: toolbarActions?.map(
            ({ icon, requiresSelection, ...action }) => ({
              ...action,
              icon: Object.hasOwn(actionIcons, icon)
                ? actionIcons[icon]
                : undefined,
              disabled:
                action.disabled ||
                (requiresSelection && !selected?.rowIds.length),
              onClick: () => sendAction(action.name),
            }),
          ),
          emptyContent: content(emptyContent),
          errorContent: content(errorContent),
          showTotal:
            showTotal === "range"
              ? (total, [start, end]) => `${start}–${end} of ${total ?? "?"}`
              : showTotal,
          onRefresh: refreshable
            ? () => this.sendGrid("refresh", this.pendingQuery)
            : undefined,
          pendingState: this.pendingState,
          ref: this.bindGrid,
          gridId: this.el.id,
          columns: this.gridColumns,
          getRowId: this.getRowId,
          ...(this.gridActions && { rowActions: this.gridActions }),
          onQueryChange: (query) => this.sendGrid("query", query),
          onViewChange: (view) => {
            if (this.restoring) {
              if (this.grid.view != null) {
                this.grid.view = view;
                this.renderGrid();
              }
            } else this.sendGrid("view", view);
          },
          onSelectionChange: (selection) => {
            this.lastSelection = selection;
            this.sendGrid("selection", selection);
            if (toolbarActions && props.selection == null) this.renderGrid();
          },
          onRowAction:
            rowActions === true || this.gridActions?.length
              ? (_, rowId, action) => this.sendGrid("row", { rowId, action })
              : undefined,
          onGridEvent: (event) => {
            if (event.type === "reset" || event.type === "restore")
              this.sendGrid(event.type, event);
          },
          onRetry: retry
            ? () => this.sendGrid("retry", this.pendingQuery)
            : undefined,
        }),
      );
    },

    renderColumnSettings() {
      const { columns, defaultView } = this.grid;
      const defaults = (this.columnSettingsDefaults ??= createGridDefaults(
        columns,
        { view: defaultView },
      ));
      const view = normalizeView(
        { ...defaults.view, ...this.grid.view },
        columns,
      );
      this.gridRoot.render(
        createElement(ColumnSettings, {
          columns,
          view,
          onChange: (action) => {
            const previous = {
              ...defaults,
              view: this.pendingState.view ?? view,
            };
            const next = reduceGridState(previous, action, columns, defaults);
            if (next.view !== previous.view) this.sendGrid("view", next.view);
          },
        }),
      );
    },

    disconnected() {
      this.connected = false;
      this.pendingScroll = null;
      this.mount.inert = true;
    },

    reconnected() {
      if (!this.gridRoot) return;
      this.connected = true;
      this.mount.inert = false;
      this.pendingState = {};
      if (this.grid.query != null) this.pendingQuery = this.grid.query;
      this.sendGrid("sync", this.pendingQuery ?? null);
    },

    destroyed() {
      if (!this.gridRoot) return;
      this.connected = false;
      this.removeHandleEvent(this.gridRef);
      if (this.scrollRef !== undefined) this.removeHandleEvent(this.scrollRef);
      this.gridRoot.unmount();
      this.gridRoot = null;
    },
  };
}

export const DuskmoonDataGrid = createDuskmoonDataGrid();
