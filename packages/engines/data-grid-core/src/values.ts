import type { ColumnSpec, FilterOperator, FilterRule, Scalar, ValueType } from "./types.js"

const defaultOperators: Record<ValueType, readonly FilterOperator[]> = {
  text: ["contains", "eq", "isNull", "isNotNull"],
  number: ["eq", "range", "isNull", "isNotNull"],
  boolean: ["eq", "isNull", "isNotNull"],
  date: ["eq", "range", "isNull", "isNotNull"],
  timestamp: ["eq", "range", "isNull", "isNotNull"],
  enum: ["eq", "in", "isNull", "isNotNull"],
}

const comparisonOperators: readonly FilterOperator[] = ["gt", "gte", "lt", "lte"]

export function filterOperators(column: ColumnSpec): readonly FilterOperator[] {
  return column.filter?.operators ?? (column.filter ? defaultOperators[column.valueType] : [])
}

export function normalizeText(text: string): string {
  return text.normalize("NFKC").toLowerCase().normalize("NFKC")
}

const calendarDate = /^\d{4}-\d{2}-\d{2}$/
const zonedTimestamp = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/

function isCalendarDate(value: string): boolean {
  if (!calendarDate.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function comparableValue(value: unknown, type: ValueType): Exclude<Scalar, null> | undefined {
  switch (type) {
    case "text":
      return typeof value === "string" ? normalizeText(value) : undefined
    case "enum":
      return isScalar(value) && value !== null ? value : undefined
    case "number":
      return typeof value === "number" && Number.isFinite(value) ? value : undefined
    case "boolean":
      return typeof value === "boolean" ? value : undefined
    case "date":
      return typeof value === "string" && isCalendarDate(value) ? value : undefined
    case "timestamp":
      if (typeof value !== "string" || !zonedTimestamp.test(value) || !isCalendarDate(value.slice(0, 10))) {
        return undefined
      }
      return Date.parse(value)
  }
}

function isScalar(value: unknown): value is Scalar {
  return value === null || typeof value === "string" || typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value))
}

export function compareValues(left: unknown, right: unknown, type: ValueType): number {
  const a = comparableValue(left, type)
  const b = comparableValue(right, type)
  if (a === b) return 0
  if (a === undefined) return 1
  if (b === undefined) return -1
  if (typeof a !== typeof b) {
    const types = ["boolean", "number", "string"]
    return types.indexOf(typeof a) - types.indexOf(typeof b)
  }
  return a < b ? -1 : 1
}

export function validateFilterRule(value: unknown, column: ColumnSpec): asserts value is FilterRule {
  if (
    !value || typeof value !== "object" || !("operator" in value) ||
    !("columnId" in value) || value.columnId !== column.id ||
    !filterOperators(column).includes(value.operator as FilterOperator)
  ) {
    throw new TypeError(`Unsupported filter operator or column for ${column.id}`)
  }

  const rule = value as FilterRule
  const type = column.valueType
  const valid = (() => {
    switch (rule.operator) {
      case "contains":
        return typeof rule.value === "string"
      case "eq":
        return rule.value === null || comparableValue(rule.value, type) !== undefined
      case "gt":
      case "gte":
      case "lt":
      case "lte":
        return (type === "number" || type === "timestamp") && comparableValue(rule.value, type) !== undefined
      case "in":
        return Array.isArray(rule.value) && rule.value.length > 0 && rule.value.every(isScalar)
      case "range": {
        if (!Array.isArray(rule.value) || rule.value.length !== 2) return false
        const [min, max] = rule.value
        return (min !== null || max !== null) &&
          (min === null || comparableValue(min, type) !== undefined) &&
          (max === null || comparableValue(max, type) !== undefined) &&
          (min === null || max === null || compareValues(min, max, type) <= 0)
      }
      case "isNull":
      case "isNotNull":
        return true
    }
  })()

  if (!valid) throw new TypeError(`Invalid ${rule.operator} value for column ${column.id}`)
}

export function matchesFilter(value: unknown, rule: FilterRule, type: ValueType): boolean {
  if (rule.operator === "isNull") return value == null
  if (rule.operator === "isNotNull") return value != null
  if (rule.operator === "eq" && rule.value === null) return value == null
  if (rule.operator === "in") return rule.value.some((option) => option === (value ?? null))

  const comparable = comparableValue(value, type)
  if (comparable === undefined) return false
  switch (rule.operator) {
    case "contains":
      return String(comparable).includes(normalizeText(rule.value))
    case "eq":
      return comparable === comparableValue(rule.value, type)
    case "gt":
    case "gte":
    case "lt":
    case "lte": {
      const bound = comparableValue(rule.value, type)
      if (typeof comparable !== "number" || typeof bound !== "number") return false
      switch (rule.operator) {
        case "gt": return comparable > bound
        case "gte": return comparable >= bound
        case "lt": return comparable < bound
        case "lte": return comparable <= bound
      }
    }
    case "range": {
      const [min, max] = rule.value
      return (min === null || compareValues(value, min, type) >= 0) &&
        (max === null || compareValues(value, max, type) <= 0)
    }
  }
}

export function validateFilterOperators(column: ColumnSpec): void {
  const comparable = column.valueType === "number" || column.valueType === "timestamp"
  for (const operator of filterOperators(column)) {
    if (!defaultOperators[column.valueType]?.includes(operator) &&
      !(comparable && comparisonOperators.includes(operator))) {
      throw new TypeError(`Unsupported ${operator} filter for ${column.valueType} column ${column.id}`)
    }
  }
}
