import React, { useId, useRef, useState } from "react";
import type {
  ColumnSpec,
  GridAction,
  Pin,
  ViewState,
} from "@duskmoon-dev/data-grid-core";
import { getSelectClasses } from "../../classes/select";
import { cn } from "../../utils";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { Input } from "../input";
import { GridIconButton } from "./GridIconButton";

export type ColumnSettingsAction =
  | Extract<
      GridAction,
      { type: "visibility" | "width" | "move" | "moveTo" | "pin" }
    >
  | { type: "reset"; scope: "view" };

export interface ColumnSettingsProps {
  columns: readonly ColumnSpec[];
  view: ViewState;
  onChange: (action: ColumnSettingsAction) => void;
  className?: string;
}

const pins: readonly Pin[] = [null, "left", "right"];
const selectClass = getSelectClasses({
  size: "sm",
  className: "select-outlined",
});
const pinLabels: Record<Exclude<Pin, null>, string> = {
  left: "Left",
  right: "Right",
};

interface ColumnSettingsFieldsProps extends Pick<
  ColumnSettingsProps,
  "columns" | "view" | "onChange"
> {
  search: string;
  onSearch: (value: string) => void;
  searchInput?: React.Ref<HTMLInputElement>;
  autoFocus?: boolean;
  inGrid?: boolean;
}

export function ColumnSettingsFields({
  columns,
  view,
  onChange,
  search,
  onSearch,
  searchInput,
  autoFocus,
  inGrid = false,
}: ColumnSettingsFieldsProps) {
  const dragging = useRef<string>(undefined);
  const searchTerm = search.normalize("NFKC").toLowerCase();

  return (
    <>
      <Input
        ref={searchInput}
        autoFocus={autoFocus}
        size="sm"
        type="search"
        aria-label="Find columns"
        placeholder="Find columns"
        value={search}
        onChange={(event) => onSearch(event.currentTarget.value)}
      />
      {inGrid && (
        <div className="data-grid-column-setting-headings" aria-hidden="true">
          <span>Column</span>
          <span>Width (px)</span>
          <span>Pin</span>
          <span>Order</span>
        </div>
      )}
      {view.columns.map((column, index) => {
        const spec = columns.find(({ id }) => id === column.id);
        if (
          !spec ||
          !spec.label.normalize("NFKC").toLowerCase().includes(searchTerm)
        )
          return null;
        const allowedPins = spec.pinOptions ?? pins;
        const ids = view.columns;
        const canMoveTo = (next: number) =>
          ids[next] &&
          spec.movable !== false &&
          columns.find(({ id }) => id === ids[next].id)?.movable !== false;

        const dragHandle = spec.movable !== false && (
          <span
            draggable
            aria-hidden="true"
            title={`Drag to move ${spec.label}`}
            style={{ cursor: "grab" }}
            onDragStart={(event) => {
              dragging.current = column.id;
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", spec.label);
            }}
            onDragEnd={() => {
              dragging.current = undefined;
            }}
          >
            ↕
          </span>
        );
        const visibility = (
          <Checkbox
            size="sm"
            className="data-grid-column-setting-visibility"
            checked={!column.hidden}
            disabled={spec.hideable === false}
            onChange={(event) =>
              onChange({
                type: "visibility",
                columnId: column.id,
                hidden: !event.currentTarget.checked,
              })
            }
          >
            {spec.label}
          </Checkbox>
        );
        const moveButtons = (
          <>
            <GridIconButton
              className="btn btn-sm btn-square btn-ghost"
              disabled={!canMoveTo(index - 1)}
              label={`Move ${spec.label} earlier`}
              description="Move this column one position toward the start of the table."
              onClick={() =>
                onChange({ type: "move", columnId: column.id, offset: -1 })
              }
            >
              ↑
            </GridIconButton>
            <GridIconButton
              className="btn btn-sm btn-square btn-ghost"
              disabled={!canMoveTo(index + 1)}
              label={`Move ${spec.label} later`}
              description="Move this column one position toward the end of the table."
              onClick={() =>
                onChange({ type: "move", columnId: column.id, offset: 1 })
              }
            >
              ↓
            </GridIconButton>
          </>
        );
        const width = (
          <Input
            type="number"
            size="sm"
            min={spec.minWidth ?? 40}
            max={spec.maxWidth}
            disabled={spec.resizable === false}
            aria-label={`Width of ${spec.label}`}
            value={column.width}
            onChange={(event) => {
              const width = event.currentTarget.valueAsNumber;
              if (Number.isFinite(width))
                onChange({ type: "width", columnId: column.id, width });
            }}
          />
        );
        const pin = (
          <select
            className={selectClass}
            disabled={allowedPins.length === 1}
            value={column.pin ?? ""}
            aria-label={`Pin ${spec.label}`}
            onChange={(event) =>
              onChange({
                type: "pin",
                columnId: column.id,
                pin: (event.currentTarget.value || null) as Pin,
              })
            }
          >
            {allowedPins.map((pin) => (
              <option key={pin ?? ""} value={pin ?? ""}>
                {pin ? pinLabels[pin] : "Unpinned"}
              </option>
            ))}
          </select>
        );

        return (
          <div
            key={column.id}
            data-column-setting-id={column.id}
            className="data-grid-column-setting"
            onDragOver={(event) => {
              if (
                !dragging.current ||
                dragging.current === column.id ||
                spec.movable === false
              )
                return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
            }}
            onDrop={(event) => {
              if (!dragging.current) return;
              event.preventDefault();
              onChange({
                type: "moveTo",
                columnId: dragging.current,
                targetId: column.id,
              });
              dragging.current = undefined;
            }}
          >
            {inGrid ? (
              <>
                <div className="data-grid-column-setting-name">
                  {dragHandle}
                  {visibility}
                </div>
                <label className="data-grid-column-setting-width">
                  <span>Width (px)</span>
                  {width}
                </label>
                <label className="data-grid-column-setting-pin">
                  <span>Pin</span>
                  {pin}
                </label>
                <div
                  className="data-grid-column-setting-move"
                  role="group"
                  aria-label={`Move ${spec.label}`}
                >
                  {moveButtons}
                </div>
              </>
            ) : (
              <>
                {dragHandle}
                {visibility}
                {moveButtons}
                {width}
                {pin}
              </>
            )}
          </div>
        );
      })}
    </>
  );
}

export function ColumnSettings({
  columns,
  view,
  onChange,
  className,
}: ColumnSettingsProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div className={cn("data-grid-column-settings", className)}>
      <Button
        ref={trigger}
        type="button"
        color="secondary"
        appearance="outline"
        size="sm"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(!open)}
        leftIcon={
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M9 5v14m6-14v14" />
          </svg>
        }
      >
        Columns
      </Button>
      {open && (
        <section
          id={panelId}
          className="data-grid-columns"
          role="dialog"
          aria-label="Column settings"
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            close();
          }}
        >
          <ColumnSettingsFields
            columns={columns}
            view={view}
            onChange={onChange}
            search={search}
            onSearch={setSearch}
            autoFocus
          />
          <div className="data-grid-column-settings-actions">
            <Button
              type="button"
              size="sm"
              onClick={() => onChange({ type: "reset", scope: "view" })}
            >
              Reset columns
            </Button>
            <Button type="button" size="sm" appearance="text" onClick={close}>
              Close
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
