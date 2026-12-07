import { GridIconButton } from "./GridIconButton";
import {
  filterOperators,
  validateFilterRule,
  type ColumnSpec,
  type FilterOperator,
  type FilterOption,
  type FilterRule,
} from "@duskmoon-dev/data-grid-core";
import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
} from "react";
import { getSelectClasses } from "../../classes/select";
import { Button } from "../button";
import { Input } from "../input";
import { Popover } from "../popover";
import {
  controlType,
  emptyFilterValue,
  filterChoices,
  FilterValueFields,
  operatorLabel,
  readFilterRule,
  type FilterValueDraft,
} from "./FilterBar";
import { Search, type DataGridSearchProps } from "./Search";

interface AdvancedSearchProps {
  columns: readonly ColumnSpec[];
  facets?: Readonly<Record<string, readonly FilterOption[]>>;
  filters: readonly FilterRule[];
  keyword?: string;
  search?: Pick<
    DataGridSearchProps,
    "mode" | "delay" | "label" | "placeholder"
  >;
  onKeyword: (keyword: string) => void;
  onSearch: (filters: FilterRule[], keyword: string) => void;
}

interface Condition {
  key: number;
  columnId: string;
  operator?: FilterOperator;
  value: FilterValueDraft;
  applied?: FilterRule;
  edited?: boolean;
  implicit?: boolean;
  focusOnMount?: boolean;
}

const selectClass = getSelectClasses({
  size: "sm",
  className: "select-outlined",
});

function draftValue(column: ColumnSpec, rule: FilterRule): FilterValueDraft {
  switch (rule.operator) {
    case "contains":
      return { ...emptyFilterValue, first: rule.value };
    case "gt":
    case "gte":
    case "lt":
    case "lte":
      return { ...emptyFilterValue, first: String(rule.value) };
    case "eq":
      return {
        ...emptyFilterValue,
        first: ["boolean", "enum"].includes(controlType(column))
          ? JSON.stringify(rule.value)
          : String(rule.value ?? ""),
      };
    case "in":
      return {
        ...emptyFilterValue,
        selected: rule.value.map((value) => JSON.stringify(value)),
      };
    case "range":
      return {
        ...emptyFilterValue,
        first: String(rule.value[0] ?? ""),
        last: String(rule.value[1] ?? ""),
      };
    default:
      return emptyFilterValue;
  }
}

function initialConditions(
  columns: readonly ColumnSpec[],
  filters: readonly FilterRule[],
) {
  const conditions: Condition[] = [];
  for (const applied of filters) {
    const column = columns.find(({ id }) => id === applied.columnId);
    if (!column || !filterOperators(column).includes(applied.operator))
      continue;
    conditions.push({
      key: conditions.length,
      columnId: column.id,
      operator: applied.operator,
      value: draftValue(column, applied),
      applied,
    });
  }
  for (const column of columns) {
    if (!conditions.some(({ columnId }) => columnId === column.id)) {
      conditions.push({
        key: conditions.length,
        columnId: column.id,
        value: emptyFilterValue,
      });
    }
  }
  return conditions;
}

function conditionChoices(
  column: ColumnSpec,
  facets: AdvancedSearchProps["facets"],
  applied?: FilterRule,
) {
  const choices = filterChoices(
    column,
    column.filter?.source === "server"
      ? (facets?.[column.id] ?? [])
      : undefined,
  );
  const selected =
    applied?.operator === "in"
      ? applied.value
      : applied?.operator === "eq"
        ? [applied.value]
        : [];
  return [
    ...choices,
    ...Array.from(new Set(selected))
      .filter(
        (value) => !choices.some((option) => Object.is(option.value, value)),
      )
      .map((value) => ({
        value,
        label:
          column.filter?.options?.find((option) =>
            Object.is(option.value, value),
          )?.label ??
          (value === null ? "Empty" : value === "" ? "“”" : String(value)),
      })),
  ];
}

function defaultOperator(
  column: ColumnSpec,
  operators: readonly FilterOperator[],
) {
  const type = column.valueType;
  const preferred =
    type === "text"
      ? "contains"
      : ["number", "date", "timestamp"].includes(type)
        ? "range"
        : "eq";
  return operators.includes(preferred)
    ? preferred
    : operators.find(
        (operator) => operator !== "isNull" && operator !== "isNotNull",
      );
}

function hasDirectValue(
  column: ColumnSpec,
  operator: FilterOperator | undefined,
  applied?: FilterRule,
) {
  if (operator === "range" || operator === "in") return true;
  if (
    operator === "gt" ||
    operator === "gte" ||
    operator === "lt" ||
    operator === "lte"
  )
    return true;
  if (operator !== "eq") return false;
  const type = controlType(column);
  if (type === "boolean" || type === "enum") return true;
  // A nullable applied value needs a toggle when the input cannot display it.
  return (
    type !== "text" && !(applied?.operator === "eq" && applied.value === null)
  );
}

function AdvancedSearchForm({
  columns,
  facets,
  filters,
  keyword,
  onSearch,
  onCancel,
  formRef,
}: Omit<AdvancedSearchProps, "onKeyword" | "search"> & {
  onCancel: () => void;
  formRef: Ref<HTMLFormElement>;
}) {
  const [conditions, setConditions] = useState(() =>
    initialConditions(columns, filters),
  );
  const [draftFacets] = useState(facets);
  const [draftKeyword, setDraftKeyword] = useState(keyword);
  const [error, setError] = useState<string>();
  const nextKey = useRef(conditions.length);

  function updateCondition(key: number, update: Partial<Condition>) {
    setConditions((previous) =>
      previous.map((condition) =>
        condition.key === key ? { ...condition, ...update } : condition,
      ),
    );
    setError(undefined);
  }

  function submit() {
    try {
      const rules: FilterRule[] = [];
      for (const { columnId, operator, value, applied, edited } of conditions) {
        if (!operator) continue;
        const column = columns.find(({ id }) => id === columnId);
        if (!column) continue;
        const rule =
          applied && !edited
            ? applied
            : readFilterRule(
                column,
                operator,
                value,
                conditionChoices(column, draftFacets, applied),
              );
        if (!rule) throw new Error(`Enter a value for ${column.label}.`);
        validateFilterRule(rule, column);
        rules.push(rule);
      }
      onSearch(rules, draftKeyword ?? "");
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <form
      ref={formRef}
      tabIndex={-1}
      className="data-grid-advanced-search"
      role="dialog"
      aria-label="Advanced search"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <strong className="popover-title">Advanced search</strong>
      <div className="data-grid-advanced-search-fields">
        {draftKeyword !== undefined && (
          <label className="data-grid-advanced-search-keyword">
            <span>Keywords</span>
            <Input
              type="search"
              size="sm"
              value={draftKeyword}
              onChange={(event) => setDraftKeyword(event.currentTarget.value)}
            />
          </label>
        )}
        {columns.map((column) => {
          const operators = filterOperators(column);
          const lines = conditions.filter(
            ({ columnId }) => columnId === column.id,
          );
          return (
            <div
              key={column.id}
              className="data-grid-advanced-search-field"
              role="group"
              aria-label={column.label}
            >
              <span className="data-grid-advanced-search-label">
                {column.label}
              </span>
              <div className="data-grid-advanced-search-field-controls">
                {lines.map(
                  (
                    { key, operator, value, applied, implicit, focusOnMount },
                    index,
                  ) => {
                    const conditionLabel = `${column.label} condition${index > 0 ? ` ${index + 1}` : ""}`;
                    const taken = new Set(
                      lines
                        .filter((line) => line.key !== key)
                        .map((line) => line.operator),
                    );
                    const valueOperator =
                      operator ??
                      defaultOperator(
                        column,
                        operators.filter((candidate) => !taken.has(candidate)),
                      );
                    const directValue =
                      operators.length === 1 &&
                      hasDirectValue(column, operators[0], applied);
                    const inactiveLabel =
                      !operator && operators.length > 1 && valueOperator
                        ? operatorLabel[valueOperator]
                        : "Any";
                    return (
                      <div
                        key={key}
                        className="data-grid-advanced-search-condition"
                      >
                        {!directValue && (
                          <select
                            className={selectClass}
                            aria-label={conditionLabel}
                            autoFocus={focusOnMount}
                            value={operator ?? ""}
                            onChange={(event) =>
                              updateCondition(key, {
                                operator: (event.currentTarget.value ||
                                  undefined) as FilterOperator | undefined,
                                value: emptyFilterValue,
                                applied: undefined,
                                edited: true,
                                implicit: false,
                              })
                            }
                          >
                            <option value="">{inactiveLabel}</option>
                            {operators.map((candidate) => (
                              <option
                                key={candidate}
                                value={candidate}
                                disabled={
                                  candidate !== operator && taken.has(candidate)
                                }
                              >
                                {operatorLabel[candidate]}
                              </option>
                            ))}
                          </select>
                        )}
                        {valueOperator && (
                          <FilterValueFields
                            column={column}
                            label={index === 0 ? column.label : conditionLabel}
                            operator={valueOperator}
                            choices={conditionChoices(
                              column,
                              draftFacets,
                              applied,
                            )}
                            draft={value}
                            onChange={(value, clear) => {
                              if (clear) {
                                updateCondition(key, {
                                  value,
                                  operator: undefined,
                                  applied: undefined,
                                  edited: true,
                                  implicit: false,
                                });
                                return;
                              }
                              const automatic =
                                directValue || !operator || implicit;
                              const hasValue =
                                valueOperator === "in"
                                  ? value.selected.length > 0
                                  : Boolean(value.first || value.last);
                              updateCondition(key, {
                                value,
                                edited: true,
                                implicit: automatic,
                                operator: automatic
                                  ? hasValue
                                    ? valueOperator
                                    : undefined
                                  : operator,
                              });
                            }}
                          />
                        )}
                      </div>
                    );
                  },
                )}
                {lines.length < operators.length &&
                  lines.every(({ operator }) => operator) && (
                    <Button
                      type="button"
                      size="xs"
                      shape="square"
                      appearance="text"
                      className="data-grid-advanced-search-add-condition"
                      aria-label={`Add ${column.label} condition`}
                      onClick={() => {
                        const key = nextKey.current++;
                        setConditions((previous) => [
                          ...previous,
                          {
                            key,
                            columnId: column.id,
                            value: emptyFilterValue,
                            focusOnMount: true,
                          },
                        ]);
                      }}
                    >
                      <span aria-hidden="true">+</span>
                    </Button>
                  )}
              </div>
            </div>
          );
        })}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="data-grid-advanced-search-actions">
        <Button type="button" size="sm" appearance="text" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm">
          Search
        </Button>
      </div>
    </form>
  );
}

export function AdvancedSearch({
  columns,
  facets,
  filters,
  keyword,
  search,
  onKeyword,
  onSearch,
}: AdvancedSearchProps) {
  const [open, setOpen] = useState(false);
  const [quickDraft, setQuickDraft] = useState(keyword ?? "");
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const available = columns.filter(
    (column) => filterOperators(column).length > 0,
  );

  useLayoutEffect(() => {
    if (!open || !form.current) return;
    const first =
      form.current.querySelector<HTMLElement>(
        ".data-grid-advanced-search-keyword input, .data-grid-filter-value input:checked",
      ) ??
      form.current.querySelector<HTMLElement>(
        ".data-grid-filter-value input:not([type=hidden]), .data-grid-filter-value select",
      );
    (first ?? form.current).focus({ preventScroll: true });
  }, [open]);

  useEffect(() => setQuickDraft(keyword ?? ""), [keyword]);

  function close(restoreFocus: boolean) {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus({ preventScroll: true });
  }

  function cancel(restoreFocus = true) {
    setQuickDraft(keyword ?? "");
    close(restoreFocus);
  }

  const quickSearch = keyword !== undefined && (
    <Search
      {...search}
      value={keyword}
      draft={quickDraft}
      onDraftChange={setQuickDraft}
      onSubmit={onKeyword}
      suspended={open}
    />
  );

  if (!available.length) return quickSearch;

  return (
    <Popover
      id={id}
      className="data-grid-advanced-search-popover"
      trigger="manual"
      placement="bottom"
      arrow={false}
      open={open}
      onOpenChange={(open) => {
        if (!open) cancel(false);
      }}
      destroyTooltipOnHide
      onKeyDown={(event) => {
        if (!open || event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        cancel();
      }}
      content={
        <AdvancedSearchForm
          columns={available}
          facets={facets}
          filters={filters}
          keyword={keyword === undefined ? undefined : quickDraft}
          formRef={form}
          onCancel={() => cancel()}
          onSearch={(rules, nextKeyword) => {
            onSearch(rules, nextKeyword);
            setQuickDraft(nextKeyword);
            close(true);
          }}
        />
      }
    >
      <div
        className={
          quickSearch
            ? "data-grid-search-box"
            : "data-grid-search-box data-grid-search-box-standalone"
        }
      >
        {quickSearch}
        <GridIconButton
          ref={trigger}
          className="btn btn-sm btn-square data-grid-advanced-search-trigger"
          label="Advanced search"
          description="Search by keyword or combine column filters."
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls={open ? `${id}-popover` : undefined}
          popoverTarget={`${id}-popover`}
          onClick={(event) => {
            event.preventDefault();
            if (open) {
              cancel();
              return;
            }
            const button = event.currentTarget;
            const bounds = button.getBoundingClientRect();
            if (
              bounds.top < 0 ||
              bounds.bottom > button.ownerDocument.documentElement.clientHeight
            ) {
              button.scrollIntoView?.({
                block: "nearest",
                inline: "nearest",
                behavior: "instant",
              });
            }
            setOpen(true);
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
            strokeLinejoin="round"
          >
            <path d="M3 6h9m5 0h4M3 12h2m5 0h11M3 18h10m5 0h3M14 3v6M7 9v6m8 0v6" />
          </svg>
        </GridIconButton>
      </div>
    </Popover>
  );
}
