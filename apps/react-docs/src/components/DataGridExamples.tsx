import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@duskmoon-dev/components/button";
import {
  DataGrid,
  type DataGridColumn,
  type DataGridHandle,
  type DataGridRowAction,
  type DataResult,
  type QueryState,
  type RequestToken,
  type SelectionState,
  type ViewSnapshot,
} from "@duskmoon-dev/components/data-grid";
import { Form } from "@duskmoon-dev/components/form";
import { Input } from "@duskmoon-dev/components/input";
import { Modal } from "@duskmoon-dev/components/modal";
import { Tooltip } from "@duskmoon-dev/components/tooltip";
import {
  createGridDefaults,
  createGridModel,
  createRequestGate,
  mapServerSorting,
  type ColumnSpec,
} from "@duskmoon-dev/data-grid-core";
import fixture from "../../../../specs/data-grid/v1/fixture.json";
import {
  columns as scaleSpecs,
  makeRows,
} from "../../../../specs/data-grid/v1/scale.mjs";

const getRowId = (row: { id: string }) => row.id;
type ExampleRow = ReturnType<typeof makeRows>[number];
const selectOptions = (values: string[]) =>
  values.map((value) => ({ value, label: value }));
const statusOptions = selectOptions(["active", "pending", "archived"]);
const regionOptions = selectOptions(
  Array.from({ length: 8 }, (_, index) => `R${index}`),
);
const scaleColumns = (scaleSpecs as DataGridColumn<ExampleRow>[]).map(
  (column) => ({
    ...column,
    filter:
      column.id === "status"
        ? { options: statusOptions }
        : column.id === "region"
          ? { options: regionOptions }
          : column.filter,
    width:
      column.id === "name"
        ? 192
        : column.valueType === "number"
          ? 144
          : undefined,
  }),
);
const clientRows = makeRows(60);
const serverRows = makeRows(80).sort(
  (a, b) => Number(a.id.slice(4)) - Number(b.id.slice(4)),
);
const serverColumns = scaleColumns.slice(0, 5).map((column) => ({
  ...column,
  sort: { ...column.sort, serverField: column.field },
  filter:
    column.id === "status" ? { source: "server" as const } : column.filter,
}));
const serverColumnsAllowed = new Set(
  serverColumns.map((column) => column.field),
);
const serverDefaults = createGridDefaults(serverColumns, {
  query: { pageSize: 20 },
});

function recordIcon(content: React.ReactNode) {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {content}
    </svg>
  );
}

const addRecordIcon = recordIcon(<path d="M12 5v14M5 12h14" />);
const editRecordIcon = recordIcon(
  <path d="m13.5 6.5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z" />,
);
const deleteRecordIcon = recordIcon(
  <path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" />,
);

const recordActions: readonly DataGridRowAction[] = [
  {
    name: "open",
    label: "Open",
    description: "Review the record’s city and status.",
    icon: recordIcon(
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
      </>,
    ),
  },
  {
    name: "edit",
    label: "Edit",
    description: "Change this record’s name, city, units, cost, or status.",
    icon: editRecordIcon,
  },
  {
    name: "delete",
    label: "Delete",
    description: "Review and confirm removing this record.",
    icon: deleteRecordIcon,
  },
];

function RecordToolbarAction({
  label,
  description,
  children,
  onClick,
  ...props
}: {
  label: string;
  description: string;
  children: React.ReactNode;
} & Pick<
  React.ComponentProps<typeof Button>,
  "appearance" | "color" | "disabled" | "onClick" | "ref"
>) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip
      open={open}
      onOpenChange={setOpen}
      className="tooltip-rich"
      title={
        <>
          <strong className="tooltip-rich-title">{label}</strong>
          <span className="tooltip-rich-description">{description}</span>
        </>
      }
    >
      <Button
        {...props}
        type="button"
        size="sm"
        shape="square"
        aria-label={label}
        onClick={(event) => {
          setOpen(false);
          onClick?.(event);
        }}
      >
        {children}
      </Button>
    </Tooltip>
  );
}

type RecordFields = Pick<
  ExampleRow,
  "name" | "city" | "units" | "cost" | "status"
>;
type RecordFormValues = Omit<RecordFields, "units" | "cost"> & {
  units: string;
  cost: string;
};
type RecordOperation =
  { type: "add" } | { type: "edit" | "delete"; rows: readonly ExampleRow[] };

type RecordEditorProps = { onCancel: () => void } & (
  | {
      row?: ExampleRow;
      count?: undefined;
      onSave: (fields: RecordFields) => void;
    }
  | {
      row?: undefined;
      count: number;
      onSave: (fields: Partial<RecordFields>) => void;
    }
);

function RecordEditor(props: RecordEditorProps) {
  const { row, count, onCancel } = props;
  const bulk = count !== undefined;
  const formId = useId();
  const nameInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    nameInput.current?.focus({ preventScroll: true });
  }, []);

  return (
    <Modal
      open
      centered
      closable={false}
      title={
        bulk ? "Edit selected records" : row ? "Edit record" : "Add record"
      }
      onCancel={onCancel}
      footer={
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <Button type="button" appearance="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            {row || bulk ? "Save changes" : "Save record"}
          </Button>
        </div>
      }
    >
      {bulk && (
        <p>
          Editing {count} selected records. Leave fields blank to keep their
          current values.
        </p>
      )}
      <Form<RecordFormValues>
        id={formId}
        layout="vertical"
        initialValues={{
          name: row?.name ?? "",
          city: row?.city ?? "",
          units: bulk ? "" : String(row?.units ?? 0),
          cost: bulk ? "" : String(row?.cost ?? 0),
          status: bulk ? "" : (row?.status ?? "active"),
        }}
        onFinish={(values) => {
          const name = values.name?.trim();
          const city = values.city?.trim();
          const units = values.units ? Number(values.units) : undefined;
          const cost = values.cost ? Number(values.cost) : undefined;
          if (props.count !== undefined) {
            const changes: Partial<RecordFields> = {};
            if (name) changes.name = name;
            if (city) changes.city = city;
            if (units !== undefined && Number.isFinite(units))
              changes.units = units;
            if (cost !== undefined && Number.isFinite(cost))
              changes.cost = cost;
            if (values.status) changes.status = values.status;
            if (Object.keys(changes).length) props.onSave(changes);
            else onCancel();
            return;
          }
          if (
            !name ||
            !city ||
            !values.status ||
            units === undefined ||
            cost === undefined ||
            !Number.isFinite(units) ||
            !Number.isFinite(cost)
          )
            return;
          props.onSave({ name, city, units, cost, status: values.status });
        }}
      >
        <Form.Item name="name" label="Name" required={!bulk}>
          <Input
            ref={nameInput}
            required={!bulk}
            maxLength={80}
            pattern={bulk ? undefined : ".*\\S.*"}
          />
        </Form.Item>
        <Form.Item name="city" label="City" required={!bulk}>
          <Input
            required={!bulk}
            maxLength={80}
            pattern={bulk ? undefined : ".*\\S.*"}
          />
        </Form.Item>
        <Form.Item name="units" label="Units" required={!bulk}>
          <Input type="number" required={!bulk} min={0} step={1} />
        </Form.Item>
        <Form.Item name="cost" label="Cost" required={!bulk}>
          <Input type="number" required={!bulk} min={0} step={0.01} />
        </Form.Item>
        <Form.Item name="status" label="Status" required={!bulk}>
          <select className="select select-outlined" required={!bulk}>
            {bulk && <option value="">Unchanged</option>}
            {statusOptions.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Form.Item>
      </Form>
    </Modal>
  );
}

const fixtureFilters: Record<string, ColumnSpec["filter"]> = {
  amount: {
    operators: ["eq", "range", "gt", "gte", "lt", "lte", "isNull", "isNotNull"],
  },
  enabled: { operators: ["eq"], presentation: "radio" },
  kind: {
    options: selectOptions(["alpha", "beta", "gamma"]),
    presentation: "radio",
  },
  updated: {
    operators: ["eq", "range", "gte", "lt", "isNull", "isNotNull"],
    presentation: "date-time-picker",
  },
};

export function LocalDataGrid() {
  const rows = fixture.rows;
  const columns = useMemo(
    () =>
      (fixture.columns as DataGridColumn<(typeof rows)[number]>[]).map(
        (column) => ({
          ...column,
          filter: fixtureFilters[column.id] ?? column.filter,
        }),
      ),
    [],
  );
  return (
    <DataGrid
      gridId="local"
      columns={columns}
      rows={rows}
      getRowId={getRowId}
      selectable
      showTotal
      defaultQuery={fixture.initial.query}
    />
  );
}

export function DenseDataGrid() {
  const grid = useRef<DataGridHandle>(null);
  const nextId = useRef(clientRows.length + 1);
  const deleteDescription = useId();
  const addRecord = useRef<HTMLButtonElement>(null);
  const deleteCancel = useRef<HTMLButtonElement>(null);
  const operationTrigger = useRef<HTMLButtonElement | null>(null);
  const [rows, setRows] = useState(clientRows);
  const [selection, setSelection] = useState<SelectionState>({ rowIds: [] });
  const [saved, save] = useState<ViewSnapshot>();
  const [openedId, setOpenedId] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [operation, setOperation] = useState<RecordOperation>();
  const opened = rows.find(({ id }) => id === openedId);
  const selectionIds = new Set(selection.rowIds);
  const selectedRows = rows.filter(({ id }) => selectionIds.has(id));
  const deleting = operation?.type === "delete" ? operation.rows : undefined;
  const bulkDelete = deleting !== undefined && deleting.length > 1;
  useEffect(() => {
    if (operation?.type === "delete") {
      deleteCancel.current?.focus({ preventScroll: true });
    }
    if (!operation && operationTrigger.current) {
      const trigger = operationTrigger.current;
      operationTrigger.current = null;
      (trigger.isConnected && !trigger.disabled
        ? trigger
        : addRecord.current
      )?.focus({
        preventScroll: true,
      });
    }
  }, [operation]);
  const columns = useMemo(
    () =>
      scaleColumns.slice(0, 7).map((column) =>
        column.id === "name"
          ? ({
              ...column,
              pin: "left" as const,
              renderCell: (_, row) => (
                <button type="button" onClick={() => setOpenedId(row.id)}>
                  {row.name}
                </button>
              ),
            } satisfies DataGridColumn<ExampleRow>)
          : column,
      ),
    [],
  );

  function finish(message: string) {
    setOpenedId(undefined);
    setNotice(message);
    setOperation(undefined);
  }

  function beginOperation(next: RecordOperation, trigger: Element | null) {
    operationTrigger.current =
      trigger instanceof HTMLButtonElement ? trigger : addRecord.current;
    setOperation(next);
  }

  function saveRecord(fields: RecordFields) {
    const updated = new Date().toISOString();
    const rank = nextId.current++;
    const row: ExampleRow = {
      ...fields,
      id: `row-${rank}`,
      region: null,
      created: updated.slice(0, 10),
      updated,
      enabled: true,
      verified: false,
      description: "",
      rank,
    };
    setRows((current) => [row, ...current]);
    finish(`Added ${row.name}.`);
  }

  function editRecords(
    targets: readonly ExampleRow[],
    fields: Partial<RecordFields>,
  ) {
    const ids = new Set(targets.map(({ id }) => id));
    const updated = new Date().toISOString();
    setRows((current) =>
      current.map((row) =>
        ids.has(row.id) ? { ...row, ...fields, updated } : row,
      ),
    );
    finish(
      targets.length === 1
        ? `Updated ${fields.name ?? targets[0].name}.`
        : `Updated ${targets.length} records.`,
    );
  }

  function deleteRecords(targets: readonly ExampleRow[]) {
    const ids = new Set(targets.map(({ id }) => id));
    setRows((current) => current.filter(({ id }) => !ids.has(id)));
    setSelection((current) => ({
      rowIds: current.rowIds.filter((id) => !ids.has(id)),
    }));
    finish(
      targets.length === 1
        ? `Deleted ${targets[0].name}.`
        : `Deleted ${targets.length} records.`,
    );
  }

  return (
    <>
      <header className="record-demo-heading">
        <h2>Compact table and saved view</h2>
        <div
          className="record-demo-actions"
          role="group"
          aria-label="Record actions"
        >
          <RecordToolbarAction
            ref={addRecord}
            label="Add record"
            description="Create a record in this table."
            onClick={(event) =>
              beginOperation({ type: "add" }, event.currentTarget)
            }
          >
            {addRecordIcon}
          </RecordToolbarAction>
          <RecordToolbarAction
            label="Edit selected records"
            description="Change fields on the selected records."
            appearance="outline"
            disabled={!selectedRows.length}
            onClick={(event) =>
              beginOperation(
                { type: "edit", rows: selectedRows },
                event.currentTarget,
              )
            }
          >
            {editRecordIcon}
          </RecordToolbarAction>
          <RecordToolbarAction
            label="Delete selected records"
            description="Review and confirm removing the selected records."
            color="error"
            appearance="outline"
            disabled={!selectedRows.length}
            onClick={(event) =>
              beginOperation(
                { type: "delete", rows: selectedRows },
                event.currentTarget,
              )
            }
          >
            {deleteRecordIcon}
          </RecordToolbarAction>
        </div>
      </header>
      <p className="record-demo-intro">
        Use the toolbar to add a record or act on the selection. Use row actions
        to open, edit, or delete one record. Open Grid settings to adjust the
        display and columns. Use Save view and Restore view to keep your layout.
      </p>
      <p role="status" style={{ minBlockSize: "1lh" }}>
        {opened ? (
          <>
            <strong>Opened {opened.id}</strong> {opened.name} in {opened.city}.
            Status {opened.status}.
          </>
        ) : (
          notice
        )}
      </p>
      <DataGrid
        gridId="dense"
        columns={columns}
        rows={rows}
        getRowId={getRowId}
        ref={grid}
        defaultView={{ density: "compact", fontSize: 12 }}
        selectable
        selection={selection}
        onSelectionChange={(next) => setSelection(next)}
        rowActions={recordActions}
        onRowAction={(row, id, action) => {
          if (action === "open") setOpenedId(id);
          if (action === "edit" || action === "delete")
            beginOperation(
              { type: action, rows: [row] },
              document.activeElement,
            );
        }}
        toolbar={
          <>
            <Button
              type="button"
              size="sm"
              appearance="outline"
              color="secondary"
              onClick={() => save(grid.current?.readView())}
            >
              Save view
            </Button>
            <Button
              type="button"
              size="sm"
              appearance="outline"
              color="secondary"
              disabled={!saved}
              onClick={() => {
                if (saved) grid.current?.restoreView(saved);
              }}
            >
              Restore view
            </Button>
          </>
        }
      />
      {deleting ? (
        <Modal
          open
          centered
          closable={false}
          title={bulkDelete ? "Delete selected records" : "Delete record"}
          aria-describedby={deleteDescription}
          onCancel={() => setOperation(undefined)}
          footer={
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <Button
                ref={deleteCancel}
                type="button"
                appearance="outline"
                onClick={() => setOperation(undefined)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                color="error"
                onClick={() => deleteRecords(deleting)}
              >
                {bulkDelete ? "Delete records" : "Delete record"}
              </Button>
            </div>
          }
        >
          <p id={deleteDescription}>
            {bulkDelete
              ? `Remove ${deleting.length} selected records from this table?`
              : `Remove ${deleting[0].name} (${deleting[0].id}) from this table?`}
          </p>
        </Modal>
      ) : operation?.type === "edit" && operation.rows.length > 1 ? (
        <RecordEditor
          count={operation.rows.length}
          onSave={(fields) => editRecords(operation.rows, fields)}
          onCancel={() => setOperation(undefined)}
        />
      ) : operation?.type === "edit" || operation?.type === "add" ? (
        <RecordEditor
          row={operation.type === "edit" ? operation.rows[0] : undefined}
          onSave={(fields) =>
            operation.type === "edit"
              ? editRecords(operation.rows, fields)
              : saveRecord(fields)
          }
          onCancel={() => setOperation(undefined)}
        />
      ) : null}
    </>
  );
}

export function ServerDataGrid() {
  const [query, setQuery] = useState(serverDefaults.query);
  const [request, setRequest] = useState<RequestToken>();
  const [result, setResult] = useState<DataResult<ExampleRow>>();
  const [failNext, setFailNext] = useState(false);
  const [unknownTotal, setUnknownTotal] = useState(true);
  const [retry, setRetry] = useState(0);
  const gateRef = useRef<ReturnType<typeof createRequestGate>>(undefined);
  const requests = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    gateRef.current = createRequestGate(`orders-${crypto.randomUUID()}`);
    return () => {
      gateRef.current?.destroy();
      for (const timer of requests.current) clearTimeout(timer);
      requests.current.clear();
    };
  }, []);

  useEffect(() => {
    const gate = gateRef.current!;
    const token = gate.begin(query);
    setRequest(token);
    const timer = setTimeout(
      () => {
        requests.current.delete(timer);
        mapServerSorting(query, serverColumns, serverColumnsAllowed);
        // The mock models the full result set. Stable input IDs break comparator ties.
        const model = createGridModel({
          columns: serverColumns,
          rows: serverRows,
          getRowId,
          state: { ...serverDefaults, query },
        }).snapshot();
        const result: DataResult<ExampleRow> = {
          request: token,
          revision: 0,
          rows: failNext ? [] : model.rows.map((row) => row.original),
          ...(unknownTotal
            ? { hasNextPage: model.hasNextPage }
            : { rowCount: model.rowCount ?? 0 }),
          error: failNext
            ? "The data source could not load these rows."
            : undefined,
          facets: { status: statusOptions },
        };
        // Submit even a late response to the receiving component to demonstrate its guard.
        setResult(result);
      },
      token.requestId % 2 ? 500 : 40,
    );
    requests.current.add(timer);
  }, [query, unknownTotal, retry]);

  function refresh(next: QueryState = query) {
    setQuery(next);
    setRetry((revision) => revision + 1);
  }

  return (
    <DataGrid
      gridId="server"
      columns={serverColumns}
      getRowId={getRowId}
      mode="server"
      data-delivery-id={result?.request.requestId}
      query={query}
      onQueryChange={setQuery}
      defaultQuery={serverDefaults.query}
      request={request}
      result={result}
      loading={!request}
      selectable
      showTotal
      onRefresh={() => refresh()}
      onRetry={() => {
        setFailNext(false);
        refresh();
      }}
      toolbar={
        <>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setFailNext(true);
              refresh();
            }}
          >
            Simulate error
          </button>
          <label>
            <input
              type="checkbox"
              checked={unknownTotal}
              onChange={(event) => setUnknownTotal(event.currentTarget.checked)}
            />{" "}
            Unknown total
          </label>
        </>
      }
    />
  );
}

export function LargeDataGrid() {
  const grid = useRef<DataGridHandle>(null);
  const [size, setSize] = useState(0);
  const rows = useMemo(() => makeRows(size), [size]);
  return (
    <>
      <div className="data-grid-toolbar">
        {[10_000, 100_000].map((count) => (
          <button
            type="button"
            className="btn btn-sm"
            key={count}
            onClick={() => setSize(count)}
          >
            {count.toLocaleString("en-US")} rows
          </button>
        ))}
        {size > 0 && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => grid.current?.scrollToRow(`row-${size / 2}`)}
          >
            Go to middle row
          </button>
        )}
      </div>
      {size > 0 && (
        <DataGrid
          ref={grid}
          key={size}
          gridId="large"
          columns={scaleColumns}
          rows={rows}
          getRowId={getRowId}
          pagination={false}
          selectable
          virtual={{ height: 440, overscan: 5 }}
        />
      )}
    </>
  );
}
