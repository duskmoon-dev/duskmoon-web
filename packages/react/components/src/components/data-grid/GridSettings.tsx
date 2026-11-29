import {
  sortDirections,
  type ColumnSpec,
  type Density,
  type GridAction,
  type ViewState,
} from "@duskmoon-dev/data-grid-core";
import React, { useEffect, useId, useRef, useState } from "react";
import { getSelectClasses } from "../../classes/select";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { Modal } from "../modal";
import { ColumnSettingsFields } from "./ColumnSettings";

const fontSizes = [12, 13, 14];
const selectClass = getSelectClasses({
  size: "sm",
  className: "select-outlined",
});

interface GridSettingsProps {
  columns: readonly ColumnSpec[];
  view: ViewState;
  onChange: (action: GridAction) => void;
  multiSort: boolean;
  onMultiSortChange: (enabled: boolean) => void;
}

export function GridSettings({
  columns,
  view,
  onChange,
  multiSort,
  onMultiSortChange,
}: GridSettingsProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const settingsButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const wasOpen = useRef(false);
  const id = useId();
  const displayTitle = `${id}-display`;
  const columnsTitle = `${id}-columns`;

  useEffect(() => {
    if (open) searchInput.current?.focus({ preventScroll: true });
    else if (wasOpen.current) {
      settingsButton.current?.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="data-grid-toolbar-settings">
      <Button
        ref={settingsButton}
        type="button"
        size="sm"
        shape="square"
        appearance="outline"
        className="data-grid-settings-trigger"
        aria-label="Grid settings"
        title="Grid settings"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(true)}
      >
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
          <path d="M9.5 3.5h5l.6 2.6 1.5.9 2.6-.8 2.5 4.3-2 1.8v1.5l2 1.8-2.5 4.3-2.6-.8-1.5.9-.6 2.5h-5l-.6-2.5-1.5-.9-2.6.8-2.5-4.3 2-1.8v-1.5l-2-1.8 2.5-4.3 2.6.8 1.5-.9z" />
          <circle cx="12" cy="13" r="3" />
        </svg>
      </Button>
      {open && (
        <Modal
          id={id}
          open
          centered
          closable={false}
          title="Grid settings"
          className="data-grid-settings-box"
          maskClassName="data-grid-settings-dialog"
          onCancel={close}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            event.stopPropagation();
            close();
          }}
          footer={
            <div className="data-grid-settings-actions">
              <Button
                type="button"
                appearance="outline"
                size="sm"
                onClick={() => {
                  onChange({ type: "reset", scope: "view" });
                  onMultiSortChange(false);
                }}
              >
                Reset view
              </Button>
              <Button type="button" size="sm" onClick={close}>
                Done
              </Button>
            </div>
          }
        >
          <section
            className="data-grid-settings-section"
            aria-labelledby={displayTitle}
          >
            <h3 id={displayTitle}>Display</h3>
            <div className="data-grid-settings-display">
              <label className="data-grid-field">
                <span>Density</span>
                <select
                  className={selectClass}
                  value={view.density}
                  onChange={(event) =>
                    onChange({
                      type: "density",
                      density: event.currentTarget.value as Density,
                    })
                  }
                >
                  <option value="compact">Compact</option>
                  <option value="default">Default</option>
                  <option value="comfortable">Comfortable</option>
                </select>
              </label>
              <label className="data-grid-field">
                <span>Font size</span>
                <select
                  className={selectClass}
                  value={view.fontSize}
                  onChange={(event) =>
                    onChange({
                      type: "fontSize",
                      fontSize: Number(event.currentTarget.value),
                    })
                  }
                >
                  {Array.from(new Set([...fontSizes, view.fontSize]))
                    .sort((a, b) => a - b)
                    .map((size) => (
                      <option key={size} value={size}>
                        {size} px
                      </option>
                    ))}
                </select>
              </label>
              {columns.filter((column) => sortDirections(column).length > 0)
                .length > 1 && (
                <Checkbox
                  size="sm"
                  className="data-grid-multi-sort"
                  checked={multiSort}
                  onChange={(event) =>
                    onMultiSortChange(event.currentTarget.checked)
                  }
                >
                  Multi-column sorting
                </Checkbox>
              )}
            </div>
          </section>
          <section
            className="data-grid-settings-section data-grid-settings-columns"
            aria-labelledby={columnsTitle}
          >
            <h3 id={columnsTitle}>Columns</h3>
            <div className="data-grid-columns">
              <ColumnSettingsFields
                inGrid
                columns={columns}
                view={view}
                onChange={onChange}
                search={search}
                onSearch={setSearch}
                searchInput={searchInput}
              />
            </div>
          </section>
        </Modal>
      )}
    </div>
  );
}
