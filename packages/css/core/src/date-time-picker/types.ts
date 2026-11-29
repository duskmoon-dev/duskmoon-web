export type DateTimeValue = string;
export type DateTimeRangeValue = readonly [start: DateTimeValue, end: DateTimeValue];
export type DateTimeSelection = DateTimeValue | DateTimeRangeValue | null;
export type DateTimeEndpoint = 'start' | 'end';
export type DateTimePrecision = 'minute' | 'second';

export interface DateTimeRangePreset {
  label: string;
  value: DateTimeRangeValue | (() => DateTimeRangeValue) | { days: number; daysAgo?: number };
}

export interface DateTimeSinglePreset {
  label: string;
  value: DateTimeValue | (() => DateTimeValue);
}

export type DateTimePreset = DateTimeSinglePreset | DateTimeRangePreset;

export interface DateTimeDisabledTimeConfig {
  disabledHours?: () => number[];
  disabledMinutes?: (hour: number) => number[];
  disabledSeconds?: (hour: number, minute: number) => number[];
}

export interface DateTimePickerInputOptions {
  name?: string;
  id?: string;
  label?: string;
  placeholder?: string;
  autoComplete?: string;
  form?: string;
  required?: boolean;
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  readOnly?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  ariaLabelledBy?: string;
}

export interface DateTimePickerOptions {
  range?: boolean;
  /** Omit to show both the calendar and the time controls. */
  mode?: 'date' | 'time';
  /** Display format for time-only pickers. Confirmed values always use HH:mm:ss. */
  timeFormat?: string;
  use12Hours?: boolean;
  separator?: string;
  label?: string;
  value?: DateTimeSelection;
  defaultValue?: DateTimeSelection;
  defaultTime?: string | readonly [start: string, end: string];
  min?: string;
  max?: string;
  precision?: DateTimePrecision;
  disabled?: boolean;
  allowClear?: boolean;
  size?: 'sm' | 'md' | 'lg';
  status?: 'success' | 'error';
  showNow?: boolean;
  presets?: readonly DateTimePreset[];
  input?: DateTimePickerInputOptions;
  startInput?: DateTimePickerInputOptions;
  endInput?: DateTimePickerInputOptions;
  disabledDate?: (date: string, endpoint?: DateTimeEndpoint) => boolean;
  disabledTime?: (
    date: string,
    endpoint?: DateTimeEndpoint,
  ) => DateTimeDisabledTimeConfig | undefined;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onChange?: (value: DateTimeSelection, text: string | readonly [string, string]) => void;
}

export interface DateTimePickerController {
  readonly value: DateTimeSelection;
  update(options: DateTimePickerOptions): void;
  destroy(): void;
}
