import React from "react";
import { DateTimePicker, DateTimeRangePicker } from "../date-time-picker";

export function pickerTimestamp(timestamp: string): string | null {
  const time = Date.parse(timestamp);
  if (!Number.isFinite(time)) return null;
  const utc = new Date(time).toISOString();
  return utc.length === 24 && !utc.startsWith("0000-")
    ? utc.slice(0, 19)
    : null;
}

function toTimestamp(value: string, previous: string) {
  if (value === pickerTimestamp(previous)) return previous;
  const offset = /([+-])(\d\d):(\d\d)$/.exec(previous);
  if (!offset) return `${value}Z`;

  const minutes =
    (Number(offset[2]) * 60 + Number(offset[3])) * (offset[1] === "-" ? -1 : 1);
  const local = new Date(
    Date.parse(`${value}Z`) + minutes * 60_000,
  ).toISOString();
  return local.length === 24
    ? `${local.slice(0, 19)}${offset[0]}`
    : `${value}Z`;
}

interface TimestampFilterFieldsProps {
  label: string;
  range: boolean;
  first: string;
  last: string;
  onChange: (first: string, last: string) => void;
}

export function TimestampFilterFields({
  label,
  range,
  first,
  last,
  onChange,
}: TimestampFilterFieldsProps) {
  const start = pickerTimestamp(first);
  const end = pickerTimestamp(last);
  // An existing open range keeps its original bound and operator.
  const openRange = range && Boolean(start) !== Boolean(end);
  const upper = openRange && !start;

  return (
    <div className="data-grid-filter-value data-grid-timestamp-filter">
      {range && !openRange ? (
        <DateTimeRangePicker
          label="UTC"
          size="sm"
          value={start && end ? [start, end] : null}
          startInputProps={{ "aria-label": `${label} from (UTC)` }}
          endInputProps={{ "aria-label": `${label} to (UTC)` }}
          onChange={(value) =>
            onChange(
              value ? toTimestamp(value[0], first) : "",
              value ? toTimestamp(value[1], last) : "",
            )
          }
        />
      ) : (
        <DateTimePicker
          label="UTC"
          size="sm"
          value={upper ? end : start}
          inputProps={{
            "aria-label": `${label} ${range ? (upper ? "to" : "from") : "value"} (UTC)`,
          }}
          onChange={(value) => {
            const next = value ? toTimestamp(value, upper ? last : first) : "";
            if (upper) onChange(first, next);
            else onChange(next, last);
          }}
        />
      )}
    </div>
  );
}
