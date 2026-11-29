import { ElDmDateTimePicker } from './el-dm-date-time-picker.js';

export { ElDmDateTimePicker } from './el-dm-date-time-picker.js';
export type { DateTimePickerChangeDetail, DateTimePickerMode } from './el-dm-date-time-picker.js';
export type {
  DateTimePrecision,
  DateTimePreset,
  DateTimeRangePreset,
  DateTimeRangeValue,
  DateTimeSelection,
  DateTimeSinglePreset,
  DateTimeValue,
} from '@duskmoon-dev/core/date-time-picker';

export function register(): void {
  const registry = globalThis.customElements;
  if (registry && !registry.get('el-dm-date-time-picker')) {
    registry.define('el-dm-date-time-picker', ElDmDateTimePicker);
  }
}
