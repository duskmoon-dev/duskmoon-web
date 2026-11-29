import type {
  ColumnSpec,
  FilterOption,
  GridAction,
  QueryState,
} from "@duskmoon-dev/data-grid-core";
import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Button } from "../button";
import { Popover } from "../popover";
import { filterDescription } from "./FilterBar";

interface QueryDetailsProps {
  columns: readonly ColumnSpec[];
  query: QueryState;
  facets?: Readonly<Record<string, readonly FilterOption[]>>;
  visibleColumnIds: ReadonlySet<string>;
  canReset: boolean;
  onChange: (action: GridAction) => void;
}

export function QueryDetails({
  columns,
  query,
  facets,
  visibleColumnIds,
  canReset,
  onChange,
}: QueryDetailsProps) {
  const [mode, setMode] = useState<"preview" | "pinned" | null>(null);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hasFilters = Boolean(query.keyword || query.filters.length);

  useLayoutEffect(() => {
    if (mode === "pinned") panel.current?.focus({ preventScroll: true });
  }, [mode]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function close() {
    clearTimeout(timer.current);
    setMode(null);
  }

  function closeAndRestoreFocus() {
    close();
    trigger.current?.focus({ preventScroll: true });
  }

  function change(action: GridAction) {
    panel.current?.focus({ preventScroll: true });
    onChange(action);
  }

  return (
    <Popover
      id={id}
      className="data-grid-query-popover"
      trigger="manual"
      placement="bottom"
      arrow={false}
      open={mode !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
      destroyTooltipOnHide
      onPointerEnter={() => clearTimeout(timer.current)}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse" || mode !== "preview") return;
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          if (!panel.current?.contains(document.activeElement)) close();
        }, 150);
      }}
      onBlurCapture={(event) => {
        if (
          mode !== null &&
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          close();
        }
      }}
      onKeyDownCapture={(event) => {
        if (event.key !== "Escape" || mode === null) return;
        event.preventDefault();
        event.stopPropagation();
        closeAndRestoreFocus();
      }}
      content={
        <section
          ref={panel}
          tabIndex={-1}
          role="dialog"
          aria-label="Query details"
          className="data-grid-query-details"
        >
          <strong className="popover-title">Query details</strong>
          {!hasFilters && !query.sorting.length && (
            <p>No search, filters or sorting applied.</p>
          )}
          {query.keyword && (
            <section className="data-grid-query-section" aria-label="Search">
              <strong className="data-grid-query-label">Search</strong>
              <Button
                type="button"
                size="sm"
                appearance="tonal"
                aria-label={`Clear search “${query.keyword}”`}
                onClick={() => change({ type: "keyword", keyword: "" })}
              >
                “{query.keyword}” ×
              </Button>
            </section>
          )}
          {query.filters.length > 0 && (
            <section className="data-grid-query-section" aria-label="Filters">
              <strong className="data-grid-query-label">Filters</strong>
              <div className="data-grid-chips">
                {query.filters.map((rule) => {
                  const { columnId, operator } = rule;
                  const description = filterDescription(
                    rule,
                    columns.find((column) => column.id === columnId),
                    facets?.[columnId],
                  );
                  return (
                    <Button
                      key={`${columnId}-${operator}`}
                      type="button"
                      size="sm"
                      appearance="tonal"
                      aria-label={`Remove filter ${description}`}
                      onClick={() =>
                        change({ type: "removeFilter", columnId, operator })
                      }
                    >
                      {description} ×
                    </Button>
                  );
                })}
              </div>
            </section>
          )}
          {query.sorting.length > 0 && (
            <section className="data-grid-query-section" aria-label="Sort">
              <strong className="data-grid-query-label">Sort</strong>
              <ol className="data-grid-query-sort">
                {query.sorting.map(({ columnId, direction }, index) => {
                  const label =
                    columns.find((column) => column.id === columnId)?.label ??
                    columnId;
                  const description = `${label} ${direction === "asc" ? "ascending" : "descending"}${visibleColumnIds.has(columnId) ? "" : " (hidden)"}`;
                  const descriptionId = `${id}-sort-${index}`;
                  return (
                    <li key={columnId}>
                      <Button
                        type="button"
                        size="sm"
                        appearance="tonal"
                        aria-label={`Remove sort ${label}`}
                        aria-describedby={descriptionId}
                        onClick={() => change({ type: "removeSort", columnId })}
                      >
                        <span id={descriptionId}>{description}</span> ×
                      </Button>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
          {(hasFilters || canReset) && (
            <div className="data-grid-query-actions">
              {hasFilters && (
                <Button
                  type="button"
                  size="sm"
                  appearance="text"
                  onClick={() => change({ type: "clearFilters" })}
                >
                  Clear filters
                </Button>
              )}
              {canReset && (
                <Button
                  type="button"
                  size="sm"
                  appearance="text"
                  onClick={() => change({ type: "reset", scope: "query" })}
                >
                  Reset query
                </Button>
              )}
            </div>
          )}
        </section>
      }
    >
      <Button
        ref={trigger}
        type="button"
        size="sm"
        shape="square"
        color="secondary"
        appearance={hasFilters || query.sorting.length > 0 ? "tonal" : "outline"}
        className="data-grid-query-trigger"
        aria-label="Query details"
        aria-haspopup="dialog"
        aria-expanded={mode !== null}
        aria-controls={mode === null ? undefined : `${id}-popover`}
        popoverTarget={`${id}-popover`}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse" && mode === null)
            setMode("preview");
        }}
        onClick={(event) => {
          event.preventDefault();
          clearTimeout(timer.current);
          if (mode === "pinned") closeAndRestoreFocus();
          else setMode("pinned");
        }}
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5m0-8h.01" />
        </svg>
      </Button>
    </Popover>
  );
}
