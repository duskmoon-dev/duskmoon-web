use serde_json::{json, Value};
use yew::prelude::*;

use super::date_time_picker::{
    omit_missing, picker_host, range_value, single_value, use_date_time_picker,
    DateTimePickerInput, DateTimePickerPrecision, DateTimeRange, DateTimeRangePreset,
};

/// A committed pair of `YYYY-MM-DD` calendar dates.
pub type DateRange = DateTimeRange;

/// A committed pair of `HH:mm:ss` clock times.
pub type TimeRange = DateTimeRange;

/// The application-provided validation state of a picker.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PickerStatus {
    Error,
    Success,
}

impl PickerStatus {
    fn as_str(self) -> &'static str {
        match self {
            Self::Error => "error",
            Self::Success => "success",
        }
    }
}

/// A fixed date or time that fills the draft when selected.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SinglePickerPreset {
    pub label: AttrValue,
    pub value: AttrValue,
}

impl SinglePickerPreset {
    pub fn new(label: impl Into<AttrValue>, value: impl Into<AttrValue>) -> Self {
        Self {
            label: label.into(),
            value: value.into(),
        }
    }

    fn json(&self) -> Value {
        json!({ "label": self.label.as_str(), "value": self.value.as_str() })
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Mode {
    Date,
    Time,
}

impl Mode {
    fn as_str(self) -> &'static str {
        match self {
            Self::Date => "date",
            Self::Time => "time",
        }
    }

    fn label(self, range: bool) -> &'static str {
        match (self, range) {
            (Self::Date, false) => "Date",
            (Self::Date, true) => "Date range",
            (Self::Time, false) => "Time",
            (Self::Time, true) => "Time range",
        }
    }
}

pub type DateOnlyPickerProps = DateOrTimePickerProps;
pub type TimePickerProps = DateOrTimePickerProps;

#[derive(Clone, PartialEq, Properties)]
pub struct DateOrTimePickerProps {
    #[prop_or_default]
    pub id: Option<AttrValue>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub label: Option<AttrValue>,
    /// Omit for uncontrolled mode. Use `Some(None)` for a controlled empty value.
    #[prop_or_default]
    pub value: Option<Option<AttrValue>>,
    #[prop_or_default]
    pub default_value: Option<AttrValue>,
    #[prop_or_default]
    pub on_change: Callback<Option<AttrValue>>,
    #[prop_or_default]
    pub input: DateTimePickerInput,
    #[prop_or_default]
    pub min: Option<AttrValue>,
    #[prop_or_default]
    pub max: Option<AttrValue>,
    #[prop_or_default]
    pub disabled: bool,
    #[prop_or(true)]
    pub allow_clear: bool,
    #[prop_or_default]
    pub status: Option<PickerStatus>,
    #[prop_or_default]
    pub presets: Vec<SinglePickerPreset>,
    /// Override the Today or Now action. The time picker shows Now by default.
    #[prop_or_default]
    pub show_now: Option<bool>,
    /// Minute or second precision for the clock picker.
    #[prop_or_default]
    pub precision: DateTimePickerPrecision,
    /// Optional clock display format, such as `h:mm A`.
    #[prop_or_default]
    pub format: Option<AttrValue>,
    /// Use a twelve-hour clock with AM and PM in the hour choices.
    #[prop_or_default]
    pub use_12_hours: bool,
}

impl DateOrTimePickerProps {
    fn options(&self, mode: Mode) -> Value {
        let time = mode == Mode::Time;
        let mut options = omit_missing(json!({
            "mode": mode.as_str(),
            "label": self.label.as_deref().unwrap_or_else(|| mode.label(false)),
            "defaultValue": self.default_value.as_deref(),
            "input": self.input.json(),
            "min": self.min.as_deref(),
            "max": self.max.as_deref(),
            "disabled": self.disabled,
            "allowClear": self.allow_clear,
            "status": self.status.map(PickerStatus::as_str),
            "presets": self.presets.iter().map(SinglePickerPreset::json).collect::<Vec<_>>(),
            "showNow": self.show_now.unwrap_or(time),
            "precision": time.then_some(self.precision.as_str()),
            "timeFormat": self.format.as_deref().filter(|_| time),
            "use12Hours": time.then_some(self.use_12_hours),
        }));
        if let Some(value) = &self.value {
            options["value"] = json!(value.as_deref());
        }
        options
    }
}

pub type DateRangePickerProps = DateOrTimeRangePickerProps;
pub type TimeRangePickerProps = DateOrTimeRangePickerProps;

#[derive(Clone, PartialEq, Properties)]
pub struct DateOrTimeRangePickerProps {
    #[prop_or_default]
    pub id: Option<AttrValue>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub label: Option<AttrValue>,
    /// Omit for uncontrolled mode. Use `Some(None)` for a controlled empty range.
    #[prop_or_default]
    pub value: Option<Option<DateTimeRange>>,
    #[prop_or_default]
    pub default_value: Option<DateTimeRange>,
    #[prop_or_default]
    pub on_change: Callback<Option<DateTimeRange>>,
    #[prop_or_default]
    pub start_input: DateTimePickerInput,
    #[prop_or_default]
    pub end_input: DateTimePickerInput,
    #[prop_or_default]
    pub min: Option<AttrValue>,
    #[prop_or_default]
    pub max: Option<AttrValue>,
    #[prop_or_default]
    pub disabled: bool,
    #[prop_or(true)]
    pub allow_clear: bool,
    #[prop_or_default]
    pub status: Option<PickerStatus>,
    #[prop_or_default]
    pub separator: Option<AttrValue>,
    /// Use fixed pairs for clock presets. Date ranges also support whole-day presets.
    #[prop_or_default]
    pub presets: Vec<DateTimeRangePreset>,
    #[prop_or_default]
    pub show_now: bool,
    #[prop_or_default]
    pub precision: DateTimePickerPrecision,
    #[prop_or_default]
    pub format: Option<AttrValue>,
    #[prop_or_default]
    pub use_12_hours: bool,
}

impl DateOrTimeRangePickerProps {
    fn options(&self, mode: Mode) -> Value {
        let time = mode == Mode::Time;
        let mut options = omit_missing(json!({
            "mode": mode.as_str(),
            "range": true,
            "label": self.label.as_deref().unwrap_or_else(|| mode.label(true)),
            "defaultValue": self.default_value.as_ref().map(DateTimeRange::json),
            "startInput": self.start_input.json(),
            "endInput": self.end_input.json(),
            "min": self.min.as_deref(),
            "max": self.max.as_deref(),
            "disabled": self.disabled,
            "allowClear": self.allow_clear,
            "status": self.status.map(PickerStatus::as_str),
            "separator": self.separator.as_deref(),
            "presets": self.presets.iter().map(DateTimeRangePreset::json).collect::<Vec<_>>(),
            "showNow": self.show_now,
            "precision": time.then_some(self.precision.as_str()),
            "timeFormat": self.format.as_deref().filter(|_| time),
            "use12Hours": time.then_some(self.use_12_hours),
        }));
        if let Some(value) = &self.value {
            options["value"] = value.as_ref().map_or(Value::Null, DateTimeRange::json);
        }
        options
    }
}

/// A calendar-only date picker with `YYYY-MM-DD` committed values.
#[function_component(DateOnlyPicker)]
pub fn date_only_picker(props: &DateOnlyPickerProps) -> Html {
    let host = use_date_time_picker(
        props.options(Mode::Date),
        props.on_change.reform(single_value),
    );
    picker_host(host, &props.id, &props.class)
}

/// A calendar-only range picker with separately named form fields.
#[function_component(DateRangePicker)]
pub fn date_range_picker(props: &DateRangePickerProps) -> Html {
    let host = use_date_time_picker(
        props.options(Mode::Date),
        props.on_change.reform(range_value),
    );
    picker_host(host, &props.id, &props.class)
}

/// A clock-only time picker with `HH:mm:ss` committed values.
#[function_component(TimePicker)]
pub fn time_picker(props: &TimePickerProps) -> Html {
    let host = use_date_time_picker(
        props.options(Mode::Time),
        props.on_change.reform(single_value),
    );
    picker_host(host, &props.id, &props.class)
}

/// A clock-only range picker with independent start and end times.
#[function_component(TimeRangePicker)]
pub fn time_range_picker(props: &TimeRangePickerProps) -> Html {
    let host = use_date_time_picker(
        props.options(Mode::Time),
        props.on_change.reform(range_value),
    );
    picker_host(host, &props.id, &props.class)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serializes_date_mode_with_bounds_and_controlled_empty_value() {
        let props = yew::props! {
            DateOnlyPickerProps {
                value: Some(None),
                min: "2026-01-01",
                max: "2026-12-31",
                status: Some(PickerStatus::Error),
                presets: vec![SinglePickerPreset::new("Launch", "2026-11-29")],
            }
        };
        let options = props.options(Mode::Date);
        assert_eq!(options["mode"], "date");
        assert_eq!(options["label"], "Date");
        assert_eq!(options["value"], Value::Null);
        assert_eq!(options["min"], "2026-01-01");
        assert_eq!(options["max"], "2026-12-31");
        assert_eq!(options["status"], "error");
        assert_eq!(options["presets"][0]["value"], "2026-11-29");
        assert!(options.get("precision").is_none());
        assert!(options.get("use12Hours").is_none());
    }

    #[test]
    fn serializes_time_range_with_canonical_times_and_independent_fields() {
        let range = TimeRange::new("09:30:00", "17:00:00");
        let props = yew::props! {
            TimeRangePickerProps {
                default_value: Some(range.clone()),
                start_input: DateTimePickerInput { name: Some("start".into()), ..Default::default() },
                end_input: DateTimePickerInput { name: Some("end".into()), ..Default::default() },
                precision: DateTimePickerPrecision::Minute,
                format: "h:mm A",
                use_12_hours: true,
                presets: vec![DateTimeRangePreset::fixed("Office hours", range)],
            }
        };
        let options = props.options(Mode::Time);
        assert_eq!(options["mode"], "time");
        assert_eq!(options["range"], true);
        assert_eq!(options["defaultValue"], json!(["09:30:00", "17:00:00"]));
        assert_eq!(options["startInput"]["name"], "start");
        assert_eq!(options["endInput"]["name"], "end");
        assert_eq!(options["use12Hours"], true);
        assert_eq!(options["timeFormat"], "h:mm A");
        assert_eq!(options["precision"], "minute");
        assert_eq!(options["presets"][0]["value"], options["defaultValue"]);
        assert!(options.get("value").is_none());
    }
}
