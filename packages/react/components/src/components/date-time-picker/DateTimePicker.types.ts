import type { ComponentPropsWithoutRef } from "react";
import type {
  DateTimeDisabledTimeConfig,
  DateTimeEndpoint,
  DateTimePrecision,
  DateTimePreset,
  DateTimeRangePreset,
  DateTimeRangeValue,
  DateTimeSinglePreset,
  DateTimeValue,
} from "@duskmoon-dev/core/date-time-picker";

export type {
  DateTimeDisabledTimeConfig,
  DateTimeEndpoint,
  DateTimePrecision,
  DateTimePreset,
  DateTimeRangePreset,
  DateTimeRangeValue,
  DateTimeSinglePreset,
  DateTimeValue,
};

export interface DateTimePickerInputProps {
  id?: string;
  /** A named input submits the last confirmed value in local ISO format. */
  name?: string;
  placeholder?: string;
  autoComplete?: string;
  form?: string;
  required?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

export interface DateTimePickerBaseProps extends Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | "dangerouslySetInnerHTML" | "defaultValue" | "onChange"
> {
  /** Accessible label for the picker group. */
  label?: string;
  /** Earliest selectable local datetime, inclusive. */
  min?: DateTimeValue;
  /** Latest selectable local datetime, inclusive. */
  max?: DateTimeValue;
  precision?: DateTimePrecision;
  disabled?: boolean;
  allowClear?: boolean;
  size?: "sm" | "md" | "lg";
  status?: "success" | "error";
  disabledDate?: (date: string, endpoint?: DateTimeEndpoint) => boolean;
  disabledTime?: (
    date: string,
    endpoint?: DateTimeEndpoint,
  ) => DateTimeDisabledTimeConfig | undefined;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface DateTimePickerProps extends DateTimePickerBaseProps {
  /** Pass null to control an empty picker. */
  value?: DateTimeValue | null;
  defaultValue?: DateTimeValue | null;
  /** Called when Apply, Enter or Clear changes the confirmed value. */
  onChange?: (value: DateTimeValue | null, text: string) => void;
  inputProps?: DateTimePickerInputProps;
  defaultTime?: string;
  showNow?: boolean;
  /** Fixed or lazily computed values that fill the field before Apply. */
  presets?: readonly DateTimeSinglePreset[];
}

export interface DateTimeRangePickerProps extends DateTimePickerBaseProps {
  /** Pass null to control an empty range. */
  value?: DateTimeRangeValue | null;
  defaultValue?: DateTimeRangeValue | null;
  /** Called with both endpoints when the confirmed range changes. */
  onChange?: (
    value: DateTimeRangeValue | null,
    text: readonly [string, string],
  ) => void;
  startInputProps?: DateTimePickerInputProps;
  endInputProps?: DateTimePickerInputProps;
  defaultTime?: readonly [string, string];
  /** Fixed or lazily computed ranges that fill both fields before Apply. */
  presets?: readonly DateTimeRangePreset[];
}
