import {
  normalizeDateTimeValue,
  type DateTimePrecision,
  type DateTimeRangeValue,
} from "@duskmoon-dev/core/date-time-picker";
import type { JsonValue, RenderableSchema } from "./json-schema-form";

export type DateTimeWidgetPreset =
  | { label: string; value: string }
  | {
      label: string;
      value: DateTimeRangeValue | { days: number; daysAgo?: number };
    };

export type DateTimeWidgetConfig = {
  precision?: DateTimePrecision;
  min?: string;
  max?: string;
  presets?: readonly DateTimeWidgetPreset[];
};

export function isDateTimeWidget(
  widget: unknown,
): widget is "date-time-picker" | "date-time-range-picker" {
  return widget === "date-time-picker" || widget === "date-time-range-picker";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function canonicalDateTime(
  value: unknown,
  precision?: DateTimePrecision,
): string | null {
  const normalized = normalizeDateTimeValue(value, precision);
  return normalized === value ? normalized : null;
}

export function canonicalDateTimeRange(
  value: unknown,
  precision?: DateTimePrecision,
): DateTimeRangeValue | null {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const start = canonicalDateTime(value[0], precision);
  const end = canonicalDateTime(value[1], precision);
  return start && end ? [start, end] : null;
}

export function dateTimeWidgetConfig(
  schema: RenderableSchema,
): DateTimeWidgetConfig {
  return (schema["x-widget-options"] as DateTimeWidgetConfig | undefined) ?? {};
}

export function inspectDateTimeWidget(
  schema: RenderableSchema,
  location: string,
): void {
  const widget = schema["x-widget"];
  const range = widget === "date-time-range-picker";
  const items = schema.items;
  const fail = (message: string): never => {
    throw new Error(`${location}: ${message}`);
  };

  if (range) {
    if (
      schema.type !== "array" ||
      items?.type !== "string" ||
      items.enum ||
      items["x-widget"]
    )
      fail("date-time-range-picker requires an array of plain string items");
    if ((schema.minItems ?? 2) > 2 || (schema.maxItems ?? 2) < 2)
      fail("date-time-range-picker must allow exactly two items");
  } else if (schema.type !== "string" || schema.enum) {
    fail("date-time-picker requires a string without enum");
  }
  if (schema.format === "date-time" || items?.format === "date-time")
    fail(`${widget} uses local datetimes; omit the RFC 3339 date-time format`);
  if (schema["x-options"] !== undefined)
    fail(`${widget} does not accept x-options`);

  const config: unknown = schema["x-widget-options"];
  if (config === undefined) return;
  if (!isRecord(config))
    throw new Error(`${location}/x-widget-options: expected an object`);
  for (const key of Object.keys(config)) {
    if (!["precision", "min", "max", "presets"].includes(key))
      fail(`unsupported ${widget} option "${key}"`);
  }

  const precision = config.precision;
  if (
    precision !== undefined &&
    precision !== "minute" &&
    precision !== "second"
  )
    throw new Error(
      `${location}/x-widget-options/precision: expected minute or second`,
    );
  const min = canonicalDateTime(config.min);
  const max = canonicalDateTime(config.max);
  if ((config.min !== undefined && !min) || (config.max !== undefined && !max))
    fail("min and max must be local datetimes in YYYY-MM-DDTHH:mm:ss format");
  if (min && max && min > max) fail("min must be on or before max");

  if (config.presets === undefined) return;
  if (!Array.isArray(config.presets))
    throw new Error(`${location}/x-widget-options/presets: expected an array`);
  for (const [index, preset] of config.presets.entries()) {
    const path = `${location}/x-widget-options/presets/${index}`;
    if (
      !isRecord(preset) ||
      typeof preset.label !== "string" ||
      !preset.label.trim() ||
      Object.keys(preset).some((key) => key !== "label" && key !== "value")
    )
      throw new Error(`${path}: expected a label and value`);
    const value = preset.value;
    if (range && isRecord(value)) {
      if (
        Object.keys(value).some((key) => key !== "days" && key !== "daysAgo") ||
        typeof value.days !== "number" ||
        !Number.isSafeInteger(value.days) ||
        value.days < 1 ||
        (value.daysAgo !== undefined &&
          (typeof value.daysAgo !== "number" ||
            !Number.isSafeInteger(value.daysAgo) ||
            value.daysAgo < 0))
      )
        throw new Error(
          `${path}/value: days must be a positive integer and daysAgo must be nonnegative`,
        );
    } else if (range) {
      const pair = canonicalDateTimeRange(value, precision);
      if (!pair || pair[0] > pair[1])
        throw new Error(
          `${path}/value: expected an ordered pair of local datetimes`,
        );
    } else if (!canonicalDateTime(value, precision)) {
      throw new Error(
        `${path}/value: expected a local datetime in YYYY-MM-DDTHH:mm:ss format`,
      );
    }
  }
}

export function dateTimeWidgetValueError(
  schema: RenderableSchema,
  value: JsonValue,
): string | undefined {
  const { precision, min, max } = dateTimeWidgetConfig(schema);
  const range = schema["x-widget"] === "date-time-range-picker";
  const single = range ? null : canonicalDateTime(value, precision);
  const values = range
    ? canonicalDateTimeRange(value, precision)
    : single && [single];
  if (!values) {
    const format = `YYYY-MM-DDTHH:mm:ss${precision === "minute" ? " with zero seconds" : ""}`;
    return range
      ? `must contain two valid local datetimes in ${format} format`
      : `must be a valid local datetime in ${format} format`;
  }
  if (values.length === 2 && values[0] > values[1])
    return "end must be on or after start";
  if (min && values.some((date) => date < min))
    return `must be on or after ${min}`;
  if (max && values.some((date) => date > max))
    return `must be on or before ${max}`;
  return undefined;
}
