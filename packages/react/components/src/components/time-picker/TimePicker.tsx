import React, { forwardRef } from "react";
import {
  legacyPickerInputOptions,
  PickerHost,
} from "../date-time-picker/DateTimePicker";
import type {
  RangePickerProps,
  TimePickerComponent,
  TimePickerProps,
  TimePickerRangeValue,
  TimePickerValue,
} from "./TimePicker.types";

function clockValue(value: TimePickerValue | undefined) {
  if (value instanceof Date) return value.toTimeString().slice(0, 8);
  return value?.trim();
}

function clockRange(value: TimePickerRangeValue | undefined) {
  return (
    value && ([clockValue(value[0]) ?? "", clockValue(value[1]) ?? ""] as const)
  );
}

const TimePickerRoot = forwardRef<HTMLDivElement, TimePickerProps>(
  function TimePicker(
    {
      allowClear = false,
      defaultValue,
      disabledTime,
      format,
      inputProps,
      onBlur,
      onChange,
      onFocus,
      placeholder = "Select time",
      showNow = true,
      size = "md",
      use12Hours,
      value,
      ...hostProps
    },
    ref,
  ) {
    return (
      <PickerHost
        {...hostProps}
        ref={ref}
        size={size}
        allowClear={allowClear}
        min={inputProps?.min?.toString()}
        max={inputProps?.max?.toString()}
        disabledTime={disabledTime}
        legacyInputs={[inputProps]}
        onInputBlur={onBlur}
        onInputFocus={onFocus}
        options={{
          mode: "time",
          timeFormat: format ?? (use12Hours ? "h:mm:ss A" : "HH:mm:ss"),
          use12Hours,
          value: clockValue(value),
          defaultValue: clockValue(defaultValue),
          input: legacyPickerInputOptions(inputProps, placeholder),
          showNow,
          onChange(next, text) {
            if (
              (next === null || typeof next === "string") &&
              typeof text === "string"
            ) {
              onChange?.(next ?? undefined, text);
            }
          },
        }}
      />
    );
  },
);

const RangePicker = forwardRef<HTMLDivElement, RangePickerProps>(
  function RangePicker(
    {
      allowClear = false,
      defaultValue,
      disabledTime,
      format,
      inputProps,
      onBlur,
      onChange,
      onFocus,
      placeholder,
      separator = "-",
      showNow,
      size = "md",
      use12Hours,
      value,
      ...hostProps
    },
    ref,
  ) {
    return (
      <PickerHost
        {...hostProps}
        ref={ref}
        size={size}
        allowClear={allowClear}
        min={inputProps?.min?.toString()}
        max={inputProps?.max?.toString()}
        disabledTime={disabledTime}
        legacyInputs={[inputProps, inputProps]}
        rangeSeparator={separator}
        onInputBlur={inputProps?.onBlur ?? onBlur}
        onInputFocus={inputProps?.onFocus ?? onFocus}
        options={{
          mode: "time",
          range: true,
          timeFormat: format ?? (use12Hours ? "h:mm:ss A" : "HH:mm:ss"),
          use12Hours,
          value: clockRange(value),
          defaultValue: clockRange(defaultValue),
          startInput: legacyPickerInputOptions(
            inputProps,
            placeholder?.[0] ?? "Start time",
          ),
          endInput: legacyPickerInputOptions(
            inputProps,
            placeholder?.[1] ?? "End time",
            "-end",
          ),
          showNow,
          onChange(next, text) {
            if (typeof next !== "string" && typeof text !== "string") {
              onChange?.([next?.[0], next?.[1]], [text[0], text[1]]);
            }
          },
        }}
      />
    );
  },
);

RangePicker.displayName = "TimePicker.RangePicker";

export const TimePicker = Object.assign(TimePickerRoot, {
  RangePicker,
}) as TimePickerComponent;
