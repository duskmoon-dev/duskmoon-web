import React, { useId, useState } from "react";
import {
  filterOperators,
  type ColumnSpec,
  type FilterOperator,
  type FilterOption,
  type FilterRule,
  type QueryState,
  type Scalar,
} from "@duskmoon-dev/data-grid-core";
import { getSelectClasses } from "../../classes/select";
import { Button } from "../button";
import { Input } from "../input";
import { Radio } from "../radio";
import {
  pickerTimestamp,
  TimestampFilterFields,
} from "./TimestampFilterFields";

const selectClass = getSelectClasses({
  size: "sm",
  className: "select-outlined",
});

export const operatorLabel: Record<FilterOperator, string> = {
  contains: "Contains",
  eq: "Equals",
  gt: "Greater than",
  gte: "At least",
  lt: "Less than",
  lte: "At most",
  in: "Is one of",
  range: "In range",
  isNull: "Is empty",
  isNotNull: "Is present",
};

export function controlType(column: ColumnSpec) {
  return column.filter?.control ?? column.valueType;
}

function inputType(column: ColumnSpec) {
  const type = controlType(column);
  return type === "number" || type === "date" ? type : "text";
}

function parseValue(value: string, type: ColumnSpec["valueType"]): Scalar {
  return type === "number" ? (value === "" ? null : Number(value)) : value;
}

export interface FilterValueDraft {
  first: string;
  last: string;
  selected: readonly string[];
}

export const emptyFilterValue: FilterValueDraft = {
  first: "",
  last: "",
  selected: [],
};

const booleanOptions: readonly FilterOption[] = [
  { value: true, label: "True" },
  { value: false, label: "False" },
];

export function filterChoices(
  column: ColumnSpec,
  options?: readonly FilterOption[],
) {
  return controlType(column) === "boolean"
    ? booleanOptions
    : (options ?? column.filter?.options ?? []);
}

export function readFilterRule(
  column: ColumnSpec,
  operator: FilterOperator,
  { first, last, selected }: FilterValueDraft,
  choices: readonly FilterOption[],
): FilterRule | undefined {
  const columnId = column.id;
  const type = controlType(column);
  switch (operator) {
    case "contains":
      return { columnId, operator, value: first };
    case "eq": {
      if (type === "enum" || type === "boolean") {
        const option = choices.find(
          (choice) => JSON.stringify(choice.value) === first,
        );
        return option && { columnId, operator, value: option.value };
      }
      if (type === "number" && first === "") return;
      return { columnId, operator, value: parseValue(first, type) };
    }
    case "gt":
    case "gte":
    case "lt":
    case "lte":
      if (!first) return;
      return {
        columnId,
        operator,
        value: column.valueType === "number" ? Number(first) : first,
      };
    case "in": {
      const value = choices
        .filter((option) => selected.includes(JSON.stringify(option.value)))
        .map((option) => option.value);
      return value.length ? { columnId, operator, value } : undefined;
    }
    case "range": {
      if (first === "" && last === "") return;
      const parse = (value: string) =>
        value === "" ? null : type === "number" ? Number(value) : value;
      return { columnId, operator, value: [parse(first), parse(last)] };
    }
    case "isNull":
    case "isNotNull":
      return { columnId, operator };
  }
}

interface FilterValueFieldsProps {
  column: ColumnSpec;
  operator: FilterOperator;
  choices: readonly FilterOption[];
  draft: FilterValueDraft;
  onChange: (draft: FilterValueDraft, clear?: boolean) => void;
  label?: string;
}

export function FilterValueFields({
  column,
  operator,
  choices,
  draft,
  onChange,
  label = column.label,
}: FilterValueFieldsProps) {
  const name = useId();
  const { first, last, selected } = draft;
  const type = controlType(column);
  const discrete = type === "enum" || type === "boolean";
  const emptyCheck = operator === "isNull" || operator === "isNotNull";
  if (
    discrete &&
    operator === "eq" &&
    column.filter?.presentation === "radio"
  ) {
    return (
      <div className="data-grid-filter-value data-grid-radio-filter">
        <div role="radiogroup" aria-label={`${label} value`}>
          {(type === "boolean" ? booleanOptions : choices).map((option) => {
            const value = JSON.stringify(option.value);
            return (
              <Radio
                key={value}
                name={name}
                size="sm"
                value={value}
                checked={first === value}
                onChange={() => onChange({ ...draft, first: value })}
              >
                {option.label}
                {option.count === undefined ? "" : ` (${option.count})`}
              </Radio>
            );
          })}
        </div>
        <Button
          type="button"
          size="xs"
          appearance="text"
          aria-label={`Clear ${label} value`}
          aria-disabled={!first}
          onClick={() => {
            if (first) onChange(emptyFilterValue, true);
          }}
        >
          Clear
        </Button>
      </div>
    );
  }
  if (
    column.valueType === "timestamp" &&
    type === "timestamp" &&
    column.filter?.presentation === "date-time-picker" &&
    !emptyCheck &&
    (!first || pickerTimestamp(first)) &&
    (!last || pickerTimestamp(last))
  ) {
    return (
      <TimestampFilterFields
        label={label}
        range={operator === "range"}
        first={first}
        last={last}
        onChange={(first, last) =>
          onChange({ ...draft, first, last }, !first && !last)
        }
      />
    );
  }
  return (
    <>
      {!emptyCheck && (
        <label className="data-grid-filter-value">
          <span>{operator === "range" ? "From" : "Value"}</span>
          {operator === "in" || (operator === "eq" && discrete) ? (
            <select
              className={selectClass}
              aria-label={`${label} value`}
              multiple={operator === "in"}
              value={operator === "in" ? selected : first}
              onChange={(event) =>
                onChange({
                  ...draft,
                  first: event.currentTarget.value,
                  selected: Array.from(
                    event.currentTarget.selectedOptions,
                    (option) => option.value,
                  ),
                })
              }
            >
              {operator !== "in" && <option value="">Choose a value</option>}
              {choices.map((option) => (
                <option
                  key={JSON.stringify(option.value)}
                  value={JSON.stringify(option.value)}
                >
                  {option.label}
                  {option.count === undefined ? "" : ` (${option.count})`}
                </option>
              ))}
            </select>
          ) : (
            <Input
              aria-label={
                operator === "range" ? `${label} from` : `${label} value`
              }
              placeholder={
                type === "timestamp"
                  ? "2026-11-29T12:00:00Z"
                  : operator === "range"
                    ? "From"
                    : undefined
              }
              type={inputType(column)}
              size="sm"
              step={type === "number" ? "any" : undefined}
              value={first}
              onChange={(event) =>
                onChange({ ...draft, first: event.currentTarget.value })
              }
            />
          )}
        </label>
      )}
      {operator === "range" && (
        <label className="data-grid-filter-value">
          <span>To</span>
          <Input
            aria-label={`${label} to`}
            placeholder={type === "timestamp" ? "2026-11-29T12:00:00Z" : "To"}
            type={inputType(column)}
            size="sm"
            step={type === "number" ? "any" : undefined}
            value={last}
            onChange={(event) =>
              onChange({ ...draft, last: event.currentTarget.value })
            }
          />
        </label>
      )}
    </>
  );
}

interface FilterEditorProps {
  column: ColumnSpec;
  operator: FilterOperator;
  options?: readonly FilterOption[];
  onAdd: (rule: FilterRule) => void;
}

function FilterEditor({ column, operator, options, onAdd }: FilterEditorProps) {
  const [draft, setDraft] = useState(emptyFilterValue);
  const [invalid, setInvalid] = useState<string>();
  const choices = filterChoices(column, options);

  return (
    <form
      className="data-grid-filter-editor"
      onSubmit={(event) => {
        event.preventDefault();
        try {
          const rule = readFilterRule(column, operator, draft, choices);
          if (rule) onAdd(rule);
          setInvalid(undefined);
        } catch (error) {
          setInvalid(error instanceof Error ? error.message : String(error));
        }
      }}
    >
      <FilterValueFields
        column={column}
        operator={operator}
        choices={choices}
        draft={draft}
        onChange={setDraft}
      />
      <Button type="submit" size="sm">
        Apply filter
      </Button>
      {invalid && <span role="alert">{invalid}</span>}
    </form>
  );
}

export interface FilterBarProps {
  columns: readonly ColumnSpec[];
  facets?: Readonly<Record<string, readonly FilterOption[]>>;
  onAdd: (rule: FilterRule) => void;
}

export function FilterBar({ columns, facets, onAdd }: FilterBarProps) {
  const available = columns.filter(
    (column) => filterOperators(column).length > 0,
  );
  const [columnId, setColumnId] = useState("");
  const [operatorPreference, setOperator] = useState<FilterOperator>();
  const column = available.find((entry) => entry.id === columnId);
  const operators = column ? filterOperators(column) : [];
  const operator =
    operatorPreference && operators.includes(operatorPreference)
      ? operatorPreference
      : operators[0];

  if (!available.length) return null;

  return (
    <div
      className="filter-group data-grid-filter"
      role="group"
      aria-label="Filters"
    >
      <label className="data-grid-filter-field">
        <span>Field</span>
        <select
          className={selectClass}
          aria-label="Filter field"
          value={column?.id ?? ""}
          onChange={(event) => {
            setColumnId(event.currentTarget.value);
            setOperator(undefined);
          }}
        >
          <option value="">Filter by…</option>
          {available.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.label}
            </option>
          ))}
        </select>
      </label>
      {column && operator && (
        <>
          <label className="data-grid-filter-field">
            <span>Condition</span>
            <select
              className={selectClass}
              aria-label="Filter operator"
              value={operator}
              onChange={(event) =>
                setOperator(event.currentTarget.value as FilterOperator)
              }
            >
              {operators.map((name) => (
                <option key={name} value={name}>
                  {operatorLabel[name]}
                </option>
              ))}
            </select>
          </label>
          <FilterEditor
            key={`${column.id}-${operator}`}
            column={column}
            operator={operator}
            options={
              column.filter?.source === "server"
                ? (facets?.[column.id] ?? [])
                : undefined
            }
            onAdd={onAdd}
          />
        </>
      )}
    </div>
  );
}

export function filterDescription(
  rule: FilterRule,
  column?: ColumnSpec,
  options?: readonly FilterOption[],
) {
  const format = (value: Scalar) =>
    options?.find((choice) => Object.is(choice.value, value))?.label ??
    column?.filter?.options?.find((choice) => Object.is(choice.value, value))
      ?.label ??
    (value === "" ? "“”" : String(value));
  const condition = !("value" in rule)
    ? ""
    : rule.operator === "range"
      ? ` ${rule.value.map((value) => (value === null ? "Any" : format(value))).join(" – ")}`
      : rule.operator === "in"
        ? ` ${rule.value.map(format).join(", ")}`
        : ` ${format(rule.value)}`;
  return `${column?.label ?? rule.columnId} ${operatorLabel[rule.operator]}${condition}`;
}

export interface FilterChipsProps {
  query: Pick<QueryState, "keyword" | "filters">;
  columns: readonly ColumnSpec[];
  facets?: Readonly<Record<string, readonly FilterOption[]>>;
  onRemove: (rule: FilterRule) => void;
  onClearKeyword?: () => void;
  onClearAll?: () => void;
  onReset?: () => void;
}

export function FilterChips({
  query,
  columns,
  facets,
  onRemove,
  onClearKeyword,
  onClearAll,
  onReset,
}: FilterChipsProps) {
  const active = Boolean(query.keyword || query.filters.length);
  if (!active && !onReset) return null;
  return (
    <div className="data-grid-chips" aria-label="Active filters">
      {query.keyword && onClearKeyword && (
        <Button
          type="button"
          appearance="tonal"
          size="sm"
          onClick={onClearKeyword}
        >
          Clear search “{query.keyword}”
        </Button>
      )}
      {query.filters.map((rule) => {
        const description = filterDescription(
          rule,
          columns.find((column) => column.id === rule.columnId),
          facets?.[rule.columnId],
        );
        return (
          <Button
            type="button"
            key={`${rule.columnId}-${rule.operator}`}
            size="sm"
            appearance="tonal"
            aria-label={`Remove filter ${description}`}
            onClick={() => onRemove(rule)}
          >
            {description} ×
          </Button>
        );
      })}
      {active && onClearAll && (
        <Button type="button" size="sm" appearance="text" onClick={onClearAll}>
          Clear filters
        </Button>
      )}
      {onReset && (
        <Button type="button" size="sm" appearance="text" onClick={onReset}>
          Reset query
        </Button>
      )}
    </div>
  );
}
